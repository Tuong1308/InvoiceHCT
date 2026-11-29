import React, { useState, useEffect } from 'react';
import { Category, Product, BusinessType } from '../../types/database';
import { api } from '../../lib/api';
import { formatVND, parseVND } from '../../lib/money';
import { getIndustryConfig } from '../../lib/industry';
import {
  UtensilsCrossed,
  Shirt,
  Plus,
  Edit2,
  Eye,
  EyeOff,
  Layers,
  Trash2,
  ImagePlus,
  X,
} from 'lucide-react';

interface MenuAdminProps {
  businessType?: BusinessType;
}

export const MenuAdmin: React.FC<MenuAdminProps> = ({ businessType }) => {
  const industry = getIndustryConfig(businessType);
  const MenuIcon = businessType === 'fashion' ? Shirt : UtensilsCrossed;
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCatId, setSelectedCatId] = useState<string | null>(null);

  // Category Edit / Add Modal
  const [editingCategory, setEditingCategory] = useState<Partial<Category> | null>(null);

  // Product Edit / Add Modal
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [productPriceStr, setProductPriceStr] = useState<string>('');

  const loadData = async () => {
    try {
      const [cats, prods] = await Promise.all([api.getCategories(), api.getProducts()]);
      setCategories(cats);
      setProducts(prods);
      if (!selectedCatId && cats.length > 0) {
        const firstActive = cats.find((c) => c.active) || cats[0];
        setSelectedCatId(firstActive.id);
      }
    } catch (err) {
      console.error('Error loading menu admin data:', err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Category Actions
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory || !editingCategory.name?.trim()) return;

    try {
      await api.saveCategory(editingCategory);
      setEditingCategory(null);
      loadData();
    } catch (err) {
      alert('Lỗi lưu danh mục');
    }
  };

  const handleToggleCategoryActive = async (cat: Category) => {
    try {
      await api.saveCategory({ ...cat, active: !cat.active });
      loadData();
    } catch (err) {
      alert('Lỗi cập nhật trạng thái danh mục');
    }
  };

  // Product Actions
  const handleOpenProductModal = (product?: Product) => {
    if (product) {
      setEditingProduct(product);
      setProductPriceStr(formatVND(product.price, false));
    } else {
      setEditingProduct({
        category_id: selectedCatId || (categories[0]?.id ?? ''),
        name: '',
        price: 0,
        sort: products.length + 1,
        active: true,
      });
      setProductPriceStr('');
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct || !editingProduct.name?.trim()) return;
    const price = parseVND(productPriceStr);

    try {
      await api.saveProduct({
        ...editingProduct,
        price,
        image_url: editingProduct.image_url?.trim() || null,
      });
      setEditingProduct(null);
      loadData();
    } catch (err) {
      alert('Lỗi lưu món');
    }
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingProduct) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSize = 400;
        let { width, height } = img;
        if (width > maxSize || height > maxSize) {
          if (width > height) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          setEditingProduct((prev) => (prev ? { ...prev, image_url: dataUrl } : prev));
        }
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleToggleProductActive = async (prod: Product) => {
    try {
      await api.saveProduct({ ...prod, active: !prod.active });
      loadData();
    } catch (err) {
      alert('Lỗi cập nhật trạng thái món');
    }
  };

  const handleDeleteProduct = async (prod: Product) => {
    const confirm = window.confirm(`Bạn có chắc chắn muốn xoá ${industry.itemWord} "${prod.name}" không?`);
    if (!confirm) return;

    try {
      await api.deleteProduct(prod.id);
      loadData();
    } catch (err: any) {
      alert(err.message || `Không thể xoá ${industry.itemWord}`);
      loadData();
    }
  };

  const filteredProducts = selectedCatId
    ? products.filter((p) => p.category_id === selectedCatId)
    : products;

  return (
    <div className="flex-1 flex flex-col h-full bg-canvas overflow-hidden">
      {/* Header */}
      <div className="px-4 sm:px-6 py-3 bg-surface border-b border-line shrink-0 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MenuIcon className="w-4 h-4 text-ink-muted" />
          <h2 className="text-base font-semibold text-ink">{industry.menuTitle}</h2>
        </div>

        <button
          type="button"
          onClick={() => handleOpenProductModal()}
          className="min-h-[44px] px-4 py-2 bg-brand hover:bg-brand-hover text-brand-ink rounded-[6px] text-xs font-semibold flex items-center gap-1.5 transition-colors duration-150 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{industry.addItemLabel}</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-6">
        {/* Category Management Bar */}
        <section className="bg-surface rounded-[6px] p-4 border border-line space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-ink text-xs flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-ink-muted" />
              <span>{industry.categoryLabel}</span>
            </h3>
            <button
              type="button"
              onClick={() => setEditingCategory({ name: '', sort: categories.length + 1, active: true })}
              className="min-h-[36px] px-2 text-xs font-medium text-brand hover:text-brand-hover flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Thêm danh mục
            </button>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {categories.map((cat) => {
              const isSelected = selectedCatId === cat.id;
              return (
                <div
                  key={cat.id}
                  onClick={() => setSelectedCatId(cat.id)}
                  className={`group min-h-[40px] px-3 py-1.5 rounded-[6px] border text-xs font-medium flex items-center gap-2 cursor-pointer transition-colors duration-150 shrink-0 ${
                    isSelected
                      ? 'bg-brand text-brand-ink border-brand'
                      : 'bg-surface-muted border-line text-ink hover:bg-line'
                  } ${!cat.active ? 'opacity-50 line-through' : ''}`}
                >
                  <span>{cat.name}</span>
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingCategory(cat);
                      }}
                      className="p-1.5 hover:bg-ink/10 rounded-[6px] cursor-pointer"
                      aria-label="Sửa danh mục"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleCategoryActive(cat);
                      }}
                      className="p-1.5 hover:bg-ink/10 rounded-[6px] cursor-pointer"
                      aria-label={cat.active ? 'Ẩn danh mục' : 'Hiện danh mục'}
                    >
                      {cat.active ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Products Table for Selected Category */}
        <section className="bg-surface rounded-[6px] p-5 border border-line space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="font-semibold text-ink text-sm">
              Danh sách {industry.itemWord} ({filteredProducts.length})
            </h3>
            <span className="text-xs text-ink-muted">
              {industry.itemWordCap} đã ẩn sẽ không hiển thị trên màn hình bán hàng
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-line text-ink-muted font-medium text-xs">
                  <th className="py-2 text-left font-medium">Thứ tự</th>
                  <th className="py-2 text-left font-medium">{industry.itemNameLabel}</th>
                  <th className="py-2 text-left font-medium">Danh mục</th>
                  <th className="py-2 text-right font-medium">Giá bán</th>
                  <th className="py-2 text-center font-medium">Trạng thái</th>
                  <th className="py-2 text-right font-medium">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredProducts.map((prod) => {
                  const cat = categories.find((c) => c.id === prod.category_id);
                  return (
                    <tr
                      key={prod.id}
                      className={`hover:bg-surface-muted ${!prod.active ? 'opacity-50' : ''}`}
                    >
                      <td className="py-2.5 font-mono text-ink-muted tabular-nums">{prod.sort}</td>
                      <td className="py-2.5 font-medium text-ink">
                        <div className="flex items-center gap-2.5">
                          {prod.image_url && (
                            <img
                              src={prod.image_url}
                              alt={prod.name}
                              className="w-9 h-9 rounded-[6px] object-cover border border-line bg-surface-muted shrink-0"
                            />
                          )}
                          <div>
                            <span>{prod.name}</span>
                            {!prod.active && (
                              <span className="ml-2 text-xs text-ink-muted font-normal">
                                (Đang ẩn)
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 text-ink-muted">{cat?.name || '--'}</td>
                      <td className="py-2.5 text-right font-semibold text-ink tabular-nums">
                        {formatVND(prod.price)}
                      </td>
                      <td className="py-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleProductActive(prod)}
                          className={`min-h-[36px] px-2.5 py-1 rounded-[6px] text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                            prod.active
                              ? 'bg-success-soft text-success border border-success/30'
                              : 'bg-surface-muted text-ink-muted border border-line'
                          }`}
                        >
                          {prod.active ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                          <span>{prod.active ? 'Đang bán' : 'Ẩn'}</span>
                        </button>
                      </td>
                      <td className="py-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          <button
                            type="button"
                            onClick={() => handleOpenProductModal(prod)}
                            className="min-h-[36px] px-2.5 py-1.5 rounded-[6px] border border-line hover:bg-surface-muted text-ink text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit2 className="w-3 h-3 text-ink-muted" />
                            <span>Sửa</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(prod)}
                            className="w-9 h-9 flex items-center justify-center rounded-[6px] border border-line hover:bg-danger-soft hover:border-danger/30 text-ink-muted hover:text-danger transition-colors duration-150 cursor-pointer"
                            title="Xóa món"
                            aria-label="Xóa món"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Category Modal */}
      {editingCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-ink/40"
            onClick={() => setEditingCategory(null)}
          />
          <form
            onSubmit={handleSaveCategory}
            className="relative bg-surface rounded-[10px] p-5 max-w-sm w-full space-y-4 z-50 shadow-overlay border border-line"
          >
            <h4 className="font-semibold text-ink text-base">
              {editingCategory.id ? 'Sửa danh mục' : 'Thêm danh mục'}
            </h4>
            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Tên danh mục *
              </label>
              <input
                type="text"
                required
                value={editingCategory.name || ''}
                onChange={(e) =>
                  setEditingCategory({ ...editingCategory, name: e.target.value })
                }
                className="w-full min-h-[44px] px-3 py-2 bg-surface border border-line-strong rounded-[6px] text-sm focus:outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Thứ tự sắp xếp
              </label>
              <input
                type="number"
                value={editingCategory.sort ?? 0}
                onChange={(e) =>
                  setEditingCategory({
                    ...editingCategory,
                    sort: parseInt(e.target.value, 10) || 0,
                  })
                }
                className="w-full min-h-[44px] px-3 py-2 bg-surface border border-line-strong rounded-[6px] text-sm focus:outline-none focus:border-brand"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingCategory(null)}
                className="min-h-[44px] px-4 py-2 text-xs font-medium rounded-[6px] border border-line-strong hover:bg-surface-muted cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-4 py-2 text-xs font-semibold rounded-[6px] bg-brand hover:bg-brand-hover text-brand-ink cursor-pointer"
              >
                Lưu danh mục
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Product Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-ink/40"
            onClick={() => setEditingProduct(null)}
          />
          <form
            onSubmit={handleSaveProduct}
            className="relative bg-surface rounded-[10px] p-5 max-w-md w-full space-y-4 z-50 shadow-overlay border border-line"
          >
            <h4 className="font-semibold text-ink text-base">
              {editingProduct.id ? `Sửa thông tin ${industry.itemWord}` : industry.addItemLabel}
            </h4>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                {industry.itemNameLabel} *
              </label>
              <input
                type="text"
                required
                placeholder={industry.itemNamePlaceholder}
                value={editingProduct.name || ''}
                onChange={(e) =>
                  setEditingProduct({ ...editingProduct, name: e.target.value })
                }
                className="w-full min-h-[44px] px-3 py-2 bg-surface border border-line-strong rounded-[6px] text-sm focus:outline-none focus:border-brand font-medium"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
                  Giá bán (VND) *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  placeholder="Ví dụ: 30.000"
                  value={productPriceStr}
                  onChange={(e) => {
                    const parsed = parseVND(e.target.value);
                    setProductPriceStr(parsed > 0 ? formatVND(parsed, false) : '');
                  }}
                  className="w-full min-h-[44px] px-3 py-2 bg-surface border border-line-strong rounded-[6px] text-sm focus:outline-none focus:border-brand font-semibold text-ink tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
                  Danh mục
                </label>
                <select
                  value={editingProduct.category_id}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, category_id: e.target.value })
                  }
                  className="w-full min-h-[44px] px-3 py-2 bg-surface border border-line-strong rounded-[6px] text-sm focus:outline-none focus:border-brand"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Ảnh {industry.itemWord} (tùy chọn)
              </label>
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  {editingProduct.image_url && (
                    <div className="relative shrink-0">
                      <img
                        src={editingProduct.image_url}
                        alt="Xem trước"
                        className="w-16 h-16 rounded-[6px] object-cover border border-line bg-surface-muted"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setEditingProduct({ ...editingProduct, image_url: null })
                        }
                        className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-danger text-brand-ink flex items-center justify-center cursor-pointer"
                        aria-label="Xóa ảnh"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  <label className="min-h-[40px] px-3 py-2 rounded-[6px] border border-line-strong bg-surface hover:bg-surface-muted text-xs font-medium text-ink inline-flex items-center gap-1.5 cursor-pointer transition-colors duration-150">
                    <ImagePlus className="w-4 h-4 text-ink-muted" />
                    <span>{editingProduct.image_url ? 'Đổi ảnh từ máy' : 'Chọn ảnh từ máy'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFileChange}
                      className="hidden"
                    />
                  </label>
                </div>

                <input
                  type="url"
                  placeholder="Hoặc dán link ảnh (https://...)"
                  value={
                    editingProduct.image_url && editingProduct.image_url.startsWith('data:')
                      ? ''
                      : editingProduct.image_url || ''
                  }
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, image_url: e.target.value })
                  }
                  className="w-full min-h-[40px] px-3 py-2 bg-surface border border-line-strong rounded-[6px] text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:border-brand"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Thứ tự sắp xếp
              </label>
              <input
                type="number"
                value={editingProduct.sort ?? 0}
                onChange={(e) =>
                  setEditingProduct({
                    ...editingProduct,
                    sort: parseInt(e.target.value, 10) || 0,
                  })
                }
                className="w-full min-h-[44px] px-3 py-2 bg-surface border border-line-strong rounded-[6px] text-xs focus:outline-none focus:border-brand"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="min-h-[44px] px-4 py-2 text-xs font-medium rounded-[6px] border border-line-strong hover:bg-surface-muted cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-4 py-2 text-xs font-semibold rounded-[6px] bg-brand hover:bg-brand-hover text-brand-ink cursor-pointer"
              >
                Lưu món
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

