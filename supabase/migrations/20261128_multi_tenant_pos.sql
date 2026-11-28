-- ============================================================
-- MULTI-TENANT POS MIGRATION (PER-ACCOUNT ISOLATION)
-- Safe to run on existing database: preserves all data of tiemhct@pos.vn
-- ============================================================

-- 1. Add business_type to shop_settings
alter table shop_settings
  add column if not exists business_type text not null default 'beverage'
  check (business_type in ('beverage', 'fashion'));

-- 2. Add user_id column to all tenant tables (defaulting to current auth.uid())
alter table categories add column if not exists user_id uuid references auth.users(id) default auth.uid();
alter table products add column if not exists user_id uuid references auth.users(id) default auth.uid();
alter table bills add column if not exists user_id uuid references auth.users(id) default auth.uid();
alter table cash_entries add column if not exists user_id uuid references auth.users(id) default auth.uid();
alter table day_notes add column if not exists user_id uuid references auth.users(id) default auth.uid();
alter table bill_counters add column if not exists user_id uuid references auth.users(id) default auth.uid();
alter table shop_settings add column if not exists user_id uuid references auth.users(id) default auth.uid();

-- 3. Backfill existing data to the original beverage shop account (tiemhct@pos.vn)
do $$
declare
  v_owner_id uuid;
begin
  select id into v_owner_id from auth.users where email = 'tiemhct@pos.vn' limit 1;
  if v_owner_id is null then
    select id into v_owner_id from auth.users order by created_at asc limit 1;
  end if;

  if v_owner_id is not null then
    update categories set user_id = v_owner_id where user_id is null;
    update products set user_id = v_owner_id where user_id is null;
    update bills set user_id = v_owner_id where user_id is null;
    update cash_entries set user_id = v_owner_id where user_id is null;
    update day_notes set user_id = v_owner_id where user_id is null;
    update bill_counters set user_id = v_owner_id where user_id is null;
    update shop_settings set user_id = v_owner_id where user_id is null;
  end if;
end $$;

-- 4. Relax single-tenant primary keys/unique constraints to multi-tenant
-- 4a. shop_settings: allow multiple rows (1 per user_id)
alter table shop_settings drop constraint if exists shop_settings_id_check;
alter table shop_settings alter column id drop default;
create sequence if not exists shop_settings_id_seq;
select setval('shop_settings_id_seq', coalesce((select max(id) from shop_settings), 1));
alter table shop_settings alter column id set default nextval('shop_settings_id_seq');
alter table shop_settings drop constraint if exists shop_settings_user_id_key;
alter table shop_settings add constraint shop_settings_user_id_key unique (user_id);

-- 4b. bill_counters: composite PK (user_id, business_date)
alter table bill_counters drop constraint if exists bill_counters_pkey;
alter table bill_counters add primary key (user_id, business_date);

-- 4c. bills: unique (user_id, code) instead of global unique code
alter table bills drop constraint if exists bills_code_key;
alter table bills drop constraint if exists bills_user_id_code_key;
alter table bills add constraint bills_user_id_code_key unique (user_id, code);

-- 4d. day_notes: composite PK (user_id, business_date)
alter table day_notes drop constraint if exists day_notes_pkey;
alter table day_notes add primary key (user_id, business_date);

