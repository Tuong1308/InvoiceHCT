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
        className="fixed inset-0 bg-ink/40 transition-opacity duration-150"
        onClick={onClose}
      />

      {/* Sheet panel */}
      <div className="relative bg-surface rounded-t-[10px] shadow-overlay max-h-[78vh] flex flex-col z-50 overflow-hidden">
        {/* Grab bar */}
        <div className="w-10 h-1 bg-line-strong rounded-full mx-auto mt-2.5 mb-1" />

        {/* Sheet Header */}
        <div className="px-4 py-3 border-b border-line flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-ink text-base">Đơn hiện tại</h3>
            <span className="bg-surface-muted text-ink text-xs font-medium px-2 py-0.5 rounded-[6px] tabular-nums">
              {totalCount} {industry.itemWord}
            </span>
          </div>
          <button
            onClick={onClose}
            className="w-11 h-11 flex items-center justify-center rounded-[6px] hover:bg-surface-muted text-ink-muted cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Items List */}
        <div className="flex-1 overflow-y-auto px-4 divide-y divide-line">
          {items.map(({ product, qty }) => (
            <div
              key={product.id}
              className="py-3 flex items-center justify-between gap-2"
            >
              <div className="flex-1 min-w-0 pr-2">
                <h4 className="font-medium text-ink text-sm truncate">
                  {product.name}
                </h4>
                <div className="text-xs text-ink-muted mt-0.5 tabular-nums">
                  {formatVND(product.price)} · <span className="font-semibold text-ink">{formatVND(product.price * qty)}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="flex items-center gap-1 bg-surface-muted rounded-[6px] border border-line p-0.5">
                  <button
                    type="button"
                    onClick={() => removeItem(product.id)}
                    className="w-11 h-11 flex items-center justify-center rounded-[6px] bg-surface hover:bg-line text-ink cursor-pointer"
                    aria-label="Giảm"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="font-semibold text-ink text-sm px-2 min-w-[28px] text-center tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => addItem(product)}
                    className="w-11 h-11 flex items-center justify-center rounded-[6px] bg-brand hover:bg-brand-hover text-brand-ink cursor-pointer"
                    aria-label="Tăng"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => deleteItem(product.id)}
                  className="w-11 h-11 flex items-center justify-center rounded-[6px] text-ink-muted hover:text-danger hover:bg-danger-soft cursor-pointer"
                  aria-label="Xóa món"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}

          {/* Confirm Clear prompt */}
          {showConfirmClear && (
            <div className="p-3 my-2 bg-danger-soft border border-danger/30 rounded-[6px] flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-danger text-xs font-medium">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Xác nhận xóa hết đơn?</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowConfirmClear(false)}
                  className="min-h-[36px] px-3 py-1.5 text-xs font-medium text-ink bg-surface border border-line rounded-[6px] cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  onClick={() => {
                    clearCart();
                    setShowConfirmClear(false);
                    onClose();
                  }}
                  className="min-h-[36px] px-3 py-1.5 text-xs font-medium text-brand-ink bg-danger rounded-[6px] cursor-pointer"
                >
                  Xóa
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-line bg-surface space-y-3">
          <div className="flex items-baseline justify-between">
            <span className="text-ink-muted font-medium text-sm">Tổng cộng</span>
            <span className="text-2xl font-bold text-brand tabular-nums">
              {formatVND(total)}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setShowConfirmClear(true)}
              className="col-span-1 min-h-[48px] py-2.5 px-2 rounded-[6px] border border-line-strong font-medium text-ink hover:bg-surface-muted text-sm cursor-pointer"
            >
              Xóa hết
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onCheckout();
              }}
              className="col-span-2 min-h-[48px] py-2.5 px-4 rounded-[6px] bg-brand hover:bg-brand-hover text-brand-ink font-semibold text-base cursor-pointer"
            >
              Thanh toán
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

