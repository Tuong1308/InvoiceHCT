-- ============================================================
-- CẬP NHẬT THÔNG TIN NGÂN HÀNG VIETQR CHO HCT VÀ QUẦN ÁO STEREO
-- Chạy trong Supabase Dashboard -> SQL Editor (hoặc qua supabase db push)
-- ============================================================

-- 1. Cập nhật tài khoản HCT -> Techcombank (970407)
update shop_settings
set
  bank_bin = '970407',
  bank_name = 'Techcombank',
  account_no = '80907027747',
  account_name = 'NGUYEN MANH THUONG QUAN'
where shop_name ilike '%HCT%'
   or user_id in (
     select id from auth.users where email ilike '%hct%'
   );

-- 2. Cập nhật tài khoản Quần áo Stereo -> TPBank (970423)
update shop_settings
set
  bank_bin = '970423',
  bank_name = 'TPBank',
  account_no = '00004185723',
  account_name = 'NGUYEN LE TAN HUNG'
where shop_name ilike '%stereo%'
   or user_id in (
     select id from auth.users where email ilike '%stereo%'
   );
