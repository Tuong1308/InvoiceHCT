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
  Coffee,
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

  const [shopSettings, setShopSettings] = useState<ShopSettings>({
    id: 1,
    business_type: 'beverage',
    shop_name: 'TIỆM NƯỚC & BÁNH HCT',
    address: '123 Đường Số 8, P. Linh Trung, TP. Thủ Đức',
    phone: '0909 123 456',
    bank_bin: '970436',
    bank_name: 'Vietcombank',
    account_no: '0123456789',
    account_name: 'NGUYEN VAN A',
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

  // Check Auth State on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        let loggedIn = false;
        if (isSupabaseConfigured && supabase) {
          const { data } = await supabase.auth.getSession();
          loggedIn = Boolean(data.session);
        } else {
          const session = localStorage.getItem('pos_auth_session');
          loggedIn = Boolean(session);
        }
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
    setIsAuthenticated(false);
    setNeedsOnboarding(false);
    setIsDrawerOpen(false);
  };

  if (isCheckingAuth) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-[#F6F6F4]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 bg-zinc-900 rounded-lg flex items-center justify-center text-white">
            <Coffee className="w-5 h-5" />
          </div>
          <span className="text-xs font-medium text-zinc-500">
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
        onComplete={(newSettings) => {
          setShopSettings(newSettings);
          setNeedsOnboarding(false);
        }}
        onLogout={handleLogout}
      />
    );
  }

  const industry = getIndustryConfig(shopSettings.business_type);
  const BrandIcon = shopSettings.business_type === 'fashion' ? Shirt : Coffee;
  const MenuAdminIcon = shopSettings.business_type === 'fashion' ? Shirt : UtensilsCrossed;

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
    <div className="flex h-screen w-screen bg-[#F6F6F4] overflow-hidden font-sans">
      {/* Drawer Overlay Backdrop */}
      {isDrawerOpen && (
        <div
          className="fixed inset-0 bg-zinc-950/40 z-40 transition-opacity"
          onClick={() => setIsDrawerOpen(false)}
        />
      )}

      {/* Navigation Drawer */}
      <aside
        className={`fixed top-0 bottom-0 left-0 w-72 bg-white border-r border-zinc-200 z-50 flex flex-col justify-between shadow-lg transition-transform duration-200 select-none ${
          isDrawerOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Drawer Header */}
        <div>
          <div className="px-4 py-3.5 border-b border-zinc-200 flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-zinc-900 flex items-center justify-center text-white shrink-0">
                <BrandIcon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="font-semibold text-sm text-zinc-900 truncate">{shopSettings.shop_name}</h2>
                <span className="text-xs text-zinc-500 block truncate">{industry.brandSubtitle}</span>
              </div>
            </div>
            <button
              onClick={() => setIsDrawerOpen(false)}
              className="p-1.5 rounded-md hover:bg-zinc-100 text-zinc-500 hover:text-zinc-900 transition-colors cursor-pointer"
              aria-label="Đóng menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Nav List */}
          <nav className="p-2.5 space-y-0.5">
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
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium text-sm transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-zinc-900 text-white'
                      : 'text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900'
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
        <div className="p-3 border-t border-zinc-200">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg font-medium text-sm text-red-600 hover:bg-red-50 border border-zinc-200 hover:border-red-200 transition-colors cursor-pointer"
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
            onOpenDrawer={() => setIsDrawerOpen(true)}
          />
        )}

        {activeScreen === 'today_revenue' && (
          <div className="flex-1 flex flex-col h-full">
            <header className="h-14 bg-white border-b border-zinc-200 px-4 flex items-center gap-3 shrink-0">
              <button
                onClick={() => setIsDrawerOpen(true)}
                className="w-9 h-9 flex items-center justify-center rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-700 transition-colors cursor-pointer"
                aria-label="Mở menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <h2 className="font-semibold text-zinc-900 text-base">Doanh thu hôm nay</h2>
            </header>
            <TodayDashboard settings={shopSettings} />
          </div>
        )}

        {activeScreen === 'cash' && (
          <div className="flex-1 flex flex-col h-full">
            <header className="h-14 bg-white border-b border-zinc-200 px-4 flex items-center gap-3 shrink-0">
              <button
                onClick={() => setIsDrawerOpen(true)}
                className="w-9 h-9 flex items-center justify-center rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-700 transition-colors cursor-pointer"
                aria-label="Mở menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <h2 className="font-semibold text-zinc-900 text-base">Thu chi tiền mặt</h2>
            </header>
            <CashManagement />
          </div>
        )}

        {activeScreen === 'bill_history' && (
          <div className="flex-1 flex flex-col h-full">
            <header className="h-14 bg-white border-b border-zinc-200 px-4 flex items-center gap-3 shrink-0">
              <button
                onClick={() => setIsDrawerOpen(true)}
                className="w-9 h-9 flex items-center justify-center rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-700 transition-colors cursor-pointer"
                aria-label="Mở menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <h2 className="font-semibold text-zinc-900 text-base">Lịch sử hóa đơn</h2>
            </header>
            <BillHistory settings={shopSettings} />
          </div>
        )}

        {activeScreen === 'day_summary' && (
          <div className="flex-1 flex flex-col h-full">
            <header className="h-14 bg-white border-b border-zinc-200 px-4 flex items-center gap-3 shrink-0 print:hidden">
              <button
                onClick={() => setIsDrawerOpen(true)}
                className="w-9 h-9 flex items-center justify-center rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-700 transition-colors cursor-pointer"
                aria-label="Mở menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <h2 className="font-semibold text-zinc-900 text-base">Tổng kết ngày</h2>
            </header>
            <DaySummary settings={shopSettings} />
          </div>
        )}

        {activeScreen === 'menu_admin' && (
          <div className="flex-1 flex flex-col h-full">
            <header className="h-14 bg-white border-b border-zinc-200 px-4 flex items-center gap-3 shrink-0">
              <button
                onClick={() => setIsDrawerOpen(true)}
                className="w-9 h-9 flex items-center justify-center rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-700 transition-colors cursor-pointer"
                aria-label="Mở menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <h2 className="font-semibold text-zinc-900 text-base">{industry.menuTitle}</h2>
            </header>
            <MenuAdmin businessType={shopSettings.business_type} />
          </div>
        )}

        {activeScreen === 'settings' && (
          <div className="flex-1 flex flex-col h-full">
            <header className="h-14 bg-white border-b border-zinc-200 px-4 flex items-center gap-3 shrink-0">
              <button
                onClick={() => setIsDrawerOpen(true)}
                className="w-9 h-9 flex items-center justify-center rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-700 transition-colors cursor-pointer"
                aria-label="Mở menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <h2 className="font-semibold text-zinc-900 text-base">Cài đặt thông tin tiệm</h2>
            </header>
            <ShopSettingsPage onSettingsSaved={setShopSettings} />
          </div>
        )}
      </main>
    </div>
  );
};

