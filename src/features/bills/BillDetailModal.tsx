import React, { useState } from 'react';
import { BillWithItems, ShopSettings } from '../../types/database';
import { BillPrint } from './BillPrint';
import { api } from '../../lib/api';
import { X, Printer, Ban, AlertCircle, Loader2 } from 'lucide-react';

interface BillDetailModalProps {
  bill: BillWithItems | null;
  settings: ShopSettings;
  isOpen: boolean;
  onClose: () => void;
  onBillUpdated?: () => void;
}

export const BillDetailModal: React.FC<BillDetailModalProps> = ({
  bill,
  settings,
  isOpen,
  onClose,
  onBillUpdated,
}) => {
  const [showVoidPrompt, setShowVoidPrompt] = useState(false);
  const [voidReason, setVoidReason] = useState('');
  const [isVoiding, setIsVoiding] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen || !bill) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleVoid = async () => {
    if (!voidReason.trim()) {
      setErrorMsg('Vui lòng nhập lý do huỷ bill');
      return;
    }

    try {
      setIsVoiding(true);
      setErrorMsg(null);
      await api.voidBill(bill.id, voidReason);
      setShowVoidPrompt(false);
      if (onBillUpdated) onBillUpdated();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Không thể huỷ bill');
    } finally {
      setIsVoiding(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div
        className="fixed inset-0 bg-ink/40 transition-opacity duration-150"
        onClick={onClose}
      />

      <div className="relative w-full max-w-md bg-surface-muted rounded-[10px] shadow-overlay border border-line overflow-hidden flex flex-col z-50 max-h-[92vh]">
        {/* Modal Header */}
        <div className="px-5 py-3.5 bg-surface border-b border-line flex items-center justify-between">
          <h3 className="font-semibold text-ink text-base">Chi tiết hóa đơn</h3>
          <button
            onClick={onClose}
            className="w-11 h-11 flex items-center justify-center rounded-[6px] hover:bg-surface-muted text-ink-muted cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable View Container */}
        <div className="flex-1 overflow-y-auto p-4 flex justify-center bg-surface-muted">
          <div className="bg-surface rounded-[6px] border border-line overflow-hidden w-full max-w-[340px]">
            <BillPrint bill={bill} settings={settings} />
          </div>
        </div>

        {/* Void confirmation banner */}
        {showVoidPrompt && (
          <div className="p-4 bg-danger-soft border-t border-danger/30 space-y-3">
            <div className="flex items-center gap-1.5 text-danger text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Xác nhận hủy hóa đơn {bill.code}</span>
            </div>
            <input
              type="text"
              placeholder="Nhập lý do hủy (bắt buộc, vd: khách đổi ý...)"
              value={voidReason}
              onChange={(e) => {
                setVoidReason(e.target.value);
                setErrorMsg(null);
              }}
              className="w-full min-h-[44px] text-sm px-3 py-2 bg-surface border border-danger/40 rounded-[6px] focus:outline-none focus:border-danger"
            />
            {errorMsg && <p className="text-xs text-danger font-medium">{errorMsg}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={isVoiding}
                onClick={() => setShowVoidPrompt(false)}
                className="min-h-[40px] px-3.5 py-1.5 rounded-[6px] border border-line-strong bg-surface text-xs font-medium hover:bg-surface-muted cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={isVoiding}
                onClick={handleVoid}
                className="min-h-[40px] px-3.5 py-1.5 rounded-[6px] bg-danger text-brand-ink text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              >
                {isVoiding && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Hủy hóa đơn</span>
              </button>
            </div>
          </div>
        )}

        {/* Actions Footer */}
        <div className="p-4 bg-surface border-t border-line flex items-center justify-between gap-3">
          {bill.status === 'paid' && !showVoidPrompt ? (
            <button
              type="button"
              onClick={() => setShowVoidPrompt(true)}
              className="min-h-[44px] px-3.5 py-2 rounded-[6px] border border-danger/30 text-danger hover:bg-danger-soft text-xs font-medium flex items-center gap-1.5 transition-colors duration-150 cursor-pointer"
            >
              <Ban className="w-4 h-4" />
              <span>Hủy hóa đơn</span>
            </button>
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={handlePrint}
            className="min-h-[44px] px-4 py-2 rounded-[6px] bg-brand hover:bg-brand-hover text-brand-ink font-semibold text-sm flex items-center gap-2 transition-colors duration-150 ml-auto cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>In lại / PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
};

