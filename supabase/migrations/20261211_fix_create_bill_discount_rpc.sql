-- Upgrade databases that still have the four-argument checkout RPC.
begin;

alter table public.bills
  add column if not exists subtotal integer,
  add column if not exists discount_percent integer not null default 0 check (discount_percent between 0 and 100),
  add column if not exists discount_amount integer not null default 0 check (discount_amount >= 0);

-- The default discount also handles existing callers that omit the fifth argument.
drop function if exists public.create_bill(uuid, text, integer, jsonb);

create or replace function public.create_bill(
  p_id uuid,
  p_payment_method text,
  p_cash_received integer,
  p_items jsonb,
  p_discount_percent integer default 0
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_bill public.bills%rowtype;
  v_product public.products%rowtype;
  v_item jsonb;
  v_item_size text;
  v_qty integer;
  v_line_total integer;
  v_lines jsonb := '[]'::jsonb;
  v_bill_items jsonb;
  v_subtotal integer := 0;
  v_discount_pct integer := coalesce(p_discount_percent, 0);
  v_discount_amount integer;
  v_total integer;
  v_change integer;
  v_business_date date;
  v_next_seq integer;
  v_code text;
begin
  if v_user_id is null then
    raise exception 'Chưa đăng nhập tài khoản cửa hàng';
  end if;

  -- Wait for any in-flight attempt with the same checkout ID before checking for a retry.
  perform pg_advisory_xact_lock(hashtextextended(p_id::text, 0));

  select * into v_bill from public.bills where id = p_id and user_id = v_user_id;
  if found then
    select jsonb_agg(to_jsonb(bi)) into v_bill_items
    from public.bill_items bi where bi.bill_id = v_bill.id;

    return jsonb_build_object(
      'success', true,
      'is_duplicate', true,
      'bill', to_jsonb(v_bill),
      'items', coalesce(v_bill_items, '[]'::jsonb)
    );
  end if;

  if p_payment_method is null or p_payment_method not in ('cash', 'transfer') then
    raise exception 'Phương thức thanh toán không hợp lệ';
  end if;

  if v_discount_pct not between 0 and 100 then
    raise exception 'Phần trăm giảm giá phải từ 0 đến 100';
  end if;

  if jsonb_typeof(p_items) is distinct from 'array' or p_items = '[]'::jsonb then
    raise exception 'Đơn hàng phải có ít nhất 1 món';
  end if;

  -- Use the same server-side price for the subtotal and the stored bill item.
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    select * into v_product from public.products
    where id = (v_item->>'product_id')::uuid and user_id = v_user_id;

    if not found then
      raise exception 'Món không tồn tại: %', v_item->>'product_id';
    end if;

    v_qty := (v_item->>'qty')::integer;
    if v_qty is null or v_qty <= 0 then
      raise exception 'Số lượng món phải lớn hơn 0';
    end if;

    v_line_total := v_product.price * v_qty;
    v_subtotal := v_subtotal + v_line_total;
    v_item_size := nullif(trim(v_item->>'size'), '');
    v_lines := v_lines || jsonb_build_array(jsonb_build_object(
      'product_id', v_product.id,
      'name_snapshot', v_product.name || coalesce(' (Size ' || v_item_size || ')', ''),
      'price_snapshot', v_product.price,
      'qty', v_qty,
      'line_total', v_line_total
    ));
  end loop;

  v_discount_amount := round(v_subtotal::numeric * v_discount_pct / 100)::integer;
  v_total := v_subtotal - v_discount_amount;

  if p_payment_method = 'cash' and p_cash_received is not null then
    if p_cash_received < v_total then
      raise exception 'Tiền khách đưa chưa đủ';
    end if;
    v_change := p_cash_received - v_total;
  end if;

  v_business_date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;

  insert into public.bill_counters (user_id, business_date, last_seq)
  values (v_user_id, v_business_date, 1)
  on conflict (user_id, business_date)
  do update set last_seq = bill_counters.last_seq + 1
  returning last_seq into v_next_seq;

  v_code := to_char(v_business_date, 'DDMMYY') || '-' || lpad(v_next_seq::text, 3, '0');

  insert into public.bills (
    id, user_id, code, created_at, business_date, subtotal, discount_percent,
    discount_amount, total, payment_method, cash_received, change_amount, status
  ) values (
    p_id, v_user_id, v_code, now(), v_business_date, v_subtotal, v_discount_pct,
    v_discount_amount, v_total, p_payment_method, p_cash_received, v_change, 'paid'
  ) returning * into v_bill;

  with saved_items as (
    insert into public.bill_items (bill_id, product_id, name_snapshot, price_snapshot, qty, line_total)
    select v_bill.id, product_id, name_snapshot, price_snapshot, qty, line_total
    from jsonb_to_recordset(v_lines) as item (
      product_id uuid, name_snapshot text, price_snapshot integer, qty integer, line_total integer
    )
    returning *
  )
  select jsonb_agg(to_jsonb(saved_items)) into v_bill_items from saved_items;

  return jsonb_build_object(
    'success', true,
    'is_duplicate', false,
    'bill', to_jsonb(v_bill),
    'items', coalesce(v_bill_items, '[]'::jsonb)
  );
end;
$$;

grant execute on function public.create_bill(uuid, text, integer, jsonb, integer) to authenticated;

notify pgrst, 'reload schema';

commit;
