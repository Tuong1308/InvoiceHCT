import React from 'react';
import { Product } from '../../types/database';
import { formatVND } from '../../lib/money';
import { Plus, Minus } from 'lucide-react';

interface ProductCardProps {
  product: Product;
  qtyInCart: number;
  onAdd: (product: Product) => void;
  onRemove: (productId: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  qtyInCart,
  onAdd,
  onRemove,
}) => {
  const isInCart = qtyInCart > 0;

  const handleCardClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onAdd(product);
  };

  const handleMinus = (e: React.MouseEvent) => {
    e.stopPropagation();
    onRemove(product.id);
  };

  const handlePlus = (e: React.MouseEvent) => {
    e.stopPropagation();
    onAdd(product);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleCardClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onAdd(product);
        }
      }}
      className={`group relative flex flex-col justify-between p-3.5 rounded-[6px] border transition-colors duration-150 cursor-pointer select-none min-h-[116px] ${
        isInCart
          ? 'border-brand bg-brand-soft'
          : 'border-line bg-surface hover:border-line-strong'
      }`}
    >
      <div>
        {product.image_url && (
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            className="w-full h-24 sm:h-28 object-cover rounded-[6px] mb-2.5 border border-line bg-surface-muted"
          />
        )}
        <h4 className="font-medium text-ink text-sm sm:text-base leading-snug line-clamp-2">
          {product.name}
        </h4>
        <p className="mt-1 text-brand font-semibold text-sm sm:text-base tabular-nums">
          {formatVND(product.price)}
        </p>
      </div>

      {isInCart ? (
        <div
          className="mt-3 flex items-center justify-between gap-2 bg-surface rounded-[6px] p-1 border border-line"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={handleMinus}
            className="w-11 h-11 flex items-center justify-center rounded-[6px] bg-surface-muted hover:bg-line text-ink transition-colors duration-150 cursor-pointer shrink-0"
            aria-label="Giảm"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="font-semibold text-ink text-base px-1 tabular-nums">
            {qtyInCart}
          </span>
          <button
            type="button"
            onClick={handlePlus}
            className="w-11 h-11 flex items-center justify-center rounded-[6px] bg-brand hover:bg-brand-hover text-brand-ink transition-colors duration-150 cursor-pointer shrink-0"
            aria-label="Tăng"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="mt-3 flex items-center justify-end">
          <div className="w-11 h-11 rounded-[6px] bg-surface-muted group-hover:bg-brand group-hover:text-brand-ink flex items-center justify-center text-ink-muted transition-colors duration-150">
            <Plus className="w-4 h-4" />
          </div>
        </div>
      )}
    </div>
  );
};

