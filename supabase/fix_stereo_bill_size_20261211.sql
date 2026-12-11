-- Chạy trong Supabase SQL Editor của dự án InvoiceHCT.
-- Bổ sung size L đã xác nhận cho đúng bill chuyển khoản 1.220.000đ của Stereo.
update public.bill_items as bi
set name_snapshot = btrim(bi.name_snapshot) || ' (Size L)'
from public.bills as b
where b.id = '06c25f4a-d7a3-4417-a021-91e66e1ef8ca'
  and b.id = bi.bill_id
  and b.business_date = date '2026-12-11'
  and b.total = 1220000
  and b.payment_method = 'transfer'
  and bi.qty = 1
  and bi.line_total = 1220000
  and lower(btrim(bi.name_snapshot)) = lower('Quần Xếp Ly Bản Dài (Đen)');

select b.code, b.business_date, b.total, bi.name_snapshot
from public.bills as b
join public.bill_items as bi on bi.bill_id = b.id
where b.id = '06c25f4a-d7a3-4417-a021-91e66e1ef8ca';