-- 5. Update RPCs to scope strictly by auth.uid()
create or replace function create_bill(
  p_id uuid,
  p_payment_method text,
  p_cash_received integer,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_user_id uuid;
  v_existing_bill bills%rowtype;
  v_vn_now timestamptz;
  v_business_date date;
  v_prefix text;
  v_next_seq integer;
  v_code text;
  v_item jsonb;
  v_product products%rowtype;
  v_calculated_total integer := 0;
  v_change integer := null;
  v_bill bills%rowtype;
  v_bill_items jsonb := '[]'::jsonb;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'Chưa đăng nhập tài khoản cửa hàng';
  end if;

  -- 1. Idempotency Check
  select * into v_existing_bill from bills where id = p_id and user_id = v_user_id;
  if found then
    select jsonb_agg(to_jsonb(bi)) into v_bill_items
    from bill_items bi
    where bi.bill_id = v_existing_bill.id;

    return jsonb_build_object(
      'success', true,
      'is_duplicate', true,
      'bill', to_jsonb(v_existing_bill),
      'items', coalesce(v_bill_items, '[]'::jsonb)
    );
  end if;

  -- 2. Validate items
  if jsonb_array_length(p_items) = 0 then
    raise exception 'Đơn hàng không có sản phẩm nào';
  end if;

  -- 3. Calculate total and verify products belong to this user
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    select * into v_product from products
    where id = (v_item->>'product_id')::uuid and user_id = v_user_id;
    if not found then
      raise exception 'Sản phẩm với ID % không tồn tại', (v_item->>'product_id');
    end if;

    v_calculated_total := v_calculated_total + (v_product.price * (v_item->>'qty')::integer);
  end loop;

  -- 4. Validate cash received if provided
  if p_payment_method = 'cash' and p_cash_received is not null then
    if p_cash_received < v_calculated_total then
      raise exception 'Tiền khách đưa (%) nhỏ hơn tổng đơn (%)', p_cash_received, v_calculated_total;
    end if;
    v_change := p_cash_received - v_calculated_total;
  end if;

  -- 5. Business date according to Asia/Ho_Chi_Minh
  v_vn_now := now() at time zone 'Asia/Ho_Chi_Minh';
  v_business_date := v_vn_now::date;
  v_prefix := to_char(v_business_date, 'DDMMYY');

  -- 6. Atomic sequence generation per user_id + business_date
  insert into bill_counters (user_id, business_date, last_seq)
  values (v_user_id, v_business_date, 1)
  on conflict (user_id, business_date)
  do update set last_seq = bill_counters.last_seq + 1
  returning last_seq into v_next_seq;

  v_code := v_prefix || '-' || lpad(v_next_seq::text, 3, '0');

  -- 7. Insert bill
  insert into bills (
    id,
    user_id,
    code,
    created_at,
    business_date,
    total,
    payment_method,
    cash_received,
    change_amount,
    status
  ) values (
    p_id,
    v_user_id,
    v_code,
    now(),
    v_business_date,
    v_calculated_total,
    p_payment_method,
    p_cash_received,
    v_change,
    'paid'
  ) returning * into v_bill;

  -- 8. Insert bill items directly
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    select * into v_product from products
    where id = (v_item->>'product_id')::uuid and user_id = v_user_id;

    insert into bill_items (bill_id, product_id, name_snapshot, price_snapshot, qty, line_total)
    values (
      v_bill.id,
      v_product.id,
      v_product.name,
      v_product.price,
      (v_item->>'qty')::integer,
      v_product.price * (v_item->>'qty')::integer
    );
  end loop;

  select jsonb_agg(to_jsonb(bi)) into v_bill_items
  from bill_items bi
  where bi.bill_id = v_bill.id;

  return jsonb_build_object(
    'success', true,
    'is_duplicate', false,
    'bill', to_jsonb(v_bill),
    'items', coalesce(v_bill_items, '[]'::jsonb)
  );
end;
$$;

create or replace function void_bill(
  p_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_bill bills%rowtype;
begin
  if p_reason is null or trim(p_reason) = '' then
    raise exception 'Lý do huỷ bill là bắt buộc';
  end if;

  update bills
  set status = 'void',
      void_reason = p_reason,
      voided_at = now()
  where id = p_id and user_id = auth.uid()
  returning * into v_bill;

  if not found then
    raise exception 'Không tìm thấy hoá đơn';
  end if;

  return jsonb_build_object('success', true, 'bill', to_jsonb(v_bill));
end;
$$;

create or replace function void_cash_entry(
  p_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_entry cash_entries%rowtype;
begin
  if p_reason is null or trim(p_reason) = '' then
    raise exception 'Lý do huỷ khoản thu chi là bắt buộc';
  end if;

  update cash_entries
  set status = 'void',
      void_reason = p_reason
  where id = p_id and user_id = auth.uid()
  returning * into v_entry;

  if not found then
    raise exception 'Không tìm thấy khoản thu chi';
  end if;

  return jsonb_build_object('success', true, 'cash_entry', to_jsonb(v_entry));
end;
$$;

-- 6. Replace global RLS policies with strict per-user isolation policies
drop policy if exists "Authenticated users full access categories" on categories;
drop policy if exists "Authenticated users full access products" on products;
drop policy if exists "Authenticated users full access bills" on bills;
drop policy if exists "Authenticated users full access bill_items" on bill_items;
drop policy if exists "Authenticated users full access cash_entries" on cash_entries;
drop policy if exists "Authenticated users full access day_notes" on day_notes;
drop policy if exists "Authenticated users full access shop_settings" on shop_settings;
drop policy if exists "Authenticated users full access bill_counters" on bill_counters;

drop policy if exists "Tenant isolation categories" on categories;
drop policy if exists "Tenant isolation products" on products;
drop policy if exists "Tenant isolation bills" on bills;
drop policy if exists "Tenant isolation bill_items" on bill_items;
drop policy if exists "Tenant isolation cash_entries" on cash_entries;
drop policy if exists "Tenant isolation day_notes" on day_notes;
drop policy if exists "Tenant isolation shop_settings" on shop_settings;
drop policy if exists "Tenant isolation bill_counters" on bill_counters;

create policy "Tenant isolation categories" on categories
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Tenant isolation products" on products
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Tenant isolation bills" on bills
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Tenant isolation bill_items" on bill_items
  for all to authenticated
  using (exists (select 1 from bills where bills.id = bill_items.bill_id and bills.user_id = auth.uid()))
  with check (exists (select 1 from bills where bills.id = bill_items.bill_id and bills.user_id = auth.uid()));

create policy "Tenant isolation cash_entries" on cash_entries
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Tenant isolation day_notes" on day_notes
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Tenant isolation shop_settings" on shop_settings
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Tenant isolation bill_counters" on bill_counters
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
