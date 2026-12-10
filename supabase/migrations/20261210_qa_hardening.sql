-- ============================================================
-- QA HARDENING MIGRATION
-- Safe & idempotent: prevents double-voiding bills/cash entries
-- ============================================================

create or replace function void_bill(
  p_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_user_id uuid;
  v_bill bills%rowtype;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'Chưa đăng nhập tài khoản cửa hàng';
  end if;

  if p_reason is null or trim(p_reason) = '' then
    raise exception 'Lý do huỷ bill là bắt buộc';
  end if;

  select * into v_bill from bills where id = p_id and user_id = v_user_id;
  if not found then
    raise exception 'Không tìm thấy hoá đơn';
  end if;

  if v_bill.status = 'void' then
    raise exception 'Hoá đơn này đã được huỷ trước đó';
  end if;

  update bills
  set status = 'void',
      void_reason = trim(p_reason),
      voided_at = now()
  where id = p_id and user_id = v_user_id and status = 'paid'
  returning * into v_bill;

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
  v_user_id uuid;
  v_entry cash_entries%rowtype;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'Chưa đăng nhập tài khoản cửa hàng';
  end if;

  if p_reason is null or trim(p_reason) = '' then
    raise exception 'Lý do huỷ khoản thu chi là bắt buộc';
  end if;

  select * into v_entry from cash_entries where id = p_id and user_id = v_user_id;
  if not found then
    raise exception 'Không tìm thấy khoản thu chi';
  end if;

  if v_entry.status = 'void' then
    raise exception 'Khoản thu chi này đã được huỷ trước đó';
  end if;

  update cash_entries
  set status = 'void',
      void_reason = trim(p_reason)
  where id = p_id and user_id = v_user_id and status = 'active'
  returning * into v_entry;

  return jsonb_build_object('success', true, 'cash_entry', to_jsonb(v_entry));
end;
$$;
