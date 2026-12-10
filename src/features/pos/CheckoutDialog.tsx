import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { useCartStore } from '../../stores/cart';
import { api } from '../../lib/api';
import { formatVND, parseVND, calculateChange } from '../../lib/money';
import { buildVietQRString } from '../../lib/vietqr';
import { removeVietnameseTones } from '../../lib/search';
import { ShopSettings, PaymentMethod, BillWithItems, Category } from '../../types/database';
import { X, Banknote, QrCode, Printer, Check, AlertCircle, Loader2, Percent } from 'lucide-react';

interface CheckoutDialogProps {
  isOpen: boolean;
  onClose: () => void;
  shopSettings: ShopSettings;
  categories?: Category[];
  onSuccess: (bill: BillWithItems, shouldPrint: boolean) => void;
}

export const CheckoutDialog: React.FC<CheckoutDialogProps> = ({
  isOpen,
  onClose,
  shopSettings,
  categories = [],
  onSuccess,
}) => {
  const { items, getTotalAmount, clearCart } = useCartStore();
  const subtotal = getTotalAmount();

  const isFashion = shopSettings.business_type === 'fashion';

  const getItemSearchText = (productName: string, categoryId: string): string => {
    const catName = categories.find((c) => c.id === categoryId)?.name || '';
    return removeVietnameseTones(`${catName} ${productName}`).toLowerCase();
  };

  const getAvailableSizes = (productName: string, categoryId: string): ('S' | 'M' | 'L')[] => {
    const normalized = getItemSearchText(productName, categoryId);
    if (
      normalized.includes('ao so mi') ||
      normalized.includes('ao thun') ||
      normalized.includes('so mi')
    ) {
      return ['S', 'M'];
    }
    return ['S', 'M', 'L'];
  };

  const getFashionAutoDiscount = (productName: string, categoryId: string): number => {
    const normalized = getItemSearchText(productName, categoryId);
    if (normalized.includes('denim')) return 25;
    if (normalized.includes('khaki')) return 20;
    if (normalized.includes('ban ngan') || normalized.includes('short')) return 15;
    if (normalized.includes('ban dai') || normalized.includes('twill')) return 10;
    if (normalized.includes('so mi') || normalized.includes('ao thun')) return 20;
    return 0;
  };

  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [cashReceivedStr, setCashReceivedStr] = useState<string>('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const discountAmount = Math.round((subtotal * discountPercent) / 100);
  const total = Math.max(0, subtotal - discountAmount);

  // Client-generated unique UUID for idempotent bill creation
  const [billId, setBillId] = useState<string>(() => crypto.randomUUID());

  // Reset dialog state when opened
  useEffect(() => {
    if (isOpen) {
      setMethod('cash');
      if (isFashion) {
        const defaults: Record<string, string> = {};
        let autoDiscountTotal = 0;
        for (const item of items) {
          defaults[item.product.id] = 'M';
          const pct = getFashionAutoDiscount(item.product.name, item.product.category_id);
          autoDiscountTotal += (item.product.price * item.qty * pct) / 100;
        }
        setSelectedSizes(defaults);
        const computedPct =
          subtotal > 0 ? Math.min(100, Math.round((autoDiscountTotal / subtotal) * 100)) : 0;
        setDiscountPercent(computedPct);
      } else {
        setSelectedSizes({});
        setDiscountPercent(0);
      }
      setCashReceivedStr('');
      setErrorMessage(null);
      setIsSubmitting(false);
      setBillId(crypto.randomUUID());
    }
  }, [isOpen]);

  // Generate VietQR code when in transfer mode and total > 0
  useEffect(() => {
    if (isOpen && method === 'transfer' && total > 0 && shopSettings.account_no && shopSettings.bank_bin) {
      const qrString = buildVietQRString({
        bin: shopSettings.bank_bin,
        accountNo: shopSettings.account_no,
        amount: total,
        memo: `POS ${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }).replace(':', '')}`,
      });

      QRCode.toDataURL(qrString, {
        margin: 1,
        width: 250,
        color: {
          dark: '#000000',
          light: '#ffffff',
        },
      })
        .then((url) => setQrDataUrl(url))
        .catch((err) => console.error('QR code generation error:', err));
    } else {
      setQrDataUrl('');
    }
  }, [isOpen, method, shopSettings, total]);

  if (!isOpen) return null;

  const cashReceived = cashReceivedStr ? parseVND(cashReceivedStr) : null;
  const { change, isEnough, difference } = calculateChange(total, cashReceived);

  // Quick cash buttons logic
  const handleQuickCash = (amount: number) => {
    setCashReceivedStr(formatVND(amount, false));
    setErrorMessage(null);
  };

  const handleCashInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseVND(e.target.value);
    setCashReceivedStr(val > 0 ? formatVND(val, false) : '');
    setErrorMessage(null);
  };

  // Submit Handler
  const handleConfirm = async (shouldPrint: boolean) => {
    if (isSubmitting) return; // Prevent double-clicks

    // Validation
    if (method === 'cash' && cashReceived !== null && !isEnough) {
      setErrorMessage(`Khách đưa chưa đủ tiền (còn thiếu ${formatVND(Math.abs(difference))})`);
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage(null);

      const payload = {
        id: billId,
        payment_method: method,
        cash_received: cashReceived,
        discount_percent: discountPercent,
        items: items.map((i) => ({
          product_id: i.product.id,
          qty: i.qty,
          ...(isFashion ? { size: selectedSizes[i.product.id] || 'M' } : {}),
        })),
      };

      const result = await api.createBill(payload);

      const billWithItems: BillWithItems = {
        ...result.bill,
        items: result.items,
      };

      clearCart();
      onSuccess(billWithItems, shouldPrint);
      onClose();
    } catch (err: any) {
      console.error('Failed to create bill:', err);
      setErrorMessage(err.message || 'Lỗi khi tạo hoá đơn. Vui lòng thử lại!');
      setIsSubmitting(false); // Enable retry
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-ink/40 transition-opacity duration-150"
        onClick={!isSubmitting ? onClose : undefined}
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-lg bg-surface rounded-[10px] shadow-overlay border border-line overflow-hidden flex flex-col z-50 max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-line flex items-center justify-between bg-surface">
          <div>
            <h3 className="font-semibold text-ink text-base">Thanh toán đơn hàng</h3>
            <p className="text-xs text-ink-muted mt-0.5">{items.length} món</p>
          </div>
          <button
            disabled={isSubmitting}
            onClick={onClose}
            className="w-11 h-11 flex items-center justify-center rounded-[6px] hover:bg-surface-muted text-ink-muted disabled:opacity-40 cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Total Summary */}
        <div className="bg-surface-muted border-b border-line px-5 py-3.5 flex items-center justify-between">
          <div>
            <span className="text-ink-muted font-medium text-xs block">Khách cần trả</span>
            {discountPercent > 0 && (
              <span className="text-xs text-ink-muted block mt-0.5 tabular-nums">
                Gốc: <span className="line-through">{formatVND(subtotal)}</span> ·{' '}
                <span className="text-success font-medium">
                  Giảm {discountPercent}% (-{formatVND(discountAmount)})
                </span>
              </span>
            )}
          </div>
          <span className="text-2xl font-bold text-brand tabular-nums">
            {formatVND(total)}
          </span>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* Payment Method Selector */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                setMethod('cash');
                setErrorMessage(null);
              }}
              className={`min-h-[44px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-[6px] border font-medium text-sm transition-colors duration-150 cursor-pointer ${
                method === 'cash'
                  ? 'border-brand bg-brand text-brand-ink'
                  : 'border-line bg-surface text-ink hover:bg-surface-muted'
              }`}
            >
              <Banknote className="w-4 h-4" />
              <span>Tiền mặt</span>
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                setMethod('transfer');
                setErrorMessage(null);
              }}
              className={`min-h-[44px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-[6px] border font-medium text-sm transition-colors duration-150 cursor-pointer ${
                method === 'transfer'
                  ? 'border-brand bg-brand text-brand-ink'
                  : 'border-line bg-surface text-ink hover:bg-surface-muted'
              }`}
            >
              <QrCode className="w-4 h-4" />
              <span>Chuyển khoản</span>
            </button>
          </div>

          {/* Cash Mode View — Prioritized */}
          {method === 'cash' && (
            <div className="space-y-3.5">
              {/* Cash Received Input */}
              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
                  Tiền khách đưa <span className="text-ink-muted font-normal">(không bắt buộc)</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Nhập số tiền khách đưa..."
                    value={cashReceivedStr}
                    onChange={handleCashInput}
                    disabled={isSubmitting}
                    className="w-full min-h-[48px] text-xl font-bold px-3.5 py-2.5 pr-11 bg-surface border border-line-strong rounded-[6px] focus:border-brand focus:outline-none transition-colors duration-150 text-ink tabular-nums"
                  />
                  {cashReceivedStr && (
                    <button
                      type="button"
                      onClick={() => setCashReceivedStr('')}
                      className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-ink-muted hover:text-ink cursor-pointer"
                      aria-label="Xóa số tiền"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Quick Cash Buttons */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickCash(total)}
                  className="min-h-[44px] px-3.5 py-2 rounded-[6px] bg-brand-soft hover:bg-line text-brand font-medium text-xs border border-brand/30 transition-colors duration-150 cursor-pointer tabular-nums"
                >
                  Đủ tiền ({formatVND(total)})
                </button>
                {[50000, 100000, 200000, 500000].map((amt) => {
                  if (amt >= total) {
                    return (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => handleQuickCash(amt)}
                        className="min-h-[44px] px-3.5 py-2 rounded-[6px] bg-surface hover:bg-surface-muted text-ink font-medium text-xs border border-line transition-colors duration-150 cursor-pointer tabular-nums"
                      >
                        {formatVND(amt, false)}
                      </button>
                    );
                  }
                  return null;
                })}
              </div>

              {/* Change Calculation Display */}
              {cashReceived !== null && cashReceived > 0 && (
                <div
                  className={`p-4 rounded-[6px] border flex items-center justify-between ${
                    isEnough
                      ? 'bg-success-soft border-success/30 text-success'
                      : 'bg-danger-soft border-danger/30 text-danger'
                  }`}
                >
                  <span className="font-medium text-sm">
                    {isEnough ? 'Tiền thối lại cho khách' : 'Khách đưa chưa đủ'}
                  </span>
                  <span className="text-xl font-bold tabular-nums">
                    {isEnough ? formatVND(change) : `Thiếu ${formatVND(Math.abs(difference))}`}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Transfer VietQR View */}
          {method === 'transfer' && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row items-center gap-4 p-4 bg-surface-muted border border-line rounded-[6px]">
                <div className="w-40 h-40 bg-surface p-2 rounded-[6px] border border-line flex items-center justify-center shrink-0">
                  {total <= 0 ? (
                    <span className="text-xs text-ink-muted text-center px-2">
                      Đơn 0đ không cần quét mã QR
                    </span>
                  ) : qrDataUrl ? (
                    <img src={qrDataUrl} alt="VietQR" className="w-full h-full object-contain" />
                  ) : (
                    <Loader2 className="w-6 h-6 text-ink-muted animate-spin" />
                  )}
                </div>

                <div className="text-xs space-y-2 flex-1 min-w-0">
                  <div>
                    <span className="text-ink-muted block">Ngân hàng</span>
                    <span className="font-semibold text-ink text-sm">{shopSettings.bank_name}</span>
                  </div>
                  <div>
                    <span className="text-ink-muted block">Số tài khoản</span>
                    <span className="font-semibold text-ink text-sm font-mono tracking-wide">
                      {shopSettings.account_no}
                    </span>
                  </div>
                  <div>
                    <span className="text-ink-muted block">Chủ tài khoản</span>
                    <span className="font-semibold text-ink text-sm uppercase">
                      {shopSettings.account_name}
                    </span>
                  </div>
                  <div>
                    <span className="text-ink-muted block">Số tiền</span>
                    <span className="font-bold text-brand text-base tabular-nums">
                      {formatVND(total)}
                    </span>
                  </div>
                </div>
              </div>
              <p className="text-xs text-ink-muted text-center">
                Khách dùng ứng dụng ngân hàng để quét mã VietQR ở trên.
              </p>
            </div>
          )}

          {/* Fashion Size Selector */}
          {isFashion && items.length > 0 && (
            <div className="pt-2 border-t border-line space-y-2">
              <span className="text-xs font-medium text-ink-muted block">
                Chọn size sản phẩm
              </span>
              <div className="divide-y divide-line border border-line rounded-[6px] bg-surface">
                {items.map(({ product, qty }) => {
                  const sizes = getAvailableSizes(product.name, product.category_id);
                  const currentSize = selectedSizes[product.id] || 'M';
                  return (
                    <div
                      key={product.id}
                      className="px-3 py-2 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="text-xs sm:text-sm font-medium text-ink truncate block">
                          {qty}× {product.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {sizes.map((sz) => {
                          const isSelected = currentSize === sz;
                          return (
                            <button
                              key={sz}
                              type="button"
                              disabled={isSubmitting}
                              onClick={() =>
                                setSelectedSizes((prev) => ({
                                  ...prev,
                                  [product.id]: sz,
                                }))
                              }
                              className={`min-w-[40px] min-h-[38px] px-2.5 py-1 rounded-[6px] text-xs font-semibold border transition-colors duration-150 cursor-pointer ${
                                isSelected
                                  ? 'bg-brand border-brand text-brand-ink'
                                  : 'bg-surface border-line text-ink hover:bg-surface-muted'
                              }`}
                            >
                              {sz}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Discount Selector */}
          <div className="pt-2 border-t border-line space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="custom-discount-input"
                className="text-xs font-medium text-ink-muted flex items-center gap-1.5"
              >
                <Percent className="w-3.5 h-3.5" />
                <span>Giảm giá</span>
              </label>

              <div className="flex items-center gap-1.5">
                <input
                  id="custom-discount-input"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={100}
                  disabled={isSubmitting}
                  placeholder="Tự nhập %"
                  value={discountPercent === 0 ? '' : discountPercent}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (raw === '') {
                      setDiscountPercent(0);
                      setCashReceivedStr('');
                      setErrorMessage(null);
                      return;
                    }
                    const num = Math.min(100, Math.max(0, Math.floor(Number(raw) || 0)));
                    setDiscountPercent(num);
                    setCashReceivedStr('');
                    setErrorMessage(null);
                  }}
                  className="w-24 min-h-[36px] px-2.5 py-1 bg-surface border border-line-strong rounded-[6px] text-xs font-semibold text-ink text-right tabular-nums focus:outline-none focus:border-brand"
                />
                <span className="text-xs font-medium text-ink-muted">%</span>
              </div>
            </div>

            <div className="grid grid-cols-6 gap-1.5">
              {[0, 10, 20, 30, 40, 50].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    setDiscountPercent(pct);
                    setCashReceivedStr('');
                    setErrorMessage(null);
                  }}
                  className={`min-h-[44px] py-2 px-1 rounded-[6px] font-medium text-xs border transition-colors duration-150 cursor-pointer tabular-nums ${
                    discountPercent === pct
                      ? 'bg-brand border-brand text-brand-ink'
                      : 'bg-surface border-line text-ink hover:bg-surface-muted'
                  }`}
                >
                  {pct === 0 ? 'Không' : `-${pct}%`}
                </button>
              ))}
            </div>
          </div>

          {/* Error Message Alert */}
          {errorMessage && (
            <div className="p-3 bg-danger-soft border border-danger/30 rounded-[6px] flex items-center gap-2 text-danger text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-4 border-t border-line bg-surface-muted grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={isSubmitting || (method === 'cash' && cashReceived !== null && !isEnough)}
            onClick={() => handleConfirm(false)}
            className="min-h-[48px] py-2.5 px-4 rounded-[6px] border border-line-strong bg-surface font-medium text-ink hover:bg-surface-muted flex items-center justify-center gap-2 text-sm transition-colors duration-150 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin text-ink-muted" />
            ) : (
              <Check className="w-4 h-4 text-success" />
            )}
            <span>Thanh toán</span>
          </button>

          <button
            type="button"
            disabled={isSubmitting || (method === 'cash' && cashReceived !== null && !isEnough)}
            onClick={() => handleConfirm(true)}
            className="min-h-[48px] py-2.5 px-4 rounded-[6px] bg-brand hover:bg-brand-hover text-brand-ink font-semibold flex items-center justify-center gap-2 text-sm transition-colors duration-150 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin text-brand-ink" />
            ) : (
              <Printer className="w-4 h-4 text-brand-ink" />
            )}
            <span>Thanh toán & In</span>
          </button>
        </div>
      </div>
    </div>
  );
};

