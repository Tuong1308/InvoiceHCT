import { BusinessType, Category, Product } from '../types/database';

export interface IndustryConfig {
  type: BusinessType;
  label: string;
  brandSubtitle: string;
  defaultShopName: string;
  itemWord: string; // 'món' | 'sản phẩm'
  itemWordCap: string; // 'Món' | 'Sản phẩm'
  unitLabel: string; // 'ly' | 'sp'
  shopWord: string; // 'tiệm' | 'shop'
  shopWordCap: string; // 'Tiệm' | 'Shop'
  menuNavLabel: string; // 'Quản lý menu' | 'Quản lý sản phẩm'
  menuTitle: string; // 'Quản lý thực đơn' | 'Quản lý sản phẩm'
  addItemLabel: string;
  itemNameLabel: string;
  itemNamePlaceholder: string;
  categoryLabel: string;
  searchPlaceholder: string;
  emptyItemsText: string;
  emptyCartText: string;
  topItemsTitle: string;
  itemsSoldTitle: string;
  shopInfoTitle: string;
}

export function getIndustryConfig(businessType?: BusinessType): IndustryConfig {
  if (businessType === 'fashion') {
    return {
      type: 'fashion',
      label: 'Shop Quần Áo / Thời Trang',
      brandSubtitle: 'Bán hàng & Quản lý Thời trang',
      defaultShopName: 'HCT FASHION STORE',
      itemWord: 'sản phẩm',
      itemWordCap: 'Sản phẩm',
      unitLabel: 'sp',
      shopWord: 'shop',
      shopWordCap: 'Shop',
      menuNavLabel: 'Quản lý sản phẩm',
      menuTitle: 'Quản lý sản phẩm',
      addItemLabel: 'Thêm sản phẩm mới',
      itemNameLabel: 'Tên sản phẩm',
      itemNamePlaceholder: 'VD: Áo thun Oversize Cotton (Size L)',
      categoryLabel: 'Danh mục sản phẩm',
      searchPlaceholder: 'Tìm sản phẩm (không dấu, vd: ao thun, quan jean)...',
      emptyItemsText: 'Không tìm thấy sản phẩm nào',
      emptyCartText: 'Chưa có sản phẩm nào được chọn',
      topItemsTitle: 'Sản phẩm bán chạy nhất',
      itemsSoldTitle: 'Sản phẩm bán được',
      shopInfoTitle: 'Thông tin shop (In trên hoá đơn)',
    };
  }

  return {
    type: 'beverage',
    label: 'Tiệm Nước & Bánh (F&B)',
    brandSubtitle: 'Bán hàng & Quản lý',
    defaultShopName: 'TIỆM NƯỚC & BÁNH HCT',
    itemWord: 'món',
    itemWordCap: 'Món',
    unitLabel: 'ly',
    shopWord: 'tiệm',
    shopWordCap: 'Tiệm',
    menuNavLabel: 'Quản lý menu',
    menuTitle: 'Quản lý thực đơn',
    addItemLabel: 'Thêm món mới',
    itemNameLabel: 'Tên món',
    itemNamePlaceholder: 'VD: Cà phê muối',
    categoryLabel: 'Danh mục món',
    searchPlaceholder: 'Tìm món (không dấu, vd: ca phe muoi)...',
    emptyItemsText: 'Không tìm thấy món nào',
    emptyCartText: 'Chưa có món nào được chọn',
    topItemsTitle: 'Món bán chạy nhất',
    itemsSoldTitle: 'Món bán được',
    shopInfoTitle: 'Thông tin tiệm (In trên hoá đơn)',
  };
}

export const FASHION_SAMPLE_CATEGORIES: Omit<Category, 'id' | 'user_id'>[] = [
  { name: 'Áo thun', sort: 1, active: true },
  { name: 'Áo sơ mi', sort: 2, active: true },
  { name: 'Quần Jean / Kaki', sort: 3, active: true },
  { name: 'Váy / Đầm', sort: 4, active: true },
  { name: 'Áo khoác', sort: 5, active: true },
  { name: 'Phụ kiện', sort: 6, active: true },
];

export const FASHION_SAMPLE_PRODUCTS: Record<string, Omit<Product, 'id' | 'category_id' | 'user_id'>[]> = {
  'Áo thun': [
    { name: 'Áo thun Cotton Oversize Trắng (M)', price: 185000, sort: 1, active: true },
    { name: 'Áo thun Cotton Oversize Đen (L)', price: 185000, sort: 2, active: true },
    { name: 'Áo Polo Pique Basic Xanh Navy', price: 245000, sort: 3, active: true },
  ],
  'Áo sơ mi': [
    { name: 'Áo sơ mi Linen Tay Dài Trắng', price: 320000, sort: 1, active: true },
    { name: 'Áo sơ mi Oxford Kẻ Sọc Xanh', price: 350000, sort: 2, active: true },
  ],
  'Quần Jean / Kaki': [
    { name: 'Quần Jean Ống Suông Xanh Nhạt', price: 420000, sort: 1, active: true },
    { name: 'Quần Kaki Baggy Kem', price: 360000, sort: 2, active: true },
    { name: 'Quần Short Kaki Đen', price: 220000, sort: 3, active: true },
  ],
  'Váy / Đầm': [
    { name: 'Đầm Midi Hoa Nhí Vintage', price: 450000, sort: 1, active: true },
    { name: 'Chân váy chữ A Xếp Ly Đen', price: 280000, sort: 2, active: true },
  ],
  'Áo khoác': [
    { name: 'Áo khoác Hoodie Nỉ Bông Xám', price: 390000, sort: 1, active: true },
    { name: 'Áo khoác Denim Wash Classic', price: 490000, sort: 2, active: true },
  ],
  'Phụ kiện': [
    { name: 'Nón lưỡi trai Kaki Thêu Chữ', price: 120000, sort: 1, active: true },
    { name: 'Túi Tote Canvas Đeo Chéo', price: 150000, sort: 2, active: true },
    { name: 'Vớ cổ cao Cotton (Đôi)', price: 35000, sort: 3, active: true },
  ],
};
