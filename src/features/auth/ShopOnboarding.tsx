import React, { useState } from 'react';
import { BusinessType, ShopSettings } from '../../types/database';
import { api } from '../../lib/api';
import { resolveShopTheme, getShopLogo } from '../../lib/theme';
import { Coffee, Shirt, Loader2, LogOut } from 'lucide-react';

interface ShopOnboardingProps {
  userEmail?: string | null;
  userTheme?: string | null;
  onComplete: (settings: ShopSettings) => void;
  onLogout: () => void;
}

export const ShopOnboarding: React.FC<ShopOnboardingProps> = ({
  userEmail,
  userTheme,
  onComplete,
  onLogout,
}) => {
  const isButtermanDefault = resolveShopTheme({ userTheme, userEmail }) === 'butterman';
  const [businessType, setBusinessType] = useState<BusinessType>(
    isButtermanDefault ? 'beverage' : 'fashion'
  );
  const [shopName, setShopName] = useState<string>(
    isButtermanDefault ? 'BƠ by butterman' : 'HCT FASHION STORE'
  );
  const [phone, setPhone] = useState<string>('0909 123 456');
  const [address, setAddress] = useState<string>('TP. Hồ Chí Minh');
  const [withSampleData, setWithSampleData] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSelectType = (type: BusinessType) => {
    setBusinessType(type);
    if (type === 'fashion' && (shopName === 'TIỆM NƯỚC & BÁNH' || !shopName.trim())) {
      setShopName('HCT FASHION STORE');
    } else if (type === 'beverage' && (shopName === 'HCT FASHION STORE' || !shopName.trim())) {
      setShopName('TIỆM NƯỚC & BÁNH');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim()) {
      setErrorMsg('Vui lòng nhập tên cửa hàng');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMsg(null);
      const settings = await api.initializeNewShop({
        businessType,
        shopName,
        address,
        phone,
        withSampleData,
      });
      onComplete(settings);
    } catch (err: any) {
      setErrorMsg(err.message || 'Không thể khởi tạo cửa hàng. Vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const shopTheme = resolveShopTheme({ userTheme, userEmail, shopName });
  const shopLogo = getShopLogo({ businessType, theme: shopTheme });

  return (
    <div
      data-industry={businessType}
      data-theme={shopTheme}
      className="min-h-screen bg-canvas flex items-center justify-center p-4"
    >
      <div className="w-full max-w-xl bg-surface rounded-[6px] border border-line overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-line flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src={shopLogo}
              alt="Shop Logo"
              className="w-10 h-10 rounded-[6px] object-cover border border-line shrink-0"
            />
            <div>
              <h1 className="text-base font-semibold text-ink">Thiết lập cửa hàng mới</h1>
              <p className="text-xs text-ink-muted mt-0.5">
                Chọn mô hình kinh doanh để cấu hình danh mục mặc định
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="min-h-[44px] px-3 py-2 rounded-[6px] border border-line hover:bg-surface-muted text-ink-muted text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors duration-150"
            title="Đăng xuất"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Đăng xuất</span>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Business Type Selector */}
          <div>
            <label className="block text-xs font-medium text-ink mb-2">
              Ngành hàng kinh doanh *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleSelectType('fashion')}
                className={`min-h-[64px] p-3.5 rounded-[6px] border text-left transition-colors duration-150 flex items-start gap-3 cursor-pointer ${
                  businessType === 'fashion'
                    ? 'border-brand bg-brand-soft'
                    : 'border-line hover:border-line-strong bg-surface'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-[6px] flex items-center justify-center shrink-0 ${
                    businessType === 'fashion'
                      ? 'bg-brand text-brand-ink'
                      : 'bg-surface-muted text-ink-muted'
                  }`}
                >
                  <Shirt className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-semibold text-sm text-ink block">
                    Quần Áo / Thời Trang
                  </span>
                  <span className="text-xs text-ink-muted block mt-0.5">
                    Áo thun, Sơ mi, Quần Jean, Váy đầm...
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectType('beverage')}
                className={`min-h-[64px] p-3.5 rounded-[6px] border text-left transition-colors duration-150 flex items-start gap-3 cursor-pointer ${
                  businessType === 'beverage'
                    ? 'border-brand bg-brand-soft'
                    : 'border-line hover:border-line-strong bg-surface'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-[6px] flex items-center justify-center shrink-0 ${
                    businessType === 'beverage'
                      ? 'bg-brand text-brand-ink'
                      : 'bg-surface-muted text-ink-muted'
                  }`}
                >
                  <Coffee className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-semibold text-sm text-ink block">
                    Tiệm Nước & Bánh
                  </span>
                  <span className="text-xs text-ink-muted block mt-0.5">
                    Cà phê, Trà sữa, Matcha, Bánh ngọt...
                  </span>
                </div>
              </button>
            </div>
          </div>

          {/* Shop Details */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Tên cửa hàng (In trên hóa đơn) *
              </label>
              <input
                type="text"
                required
                placeholder="Tên cửa hàng *"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-surface border border-line-strong rounded-[6px] text-sm font-medium text-ink focus:outline-none focus:border-brand"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
                  Số điện thoại
                </label>
                <input
                  type="text"
                  placeholder="Số điện thoại"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 bg-surface border border-line-strong rounded-[6px] text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
                  Địa chỉ cửa hàng
                </label>
                <input
                  type="text"
                  placeholder="Địa chỉ cửa hàng"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 bg-surface border border-line-strong rounded-[6px] text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>
            </div>
          </div>

          {/* Sample Data Option */}
          <label className="flex items-start gap-3 p-3.5 rounded-[6px] bg-surface-muted border border-line cursor-pointer hover:bg-line/50 transition-colors duration-150">
            <input
              type="checkbox"
              checked={withSampleData}
              onChange={(e) => setWithSampleData(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded accent-brand"
            />
            <div className="text-xs">
              <span className="font-medium text-ink block">
                Tạo sẵn danh mục & {businessType === 'fashion' ? 'sản phẩm quần áo mẫu' : 'món nước mẫu'}
              </span>
              <span className="text-ink-muted block mt-0.5">
                Bạn vẫn có thể thêm, sửa hoặc xóa tùy ý sau khi vào hệ thống.
              </span>
            </div>
          </label>

          {errorMsg && (
            <div className="p-3 bg-danger-soft border border-danger/30 rounded-[6px] text-danger text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full min-h-[48px] py-2.5 bg-brand hover:bg-brand-hover text-brand-ink font-semibold rounded-[6px] transition-colors duration-150 flex items-center justify-center gap-2 text-sm disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Hoàn tất & Vào bán hàng</span>
          </button>
        </form>
      </div>
    </div>
  );
};
