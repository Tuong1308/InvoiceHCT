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
        setSelectedCatId(cats[0].id);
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
      });
      setEditingProduct(null);
      loadData();
    } catch (err) {
      alert('Lỗi lưu món');
    }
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
    <div className="flex-1 flex flex-col h-full bg-[#F6F6F4] overflow-hidden">
      {/* Header */}
      <div className="px-4 sm:px-6 py-3.5 bg-white border-b border-zinc-200 shrink-0 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MenuIcon className="w-4 h-4 text-zinc-700" />
          <h2 className="text-base font-semibold text-zinc-900">{industry.menuTitle}</h2>
        </div>

        <button
          type="button"
          onClick={() => handleOpenProductModal()}
          className="px-3.5 py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{industry.addItemLabel}</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-5">
        {/* Category Management Bar */}
        <div className="bg-white rounded-lg p-4 border border-zinc-200 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-zinc-900 text-xs flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-zinc-600" />
              <span>{industry.categoryLabel}</span>
            </h3>
            <button
              type="button"
              onClick={() => setEditingCategory({ name: '', sort: categories.length + 1, active: true })}
              className="text-xs font-medium text-zinc-700 hover:text-zinc-900 flex items-center gap-1 cursor-pointer"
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
                  className={`group px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-2 cursor-pointer transition-colors shrink-0 ${
                    isSelected
                      ? 'bg-zinc-900 text-white border-zinc-900'
                      : 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:bg-zinc-100'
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
                      className="p-1 hover:bg-black/10 rounded"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleCategoryActive(cat);
                      }}
                      className="p-1 hover:bg-black/10 rounded"
                    >
                      {cat.active ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Products Table for Selected Category */}
        <div className="bg-white rounded-lg p-5 border border-zinc-200 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="font-semibold text-zinc-900 text-sm">
              Danh sách {industry.itemWord} ({filteredProducts.length})
            </h3>
            <span className="text-xs text-zinc-500">
              {industry.itemWordCap} đã ẩn sẽ không hiển thị trên màn hình bán hàng
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 text-zinc-500 font-medium text-xs">
                  <th className="py-2 text-left font-medium">Thứ tự</th>
                  <th className="py-2 text-left font-medium">{industry.itemNameLabel}</th>
                  <th className="py-2 text-left font-medium">Danh mục</th>
                  <th className="py-2 text-right font-medium">Giá bán</th>
                  <th className="py-2 text-center font-medium">Trạng thái</th>
                  <th className="py-2 text-right font-medium">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredProducts.map((prod) => {
                  const cat = categories.find((c) => c.id === prod.category_id);
                  return (
                    <tr
                      key={prod.id}
                      className={`hover:bg-zinc-50 ${!prod.active ? 'opacity-50 bg-zinc-50/50' : ''}`}
                    >
                      <td className="py-3 font-mono text-zinc-500 tabular-nums">{prod.sort}</td>
                      <td className="py-3 font-medium text-zinc-900">
                        {prod.name}
                        {!prod.active && (
                          <span className="ml-2 text-xs text-zinc-400 font-normal">
                            (Đang ẩn)
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-zinc-600">{cat?.name || '--'}</td>
                      <td className="py-3 text-right font-semibold text-zinc-900 tabular-nums">
                        {formatVND(prod.price)}
                      </td>
                      <td className="py-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleProductActive(prod)}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                            prod.active
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-zinc-100 text-zinc-600 border border-zinc-200'
                          }`}
                        >
                          {prod.active ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                          <span>{prod.active ? 'Đang bán' : 'Ẩn'}</span>
                        </button>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          <button
                            type="button"
                            onClick={() => handleOpenProductModal(prod)}
                            className="px-2.5 py-1.5 rounded-md border border-zinc-200 hover:bg-zinc-100 text-zinc-700 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit2 className="w-3 h-3 text-zinc-500" />
                            <span>Sửa</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(prod)}
                            className="p-1.5 rounded-md border border-zinc-200 hover:bg-red-50 hover:border-red-200 text-zinc-400 hover:text-red-600 transition-colors cursor-pointer"
                            title="Xóa món"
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
        </div>
      </div>

      {/* Category Modal */}
      {editingCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-zinc-950/40"
            onClick={() => setEditingCategory(null)}
          />
          <form
            onSubmit={handleSaveCategory}
            className="relative bg-white rounded-xl p-5 max-w-sm w-full space-y-4 z-50 shadow-xl border border-zinc-200"
          >
            <h4 className="font-semibold text-zinc-900 text-base">
              {editingCategory.id ? 'Sửa danh mục' : 'Thêm danh mục'}
            </h4>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Tên danh mục *
              </label>
              <input
                type="text"
                required
                value={editingCategory.name || ''}
                onChange={(e) =>
                  setEditingCategory({ ...editingCategory, name: e.target.value })
                }
                className="w-full px-3 py-2 bg-white border border-zinc-300 rounded-lg text-sm focus:outline-none focus:border-zinc-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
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
                className="w-full px-3 py-2 bg-white border border-zinc-300 rounded-lg text-sm focus:outline-none focus:border-zinc-900"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingCategory(null)}
                className="px-3.5 py-2 text-xs font-medium rounded-lg border border-zinc-300 hover:bg-zinc-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white cursor-pointer"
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
            className="fixed inset-0 bg-zinc-950/40"
            onClick={() => setEditingProduct(null)}
          />
          <form
            onSubmit={handleSaveProduct}
            className="relative bg-white rounded-xl p-5 max-w-md w-full space-y-4 z-50 shadow-xl border border-zinc-200"
          >
            <h4 className="font-semibold text-zinc-900 text-base">
              {editingProduct.id ? `Sửa thông tin ${industry.itemWord}` : industry.addItemLabel}
            </h4>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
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
                className="w-full px-3 py-2 bg-white border border-zinc-300 rounded-lg text-sm focus:outline-none focus:border-zinc-900 font-medium"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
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
                  className="w-full px-3 py-2 bg-white border border-zinc-300 rounded-lg text-sm focus:outline-none focus:border-zinc-900 font-semibold text-zinc-900 tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Danh mục
                </label>
                <select
                  value={editingProduct.category_id}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, category_id: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-white border border-zinc-300 rounded-lg text-sm focus:outline-none focus:border-zinc-900"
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
              <label className="block text-xs font-medium text-zinc-700 mb-1">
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
                className="w-full px-3 py-2 bg-white border border-zinc-300 rounded-lg text-xs focus:outline-none focus:border-zinc-900"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="px-3.5 py-2 text-xs font-medium rounded-lg border border-zinc-300 hover:bg-zinc-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white cursor-pointer"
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

