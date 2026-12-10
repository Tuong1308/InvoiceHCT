import React, { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { api } from '../lib/api';
import { ShopSettings } from '../types/database';
import { PosView } from '../features/pos/PosView';
import { TodayDashboard } from '../features/reports/TodayDashboard';
import { ModernDashboard } from '../features/dashboard/ModernDashboard';
import { CashManagement } from '../features/cash/CashManagement';
import { BillHistory } from '../features/bills/BillHistory';
import { DaySummary } from '../features/reports/DaySummary';
import { MenuAdmin } from '../features/menu-admin/MenuAdmin';
import { ShopSettingsPage } from '../features/settings/ShopSettingsPage';
import { LoginPage } from '../features/auth/LoginPage';
import { ShopOnboarding } from '../features/auth/ShopOnboarding';
import { getIndustryConfig } from '../lib/industry';
import { resolveShopTheme, getShopLogo } from '../lib/theme';
import { useCartStore } from '../stores/cart';
import {
  ShoppingBag,
  TrendingUp,
  LayoutDashboard,
  Wallet,
  Receipt,
  FileText,
  UtensilsCrossed,
  Settings,
  LogOut,
  X,
  Menu,
  Shirt,
} from 'lucide-react';

type Screen =
  | 'dashboard'
  | 'pos'
  | 'today_revenue'
  | 'cash'
  | 'bill_history'
  | 'day_summary'
  | 'menu_admin'
  | 'settings';

export const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState<boolean>(true);
  const [needsOnboarding, setNeedsOnboarding] = useState<boolean>(false);
  const [activeScreen, setActiveScreen] = useState<Screen>('pos');
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [authMeta, setAuthMeta] = useState<{ email: string | null; theme: string | null }>({
    email: null,
    theme: null,
  });

  const [shopSettings, setShopSettings] = useState<ShopSettings>({
    id: 1,
    business_type: 'beverage',
    shop_name: 'TIỆM NƯỚC & BÁNH HCT',
    address: '123 Đường Số 8, P. Linh Trung, TP. Thủ Đức',
    phone: '0909 123 456',
    bank_bin: '970407',
    bank_name: 'Techcombank',
    account_no: '80907027747',
    account_name: 'NGUYEN MANH THUONG QUAN',
    footer_text: 'Cảm ơn và hẹn gặp lại quý khách!',
    bill_paper_size: '80mm',
  });

  const loadShopForCurrentUser = async () => {
    const existing = await api.getSettingsOrNull();
    if (!existing) {
      setNeedsOnboarding(true);
    } else {
      setShopSettings(existing);
      setNeedsOnboarding(false);
    }
  };

  const shopTheme = resolveShopTheme({
    userTheme: authMeta.theme,
    userEmail: authMeta.email,
    shopName: shopSettings.shop_name,
  });
  const shopLogo = getShopLogo({
    businessType: shopSettings.business_type,
    theme: shopTheme,
  });

  // Sync industry theme attribute, brand theme, and favicon to document root
  useEffect(() => {
    const isFashionTheme = shopSettings.business_type === 'fashion';
    document.documentElement.setAttribute('data-industry', isFashionTheme ? 'fashion' : 'beverage');
    document.documentElement.setAttribute('data-theme', shopTheme);
    const iconLink = document.querySelector("link[rel='icon']") as HTMLLinkElement | null;
    if (iconLink) {
      iconLink.href = shopLogo;
    }
    if (shopSettings.shop_name) {
      document.title = shopSettings.shop_name;
    }
  }, [shopSettings.business_type, shopSettings.shop_name, shopTheme, shopLogo]);

  const syncAuthMetaFromSession = async (): Promise<boolean> => {
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      setAuthMeta({
        email: user?.email ?? null,
        theme: (user?.user_metadata?.theme as string | undefined) ?? null,
      });
      return Boolean(data.session);
    }

    const raw = localStorage.getItem('pos_auth_session');
    if (!raw) {
      setAuthMeta({ email: null, theme: null });
      return false;
    }
    try {
      const parsed = JSON.parse(raw);
      setAuthMeta({
        email: parsed?.email ?? null,
        theme: parsed?.theme ?? null,
      });
    } catch {
      setAuthMeta({ email: null, theme: null });
    }
    return true;
  };

  // Check Auth State on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const loggedIn = await syncAuthMetaFromSession();
        setIsAuthenticated(loggedIn);
        if (loggedIn) {
          await loadShopForCurrentUser();
        }
      } catch (e) {
        console.error('Auth verification error:', e);
      } finally {
        setIsCheckingAuth(false);
      }
    };
    checkAuth();
  }, []);

  const handleLoginSuccess = async () => {
    useCartStore.getState().clearCart();
    await syncAuthMetaFromSession();
    setIsAuthenticated(true);
    setActiveScreen('pos');
    await loadShopForCurrentUser();
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    } else {
      localStorage.removeItem('pos_auth_session');
    }
    useCartStore.getState().clearCart();
    setAuthMeta({ email: null, theme: null });
    setIsAuthenticated(false);
    setNeedsOnboarding(false);
    setIsDrawerOpen(false);
  };

  if (isCheckingAuth) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-canvas">
        <div className="flex flex-col items-center gap-3">
          <img
            src="/hct-logo.jpg"
            alt="HCT Logo"
            className="w-12 h-12 rounded-[6px] object-cover border border-line"
          />
          <span className="text-xs font-medium text-ink-muted">
            Đang tải dữ liệu...
          </span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  if (needsOnboarding) {
    return (
      <ShopOnboarding
        userEmail={authMeta.email}
        userTheme={authMeta.theme}
        onComplete={(newSettings) => {
          setShopSettings(newSettings);
          setNeedsOnboarding(false);
        }}
        onLogout={handleLogout}
      />
    );
  }

  const industry = getIndustryConfig(shopSettings.business_type);
  const isFashion = shopSettings.business_type === 'fashion';
  const MenuAdminIcon = isFashion ? Shirt : UtensilsCrossed;

  // Navigation Items
  const navItems = [
    { id: 'dashboard' as Screen, label: 'Tổng quan', icon: LayoutDashboard },
    { id: 'pos' as Screen, label: 'Bán hàng', icon: ShoppingBag },
    { id: 'today_revenue' as Screen, label: 'Doanh thu hôm nay', icon: TrendingUp },
    { id: 'cash' as Screen, label: 'Thu chi tiền mặt', icon: Wallet },
    { id: 'bill_history' as Screen, label: 'Lịch sử hóa đơn', icon: Receipt },
    { id: 'day_summary' as Screen, label: 'Tổng kết ngày', icon: FileText },
    { id: 'menu_admin' as Screen, label: industry.menuNavLabel, icon: MenuAdminIcon },
    { id: 'settings' as Screen, label: 'Cài đặt', icon: Settings },
  ];

  return (
    <div
      data-industry={shopSettings.business_type === 'fashion' ? 'fashion' : 'beverage'}
      data-theme={shopTheme}
      className="flex h-screen w-screen bg-canvas text-ink overflow-hidden font-sans"
    >
      {/* Drawer Overlay Backdrop */}
      {isDrawerOpen && (
        <div
          className="fixed inset-0 bg-ink/40 z-40 transition-opacity duration-150"
          onClick={() => setIsDrawerOpen(false)}
        />
      )}

      {/* Navigation Drawer */}
      <aside
        className={`fixed top-0 bottom-0 left-0 w-72 bg-surface border-r border-line z-50 flex flex-col justify-between shadow-overlay transition-transform duration-200 select-none ${
          isDrawerOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Drawer Header */}
        <div>
          <div className="px-4 py-3.5 border-b border-line flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={shopLogo}
                alt={shopSettings.shop_name}
                className="w-9 h-9 rounded-[6px] object-cover border border-line shrink-0"
              />
              <div className="min-w-0">
                <h2 className="font-semibold text-sm text-ink truncate">{shopSettings.shop_name}</h2>
                <span className="text-xs text-ink-muted block truncate">{industry.brandSubtitle}</span>
              </div>
            </div>
            <button
              onClick={() => setIsDrawerOpen(false)}
              className="w-11 h-11 flex items-center justify-center rounded-[6px] hover:bg-surface-muted text-ink-muted hover:text-ink transition-colors duration-150 cursor-pointer shrink-0"
              aria-label="Đóng menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Nav List */}
          <nav className="p-2.5 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeScreen === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveScreen(item.id);
                    setIsDrawerOpen(false);
                  }}
                  className={`w-full min-h-[44px] flex items-center gap-3 px-3 py-2.5 rounded-[6px] font-medium text-sm transition-colors duration-150 cursor-pointer ${
                    isActive
                      ? 'bg-brand text-brand-ink'
                      : 'text-ink hover:bg-surface-muted'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Drawer Footer - Logout */}
        <div className="p-3 border-t border-line">
          <button
            onClick={handleLogout}
            className="w-full min-h-[44px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-[6px] font-medium text-sm text-danger hover:bg-danger-soft border border-line transition-colors duration-150 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      {/* Main Screen Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden">
        {activeScreen === 'dashboard' && (
          <ModernDashboard
            settings={shopSettings}
            onNavigateToPos={() => setActiveScreen('pos')}
            onNavigateToBills={() => setActiveScreen('bill_history')}
            onNavigateToCash={() => setActiveScreen('cash')}
            onNavigateToSummary={() => setActiveScreen('day_summary')}
            onOpenDrawer={() => setIsDrawerOpen(true)}
          />
        )}

        {activeScreen === 'pos' && (
          <PosView
            shopSettings={shopSettings}
            shopLogo={shopLogo}
            onOpenDrawer={() => setIsDrawerOpen(true)}
          />
        )}

        {activeScreen === 'today_revenue' && (
          <div className="flex-1 flex flex-col h-full">
            <header className="h-14 bg-surface border-b border-line px-4 flex items-center gap-3 shrink-0">
              <button
                onClick={() => setIsDrawerOpen(true)}
                className="w-11 h-11 flex items-center justify-center rounded-[6px] border border-line bg-surface hover:bg-surface-muted text-ink transition-colors duration-150 cursor-pointer"
                aria-label="Mở menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <h2 className="font-semibold text-ink text-base">Doanh thu hôm nay</h2>
            </header>
            <TodayDashboard settings={shopSettings} />
          </div>
        )}

        {activeScreen === 'cash' && (
          <div className="flex-1 flex flex-col h-full">
            <header className="h-14 bg-surface border-b border-line px-4 flex items-center gap-3 shrink-0">
              <button
                onClick={() => setIsDrawerOpen(true)}
                className="w-11 h-11 flex items-center justify-center rounded-[6px] border border-line bg-surface hover:bg-surface-muted text-ink transition-colors duration-150 cursor-pointer"
                aria-label="Mở menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <h2 className="font-semibold text-ink text-base">Thu chi tiền mặt</h2>
            </header>
            <CashManagement />
          </div>
        )}

        {activeScreen === 'bill_history' && (
          <div className="flex-1 flex flex-col h-full">
            <header className="h-14 bg-surface border-b border-line px-4 flex items-center gap-3 shrink-0">
              <button
                onClick={() => setIsDrawerOpen(true)}
                className="w-11 h-11 flex items-center justify-center rounded-[6px] border border-line bg-surface hover:bg-surface-muted text-ink transition-colors duration-150 cursor-pointer"
                aria-label="Mở menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <h2 className="font-semibold text-ink text-base">Lịch sử hóa đơn</h2>
            </header>
            <BillHistory settings={shopSettings} />
          </div>
        )}

        {activeScreen === 'day_summary' && (
          <div className="flex-1 flex flex-col h-full">
            <header className="h-14 bg-surface border-b border-line px-4 flex items-center gap-3 shrink-0 print:hidden">
              <button
                onClick={() => setIsDrawerOpen(true)}
                className="w-11 h-11 flex items-center justify-center rounded-[6px] border border-line bg-surface hover:bg-surface-muted text-ink transition-colors duration-150 cursor-pointer"
                aria-label="Mở menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <h2 className="font-semibold text-ink text-base">Tổng kết ngày</h2>
            </header>
            <DaySummary settings={shopSettings} />
          </div>
        )}

        {activeScreen === 'menu_admin' && (
          <div className="flex-1 flex flex-col h-full">
            <header className="h-14 bg-surface border-b border-line px-4 flex items-center gap-3 shrink-0">
              <button
                onClick={() => setIsDrawerOpen(true)}
                className="w-11 h-11 flex items-center justify-center rounded-[6px] border border-line bg-surface hover:bg-surface-muted text-ink transition-colors duration-150 cursor-pointer"
                aria-label="Mở menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <h2 className="font-semibold text-ink text-base">{industry.menuTitle}</h2>
            </header>
            <MenuAdmin businessType={shopSettings.business_type} />
          </div>
        )}

        {activeScreen === 'settings' && (
          <div className="flex-1 flex flex-col h-full">
            <header className="h-14 bg-surface border-b border-line px-4 flex items-center gap-3 shrink-0">
              <button
                onClick={() => setIsDrawerOpen(true)}
                className="w-11 h-11 flex items-center justify-center rounded-[6px] border border-line bg-surface hover:bg-surface-muted text-ink transition-colors duration-150 cursor-pointer"
                aria-label="Mở menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <h2 className="font-semibold text-ink text-base">Cài đặt thông tin {industry.shopWord}</h2>
            </header>
            <ShopSettingsPage onSettingsSaved={setShopSettings} />
          </div>
        )}
      </main>
    </div>
  );
};

