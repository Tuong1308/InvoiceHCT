import React, { useState } from 'react';
import { BusinessType } from '../../types/database';
import { useCartStore } from '../../stores/cart';
import { formatVND } from '../../lib/money';
import { getIndustryConfig } from '../../lib/industry';
import { Trash2, Plus, Minus, ShoppingBag, AlertCircle } from 'lucide-react';

interface CartPanelProps {
  onCheckout: () => void;
  businessType?: BusinessType;
}

export const CartPanel: React.FC<CartPanelProps> = ({ onCheckout, businessType }) => {
  const { items, addItem, removeItem, deleteItem, clearCart, getTotalAmount, getTotalCount } =
    useCartStore();
  const [showConfirmClear, setShowConfirmClear] = useState(false);
  const industry = getIndustryConfig(businessType);

  const total = getTotalAmount();
  const totalCount = getTotalCount();
  const isEmpty = items.length === 0;

  return (
    <aside className="hidden lg:flex flex-col w-80 xl:w-96 bg-white border-l border-zinc-200 shrink-0 select-none h-full justify-between">
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-zinc-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShoppingBag className="w-4 h-4 text-zinc-700" />
          <h3 className="font-semibold text-zinc-900 text-sm">Đơn hiện tại</h3>
        </div>
        {totalCount > 0 && (
          <span className="bg-zinc-100 text-zinc-800 text-xs font-medium px-2 py-0.5 rounded-md tabular-nums">
            {totalCount} {industry.itemWord}
          </span>
        )}
      </div>

      {/* Cart Items List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {isEmpty ? (
          <div className="h-full flex flex-col items-center justify-center text-zinc-400 p-6 text-center">
            <ShoppingBag className="w-10 h-10 stroke-[1.2] text-zinc-300 mb-2" />
            <p className="font-medium text-sm text-zinc-600">Đơn hàng trống</p>
            <p className="text-xs text-zinc-400 mt-1">
              Chọn {industry.itemWord} ở danh sách bên trái để thêm vào đơn
            </p>
          </div>
        ) : (
          items.map(({ product, qty }) => (
            <div
              key={product.id}
              className="p-3 bg-zinc-50 border border-zinc-200 rounded-lg flex flex-col gap-2"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-medium text-zinc-900 text-sm leading-tight">
                  {product.name}
                </span>
                <button
                  type="button"
                  onClick={() => deleteItem(product.id)}
                  className="text-zinc-400 hover:text-red-600 p-1 -mr-1 -mt-1 transition-colors cursor-pointer"
                  title={`Xóa ${industry.itemWord}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center justify-between text-xs text-zinc-500 tabular-nums">
                <span>{formatVND(product.price)} / {industry.itemWord}</span>
                <span className="font-semibold text-zinc-900 text-sm">
                  {formatVND(product.price * qty)}
                </span>
              </div>

              <div className="flex items-center justify-end pt-1 border-t border-zinc-200/70">
                <div className="flex items-center bg-white rounded-md border border-zinc-200 p-0.5">
                  <button
                    type="button"
                    onClick={() => removeItem(product.id)}
                    className="w-7 h-7 flex items-center justify-center rounded hover:bg-zinc-100 text-zinc-700 transition-colors cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-semibold text-zinc-900 text-sm px-2.5 min-w-[28px] text-center tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => addItem(product)}
                    className="w-7 h-7 flex items-center justify-center rounded bg-zinc-900 hover:bg-zinc-800 text-white transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Confirmation Dialog for Clearing Cart */}
      {showConfirmClear && (
        <div className="p-3 mx-3 mb-2 bg-red-50 border border-red-200 rounded-lg flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-red-700 text-xs font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Xóa toàn bộ đơn hàng?</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setShowConfirmClear(false)}
              className="px-2.5 py-1 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded-md hover:bg-zinc-100 cursor-pointer"
            >
              Hủy
            </button>
            <button
              onClick={() => {
                clearCart();
                setShowConfirmClear(false);
              }}
              className="px-2.5 py-1 text-xs font-medium text-white bg-red-600 rounded-md hover:bg-red-700 cursor-pointer"
            >
              Xóa hết
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="p-4 border-t border-zinc-200 bg-white space-y-3">
        <div className="flex items-baseline justify-between">
          <span className="text-zinc-500 font-medium text-sm">Tổng cộng</span>
          <span className="text-xl font-bold text-zinc-900 tabular-nums">
            {formatVND(total)}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={isEmpty}
            onClick={() => setShowConfirmClear(true)}
            className="col-span-1 py-2.5 px-3 rounded-lg border border-zinc-300 font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-sm cursor-pointer"
          >
            Xóa hết
          </button>
          <button
            type="button"
            disabled={isEmpty}
            onClick={onCheckout}
            className="col-span-2 py-2.5 px-4 rounded-lg bg-zinc-900 hover:bg-zinc-800 active:bg-zinc-950 text-white font-semibold text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Thanh toán
          </button>
        </div>
      </div>
    </aside>
  );
};

