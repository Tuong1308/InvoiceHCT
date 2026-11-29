import React from 'react';
import { BusinessType } from '../../types/database';
import { useCartStore } from '../../stores/cart';
import { formatVND } from '../../lib/money';
import { getIndustryConfig } from '../../lib/industry';
import { ChevronUp, ShoppingBag } from 'lucide-react';

interface CartBarProps {
  onOpenSheet: () => void;
  onCheckout: () => void;
  businessType?: BusinessType;
}

export const CartBar: React.FC<CartBarProps> = ({ onOpenSheet, onCheckout, businessType }) => {
  const { getTotalCount, getTotalAmount } = useCartStore();
  const industry = getIndustryConfig(businessType);
  const totalCount = getTotalCount();
  const totalAmount = getTotalAmount();

  if (totalCount === 0) {
    return (
      <div className="lg:hidden fixed bottom-0 left-0 right-0 h-14 bg-surface border-t border-line px-4 flex items-center justify-between text-ink-muted z-20">
        <div className="flex items-center gap-2 text-sm">
          <ShoppingBag className="w-4 h-4 text-line-strong" />
          <span>{industry.emptyCartText}</span>
        </div>
        <button
          disabled
          className="min-h-[44px] px-4 py-2 rounded-[6px] bg-surface-muted text-ink-muted font-medium text-xs cursor-not-allowed"
        >
          Thanh toán
        </button>
      </div>
    );
  }

  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 h-16 bg-ink text-surface border-t border-ink px-3.5 flex items-center justify-between z-20">
      {/* Clickable summary area to trigger bottom sheet */}
      <button
        type="button"
        onClick={onOpenSheet}
        className="flex items-center gap-2.5 text-left py-2 px-1 focus:outline-none flex-1 truncate cursor-pointer min-h-[44px]"
      >
        <div className="w-10 h-10 rounded-[6px] bg-brand flex items-center justify-center text-brand-ink font-semibold text-sm tabular-nums shrink-0">
          {totalCount}
        </div>

        <div className="flex flex-col truncate">
          <div className="flex items-center gap-1 text-xs text-surface/70">
            <span>{totalCount} {industry.itemWord}</span>
            <ChevronUp className="w-3.5 h-3.5" />
          </div>
          <span className="text-lg font-bold text-surface truncate tabular-nums leading-tight">
            {formatVND(totalAmount)}
          </span>
        </div>
      </button>

      {/* Checkout Button */}
      <button
        type="button"
        onClick={onCheckout}
        className="min-h-[44px] px-5 py-2.5 rounded-[6px] bg-brand hover:bg-brand-hover text-brand-ink font-semibold text-sm transition-colors duration-150 shrink-0 ml-2 cursor-pointer"
      >
        Thanh toán
      </button>
    </div>
  );
};

