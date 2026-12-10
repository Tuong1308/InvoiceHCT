-- ============================================================
-- XÁC NHẬN TÀI KHOẢN & KHỞI TẠO TIỆM "BƠ by butterman"
-- Chạy trong Supabase Dashboard -> SQL Editor
-- Tài khoản: bo@pos.vn / Butterman@2026
-- ============================================================

do $$
declare
  v_user_id uuid;
begin
  -- 1. Tìm user bo@pos.vn (hoặc tạo mới nếu chưa có)
  select id into v_user_id
  from auth.users
  where email = 'bo@pos.vn'
  limit 1;

  if v_user_id is null then
    v_user_id := gen_random_uuid();

    insert into auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      email_change,
      email_change_token_new,
      recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000',
      v_user_id,
      'authenticated',
      'authenticated',
      'bo@pos.vn',
      crypt('Butterman@2026', gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"theme":"butterman","shop_name":"BƠ by butterman"}'::jsonb,
      now(),
      now(),
      '',
      '',
      '',
      ''
    );

    insert into auth.identities (
      id,
      user_id,
      identity_data,
      provider,
      provider_id,
      last_sign_in_at,
      created_at,
      updated_at
    ) values (
      gen_random_uuid(),
      v_user_id,
      jsonb_build_object('sub', v_user_id::text, 'email', 'bo@pos.vn'),
      'email',
      v_user_id::text,
      now(),
      now(),
      now()
    );
  else
    -- Xác nhận email ngay lập tức và gắn metadata theme = butterman
    update auth.users
    set email_confirmed_at = coalesce(email_confirmed_at, now()),
        raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"theme":"butterman","shop_name":"BƠ by butterman"}'::jsonb,
        updated_at = now()
    where id = v_user_id;
  end if;

  -- 2. Khởi tạo shop_settings cho tài khoản mới (kiểu beverage giống HCT)
  insert into shop_settings (
    user_id,
    business_type,
    shop_name,
    address,
    phone,
    bank_bin,
    bank_name,
    account_no,
    account_name,
    footer_text,
    bill_paper_size
  ) values (
    v_user_id,
    'beverage',
    'BƠ by butterman',
    'TP. Hồ Chí Minh',
    '0900 000 000',
    '970436',
    'Vietcombank',
    '0123456789',
    'BO BY BUTTERMAN',
    'Cảm ơn và hẹn gặp lại quý khách!',
    '80mm'
  )
  on conflict (user_id) do update
  set business_type = 'beverage',
      shop_name = excluded.shop_name;
end $$;
