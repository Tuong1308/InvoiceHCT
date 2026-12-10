import React from 'react';
import { Product, BusinessType } from '../../types/database';
import { ProductCard } from './ProductCard';
import { useCartStore } from '../../stores/cart';
import { getIndustryConfig } from '../../lib/industry';
import { getShopLogo } from '../../lib/theme';

interface ProductGridProps {
  products: Product[];
  isLoading?: boolean;
  businessType?: BusinessType;
  logoSrc?: string;
}

export const ProductGrid: React.FC<ProductGridProps> = ({ products, isLoading, businessType, logoSrc }) => {
  const { addItem, removeItem, getItemQty } = useCartStore();
  const industry = getIndustryConfig(businessType);
  const resolvedLogo = logoSrc || getShopLogo({ businessType, theme: 'default' });

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 xl:grid-cols-4 gap-3 p-4">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="h-28 bg-surface-muted rounded-[6px]" />
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-ink-muted text-center">
        <img
          src={resolvedLogo}
          alt={industry.defaultShopName}
          className="w-12 h-12 rounded-[6px] object-cover border border-line mb-3 opacity-85"
        />
        <p className="font-medium text-sm text-ink">{industry.emptyItemsText}</p>
        <p className="text-xs text-ink-muted mt-1">Thử tìm kiếm với từ khóa khác hoặc đổi danh mục</p>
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

