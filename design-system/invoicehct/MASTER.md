# InvoiceHCT Design System — MASTER

> Hệ thống thiết kế dành riêng cho phần mềm bán hàng tại quầy (POS) — Tiệm Nước & Bánh & Shop Thời Trang tại Việt Nam.

## 1. Typography
- **Font chính (UI & Số liệu):** `Be Vietnam Pro` (weights: 400, 500, 600, 700) — tối ưu dấu tiếng Việt, trích xuất từ kết quả `search.py --domain typography` (`Vietnamese Friendly`).
- **Font phụ (Chỉ dùng cho mã bill):** `JetBrains Mono` (weights: 400, 500, 600).
- **Quy tắc số liệu:** Mọi giá tiền, số lượng, giờ, phần trăm bắt buộc dùng `tabular-nums` (`font-variant-numeric: tabular-nums`).
- **Kích thước chữ tối thiểu:** `12px` (`text-xs`). Không dùng `text-[11px]` hoặc `text-[10px]`.

## 2. Color Tokens (Semantic CSS Variables)
Sử dụng một họ trung tính ấm (`stone`) kết hợp CSS Variables trong `src/index.css` và map vào `tailwind.config.js`:

| Token | Beverage (`:root`) | Fashion (`[data-industry="fashion"]`) | Mục đích & Contrast |
|---|---|---|---|
| `canvas` | `#FAF7F2` | `#F8F7F5` | Nền tổng thể ấm, dịu mắt khi nhìn cả ngày |
| `surface` | `#FFFFFF` | `#FFFFFF` | Nền panel, bảng, thẻ món, modal |
| `surface-muted` | `#F3EFE8` | `#F1F0EC` | Nền ô lọc, hàng zebra, vùng phụ |
| `ink` | `#1C1917` | `#1C1917` | Chữ chính (contrast > 16:1 trên surface) |
| `ink-muted` | `#57534E` | `#57534E` | Chữ phụ, label (contrast ~7.1:1 trên surface) |
| `line` | `#E7E5E4` | `#E5E4E0` | Đường kẻ phân cách, viền mảnh 1px |
| `brand` | `#9F512C` | `#3730A3` | Nút Thanh toán, Thêm món, tổng tiền, trạng thái chọn (contrast ≥ 6.0:1 với trắng) |
| `brand-hover` | `#7C3D1E` | `#312E81` | Hover nút chính |
| `brand-soft` | `#FBF3EC` | `#EEF2FF` | Nền nhấn nhẹ cho mục đang chọn |
| `brand-ink` | `#FFFFFF` | `#FFFFFF` | Chữ trên nền `brand` |
| `success` | `#15803D` | `#15803D` | Trạng thái hợp lệ, tiền mặt khớp, thu |
| `warning` | `#B45309` | `#B45309` | Cảnh báo nhẹ, chế độ local |
| `danger` | `#B91C1C` | `#B91C1C` | Hủy bill, chi tiền, lỗi, thiếu tiền |

## 3. Layout, Hierarchy & Geometry
- **Phân cấp bằng khoảng trắng & đường kẻ (`border-line`):** Không bọc mọi thứ vào card viền. Dùng `section` + `divide-y divide-line`, bảng dữ liệu gọn, khoảng trắng rõ ràng. Chỉ dùng card khi là đối tượng bấm được (ví dụ: thẻ món trên POS).
- **Bo góc:**
  - Control (nút, input, badge, thẻ món): `6px` (`rounded-[6px]` / `rounded-md`).
  - Overlay (modal, bottom sheet, drawer, toast): `10px` (`rounded-[10px]`).
- **Elevation:** Một mức shadow duy nhất cho overlay (`shadow-overlay`), toàn bộ nội dung nền phẳng (`shadow-none`).
- **Touch Target:** Mọi nút bấm trên POS (nút `+`/`-`, thẻ món, danh mục, nút thanh toán) tối thiểu `44×44px` (`min-h-[44px] min-w-[44px]`).
- **Motion:** Chỉ dùng transition màu `150ms–200ms`, tôn trọng `@media (prefers-reduced-motion: reduce)`. Không dùng animation trang trí.
- **Input:** Không đặt icon trang trí bên trái ô nhập (giữ icon `Search` ở ô tìm kiếm). Label rõ ràng bên trên ô nhập, chữ ≥ `12px`.

## 4. Lý do chọn / loại các gợi ý từ `ui-ux-pro-max`
- **Đã chọn:**
  - `Minimalism & Swiss Style` (Density 8, Variance 3): phù hợp công cụ bán hàng mật độ cao, rõ ràng, dễ quét nhanh.
  - `Be Vietnam Pro`: hỗ trợ dấu tiếng Việt sắc nét nhất trong kết quả `--domain typography`.
  - Touch target `≥ 44px` & spacing `≥ 8px` từ `--domain ux` (`touch target size mobile`).
  - Contrast `≥ 4.5:1` (dùng `#9F512C` cho nút/chữ `brand` thay vì `#C06B33` vì `#C06B33` trên nền trắng chỉ đạt ~3.88:1) và `focus-visible` ring rõ ràng.
- **Đã loại bỏ:**
  - `Funnel (3-Step Conversion)`, `Hero-Centric Design`, `Landing Page Pattern`: app là công cụ tác nghiệp nội bộ tại quầy, không phải trang marketing/landing page.
  - `Claymorphism`, `Motion-Driven`, `GSAP Scroll Reveal`: gây chậm thao tác bấm món liên tục và tạo cảm giác "AI template".
  - `Playfair Display SC / Karla`: font serif trang trí không phù hợp màn hình POS mật độ cao; `Karla` hỗ trợ tiếng Việt kém hơn `Be Vietnam Pro`.
  - `Dark mode (OLED)` mặc định & nền `#FEF3C7` quá gắt: nhân viên quầy dùng dưới ánh sáng cửa hàng ban ngày, nền giấy ấm `#FAF7F2` dịu mắt và tương phản tốt hơn.
