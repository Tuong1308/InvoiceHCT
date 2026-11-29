  -- ============================================================
  -- SEED 6 DANH MỤC CHO TÀI KHOẢN STEREO TYPE
  -- Chạy trong Supabase Dashboard -> SQL Editor
  -- ============================================================

  do $$
  declare
    v_user_id uuid;
  begin
    -- 1. Tìm user_id của tài khoản stereo type (theo email hoặc tên shop)
    -- Nếu cần chỉ định chính xác, thay bằng: where email = 'email_cua_ban@...'
    select id into v_user_id
    from auth.users
    where email ilike '%stereo%'
    order by created_at asc
    limit 1;

    if v_user_id is null then
      select user_id into v_user_id
      from shop_settings
      where shop_name ilike '%stereo%'
      limit 1;
    end if;

    if v_user_id is null then
      raise exception 'Không tìm thấy tài khoản stereo type trong auth.users hoặc shop_settings. Hãy điền email chính xác vào câu query.';
    end if;

    -- 2. Tạo 6 danh mục tương ứng 6 tên Product trong ảnh (bỏ qua nếu đã tồn tại)
    insert into categories (user_id, name, sort, active)
    select v_user_id, c.name, c.sort, true
    from (
      values
        ('Áo sơ mi', 1),
        ('Quần xếp ly bản denim', 2),
        ('Quần khaki nâu xếp ly', 3),
        ('Quần xếp ly bản ngắn', 4),
        ('Quần xếp ly bản dài', 5),
        ('Áo thun xếp ly', 6)
    ) as c(name, sort)
    where not exists (
      select 1 from categories existing
      where existing.user_id = v_user_id and existing.name = c.name
    );
  end $$;
