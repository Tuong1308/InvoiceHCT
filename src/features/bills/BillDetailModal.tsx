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
        className="fixed inset-0 bg-zinc-950/40 transition-opacity"
        onClick={onClose}
      />

      <div className="relative w-full max-w-md bg-zinc-100 rounded-xl shadow-xl border border-zinc-200 overflow-hidden flex flex-col z-50 max-h-[92vh]">
        {/* Modal Header */}
        <div className="px-5 py-3.5 bg-white border-b border-zinc-200 flex items-center justify-between">
          <h3 className="font-semibold text-zinc-900 text-base">Chi tiết hóa đơn</h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Printable View Container */}
        <div className="flex-1 overflow-y-auto p-4 flex justify-center bg-zinc-100">
          <div className="bg-white rounded-lg shadow-sm border border-zinc-200 overflow-hidden w-full max-w-[340px]">
            <BillPrint bill={bill} settings={settings} />
          </div>
        </div>

        {/* Void confirmation banner */}
        {showVoidPrompt && (
          <div className="p-4 bg-red-50 border-t border-red-200 space-y-3">
            <div className="flex items-center gap-1.5 text-red-800 text-xs font-medium">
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
              className="w-full text-sm px-3 py-2 bg-white border border-red-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-red-500"
            />
            {errorMsg && <p className="text-xs text-red-600 font-medium">{errorMsg}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={isVoiding}
                onClick={() => setShowVoidPrompt(false)}
                className="px-3 py-1.5 rounded-lg border border-zinc-300 bg-white text-xs font-medium hover:bg-zinc-50 cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={isVoiding}
                onClick={handleVoid}
                className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              >
                {isVoiding && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Hủy hóa đơn</span>
              </button>
            </div>
          </div>
        )}

        {/* Actions Footer */}
        <div className="p-4 bg-white border-t border-zinc-200 flex items-center justify-between gap-3">
          {bill.status === 'paid' && !showVoidPrompt ? (
            <button
              type="button"
              onClick={() => setShowVoidPrompt(true)}
              className="px-3.5 py-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Ban className="w-3.5 h-3.5" />
              <span>Hủy hóa đơn</span>
            </button>
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-medium text-sm flex items-center gap-2 transition-colors ml-auto cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>In lại / PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
};

