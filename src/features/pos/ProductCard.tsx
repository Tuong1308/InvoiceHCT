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
      onClick={handleCardClick}
      className={`group relative flex flex-col justify-between p-3.5 rounded-lg border transition-colors cursor-pointer select-none min-h-[104px] sm:min-h-[116px] ${
        isInCart
          ? 'border-zinc-900 bg-white ring-1 ring-zinc-900'
          : 'border-zinc-200 bg-white hover:border-zinc-400'
      }`}
    >
      <div>
        <h4 className="font-medium text-zinc-900 text-sm sm:text-[15px] leading-snug line-clamp-2">
          {product.name}
        </h4>
        <p className="mt-1 text-zinc-700 font-semibold text-sm tabular-nums">
          {formatVND(product.price)}
        </p>
      </div>

      {isInCart ? (
        <div
          className="mt-2.5 flex items-center justify-between bg-zinc-50 rounded-md p-1 border border-zinc-200"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={handleMinus}
            className="w-7 h-7 flex items-center justify-center rounded bg-white border border-zinc-200 hover:bg-zinc-100 text-zinc-700 transition-colors cursor-pointer"
            aria-label="Giảm"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="font-semibold text-zinc-900 text-sm px-2 tabular-nums">
            {qtyInCart}
          </span>
          <button
            type="button"
            onClick={handlePlus}
            className="w-7 h-7 flex items-center justify-center rounded bg-zinc-900 hover:bg-zinc-800 text-white transition-colors cursor-pointer"
            aria-label="Tăng"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="mt-2.5 flex items-center justify-end">
          <div className="w-7 h-7 rounded-md bg-zinc-100 group-hover:bg-zinc-900 group-hover:text-white flex items-center justify-center text-zinc-500 transition-colors">
            <Plus className="w-4 h-4" />
          </div>
        </div>
      )}
    </div>
  );
};

