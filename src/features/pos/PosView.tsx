import React, { useState, useEffect, useMemo } from 'react';
import { Category, Product, ShopSettings, BillWithItems } from '../../types/database';
import { api } from '../../lib/api';
import { matchesVietnameseSearch } from '../../lib/search';
import { getIndustryConfig } from '../../lib/industry';
import { resolveShopTheme, getShopLogo } from '../../lib/theme';
import { useCartStore } from '../../stores/cart';
import { CategorySidebar } from './CategorySidebar';
import { ProductGrid } from './ProductGrid';
import { CartPanel } from './CartPanel';
import { CartBar } from './CartBar';
import { CartSheet } from './CartSheet';
import { CheckoutDialog } from './CheckoutDialog';
import { BillPrint } from '../bills/BillPrint';
import { Search, Menu, X, CheckCircle2 } from 'lucide-react';

interface PosViewProps {
  shopSettings: ShopSettings;
  shopLogo?: string;
  onOpenDrawer: () => void;
}

export const PosView: React.FC<PosViewProps> = ({ shopSettings, shopLogo, onOpenDrawer }) => {
  const industry = getIndustryConfig(shopSettings.business_type);
  const resolvedLogo =
    shopLogo ||
    getShopLogo({
      businessType: shopSettings.business_type,
      theme: resolveShopTheme({ shopName: shopSettings.shop_name }),
    });
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // POS State
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isCheckoutOpen, setIsCheckoutOpen] = useState<boolean>(false);
  const [isCartSheetOpen, setIsCartSheetOpen] = useState<boolean>(false);

  // Success Notification Toast & Auto Print
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [billToPrint, setBillToPrint] = useState<BillWithItems | null>(null);

  // Fetch categories & products
  useEffect(() => {
    const loadPosData = async () => {
      try {
        setIsLoading(true);
        const [cats, prods] = await Promise.all([api.getCategories(), api.getProducts()]);
        setCategories(cats);
        setProducts(prods);
        useCartStore.getState().syncProducts(prods);
        const activeCats = cats.filter((c) => c.active);
        if (activeCats.length > 0 && (!selectedCategoryId || !activeCats.some((c) => c.id === selectedCategoryId))) {
          setSelectedCategoryId(activeCats[0].id);
        } else if (activeCats.length === 0) {
          setSelectedCategoryId(null);
        }
      } catch (err) {
        console.error('Error loading POS catalog:', err);
      } finally {
        setIsLoading(false);
      }
    };
    loadPosData();
  }, []);

  // Filter products based on search query or active category
  const isSearching = searchQuery.trim().length > 0;

  const displayedProducts = useMemo(() => {
    return products.filter((product) => {
      if (!product.active) return false;

      // When searching: search across all categories
      if (isSearching) {
        return matchesVietnameseSearch(product.name, searchQuery);
      }

      // When not searching: filter by selected category
      return selectedCategoryId ? product.category_id === selectedCategoryId : true;
    });
  }, [products, isSearching, searchQuery, selectedCategoryId]);

  // Handle successful checkout
  const handleCheckoutSuccess = (bill: BillWithItems, shouldPrint: boolean) => {
    setSuccessToast(`Đã lưu bill ${bill.code}`);
    setTimeout(() => setSuccessToast(null), 4000);

    if (shouldPrint) {
      setBillToPrint(bill);
      setTimeout(() => {
        window.print();
      }, 300);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-canvas overflow-hidden relative">
      {/* Top POS Header */}
      <header className="h-14 bg-surface border-b border-line px-3 sm:px-4 flex items-center justify-between gap-3 shrink-0 select-none z-10">
        {/* Left: Hamburger Button */}
        <button
          type="button"
          onClick={onOpenDrawer}
          className="w-11 h-11 flex items-center justify-center rounded-[6px] border border-line bg-surface hover:bg-surface-muted text-ink transition-colors duration-150 shrink-0 cursor-pointer"
          aria-label="Mở menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Center: Search Box */}
        <div className="flex-1 max-w-md relative">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder={industry.searchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full min-h-[44px] pl-9 pr-10 py-2 bg-surface-muted border border-line rounded-[6px] text-sm font-normal focus:outline-none focus:bg-surface focus:border-brand transition-colors duration-150 text-ink placeholder:text-ink-muted"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-ink-muted hover:text-ink cursor-pointer"
              aria-label="Xóa tìm kiếm"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Right: Shop Name & Logo */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden sm:block text-right">
            <h1 className="font-semibold text-ink text-sm truncate max-w-[220px]">
              {shopSettings.shop_name}
            </h1>
            <span className="text-xs text-ink-muted">Bán tại quầy</span>
          </div>
          <img
            src={resolvedLogo}
            alt={shopSettings.shop_name}
            className="w-9 h-9 rounded-[6px] object-cover border border-line shrink-0"
          />
        </div>
      </header>

      {/* Main Body - 3 columns layout */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
        {/* Left Column: Categories */}
        <CategorySidebar
          categories={categories}
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={(id) => {
            setSelectedCategoryId(id);
            setSearchQuery(''); // Clear search when user taps category
          }}
          isSearching={isSearching}
        />

        {/* Center: Products Grid */}
        <main className="flex-1 overflow-y-auto pb-20 lg:pb-4">
          <ProductGrid
            products={displayedProducts}
            isLoading={isLoading}
            businessType={shopSettings.business_type}
            logoSrc={resolvedLogo}
          />
        </main>

        {/* Right Column: Desktop Cart Panel (>= 1024px) */}
        <CartPanel
          onCheckout={() => setIsCheckoutOpen(true)}
          businessType={shopSettings.business_type}
        />
      </div>

      {/* Mobile Sticky Bottom Bar (< 1024px) */}
      <CartBar
        onOpenSheet={() => setIsCartSheetOpen(true)}
        onCheckout={() => setIsCheckoutOpen(true)}
        businessType={shopSettings.business_type}
      />

      {/* Mobile Bottom Sheet (< 1024px) */}
      <CartSheet
        isOpen={isCartSheetOpen}
        onClose={() => setIsCartSheetOpen(false)}
        onCheckout={() => setIsCheckoutOpen(true)}
        businessType={shopSettings.business_type}
      />

      {/* Checkout Dialog Modal */}
      <CheckoutDialog
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        shopSettings={shopSettings}
        categories={categories}
        onSuccess={handleCheckoutSuccess}
      />

      {/* Success Notification Toast */}
      {successToast && (
        <div className="fixed top-4 right-4 z-50 bg-ink text-surface px-4 py-3 rounded-[10px] shadow-overlay flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
          <span className="font-medium text-sm">{successToast}</span>
        </div>
      )}

      {/* Hidden Container for Immediate Bill Print */}
      {billToPrint && (
        <div className="hidden print:block print:fixed print:inset-0 print:bg-white print:z-[9999]">
          <BillPrint bill={billToPrint} settings={shopSettings} />
        </div>
      )}
    </div>
  );
};

