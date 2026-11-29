-- ============================================================
-- ADD OPTIONAL ITEM SIZE SNAPSHOT TO create_bill RPC
-- Safe to run on existing database
-- ============================================================

create or replace function create_bill(
  p_id uuid,
  p_payment_method text,
  p_cash_received integer,
  p_items jsonb,
  p_discount_percent integer default 0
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
  v_subtotal integer := 0;
  v_discount_pct integer := coalesce(p_discount_percent, 0);
  v_discount_amount integer := 0;
  v_final_total integer := 0;
  v_change integer := null;
  v_item_size text;
  v_snapshot_name text;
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

  -- 2. Validate payment method
  if p_payment_method not in ('cash', 'transfer') then
    raise exception 'Phương thức thanh toán không hợp lệ';
  end if;

  if v_discount_pct < 0 or v_discount_pct > 100 then
    raise exception 'Phần trăm giảm giá phải từ 0 đến 100';
  end if;

  -- 3. Validate items & calculate subtotal server-side
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'Đơn hàng phải có ít nhất 1 món';
  end if;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    select * into v_product from products
    where id = (v_item->>'product_id')::uuid and user_id = v_user_id;

    if not found then
      raise exception 'Món không tồn tại: %', v_item->>'product_id';
    end if;

    if (v_item->>'qty')::integer <= 0 then
      raise exception 'Số lượng món phải lớn hơn 0';
    end if;

    v_subtotal := v_subtotal + (v_product.price * (v_item->>'qty')::integer);
  end loop;

  -- 4. Calculate discount and final total
  v_discount_amount := round((v_subtotal * v_discount_pct)::numeric / 100.0)::integer;
  v_final_total := greatest(0, v_subtotal - v_discount_amount);

  -- 5. Validate cash received if provided
  if p_payment_method = 'cash' and p_cash_received is not null then
    if p_cash_received < v_final_total then
      raise exception 'Tiền khách đưa chưa đủ';
    end if;
    v_change := p_cash_received - v_final_total;
  end if;

  -- 6. Compute Vietnam business date & sequential bill code (per tenant)
  v_vn_now := timezone('Asia/Ho_Chi_Minh', now());
  v_business_date := v_vn_now::date;
  v_prefix := to_char(v_vn_now, 'DDMMYY');

  insert into bill_counters (user_id, business_date, last_seq)
  values (v_user_id, v_business_date, 1)
  on conflict (user_id, business_date)
  do update set last_seq = bill_counters.last_seq + 1
  returning last_seq into v_next_seq;

  v_code := v_prefix || '-' || lpad(v_next_seq::text, 3, '0');

  -- 7. Insert Bill
  insert into bills (
    id,
    user_id,
    code,
    created_at,
    business_date,
    subtotal,
    discount_percent,
    discount_amount,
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
    v_subtotal,
    v_discount_pct,
    v_discount_amount,
    v_final_total,
    p_payment_method,
    p_cash_received,
    v_change,
    'paid'
  ) returning * into v_bill;

  -- 8. Insert bill items (with optional size appended to name_snapshot)
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    select * into v_product from products
    where id = (v_item->>'product_id')::uuid and user_id = v_user_id;

    v_item_size := nullif(trim(coalesce(v_item->>'size', '')), '');
    v_snapshot_name := case
      when v_item_size is not null then v_product.name || ' (Size ' || v_item_size || ')'
      else v_product.name
    end;

    insert into bill_items (bill_id, product_id, name_snapshot, price_snapshot, qty, line_total)
    values (
      v_bill.id,
      v_product.id,
      v_snapshot_name,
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
