import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { useCartStore } from '../../stores/cart';
import { api } from '../../lib/api';
import { formatVND, parseVND, calculateChange } from '../../lib/money';
import { buildVietQRString } from '../../lib/vietqr';
import { ShopSettings, PaymentMethod, BillWithItems } from '../../types/database';
import { X, Banknote, QrCode, Printer, Check, AlertCircle, Loader2, Percent } from 'lucide-react';

interface CheckoutDialogProps {
  isOpen: boolean;
  onClose: () => void;
  shopSettings: ShopSettings;
  onSuccess: (bill: BillWithItems, shouldPrint: boolean) => void;
}

export const CheckoutDialog: React.FC<CheckoutDialogProps> = ({
  isOpen,
  onClose,
  shopSettings,
  onSuccess,
}) => {
  const { items, getTotalAmount, clearCart } = useCartStore();
  const subtotal = getTotalAmount();

  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [discountPercent, setDiscountPercent] = useState<number>(0);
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
      setDiscountPercent(0);
      setCashReceivedStr('');
      setErrorMessage(null);
      setIsSubmitting(false);
      setBillId(crypto.randomUUID());
    }
  }, [isOpen]);

  // Generate VietQR code when in transfer mode
  useEffect(() => {
    if (isOpen && method === 'transfer' && shopSettings.account_no && shopSettings.bank_bin) {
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
        className="fixed inset-0 bg-zinc-950/40 transition-opacity"
        onClick={!isSubmitting ? onClose : undefined}
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-lg bg-white rounded-xl shadow-xl border border-zinc-200 overflow-hidden flex flex-col z-50 max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between bg-white">
          <div>
            <h3 className="font-semibold text-zinc-900 text-base">Thanh toán đơn hàng</h3>
            <p className="text-xs text-zinc-500 mt-0.5">{items.length} món trong đơn</p>
          </div>
          <button
            disabled={isSubmitting}
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-500 disabled:opacity-40 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Total Summary */}
        <div className="bg-zinc-50 border-b border-zinc-200 px-5 py-3.5 flex items-center justify-between">
          <div>
            <span className="text-zinc-600 font-medium text-xs block">Số tiền cần thanh toán</span>
            {discountPercent > 0 && (
              <span className="text-xs text-zinc-500 block mt-0.5 tabular-nums">
                Gốc: <span className="line-through">{formatVND(subtotal)}</span> ·{' '}
                <span className="text-emerald-700 font-medium">
                  Giảm {discountPercent}% (-{formatVND(discountAmount)})
                </span>
              </span>
            )}
          </div>
          <span className="text-2xl font-bold text-zinc-900 tabular-nums">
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
              className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border font-medium text-sm transition-colors cursor-pointer ${
                method === 'cash'
                  ? 'border-zinc-900 bg-zinc-900 text-white'
                  : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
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
              className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border font-medium text-sm transition-colors cursor-pointer ${
                method === 'transfer'
                  ? 'border-zinc-900 bg-zinc-900 text-white'
                  : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
              }`}
            >
              <QrCode className="w-4 h-4" />
              <span>Chuyển khoản</span>
            </button>
          </div>

          {/* Discount Selector */}
          <div>
            <label className="text-xs font-medium text-zinc-700 mb-1.5 flex items-center gap-1.5">
              <Percent className="w-3.5 h-3.5 text-zinc-500" />
              <span>Giảm giá</span>
            </label>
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
                  className={`py-2 px-1 rounded-md font-medium text-xs border transition-colors cursor-pointer tabular-nums ${
                    discountPercent === pct
                      ? 'bg-zinc-900 border-zinc-900 text-white'
                      : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                  }`}
                >
                  {pct === 0 ? 'Không' : `-${pct}%`}
                </button>
              ))}
            </div>
          </div>

          {/* Cash Mode View */}
          {method === 'cash' && (
            <div className="space-y-3.5">
              {/* Cash Received Input */}
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Tiền khách đưa <span className="text-zinc-400 font-normal">(không bắt buộc)</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Nhập số tiền..."
                    value={cashReceivedStr}
                    onChange={handleCashInput}
                    disabled={isSubmitting}
                    className="w-full text-lg font-semibold px-3.5 py-2.5 bg-white border border-zinc-300 rounded-lg focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 focus:outline-none transition-colors text-zinc-900 tabular-nums"
                  />
                  {cashReceivedStr && (
                    <button
                      type="button"
                      onClick={() => setCashReceivedStr('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 p-1 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Quick Cash Buttons */}
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => handleQuickCash(total)}
                  className="px-3 py-1.5 rounded-md bg-zinc-100 hover:bg-zinc-200 text-zinc-900 font-medium text-xs border border-zinc-200 transition-colors cursor-pointer tabular-nums"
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
                        className="px-3 py-1.5 rounded-md bg-white hover:bg-zinc-100 text-zinc-700 font-medium text-xs border border-zinc-200 transition-colors cursor-pointer tabular-nums"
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
                  className={`p-3.5 rounded-lg border flex items-center justify-between ${
                    isEnough
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-red-50 border-red-200 text-red-950'
                  }`}
                >
                  <span className="font-medium text-sm">
                    {isEnough ? 'Tiền thối lại cho khách' : 'Khách đưa chưa đủ'}
                  </span>
                  <span className="text-lg font-bold tabular-nums">
                    {isEnough ? formatVND(change) : `Thiếu ${formatVND(Math.abs(difference))}`}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Transfer VietQR View */}
          {method === 'transfer' && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row items-center gap-4 p-4 bg-zinc-50 border border-zinc-200 rounded-lg">
                <div className="w-40 h-40 bg-white p-2 rounded-lg border border-zinc-200 flex items-center justify-center shrink-0">
                  {qrDataUrl ? (
                    <img src={qrDataUrl} alt="VietQR" className="w-full h-full object-contain" />
                  ) : (
                    <Loader2 className="w-6 h-6 text-zinc-400 animate-spin" />
                  )}
                </div>

                <div className="text-xs space-y-2 flex-1 min-w-0">
                  <div>
                    <span className="text-zinc-500 block">Ngân hàng</span>
                    <span className="font-semibold text-zinc-900 text-sm">{shopSettings.bank_name}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block">Số tài khoản</span>
                    <span className="font-semibold text-zinc-900 text-sm font-mono tracking-wide">
                      {shopSettings.account_no}
                    </span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block">Chủ tài khoản</span>
                    <span className="font-semibold text-zinc-900 text-sm uppercase">
                      {shopSettings.account_name}
                    </span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block">Số tiền</span>
                    <span className="font-bold text-zinc-900 text-base tabular-nums">
                      {formatVND(total)}
                    </span>
                  </div>
                </div>
              </div>
              <p className="text-xs text-zinc-500 text-center">
                Khách dùng ứng dụng ngân hàng bất kỳ để quét mã VietQR ở trên.
              </p>
            </div>
          )}

          {/* Error Message Alert */}
          {errorMessage && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700 text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-4 border-t border-zinc-200 bg-zinc-50 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={isSubmitting || (method === 'cash' && cashReceived !== null && !isEnough)}
            onClick={() => handleConfirm(false)}
            className="py-2.5 px-4 rounded-lg border border-zinc-300 bg-white font-medium text-zinc-800 hover:bg-zinc-100 flex items-center justify-center gap-2 text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin text-zinc-600" />
            ) : (
              <Check className="w-4 h-4 text-emerald-600" />
            )}
            <span>Thanh toán</span>
          </button>

          <button
            type="button"
            disabled={isSubmitting || (method === 'cash' && cashReceived !== null && !isEnough)}
            onClick={() => handleConfirm(true)}
            className="py-2.5 px-4 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-medium flex items-center justify-center gap-2 text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin text-white" />
            ) : (
              <Printer className="w-4 h-4 text-white" />
            )}
            <span>Thanh toán & In</span>
          </button>
        </div>
      </div>
    </div>
  );
};

