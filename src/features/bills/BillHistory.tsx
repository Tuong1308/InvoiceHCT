import React, { useState, useEffect } from 'react';
import { BillWithItems, ShopSettings } from '../../types/database';
import { api } from '../../lib/api';
import { splitBillItemName } from '../../lib/billItem';
import { formatVND } from '../../lib/money';
import { getVietnamBusinessDate, formatVietnamTime } from '../../lib/date';
import { BillDetailModal } from './BillDetailModal';
import { Search, Calendar, Receipt, ChevronRight, Ban } from 'lucide-react';

interface BillHistoryProps {
  settings: ShopSettings;
}

export const BillHistory: React.FC<BillHistoryProps> = ({ settings }) => {
  const isFashion = settings.business_type === 'fashion';
  const [date, setDate] = useState<string>(getVietnamBusinessDate());
  const [filterMethod, setFilterMethod] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchCode, setSearchCode] = useState<string>('');

  const [bills, setBills] = useState<BillWithItems[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedBill, setSelectedBill] = useState<BillWithItems | null>(null);

  const fetchBills = async () => {
    try {
      setIsLoading(true);
      const data = await api.getBills(date, filterMethod, filterStatus, searchCode);
      setBills(data);
    } catch (err) {
      console.error('Error fetching bills:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBills();
  }, [date, filterMethod, filterStatus, searchCode]);

  // Realtime subscription
  useEffect(() => {
    const unsubscribe = api.subscribeRealtime(() => {
      fetchBills();
    });
    return () => unsubscribe();
  }, [date, filterMethod, filterStatus, searchCode]);

  return (
    <div className="flex-1 flex flex-col h-full bg-canvas overflow-hidden">
      {/* Top filter bar */}
      <div className="p-4 bg-surface border-b border-line shrink-0 space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-ink-muted" />
            <h2 className="text-base font-semibold text-ink">Lịch sử hóa đơn</h2>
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

        {/* Search & Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {/* Search by code */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none" />
            <input
              type="text"
              placeholder="Tìm theo mã đơn (vd: 141126-001)..."
              value={searchCode}
              onChange={(e) => setSearchCode(e.target.value)}
              className="w-full min-h-[40px] pl-9 pr-3 py-2 bg-surface-muted border border-line rounded-[6px] text-xs sm:text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:bg-surface focus:border-brand transition-colors duration-150"
            />
          </div>

          {/* Payment method filter */}
          <select
            value={filterMethod}
            onChange={(e) => setFilterMethod(e.target.value)}
            className="min-h-[40px] px-3 py-2 bg-surface-muted border border-line rounded-[6px] text-xs sm:text-sm font-medium text-ink focus:outline-none focus:bg-surface focus:border-brand"
          >
            <option value="all">Phương thức: Tất cả</option>
            <option value="cash">Tiền mặt</option>
            <option value="transfer">Chuyển khoản</option>
          </select>

          {/* Status filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="min-h-[40px] px-3 py-2 bg-surface-muted border border-line rounded-[6px] text-xs sm:text-sm font-medium text-ink focus:outline-none focus:bg-surface focus:border-brand"
          >
            <option value="all">Trạng thái: Tất cả</option>
            <option value="paid">Hợp lệ (Đã thanh toán)</option>
            <option value="void">Đã hủy</option>
          </select>
        </div>
      </div>

      {/* Bill List */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-5xl w-full mx-auto">
        {isLoading ? (
          <div className="space-y-2.5">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-16 bg-surface-muted rounded-[6px]" />
            ))}
          </div>
        ) : bills.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-ink-muted text-center">
            <Receipt className="w-10 h-10 stroke-[1.2] text-line-strong mb-2" />
            <p className="font-medium text-sm text-ink">Không tìm thấy hóa đơn nào</p>
            <p className="text-xs text-ink-muted mt-1">Thử thay đổi bộ lọc hoặc ngày tìm kiếm</p>
          </div>
        ) : (
          <div className="bg-surface border border-line rounded-[6px] divide-y divide-line">
            {bills.map((bill) => {
              const isVoid = bill.status === 'void';
              return (
                <div
                  key={bill.id}
                  onClick={() => setSelectedBill(bill)}
                  className={`p-3.5 sm:px-4 transition-colors duration-150 cursor-pointer select-none flex items-center justify-between gap-3 ${
                    isVoid
                      ? 'bg-danger-soft/40 opacity-75 hover:bg-danger-soft/60'
                      : 'hover:bg-surface-muted'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-[6px] flex items-center justify-center shrink-0 ${
                        isVoid ? 'bg-danger-soft text-danger' : 'bg-surface-muted text-ink-muted'
                      }`}
                    >
                      {isVoid ? <Ban className="w-4 h-4" /> : <Receipt className="w-4 h-4" />}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`font-mono font-semibold text-sm ${isVoid ? 'line-through text-ink-muted' : 'text-ink'}`}>
                          {bill.code}
                        </span>
                        {isVoid ? (
                          <span className="px-2 py-0.5 rounded-[6px] text-xs font-medium bg-danger-soft text-danger">
                            Đã hủy
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-[6px] text-xs font-medium bg-surface-muted text-ink-muted">
                            {bill.payment_method === 'cash' ? 'Tiền mặt' : 'Chuyển khoản'}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-ink-muted mt-0.5 flex items-center gap-2 tabular-nums">
                        <span>{formatVietnamTime(bill.created_at)}</span>
                        <span>·</span>
                        <span>{bill.items.length} món</span>
                        {isVoid && bill.void_reason && (
                          <span className="text-danger truncate max-w-[160px]">
                            ({bill.void_reason})
                          </span>
                        )}
                      </div>
                      {isFashion && bill.items.length > 0 && (
                        <ul className="mt-1.5 space-y-0.5 text-xs text-ink">
                          {bill.items.map((item) => {
                            const { name, size } = splitBillItemName(item.name_snapshot);

                            return (
                              <li key={item.id}>
                                {item.qty}× {name}{' '}
                                <span className="font-medium text-ink-muted">
                                  · {size ? `Size ${size}` : 'Chưa ghi size'}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span
                      className={`text-sm sm:text-base font-semibold tabular-nums ${
                        isVoid ? 'text-ink-muted line-through' : 'text-ink'
                      }`}
                    >
                      {formatVND(bill.total)}
                    </span>
                    <ChevronRight className="w-4 h-4 text-ink-muted" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bill Detail Modal */}
      <BillDetailModal
        bill={selectedBill}
        settings={settings}
        isOpen={Boolean(selectedBill)}
        onClose={() => setSelectedBill(null)}
        onBillUpdated={fetchBills}
      />
    </div>
  );
};

