import React, { useState, useEffect } from 'react';
import { ShopSettings } from '../../types/database';
import { api } from '../../lib/api';
import { VIETNAM_BANKS, findBankByBin } from '../../lib/banks';
import { isSupabaseConfigured } from '../../lib/supabase';
import { removeVietnameseTones } from '../../lib/search';
import {
  Settings,
  Store,
  CreditCard,
  Printer,
  Save,
  CheckCircle2,
  Database,
  Coffee,
  Shirt,
} from 'lucide-react';
import { getIndustryConfig } from '../../lib/industry';

interface ShopSettingsPageProps {
  onSettingsSaved?: (newSettings: ShopSettings) => void;
}

export const ShopSettingsPage: React.FC<ShopSettingsPageProps> = ({ onSettingsSaved }) => {
  const [settings, setSettings] = useState<ShopSettings>({
    id: 1,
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

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    api.getSettings().then((res) => {
      setSettings(res);
      setIsLoading(false);
    });
  }, []);

  const handleBankChange = (bin: string) => {
    const bank = findBankByBin(bin);
    setSettings((prev) => ({
      ...prev,
      bank_bin: bin,
      bank_name: bank ? bank.shortName : prev.bank_name,
    }));
  };

  const handleAccountNameChange = (val: string) => {
    // Uppercase unaccented
    const clean = removeVietnameseTones(val).toUpperCase();
    setSettings((prev) => ({ ...prev, account_name: clean }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      const updated = await api.updateSettings(settings);
      setSettings(updated);
      setSuccessMsg('Đã lưu cấu hình tiệm thành công!');
      if (onSettingsSaved) onSettingsSaved(updated);
      setTimeout(() => setSuccessMsg(null), 3500);
    } catch (err) {
      alert('Lỗi lưu cài đặt');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <div className="p-8 text-center text-zinc-400 text-sm">Đang tải cài đặt...</div>;
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-[#F6F6F4] overflow-hidden">
      {/* Header */}
      <div className="px-4 sm:px-6 py-3.5 bg-white border-b border-zinc-200 shrink-0 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Settings className="w-4 h-4 text-zinc-700" />
          <h2 className="text-base font-semibold text-zinc-900">Cài đặt hệ thống</h2>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-4xl w-full mx-auto space-y-5">
        <form onSubmit={handleSave} className="space-y-5">
          {/* Section 1: Shop Profile Info */}
          <div className="bg-white rounded-lg p-5 border border-zinc-200 space-y-4">
            <h3 className="font-semibold text-zinc-900 text-sm flex items-center gap-2">
              <Store className="w-4 h-4 text-zinc-700" />
              <span>{getIndustryConfig(settings.business_type).shopInfoTitle}</span>
            </h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Loại hình kinh doanh
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSettings({ ...settings, business_type: 'beverage' })}
                    className={`p-3 rounded-lg border text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                      (settings.business_type || 'beverage') === 'beverage'
                        ? 'border-zinc-900 bg-zinc-50 text-zinc-900 font-semibold ring-1 ring-zinc-900'
                        : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
                    }`}
                  >
                    <Coffee className="w-4 h-4 shrink-0" />
                    <span className="text-xs sm:text-sm">Tiệm Nước & Bánh</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettings({ ...settings, business_type: 'fashion' })}
                    className={`p-3 rounded-lg border text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                      settings.business_type === 'fashion'
                        ? 'border-zinc-900 bg-zinc-50 text-zinc-900 font-semibold ring-1 ring-zinc-900'
                        : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
                    }`}
                  >
                    <Shirt className="w-4 h-4 shrink-0" />
                    <span className="text-xs sm:text-sm">Quần Áo / Thời Trang</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Tên cửa hàng *
                </label>
                <input
                  type="text"
                  required
                  value={settings.shop_name}
                  onChange={(e) => setSettings({ ...settings, shop_name: e.target.value })}
                  className="w-full px-3.5 py-2 bg-white border border-zinc-300 rounded-lg text-sm font-medium text-zinc-900 focus:outline-none focus:border-zinc-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Địa chỉ tiệm *
                  </label>
                  <input
                    type="text"
                    required
                    value={settings.address}
                    onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                    className="w-full px-3.5 py-2 bg-white border border-zinc-300 rounded-lg text-sm text-zinc-900 focus:outline-none focus:border-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Số điện thoại liên hệ *
                  </label>
                  <input
                    type="text"
                    required
                    value={settings.phone}
                    onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                    className="w-full px-3.5 py-2 bg-white border border-zinc-300 rounded-lg text-sm text-zinc-900 focus:outline-none focus:border-zinc-900"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Bank Account & VietQR */}
          <div className="bg-white rounded-lg p-5 border border-zinc-200 space-y-4">
            <h3 className="font-semibold text-zinc-900 text-sm flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-zinc-700" />
              <span>Tài khoản ngân hàng nhận chuyển khoản (VietQR)</span>
            </h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Chọn Ngân hàng *
                </label>
                <select
                  value={settings.bank_bin}
                  onChange={(e) => handleBankChange(e.target.value)}
                  className="w-full px-3.5 py-2 bg-white border border-zinc-300 rounded-lg text-sm font-medium text-zinc-900 focus:outline-none focus:border-zinc-900"
                >
                  {VIETNAM_BANKS.map((b) => (
                    <option key={b.bin} value={b.bin}>
                      {b.shortName} - {b.name} (BIN: {b.bin})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Số tài khoản (STK) *
                  </label>
                  <input
                    type="text"
                    required
                    value={settings.account_no}
                    onChange={(e) => setSettings({ ...settings, account_no: e.target.value.trim() })}
                    className="w-full px-3.5 py-2 bg-white border border-zinc-300 rounded-lg text-sm font-mono font-semibold text-zinc-900 focus:outline-none focus:border-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Tên chủ tài khoản (In hoa không dấu) *
                  </label>
                  <input
                    type="text"
                    required
                    value={settings.account_name}
                    onChange={(e) => handleAccountNameChange(e.target.value)}
                    className="w-full px-3.5 py-2 bg-white border border-zinc-300 rounded-lg text-sm font-semibold text-zinc-900 uppercase focus:outline-none focus:border-zinc-900"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Receipt Formatting */}
          <div className="bg-white rounded-lg p-5 border border-zinc-200 space-y-4">
            <h3 className="font-semibold text-zinc-900 text-sm flex items-center gap-2">
              <Printer className="w-4 h-4 text-zinc-700" />
              <span>Cấu hình in hóa đơn</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Khổ giấy in
                </label>
                <select
                  value={settings.bill_paper_size}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      bill_paper_size: e.target.value as '80mm' | 'A5' | 'A4',
                    })
                  }
                  className="w-full px-3.5 py-2 bg-white border border-zinc-300 rounded-lg text-sm font-medium focus:outline-none focus:border-zinc-900"
                >
                  <option value="80mm">Khổ giấy nhiệt 80mm (Khuyên dùng cho POS)</option>
                  <option value="A5">Khổ giấy A5</option>
                  <option value="A4">Khổ giấy A4</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Lời chào cuối hóa đơn
                </label>
                <input
                  type="text"
                  value={settings.footer_text}
                  onChange={(e) => setSettings({ ...settings, footer_text: e.target.value })}
                  className="w-full px-3.5 py-2 bg-white border border-zinc-300 rounded-lg text-sm focus:outline-none focus:border-zinc-900"
                />
              </div>
            </div>
          </div>

          {/* Section 4: Database & Cloud Status */}
          <div className="bg-white rounded-lg p-5 border border-zinc-200 space-y-3">
            <h3 className="font-semibold text-zinc-900 text-sm flex items-center gap-2">
              <Database className="w-4 h-4 text-zinc-700" />
              <span>Trạng thái kết nối dữ liệu</span>
            </h3>

            <div className="p-3.5 rounded-lg bg-zinc-50 border border-zinc-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                    isSupabaseConfigured ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
                <div>
                  <h4 className="font-medium text-xs sm:text-sm text-zinc-900">
                    {isSupabaseConfigured
                      ? 'Đang kết nối Supabase Cloud PostgreSQL'
                      : 'Đang hoạt động ở chế độ Lưu trữ Trình duyệt (Local)'}
                  </h4>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {isSupabaseConfigured
                      ? 'Dữ liệu được đồng bộ trực tiếp lên Cloud Postgres, hỗ trợ đa máy bán hàng.'
                      : 'Để kết nối Supabase, điền VITE_SUPABASE_URL và VITE_SUPABASE_ANON_KEY trong file .env'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Submit */}
          {successMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2 text-emerald-800 text-xs font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSaving}
            className="w-full py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2 text-sm disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Lưu tất cả cài đặt</span>
          </button>
        </form>
      </div>
    </div>
  );
};

