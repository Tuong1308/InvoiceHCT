import React, { useState } from 'react';
import { BusinessType } from '../../types/database';
import { useCartStore } from '../../stores/cart';
import { formatVND } from '../../lib/money';
import { getIndustryConfig } from '../../lib/industry';
import { X, Trash2, Plus, Minus, AlertCircle } from 'lucide-react';

interface CartSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onCheckout: () => void;
  businessType?: BusinessType;
}

export const CartSheet: React.FC<CartSheetProps> = ({ isOpen, onClose, onCheckout, businessType }) => {
  const { items, addItem, removeItem, deleteItem, clearCart, getTotalAmount, getTotalCount } =
    useCartStore();
  const [showConfirmClear, setShowConfirmClear] = useState(false);
  const industry = getIndustryConfig(businessType);

  if (!isOpen) return null;

  const total = getTotalAmount();
  const totalCount = getTotalCount();

  return (
    <div className="lg:hidden fixed inset-0 z-40 flex flex-col justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-zinc-950/40 transition-opacity"
        onClick={onClose}
      />

      {/* Sheet panel */}
      <div className="relative bg-white rounded-t-xl shadow-xl max-h-[75vh] flex flex-col z-50 overflow-hidden">
        {/* Grab bar */}
        <div className="w-10 h-1 bg-zinc-300 rounded-full mx-auto mt-2.5 mb-1" />

        {/* Sheet Header */}
        <div className="px-4 py-3 border-b border-zinc-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-zinc-900 text-base">Đơn hiện tại</h3>
            <span className="bg-zinc-100 text-zinc-700 text-xs font-medium px-2 py-0.5 rounded-md tabular-nums">
              {totalCount} {industry.itemWord}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Items List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {items.map(({ product, qty }) => (
            <div
              key={product.id}
              className="p-3 bg-zinc-50 border border-zinc-200 rounded-lg flex items-center justify-between gap-2"
            >
              <div className="flex-1 min-w-0 pr-2">
                <h4 className="font-medium text-zinc-900 text-sm truncate">
                  {product.name}
                </h4>
                <div className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                  {formatVND(product.price)} · <span className="font-semibold text-zinc-900">{formatVND(product.price * qty)}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="flex items-center bg-white rounded-md border border-zinc-200 p-0.5">
                  <button
                    type="button"
                    onClick={() => removeItem(product.id)}
                    className="w-8 h-8 flex items-center justify-center rounded hover:bg-zinc-100 text-zinc-700 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="font-semibold text-zinc-900 text-sm px-2.5 min-w-[28px] text-center tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => addItem(product)}
                    className="w-8 h-8 flex items-center justify-center rounded bg-zinc-900 hover:bg-zinc-800 text-white cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => deleteItem(product.id)}
                  className="p-1.5 text-zinc-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}

          {/* Confirm Clear prompt */}
          {showConfirmClear && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-red-700 text-xs font-medium">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Xác nhận xóa hết đơn?</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowConfirmClear(false)}
                  className="px-2.5 py-1 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded-md cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  onClick={() => {
                    clearCart();
                    setShowConfirmClear(false);
                    onClose();
                  }}
                  className="px-2.5 py-1 text-xs font-medium text-white bg-red-600 rounded-md cursor-pointer"
                >
                  Xóa
                </button>
              </div>
            </div>
          )}
        </div>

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
              onClick={() => setShowConfirmClear(true)}
              className="col-span-1 py-2.5 px-2 rounded-lg border border-zinc-300 font-medium text-zinc-700 hover:bg-zinc-100 text-xs cursor-pointer"
            >
              Xóa hết
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onCheckout();
              }}
              className="col-span-2 py-2.5 px-4 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-semibold text-sm cursor-pointer"
            >
              Thanh toán
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

