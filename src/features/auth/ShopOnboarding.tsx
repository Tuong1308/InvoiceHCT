import React, { useState } from 'react';
import { BusinessType, ShopSettings } from '../../types/database';
import { api } from '../../lib/api';
import { Coffee, Shirt, Store, MapPin, Phone, Loader2, LogOut } from 'lucide-react';

interface ShopOnboardingProps {
  onComplete: (settings: ShopSettings) => void;
  onLogout: () => void;
}

export const ShopOnboarding: React.FC<ShopOnboardingProps> = ({ onComplete, onLogout }) => {
  const [businessType, setBusinessType] = useState<BusinessType>('fashion');
  const [shopName, setShopName] = useState<string>('HCT FASHION STORE');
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

  return (
    <div className="min-h-screen bg-[#F6F6F4] flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-white rounded-xl shadow-sm border border-zinc-200 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-zinc-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-zinc-900 rounded-lg flex items-center justify-center text-white shrink-0">
              {businessType === 'fashion' ? (
                <Shirt className="w-4 h-4" />
              ) : (
                <Coffee className="w-4 h-4" />
              )}
            </div>
            <div>
              <h1 className="text-base font-semibold text-zinc-900">Thiết lập cửa hàng mới</h1>
              <p className="text-xs text-zinc-500 mt-0.5">
                Chọn mô hình kinh doanh để cấu hình danh mục mặc định
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="p-2 rounded-lg border border-zinc-200 hover:bg-zinc-100 text-zinc-600 text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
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
            <label className="block text-xs font-medium text-zinc-700 mb-2">
              Ngành hàng kinh doanh *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleSelectType('fashion')}
                className={`p-3.5 rounded-lg border text-left transition-colors flex items-start gap-3 cursor-pointer ${
                  businessType === 'fashion'
                    ? 'border-zinc-900 bg-zinc-50 ring-1 ring-zinc-900'
                    : 'border-zinc-200 hover:border-zinc-300 bg-white'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-md flex items-center justify-center shrink-0 ${
                    businessType === 'fashion'
                      ? 'bg-zinc-900 text-white'
                      : 'bg-zinc-100 text-zinc-500'
                  }`}
                >
                  <Shirt className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-semibold text-sm text-zinc-900 block">
                    Quần Áo / Thời Trang
                  </span>
                  <span className="text-xs text-zinc-500 block mt-0.5">
                    Áo thun, Sơ mi, Quần Jean, Váy đầm...
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectType('beverage')}
                className={`p-3.5 rounded-lg border text-left transition-colors flex items-start gap-3 cursor-pointer ${
                  businessType === 'beverage'
                    ? 'border-zinc-900 bg-zinc-50 ring-1 ring-zinc-900'
                    : 'border-zinc-200 hover:border-zinc-300 bg-white'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-md flex items-center justify-center shrink-0 ${
                    businessType === 'beverage'
                      ? 'bg-zinc-900 text-white'
                      : 'bg-zinc-100 text-zinc-500'
                  }`}
                >
                  <Coffee className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-semibold text-sm text-zinc-900 block">
                    Tiệm Nước & Bánh
                  </span>
                  <span className="text-xs text-zinc-500 block mt-0.5">
                    Cà phê, Trà sữa, Matcha, Bánh ngọt...
                  </span>
                </div>
              </button>
            </div>
          </div>

          {/* Shop Details */}
          <div className="space-y-3">
            <label className="block text-xs font-medium text-zinc-700">
              Thông tin cửa hàng (In trên hóa đơn)
            </label>

            <div className="relative">
              <Store className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                placeholder="Tên cửa hàng *"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-white border border-zinc-300 rounded-lg text-sm font-medium text-zinc-900 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="relative">
                <Phone className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Số điện thoại"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-white border border-zinc-300 rounded-lg text-sm text-zinc-900 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900"
                />
              </div>

              <div className="relative">
                <MapPin className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Địa chỉ cửa hàng"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-white border border-zinc-300 rounded-lg text-sm text-zinc-900 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900"
                />
              </div>
            </div>
          </div>

          {/* Sample Data Option */}
          <label className="flex items-start gap-3 p-3.5 rounded-lg bg-zinc-50 border border-zinc-200 cursor-pointer hover:bg-zinc-100/70 transition-colors">
            <input
              type="checkbox"
              checked={withSampleData}
              onChange={(e) => setWithSampleData(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded accent-zinc-900"
            />
            <div className="text-xs">
              <span className="font-medium text-zinc-900 block">
                Tạo sẵn danh mục & {businessType === 'fashion' ? 'sản phẩm quần áo mẫu' : 'món nước mẫu'}
              </span>
              <span className="text-zinc-500 block mt-0.5">
                Bạn vẫn có thể thêm, sửa hoặc xóa tùy ý sau khi vào hệ thống.
              </span>
            </div>
          </label>

          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 bg-zinc-900 hover:bg-zinc-800 active:bg-zinc-950 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2 text-sm disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Hoàn tất & Vào bán hàng</span>
          </button>
        </form>
      </div>
    </div>
  );
};
