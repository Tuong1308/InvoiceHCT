-- Chạy cả file một lần trong Supabase SQL Editor của dự án InvoiceHCT.
-- Giờ bán chưa rõ nên dùng 00:00 theo giờ Việt Nam và ghi rõ trong ghi chú.
begin;

do $$
declare
  v_bill_id constant uuid := '06c25f4a-d7a3-4417-a021-91e66e1ef8ca';
  v_business_date constant date := date '2026-12-11';
  v_product_name constant text := 'Quần Xếp Ly Bản Dài (Đen)';
  v_sale_price constant integer := 1220000;
  v_displayed_price constant integer := 1360000;
  v_code_prefix text := to_char(v_business_date, 'DDMMYY') || '-';
  v_user_id uuid;
  v_product public.products%rowtype;
  v_matching_codes text;
  v_next_seq integer;
  v_code text;
  v_note text;
begin
  select s.user_id into strict v_user_id
  from public.shop_settings s
  where s.user_id is not null
    and (s.shop_name ilike '%stereo%' or exists (
      select 1 from auth.users u where u.id = s.user_id and u.email ilike '%stereo%'
    ));

  perform pg_advisory_xact_lock(hashtextextended(v_bill_id::text, 0));

  if exists (select 1 from public.bills where id = v_bill_id and user_id = v_user_id) then
    return;
  end if;

  select p.* into strict v_product
  from public.products p
  where p.user_id = v_user_id and lower(btrim(p.name)) = lower(v_product_name);

  -- Khóa bộ đếm để tra bill trùng và cấp số cùng tuần tự với luồng bán hàng.
  insert into public.bill_counters (user_id, business_date, last_seq)
  values (v_user_id, v_business_date, 0)
  on conflict (user_id, business_date) do nothing;

  perform 1 from public.bill_counters
  where user_id = v_user_id and business_date = v_business_date
  for update;

  select string_agg(b.code, ', ' order by b.code) into v_matching_codes
  from public.bills b
  where b.user_id = v_user_id and b.business_date = v_business_date and b.status = 'paid'
    and b.total in (v_sale_price, v_displayed_price)
    and exists (
      select 1 from public.bill_items bi
      where bi.bill_id = b.id and bi.product_id = v_product.id and bi.qty = 1
    );

  if v_matching_codes is not null then
    raise exception 'Có bill cần đối chiếu trước khi ghi bổ sung: %', v_matching_codes;
  end if;

  update public.bill_counters bc
  set last_seq = greatest(bc.last_seq, coalesce((
    select max(substring(b.code from 8)::integer)
    from public.bills b
    where b.user_id = v_user_id and b.code ~ ('^' || v_code_prefix || '[0-9]+$')
  ), 0)) + 1
  where bc.user_id = v_user_id and bc.business_date = v_business_date
  returning bc.last_seq into v_next_seq;

  v_code := v_code_prefix || lpad(v_next_seq::text, greatest(3, length(v_next_seq::text)), '0');

  insert into public.bills (
    id, user_id, code, created_at, business_date, subtotal, discount_percent,
    discount_amount, total, payment_method, status
  ) values (
    v_bill_id, v_user_id, v_code, (v_business_date::timestamp at time zone 'Asia/Ho_Chi_Minh'),
    v_business_date, v_sale_price, 0, 0, v_sale_price, 'transfer', 'paid'
  );

  insert into public.bill_items (bill_id, product_id, name_snapshot, price_snapshot, qty, line_total)
  values (v_bill_id, v_product.id, v_product.name, v_sale_price, 1, v_sale_price);

  v_note := format('[%s] Ghi bổ sung bill Stereo quên lưu. %s × 1, thực thu chuyển khoản 1.220.000đ, giá hiển thị ban đầu 1.360.000đ. Chưa rõ giờ bán.',
    v_code, v_product.name);

  insert into public.day_notes (user_id, business_date, note)
  values (v_user_id, v_business_date, v_note)
  on conflict (user_id, business_date) do update
  set note = concat_ws(E'\n', nullif(day_notes.note, ''), excluded.note),
      updated_at = now();
end;
$$;

commit;

select b.code, b.business_date, b.payment_method, b.total, b.status,
       bi.name_snapshot, bi.qty, bi.price_snapshot,
       coalesce(strpos(dn.note, '[' || b.code || ']') > 0, false) as has_internal_note
from public.bills b
join public.bill_items bi on bi.bill_id = b.id
left join public.day_notes dn on dn.user_id = b.user_id and dn.business_date = b.business_date
where b.id = '06c25f4a-d7a3-4417-a021-91e66e1ef8ca';
