import React, { useState } from 'react';
import { BusinessType, ShopSettings } from '../../types/database';
import { api } from '../../lib/api';
import { Coffee, Shirt, Store, MapPin, Phone, Sparkles, Loader2, LogOut } from 'lucide-react';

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
    <div className="min-h-screen bg-stone-100 flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-white rounded-3xl shadow-xl border border-stone-200 overflow-hidden">
        {/* Header */}
        <div
          className={`p-6 sm:p-8 text-white transition-colors ${
            businessType === 'fashion' ? 'bg-indigo-600' : 'bg-amber-600'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/20 backdrop-blur rounded-2xl flex items-center justify-center">
                {businessType === 'fashion' ? (
                  <Shirt className="w-6 h-6 text-white" />
                ) : (
                  <Coffee className="w-6 h-6 text-white" />
                )}
              </div>
              <div>
                <h1 className="text-xl font-black tracking-tight">Thiết lập cửa hàng mới</h1>
                <p className="text-xs text-white/80 mt-0.5">
                  Chọn mô hình kinh doanh để hệ thống tự động điều chỉnh giao diện
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
              title="Đăng xuất"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Business Type Selector */}
          <div>
            <label className="block text-xs font-bold text-stone-600 uppercase mb-2">
              1. Chọn ngành hàng kinh doanh *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleSelectType('fashion')}
                className={`p-4 rounded-2xl border-2 text-left transition-all flex items-start gap-3 cursor-pointer ${
                  businessType === 'fashion'
                    ? 'border-indigo-600 bg-indigo-50/70 shadow-sm'
                    : 'border-stone-200 hover:border-stone-300 bg-white'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    businessType === 'fashion'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-stone-100 text-stone-500'
                  }`}
                >
                  <Shirt className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-bold text-sm text-stone-900 block">
                    Quần Áo / Thời Trang
                  </span>
                  <span className="text-[11px] text-stone-500 block mt-0.5">
                    Áo thun, Sơ mi, Quần Jean, Váy đầm, Phụ kiện...
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectType('beverage')}
                className={`p-4 rounded-2xl border-2 text-left transition-all flex items-start gap-3 cursor-pointer ${
                  businessType === 'beverage'
                    ? 'border-amber-600 bg-amber-50/70 shadow-sm'
                    : 'border-stone-200 hover:border-stone-300 bg-white'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    businessType === 'beverage'
                      ? 'bg-amber-600 text-white'
                      : 'bg-stone-100 text-stone-500'
                  }`}
                >
                  <Coffee className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-bold text-sm text-stone-900 block">
                    Tiệm Nước & Bánh
                  </span>
                  <span className="text-[11px] text-stone-500 block mt-0.5">
                    Cà phê, Trà sữa, Matcha, Soda, Bánh ngọt...
                  </span>
                </div>
              </button>
            </div>
          </div>

          {/* Shop Details */}
          <div className="space-y-3">
            <label className="block text-xs font-bold text-stone-600 uppercase">
              2. Thông tin cửa hàng (In trên bill)
            </label>

            <div className="relative">
              <Store className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                placeholder="Tên cửa hàng *"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm font-bold text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="relative">
                <Phone className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Số điện thoại"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="relative">
                <MapPin className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Địa chỉ cửa hàng"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* Sample Data Option */}
          <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-stone-50 border border-stone-200 cursor-pointer hover:bg-stone-100/70 transition-colors">
            <input
              type="checkbox"
              checked={withSampleData}
              onChange={(e) => setWithSampleData(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded accent-indigo-600"
            />
            <div className="text-xs">
              <span className="font-bold text-stone-800 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                Tạo sẵn danh mục & {businessType === 'fashion' ? 'sản phẩm quần áo mẫu' : 'món nước mẫu'}
              </span>
              <span className="text-stone-500 block mt-0.5">
                Bạn vẫn có thể thêm, sửa, hoặc xoá tuỳ ý sau khi vào hệ thống.
              </span>
            </div>
          </label>

          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className={`w-full py-3.5 text-white font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-50 cursor-pointer ${
              businessType === 'fashion'
                ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200'
                : 'bg-amber-600 hover:bg-amber-700 shadow-amber-200'
            }`}
          >
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Hoàn tất & Vào bán hàng</span>
          </button>
        </form>
      </div>
    </div>
  );
};
