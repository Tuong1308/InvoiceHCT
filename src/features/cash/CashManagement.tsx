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
    <div className="flex-1 flex flex-col h-full bg-canvas overflow-hidden">
      {/* Header */}
      <div className="px-4 sm:px-6 py-3 bg-surface border-b border-line shrink-0 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Wallet className="w-4 h-4 text-ink-muted" />
          <h2 className="text-base font-semibold text-ink">Thu chi tiền mặt</h2>
        </div>

        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-ink-muted" />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="min-h-[40px] px-3 py-1.5 bg-surface border border-line-strong rounded-[6px] text-sm font-medium text-ink focus:outline-none focus:border-brand"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-4xl w-full mx-auto space-y-6">
        {/* Entry Creation Form */}
        <section className="bg-surface rounded-[6px] p-5 border border-line space-y-4">
          <h3 className="font-semibold text-ink text-sm">
            Ghi nhận khoản mới
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Type selector */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setType('out')}
                className={`min-h-[44px] py-2.5 px-4 rounded-[6px] border font-medium text-sm flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer ${
                  type === 'out'
                    ? 'border-danger bg-danger-soft text-danger'
                    : 'border-line text-ink hover:bg-surface-muted'
                }`}
              >
                <ArrowDownCircle className="w-4 h-4 text-danger" />
                <span>Chi tiền</span>
              </button>

              <button
                type="button"
                onClick={() => setType('in')}
                className={`min-h-[44px] py-2.5 px-4 rounded-[6px] border font-medium text-sm flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer ${
                  type === 'in'
                    ? 'border-success bg-success-soft text-success'
                    : 'border-line text-ink hover:bg-surface-muted'
                }`}
              >
                <ArrowUpCircle className="w-4 h-4 text-success" />
                <span>Thu ngoài</span>
              </button>
            </div>

            {/* Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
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
                  className="w-full min-h-[44px] px-3.5 py-2 bg-surface border border-line-strong rounded-[6px] text-sm font-semibold text-ink focus:outline-none focus:border-brand tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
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
                  className="w-full min-h-[44px] px-3.5 py-2 bg-surface border border-line-strong rounded-[6px] text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 bg-danger-soft border border-danger/30 rounded-[6px] flex items-center gap-2 text-danger text-xs font-medium">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="p-3 bg-success-soft border border-success/30 rounded-[6px] flex items-center gap-2 text-success text-xs font-medium">
                <Check className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-[44px] py-2.5 bg-brand hover:bg-brand-hover text-brand-ink font-semibold rounded-[6px] transition-colors duration-150 flex items-center justify-center gap-2 text-sm disabled:opacity-40 cursor-pointer"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>Lưu khoản {type === 'out' ? 'Chi' : 'Thu'}</span>
            </button>
          </form>
        </section>

        {/* Totals Summary */}
        <section className="grid grid-cols-2 bg-surface border border-line rounded-[6px] divide-x divide-line">
          <div className="p-4">
            <span className="text-xs font-medium text-ink-muted block">
              Tổng Thu trong ngày
            </span>
            <span className="text-xl font-bold text-success mt-1 block tabular-nums">
              +{formatVND(totalIn)}
            </span>
          </div>

          <div className="p-4">
            <span className="text-xs font-medium text-ink-muted block">
              Tổng Chi trong ngày
            </span>
            <span className="text-xl font-bold text-danger mt-1 block tabular-nums">
              -{formatVND(totalOut)}
            </span>
          </div>
        </section>

        {/* Entries List */}
        <section className="space-y-2.5">
          <h3 className="font-semibold text-ink text-sm">
            Danh sách thu chi ({entries.length})
          </h3>

          {isLoading ? (
            <div className="h-28 bg-surface-muted rounded-[6px]" />
          ) : entries.length === 0 ? (
            <div className="p-8 bg-surface rounded-[6px] border border-line text-center text-ink-muted text-sm">
              Chưa có khoản thu chi nào trong ngày này
            </div>
          ) : (
            <div className="bg-surface border border-line rounded-[6px] divide-y divide-line">
              {entries.map((entry) => {
                const isVoid = entry.status === 'void';
                const isOut = entry.type === 'out';
                return (
                  <div
                    key={entry.id}
                    className={`p-3.5 flex items-center justify-between gap-3 ${
                      isVoid ? 'opacity-60' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-[6px] flex items-center justify-center shrink-0 ${
                          isVoid
                            ? 'bg-surface-muted text-ink-muted'
                            : isOut
                            ? 'bg-danger-soft text-danger'
                            : 'bg-success-soft text-success'
                        }`}
                      >
                        {isOut ? <ArrowDownCircle className="w-4 h-4" /> : <ArrowUpCircle className="w-4 h-4" />}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={`font-medium text-sm ${isVoid ? 'line-through text-ink-muted' : 'text-ink'}`}>
                            {entry.note}
                          </span>
                          {isVoid && (
                            <span className="px-2 py-0.5 rounded-[6px] text-xs font-medium bg-danger-soft text-danger">
                              Đã hủy
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-ink-muted mt-0.5 flex items-center gap-2 tabular-nums">
                          <span>{formatVietnamTime(entry.created_at)}</span>
                          <span>·</span>
                          <span>{isOut ? 'Khoản chi' : 'Khoản thu'}</span>
                          {isVoid && entry.void_reason && (
                            <span className="text-danger">({entry.void_reason})</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-sm sm:text-base font-semibold tabular-nums ${
                          isVoid
                            ? 'text-ink-muted line-through'
                            : isOut
                            ? 'text-danger'
                            : 'text-success'
                        }`}
                      >
                        {isOut ? `-${formatVND(entry.amount)}` : `+${formatVND(entry.amount)}`}
                      </span>

                      {!isVoid && (
                        <button
                          type="button"
                          onClick={() => setVoidingEntry(entry)}
                          className="w-10 h-10 flex items-center justify-center rounded-[6px] text-ink-muted hover:text-danger hover:bg-danger-soft transition-colors duration-150 cursor-pointer"
                          title="Hủy khoản này"
                          aria-label="Hủy khoản này"
                        >
                          <Ban className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Void Modal */}
      {voidingEntry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-ink/40"
            onClick={() => setVoidingEntry(null)}
          />
          <div className="relative bg-surface rounded-[10px] p-5 max-w-sm w-full space-y-4 z-50 shadow-overlay border border-line">
            <h4 className="font-semibold text-ink text-base">Hủy khoản thu/chi</h4>
            <p className="text-xs text-ink-muted">
              Bạn đang hủy: <b className="text-ink">{voidingEntry.note}</b> ({formatVND(voidingEntry.amount)})
            </p>
            <input
              type="text"
              placeholder="Nhập lý do hủy (bắt buộc)..."
              value={voidReason}
              onChange={(e) => setVoidReason(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 bg-surface border border-line-strong rounded-[6px] text-sm focus:outline-none focus:border-brand"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setVoidingEntry(null)}
                className="min-h-[40px] px-3.5 py-1.5 text-xs font-medium rounded-[6px] border border-line-strong hover:bg-surface-muted cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={isVoiding}
                onClick={handleVoid}
                className="min-h-[40px] px-3.5 py-1.5 text-xs font-medium rounded-[6px] bg-danger text-brand-ink cursor-pointer"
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

