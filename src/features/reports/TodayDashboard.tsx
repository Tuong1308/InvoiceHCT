import React, { useState, useEffect } from 'react';
import { BillWithItems, CashEntry, ShopSettings } from '../../types/database';
import { api } from '../../lib/api';
import { formatVND } from '../../lib/money';
import { getVietnamBusinessDate, formatVietnamTime } from '../../lib/date';
import { getIndustryConfig } from '../../lib/industry';
import { BillDetailModal } from '../bills/BillDetailModal';
import {
  TrendingUp,
  Banknote,
  QrCode,
  Receipt,
  ArrowDownCircle,
  ArrowUpCircle,
  Clock,
  ChevronRight,
  Coffee,
  Shirt,
} from 'lucide-react';

interface TodayDashboardProps {
  settings: ShopSettings;
}

export const TodayDashboard: React.FC<TodayDashboardProps> = ({ settings }) => {
  const industry = getIndustryConfig(settings.business_type);
  const ItemIcon = settings.business_type === 'fashion' ? Shirt : Coffee;
  const today = getVietnamBusinessDate();
  const [bills, setBills] = useState<BillWithItems[]>([]);
  const [cashEntries, setCashEntries] = useState<CashEntry[]>([]);
  const [selectedBill, setSelectedBill] = useState<BillWithItems | null>(null);

  const fetchData = async () => {
    try {
      const [fetchedBills, fetchedCash] = await Promise.all([
        api.getBills(today),
        api.getCashEntries(today),
      ]);
      setBills(fetchedBills);
      setCashEntries(fetchedCash);
    } catch (err) {
      console.error('Error fetching today dashboard data:', err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Realtime subscription
  useEffect(() => {
    const unsub = api.subscribeRealtime(() => {
      fetchData();
    });
    return () => unsub();
  }, []);

  // Metrics calculation
  const validBills = bills.filter((b) => b.status === 'paid');
  const totalRevenue = validBills.reduce((sum, b) => sum + b.total, 0);

  const cashSales = validBills
    .filter((b) => b.payment_method === 'cash')
    .reduce((sum, b) => sum + b.total, 0);

  const transferSales = validBills
    .filter((b) => b.payment_method === 'transfer')
    .reduce((sum, b) => sum + b.total, 0);

  const activeCashEntries = cashEntries.filter((e) => e.status === 'active');
  const cashIn = activeCashEntries
    .filter((e) => e.type === 'in')
    .reduce((sum, e) => sum + e.amount, 0);

  const cashOut = activeCashEntries
    .filter((e) => e.type === 'out')
    .reduce((sum, e) => sum + e.amount, 0);

  const netCash = cashSales + cashIn - cashOut;

  // Aggregate items sold
  const itemsMap: Record<string, { name: string; qty: number; total: number }> = {};
  for (const bill of validBills) {
    for (const item of bill.items) {
      if (!itemsMap[item.name_snapshot]) {
        itemsMap[item.name_snapshot] = { name: item.name_snapshot, qty: 0, total: 0 };
      }
      itemsMap[item.name_snapshot].qty += item.qty;
      itemsMap[item.name_snapshot].total += item.line_total;
    }
  }
  const topItems = Object.values(itemsMap).sort((a, b) => b.qty - a.qty);

  // Combined timeline of bills and cash entries
  type TimelineItem =
    | { kind: 'bill'; data: BillWithItems; time: string }
    | { kind: 'cash'; data: CashEntry; time: string };

  const timeline: TimelineItem[] = [
    ...bills.map((b) => ({ kind: 'bill' as const, data: b, time: b.created_at })),
    ...cashEntries.map((c) => ({ kind: 'cash' as const, data: c, time: c.created_at })),
  ].sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());

  return (
    <div className="flex-1 flex flex-col h-full bg-canvas overflow-hidden">
      {/* Header */}
      <div className="px-4 sm:px-6 py-3 bg-surface border-b border-line shrink-0 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-ink-muted" />
          <h2 className="text-base font-semibold text-ink">Doanh thu hôm nay</h2>
        </div>
        <span className="text-xs font-medium text-ink-muted tabular-nums">
          Cập nhật theo thời gian thực
        </span>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-6">
        {/* Hero Revenue + Stat Strip */}
        <section className="bg-surface border border-line rounded-[6px] divide-y divide-line">
          <div className="p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-xs font-medium text-ink-muted block">
                Tổng doanh thu hôm nay
              </span>
              <span className="text-3xl font-bold text-brand block tabular-nums mt-1">
                {formatVND(totalRevenue)}
              </span>
            </div>
            <span className="text-xs text-ink-muted tabular-nums">
              Từ {validBills.length} đơn hàng hợp lệ
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-line">
            <div className="p-4 space-y-1.5 tabular-nums">
              <span className="text-xs font-medium text-ink-muted block">
                Kênh thanh toán
              </span>
              <div className="flex justify-between items-center text-xs">
                <span className="flex items-center gap-1.5 text-ink-muted">
                  <Banknote className="w-3.5 h-3.5 text-success" /> Tiền mặt
                </span>
                <span className="font-semibold text-ink">{formatVND(cashSales)}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="flex items-center gap-1.5 text-ink-muted">
                  <QrCode className="w-3.5 h-3.5 text-info" /> Chuyển khoản
                </span>
                <span className="font-semibold text-ink">{formatVND(transferSales)}</span>
              </div>
            </div>

            <div className="p-4 space-y-1.5 tabular-nums">
              <span className="text-xs font-medium text-ink-muted block">
                Thu / Chi quỹ tiền mặt
              </span>
              <div className="flex justify-between items-center text-xs">
                <span className="text-ink-muted">Thu ngoài</span>
                <span className="font-semibold text-success">+{formatVND(cashIn)}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-ink-muted">Chi tiền</span>
                <span className="font-semibold text-danger">-{formatVND(cashOut)}</span>
              </div>
            </div>

            <div className="p-4 space-y-1">
              <span className="text-xs font-medium text-ink-muted block">
                Tiền mặt ròng (trong két)
              </span>
              <span className="text-xl font-bold text-ink block tabular-nums">{formatVND(netCash)}</span>
              <span className="text-xs text-ink-muted block">
                Tiền mặt bán + Thu − Chi
              </span>
            </div>
          </div>
        </section>

        {/* Section 2: Split columns - Top items sold vs Activity timeline */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top Selling Products */}
          <div className="bg-surface rounded-[6px] p-5 border border-line flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <ItemIcon className="w-4 h-4 text-ink-muted" />
                <h3 className="font-semibold text-ink text-sm">
                  {industry.itemsSoldTitle} hôm nay
                </h3>
              </div>
              <span className="text-xs text-ink-muted tabular-nums">{topItems.length} {industry.itemWord}</span>
            </div>

            {topItems.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-ink-muted text-center">
                <ItemIcon className="w-8 h-8 stroke-1 text-line-strong mb-2" />
                <p className="text-sm text-ink-muted">Chưa bán được {industry.itemWord} nào hôm nay</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-line text-ink-muted text-xs font-medium">
                      <th className="py-2 font-medium">{industry.itemNameLabel}</th>
                      <th className="py-2 text-center font-medium">SL</th>
                      <th className="py-2 text-right font-medium">Doanh số</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {topItems.map((item, idx) => (
                      <tr key={idx} className="hover:bg-surface-muted">
                        <td className="py-2.5 font-medium text-ink">{item.name}</td>
                        <td className="py-2.5 text-center font-semibold text-ink tabular-nums">
                          {item.qty}
                        </td>
                        <td className="py-2.5 text-right font-semibold text-ink tabular-nums">
                          {formatVND(item.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Activity Timeline */}
          <div className="bg-surface rounded-[6px] p-5 border border-line flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-ink-muted" />
                <h3 className="font-semibold text-ink text-sm">
                  Dòng thời gian hoạt động
                </h3>
              </div>
              <span className="text-xs text-ink-muted">Mới nhất ở trên</span>
            </div>

            {timeline.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-ink-muted text-center">
                <Clock className="w-8 h-8 stroke-1 text-line-strong mb-2" />
                <p className="text-sm text-ink-muted">Chưa có giao dịch nào trong ngày</p>
              </div>
            ) : (
              <div className="divide-y divide-line max-h-[420px] overflow-y-auto">
                {timeline.map((item) => {
                  if (item.kind === 'bill') {
                    const bill = item.data;
                    const isVoid = bill.status === 'void';
                    return (
                      <div
                        key={`bill-${bill.id}`}
                        onClick={() => setSelectedBill(bill)}
                        className={`py-3 px-2 rounded-[6px] transition-colors duration-150 cursor-pointer flex items-center justify-between gap-3 ${
                          isVoid
                            ? 'opacity-65 hover:bg-danger-soft/50'
                            : 'hover:bg-surface-muted'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-8 h-8 rounded-[6px] flex items-center justify-center shrink-0 ${
                              isVoid ? 'bg-danger-soft text-danger' : 'bg-surface-muted text-ink-muted'
                            }`}
                          >
                            <Receipt className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 truncate">
                            <div className="flex items-center gap-1.5">
                              <span className={`font-mono text-xs font-semibold ${isVoid ? 'line-through text-ink-muted' : 'text-ink'}`}>
                                {bill.code}
                              </span>
                              {isVoid && (
                                <span className="text-xs text-danger font-medium bg-danger-soft px-1.5 py-0.5 rounded-[6px]">
                                  Đã hủy
                                </span>
                              )}
                            </div>
                            <span className="text-xs text-ink-muted tabular-nums">
                              {formatVietnamTime(bill.created_at)} · {bill.payment_method === 'cash' ? 'Tiền mặt' : 'Chuyển khoản'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`text-sm font-semibold tabular-nums ${isVoid ? 'line-through text-ink-muted' : 'text-ink'}`}>
                            {formatVND(bill.total)}
                          </span>
                          <ChevronRight className="w-4 h-4 text-ink-muted" />
                        </div>
                      </div>
                    );
                  } else {
                    const cash = item.data;
                    const isVoid = cash.status === 'void';
                    const isOut = cash.type === 'out';
                    return (
                      <div
                        key={`cash-${cash.id}`}
                        className={`py-3 px-2 flex items-center justify-between gap-3 ${
                          isVoid ? 'opacity-60' : ''
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-8 h-8 rounded-[6px] flex items-center justify-center shrink-0 ${
                              isOut ? 'bg-danger-soft text-danger' : 'bg-success-soft text-success'
                            }`}
                          >
                            {isOut ? <ArrowDownCircle className="w-4 h-4" /> : <ArrowUpCircle className="w-4 h-4" />}
                          </div>
                          <div className="min-w-0 truncate">
                            <span className={`text-xs font-medium block truncate ${isVoid ? 'line-through text-ink-muted' : 'text-ink'}`}>
                              {cash.note}
                            </span>
                            <span className="text-xs text-ink-muted tabular-nums">
                              {formatVietnamTime(cash.created_at)} · {isOut ? 'Khoản chi' : 'Khoản thu'}
                            </span>
                          </div>
                        </div>

                        <span
                          className={`text-sm font-semibold tabular-nums ${
                            isVoid
                              ? 'line-through text-ink-muted'
                              : isOut
                              ? 'text-danger'
                              : 'text-success'
                          }`}
                        >
                          {isOut ? `-${formatVND(cash.amount)}` : `+${formatVND(cash.amount)}`}
                        </span>
                      </div>
                    );
                  }
                })}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Bill Detail Modal */}
      <BillDetailModal
        bill={selectedBill}
        settings={settings}
        isOpen={Boolean(selectedBill)}
        onClose={() => setSelectedBill(null)}
        onBillUpdated={fetchData}
      />
    </div>
  );
};

