import React, { useState, useEffect } from 'react';
import { CashEntry, CashEntryType } from '../../types/database';
import { api } from '../../lib/api';
import { formatVND, parseVND } from '../../lib/money';
import { getVietnamBusinessDate, formatVietnamTime } from '../../lib/date';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Wallet,
  Calendar,
  AlertCircle,
  Ban,
  Check,
  Loader2,
} from 'lucide-react';

export const CashManagement: React.FC = () => {
  const [date, setDate] = useState<string>(getVietnamBusinessDate());
  const [entries, setEntries] = useState<CashEntry[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Form State
  const [type, setType] = useState<CashEntryType>('out');
  const [amountStr, setAmountStr] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Void prompt modal
  const [voidingEntry, setVoidingEntry] = useState<CashEntry | null>(null);
  const [voidReason, setVoidReason] = useState<string>('');
  const [isVoiding, setIsVoiding] = useState<boolean>(false);

  const fetchEntries = async () => {
    try {
      setIsLoading(true);
      const data = await api.getCashEntries(date);
      setEntries(data);
    } catch (err) {
      console.error('Error fetching cash entries:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEntries();
  }, [date]);

  // Realtime subscription
  useEffect(() => {
    const unsub = api.subscribeRealtime(() => {
      fetchEntries();
    });
    return () => unsub();
  }, [date]);

  // Form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseVND(amountStr);

    if (amount <= 0) {
      setErrorMsg('Vui lòng nhập số tiền hợp lệ (> 0)');
      return;
    }
    if (!note.trim()) {
      setErrorMsg('Ghi chú là bắt buộc (ví dụ: mua đá, bỏ thêm tiền thối...)');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMsg(null);
      await api.createCashEntry({
        type,
        amount,
        note,
      });

      setAmountStr('');
      setNote('');
      setSuccessMsg('Đã ghi nhận khoản thu/chi thành công!');
      setTimeout(() => setSuccessMsg(null), 3000);
      fetchEntries();
    } catch (err: any) {
      setErrorMsg(err.message || 'Lỗi khi lưu khoản thu/chi');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Void submission
  const handleVoid = async () => {
    if (!voidingEntry) return;
    if (!voidReason.trim()) {
      alert('Vui lòng nhập lý do huỷ');
      return;
    }

    try {
      setIsVoiding(true);
      await api.voidCashEntry(voidingEntry.id, voidReason);
      setVoidingEntry(null);
      setVoidReason('');
      fetchEntries();
    } catch (err: any) {
      alert(err.message || 'Không thể huỷ khoản thu chi');
    } finally {
      setIsVoiding(false);
    }
  };

  // Calculate totals
  const activeEntries = entries.filter((e) => e.status === 'active');
  const totalIn = activeEntries
    .filter((e) => e.type === 'in')
    .reduce((sum, e) => sum + e.amount, 0);
  const totalOut = activeEntries
    .filter((e) => e.type === 'out')
    .reduce((sum, e) => sum + e.amount, 0);

  return (
    <div className="flex-1 flex flex-col h-full bg-[#F6F6F4] overflow-hidden">
      {/* Header */}
      <div className="px-4 sm:px-6 py-3.5 bg-white border-b border-zinc-200 shrink-0 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Wallet className="w-4 h-4 text-zinc-700" />
          <h2 className="text-base font-semibold text-zinc-900">Thu chi tiền mặt</h2>
        </div>

        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-zinc-400" />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="px-3 py-1.5 bg-white border border-zinc-300 rounded-lg text-sm font-medium text-zinc-800 focus:outline-none focus:border-zinc-900"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-4xl w-full mx-auto space-y-5">
        {/* Entry Creation Form */}
        <div className="bg-white rounded-lg p-5 border border-zinc-200 space-y-4">
          <h3 className="font-semibold text-zinc-900 text-sm">
            Ghi nhận khoản mới
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Type selector */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setType('out')}
                className={`py-2.5 px-4 rounded-lg border font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  type === 'out'
                    ? 'border-red-600 bg-red-50 text-red-700'
                    : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50'
                }`}
              >
                <ArrowDownCircle className="w-4 h-4 text-red-600" />
                <span>Chi tiền</span>
              </button>

              <button
                type="button"
                onClick={() => setType('in')}
                className={`py-2.5 px-4 rounded-lg border font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  type === 'in'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                    : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50'
                }`}
              >
                <ArrowUpCircle className="w-4 h-4 text-emerald-600" />
                <span>Thu ngoài</span>
              </button>
            </div>

            {/* Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Số tiền (VND) *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="Ví dụ: 50.000"
                  value={amountStr}
                  onChange={(e) => {
                    const parsed = parseVND(e.target.value);
                    setAmountStr(parsed > 0 ? formatVND(parsed, false) : '');
                    setErrorMsg(null);
                  }}
                  className="w-full px-3.5 py-2 bg-white border border-zinc-300 rounded-lg text-sm font-semibold text-zinc-900 focus:outline-none focus:border-zinc-900 tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Ghi chú *
                </label>
                <input
                  type="text"
                  placeholder="Ví dụ: Mua đá lạnh, Tiền lẻ..."
                  value={note}
                  onChange={(e) => {
                    setNote(e.target.value);
                    setErrorMsg(null);
                  }}
                  className="w-full px-3.5 py-2 bg-white border border-zinc-300 rounded-lg text-sm text-zinc-900 focus:outline-none focus:border-zinc-900"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700 text-xs font-medium">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2 text-emerald-700 text-xs font-medium">
                <Check className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2 text-sm disabled:opacity-40 cursor-pointer"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>Lưu khoản {type === 'out' ? 'Chi' : 'Thu'}</span>
            </button>
          </form>
        </div>

        {/* Totals Summary */}
        <div className="grid grid-cols-2 gap-3.5">
          <div className="p-4 bg-white border border-zinc-200 rounded-lg">
            <span className="text-xs font-medium text-zinc-500 block">
              Tổng Thu trong ngày
            </span>
            <span className="text-xl font-bold text-emerald-700 mt-1 block tabular-nums">
              +{formatVND(totalIn)}
            </span>
          </div>

          <div className="p-4 bg-white border border-zinc-200 rounded-lg">
            <span className="text-xs font-medium text-zinc-500 block">
              Tổng Chi trong ngày
            </span>
            <span className="text-xl font-bold text-red-600 mt-1 block tabular-nums">
              -{formatVND(totalOut)}
            </span>
          </div>
        </div>

        {/* Entries List */}
        <div className="space-y-2.5">
          <h3 className="font-semibold text-zinc-900 text-sm px-0.5">
            Danh sách thu chi ({entries.length})
          </h3>

          {isLoading ? (
            <div className="h-28 bg-zinc-200/70 animate-pulse rounded-lg" />
          ) : entries.length === 0 ? (
            <div className="p-8 bg-white rounded-lg border border-zinc-200 text-center text-zinc-500 text-sm">
              Chưa có khoản thu chi nào trong ngày này
            </div>
          ) : (
            entries.map((entry) => {
              const isVoid = entry.status === 'void';
              const isOut = entry.type === 'out';
              return (
                <div
                  key={entry.id}
                  className={`p-3.5 rounded-lg border flex items-center justify-between gap-3 ${
                    isVoid
                      ? 'bg-zinc-50 border-zinc-200 opacity-60'
                      : 'bg-white border-zinc-200'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        isVoid
                          ? 'bg-zinc-200 text-zinc-500'
                          : isOut
                          ? 'bg-red-50 text-red-600'
                          : 'bg-emerald-50 text-emerald-600'
                      }`}
                    >
                      {isOut ? <ArrowDownCircle className="w-4 h-4" /> : <ArrowUpCircle className="w-4 h-4" />}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`font-medium text-sm ${isVoid ? 'line-through text-zinc-500' : 'text-zinc-900'}`}>
                          {entry.note}
                        </span>
                        {isVoid && (
                          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-red-100 text-red-700">
                            Đã hủy
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-zinc-500 mt-0.5 flex items-center gap-2 tabular-nums">
                        <span>{formatVietnamTime(entry.created_at)}</span>
                        <span>·</span>
                        <span>{isOut ? 'Khoản chi' : 'Khoản thu'}</span>
                        {isVoid && entry.void_reason && (
                          <span className="text-red-500">({entry.void_reason})</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`text-sm sm:text-base font-semibold tabular-nums ${
                        isVoid
                          ? 'text-zinc-400 line-through'
                          : isOut
                          ? 'text-red-600'
                          : 'text-emerald-700'
                      }`}
                    >
                      {isOut ? `-${formatVND(entry.amount)}` : `+${formatVND(entry.amount)}`}
                    </span>

                    {!isVoid && (
                      <button
                        type="button"
                        onClick={() => setVoidingEntry(entry)}
                        className="p-1.5 text-zinc-400 hover:text-red-600 transition-colors cursor-pointer"
                        title="Hủy khoản này"
                      >
                        <Ban className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Void Modal */}
      {voidingEntry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-zinc-950/40"
            onClick={() => setVoidingEntry(null)}
          />
          <div className="relative bg-white rounded-xl p-5 max-w-sm w-full space-y-4 z-50 shadow-xl border border-zinc-200">
            <h4 className="font-semibold text-zinc-900 text-base">Hủy khoản thu/chi</h4>
            <p className="text-xs text-zinc-600">
              Bạn đang hủy: <b>{voidingEntry.note}</b> ({formatVND(voidingEntry.amount)})
            </p>
            <input
              type="text"
              placeholder="Nhập lý do hủy (bắt buộc)..."
              value={voidReason}
              onChange={(e) => setVoidReason(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-zinc-300 rounded-lg text-sm focus:outline-none focus:border-zinc-900"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setVoidingEntry(null)}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-300 hover:bg-zinc-50 cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={isVoiding}
                onClick={handleVoid}
                className="px-3.5 py-1.5 text-xs font-medium rounded-lg bg-red-600 hover:bg-red-700 text-white cursor-pointer"
              >
                {isVoiding ? 'Đang hủy...' : 'Xác nhận hủy'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

