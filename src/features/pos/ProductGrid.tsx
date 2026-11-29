import React from 'react';
import { Product, BusinessType } from '../../types/database';
import { ProductCard } from './ProductCard';
import { useCartStore } from '../../stores/cart';
import { getIndustryConfig } from '../../lib/industry';
import { Coffee, Shirt } from 'lucide-react';

interface ProductGridProps {
  products: Product[];
  isLoading?: boolean;
  businessType?: BusinessType;
}

export const ProductGrid: React.FC<ProductGridProps> = ({ products, isLoading, businessType }) => {
  const { addItem, removeItem, getItemQty } = useCartStore();
  const industry = getIndustryConfig(businessType);
  const EmptyIcon = businessType === 'fashion' ? Shirt : Coffee;

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 xl:grid-cols-4 gap-3 p-4">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="h-28 bg-zinc-200/70 animate-pulse rounded-lg" />
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-zinc-400 text-center">
        <EmptyIcon className="w-10 h-10 stroke-[1.5] text-zinc-300 mb-3" />
        <p className="font-medium text-sm text-zinc-700">{industry.emptyItemsText}</p>
        <p className="text-xs text-zinc-400 mt-1">Thử tìm kiếm với từ khóa khác hoặc đổi danh mục</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-3 p-3 sm:p-4">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          qtyInCart={getItemQty(product.id)}
          onAdd={addItem}
          onRemove={removeItem}
        />
      ))}
    </div>
  );
};

