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
    <aside className="hidden lg:flex flex-col w-80 xl:w-96 bg-surface border-l border-line shrink-0 select-none h-full justify-between">
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-line flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShoppingBag className="w-4 h-4 text-ink-muted" />
          <h3 className="font-semibold text-ink text-sm">Đơn hiện tại</h3>
        </div>
        {totalCount > 0 && (
          <span className="bg-surface-muted text-ink text-xs font-medium px-2.5 py-1 rounded-[6px] tabular-nums">
            {totalCount} {industry.itemWord}
          </span>
        )}
      </div>

      {/* Cart Items List */}
      <div className="flex-1 overflow-y-auto px-4 divide-y divide-line">
        {isEmpty ? (
          <div className="h-full flex flex-col items-center justify-center text-ink-muted p-6 text-center">
            <ShoppingBag className="w-10 h-10 stroke-[1.2] text-line-strong mb-2" />
            <p className="font-medium text-sm text-ink">Đơn hàng trống</p>
            <p className="text-xs text-ink-muted mt-1">
              Chọn {industry.itemWord} ở danh sách bên trái để thêm vào đơn
            </p>
          </div>
        ) : (
          items.map(({ product, qty }) => (
            <div
              key={product.id}
              className="py-3 flex flex-col gap-2"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-medium text-ink text-sm leading-snug">
                  {product.name}
                </span>
                <button
                  type="button"
                  onClick={() => deleteItem(product.id)}
                  className="w-9 h-9 flex items-center justify-center rounded-[6px] text-ink-muted hover:text-danger hover:bg-danger-soft -mr-1.5 -mt-1 transition-colors duration-150 cursor-pointer shrink-0"
                  title={`Xóa ${industry.itemWord}`}
                  aria-label={`Xóa ${product.name}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="text-xs text-ink-muted tabular-nums">
                  <span>{formatVND(product.price)}</span>
                  <span className="block font-semibold text-ink text-sm mt-0.5">
                    {formatVND(product.price * qty)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 bg-surface-muted rounded-[6px] border border-line p-1">
                  <button
                    type="button"
                    onClick={() => removeItem(product.id)}
                    className="w-11 h-11 flex items-center justify-center rounded-[6px] bg-surface hover:bg-line text-ink transition-colors duration-150 cursor-pointer"
                    aria-label="Giảm số lượng"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="font-semibold text-ink text-sm px-2 min-w-[28px] text-center tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => addItem(product)}
                    className="w-11 h-11 flex items-center justify-center rounded-[6px] bg-brand hover:bg-brand-hover text-brand-ink transition-colors duration-150 cursor-pointer"
                    aria-label="Tăng số lượng"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Confirmation Dialog for Clearing Cart */}
      {showConfirmClear && (
        <div className="p-3 mx-4 mb-3 bg-danger-soft border border-danger/30 rounded-[6px] flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-danger text-xs font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Xóa toàn bộ đơn?</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowConfirmClear(false)}
              className="min-h-[36px] px-3 py-1.5 text-xs font-medium text-ink bg-surface border border-line rounded-[6px] hover:bg-surface-muted cursor-pointer"
            >
              Hủy
            </button>
            <button
              onClick={() => {
                clearCart();
                setShowConfirmClear(false);
              }}
              className="min-h-[36px] px-3 py-1.5 text-xs font-medium text-brand-ink bg-danger rounded-[6px] cursor-pointer"
            >
              Xóa hết
            </button>
          </div>
        </div>
      )}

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
            disabled={isEmpty}
            onClick={() => setShowConfirmClear(true)}
            className="col-span-1 min-h-[48px] py-2.5 px-3 rounded-[6px] border border-line-strong font-medium text-ink hover:bg-surface-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-150 text-sm cursor-pointer"
          >
            Xóa hết
          </button>
          <button
            type="button"
            disabled={isEmpty}
            onClick={onCheckout}
            className="col-span-2 min-h-[48px] py-2.5 px-4 rounded-[6px] bg-brand hover:bg-brand-hover text-brand-ink font-semibold text-base transition-colors duration-150 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Thanh toán
          </button>
        </div>
      </div>
    </aside>
  );
};

