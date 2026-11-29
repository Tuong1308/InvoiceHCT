# Page Override: POS (`PosView` & Checkout)

Kế thừa toàn bộ tokens và quy tắc từ `MASTER.md`, bổ sung các quy tắc riêng cho màn hình bán hàng tại quầy:

1. **Thẻ món (`ProductCard`):**
   - Là đối tượng bấm chính: giữ dạng thẻ phẳng viền `1px border-line`, bo `6px`, `min-h-[112px]`, padding thoáng.
   - Khi món có trong giỏ: viền `border-brand` + nền `bg-brand-soft`, hiển thị bộ đếm `− / SL / +` với nút tối thiểu `44×44px` (`w-11 h-11`) để bấm bằng ngón tay không bị trượt.
2. **Giỏ hàng (`CartPanel` / `CartBar` / `CartSheet`):**
   - Tổng tiền (`Tổng cộng`) là con số lớn nhất, đậm nhất trong cột giỏ hàng (`tabular-nums`).
   - Nút `Thanh toán` dùng `bg-brand text-brand-ink` cao tối thiểu `48px` (`min-h-[48px]`).
   - Nút tăng/giảm số lượng trong giỏ tối thiểu `44×44px` trên mobile/tablet (`CartSheet`) và `36–44px` trên desktop.
3. **Hộp thoại thanh toán (`CheckoutDialog`):**
   - Ưu tiên khu vực nhập `Tiền khách đưa` và hiển thị `Tiền thối lại cho khách` to, rõ (`tabular-nums`).
   - Nút chọn phương thức (`Tiền mặt` / `Chuyển khoản`) và nút `Thanh toán & In` cao tối thiểu `44px`.
4. **Danh mục (`CategorySidebar`):**
   - Thanh bên trái (desktop) hoặc thanh cuộn ngang (mobile) với nút cao tối thiểu `44px`, trạng thái chọn dùng `bg-brand text-brand-ink`.
