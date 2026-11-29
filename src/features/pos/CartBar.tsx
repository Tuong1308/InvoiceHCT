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
      <div className="lg:hidden fixed bottom-0 left-0 right-0 h-14 bg-white border-t border-zinc-200 px-4 flex items-center justify-between text-zinc-400 z-20">
        <div className="flex items-center gap-2 text-sm">
          <ShoppingBag className="w-4 h-4 text-zinc-300" />
          <span>{industry.emptyCartText}</span>
        </div>
        <button
          disabled
          className="px-4 py-2 rounded-lg bg-zinc-100 text-zinc-400 font-medium text-xs cursor-not-allowed"
        >
          Thanh toán
        </button>
      </div>
    );
  }

  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 h-16 bg-zinc-900 text-white border-t border-zinc-800 px-3.5 flex items-center justify-between z-20">
      {/* Clickable summary area to trigger bottom sheet */}
      <button
        type="button"
        onClick={onOpenSheet}
        className="flex items-center gap-2.5 text-left py-2 px-1 focus:outline-none flex-1 truncate cursor-pointer"
      >
        <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center text-white font-semibold text-sm tabular-nums shrink-0">
          {totalCount}
        </div>

        <div className="flex flex-col truncate">
          <div className="flex items-center gap-1 text-xs text-zinc-400">
            <span>{totalCount} {industry.itemWord}</span>
            <ChevronUp className="w-3.5 h-3.5 text-zinc-400" />
          </div>
          <span className="text-base font-semibold text-white truncate tabular-nums">
            {formatVND(totalAmount)}
          </span>
        </div>
      </button>

      {/* Checkout Button */}
      <button
        type="button"
        onClick={onCheckout}
        className="px-4 py-2 rounded-lg bg-white hover:bg-zinc-100 text-zinc-900 font-semibold text-sm transition-colors shrink-0 ml-2 cursor-pointer"
      >
        Thanh toán
      </button>
    </div>
  );
};

