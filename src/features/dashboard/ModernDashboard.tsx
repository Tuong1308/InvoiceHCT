import React, { useState, useEffect, useMemo } from 'react';
import { BillWithItems, CashEntry, ShopSettings, DayNote } from '../../types/database';
import { api } from '../../lib/api';
import { formatVND, parseVND } from '../../lib/money';
import {
  getVietnamBusinessDate,
  addDaysToYmd,
  formatVietnamTime,
  formatVietnamDate,
} from '../../lib/date';
import { removeVietnameseTones } from '../../lib/search';
import { getIndustryConfig } from '../../lib/industry';
import { BillDetailModal } from '../bills/BillDetailModal';
import {
  ShoppingBag,
  Receipt,
  QrCode,
  Banknote,
  Search,
  ChevronRight,
  Save,
  RefreshCw,
  Menu,
} from 'lucide-react';

interface ModernDashboardProps {
  settings: ShopSettings;
  onNavigateToPos?: () => void;
  onNavigateToBills?: () => void;
  onNavigateToCash?: () => void;
  onNavigateToSummary?: () => void;
  onOpenDrawer?: () => void;
}

type PeriodFilter = 'today' | 'yesterday' | '7days' | '30days' | 'this_month';

export const ModernDashboard: React.FC<ModernDashboardProps> = ({
  settings,
  onNavigateToPos,
  onNavigateToBills,
  onNavigateToCash,
  onNavigateToSummary,
  onOpenDrawer,
}) => {
  const industry = getIndustryConfig(settings.business_type);
  const todayStr = getVietnamBusinessDate();

  // Period Selection
  const [period, setPeriod] = useState<PeriodFilter>('today');

  // Data State
  const [bills, setBills] = useState<BillWithItems[]>([]);
  const [cashEntries, setCashEntries] = useState<CashEntry[]>([]);
  const [prevBills, setPrevBills] = useState<BillWithItems[]>([]);
  const [todayBills, setTodayBills] = useState<BillWithItems[]>([]);
  const [todayCashEntries, setTodayCashEntries] = useState<CashEntry[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Search filter for recent orders
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Selected bill for detail modal
  const [selectedBill, setSelectedBill] = useState<BillWithItems | null>(null);

  // Quick cash count state (drawer reconciliation)
  const [countedCashStr, setCountedCashStr] = useState<string>('');
  const [closingNote, setClosingNote] = useState<string>('');
  const [lastSavedNote, setLastSavedNote] = useState<DayNote | null>(null);
  const [isSavingNote, setIsSavingNote] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [lastUpdatedTime, setLastUpdatedTime] = useState<string>(() =>
    new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
  );

  // Compute active date range based on period (strictly in Vietnam YYYY-MM-DD calendar)
  const { startDate, endDate, prevStartDate, prevEndDate, periodLabel } = useMemo(() => {
    if (period === 'today') {
      const yesterdayStr = addDaysToYmd(todayStr, -1);
      return {
        startDate: todayStr,
        endDate: todayStr,
        prevStartDate: yesterdayStr,
        prevEndDate: yesterdayStr,
        periodLabel: `Hôm nay (${formatVietnamDate(todayStr)})`,
      };
    }

    if (period === 'yesterday') {
      const yStr = addDaysToYmd(todayStr, -1);
      const dbStr = addDaysToYmd(todayStr, -2);
      return {
        startDate: yStr,
        endDate: yStr,
        prevStartDate: dbStr,
        prevEndDate: dbStr,
        periodLabel: `Hôm qua (${formatVietnamDate(yStr)})`,
      };
    }

    if (period === '7days') {
      return {
        startDate: addDaysToYmd(todayStr, -6),
        endDate: todayStr,
        prevStartDate: addDaysToYmd(todayStr, -13),
        prevEndDate: addDaysToYmd(todayStr, -7),
        periodLabel: '7 ngày qua',
      };
    }

    if (period === '30days') {
      return {
        startDate: addDaysToYmd(todayStr, -29),
        endDate: todayStr,
        prevStartDate: addDaysToYmd(todayStr, -59),
        prevEndDate: addDaysToYmd(todayStr, -30),
        periodLabel: '30 ngày qua',
      };
    }

    // this_month
    const [y, m] = todayStr.split('-').map(Number);
    const monthPrefix = `${y}-${String(m).padStart(2, '0')}`;
    const lastDayNum = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const prevYear = m === 1 ? y - 1 : y;
    const prevMonth = m === 1 ? 12 : m - 1;
    const prevPrefix = `${prevYear}-${String(prevMonth).padStart(2, '0')}`;
    const prevLastDayNum = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();

    return {
      startDate: `${monthPrefix}-01`,
      endDate: `${monthPrefix}-${String(lastDayNum).padStart(2, '0')}`,
      prevStartDate: `${prevPrefix}-01`,
      prevEndDate: `${prevPrefix}-${String(prevLastDayNum).padStart(2, '0')}`,
      periodLabel: `Tháng ${m}/${y}`,
    };
  }, [period, todayStr]);

  // Fetch Data
  const fetchData = async () => {
    try {
      setIsLoading(true);
      const isTodayOnly = startDate === todayStr && endDate === todayStr;
      const [b, c, pb, dn, tb, tc] = await Promise.all([
        api.getBills({ startDate, endDate }),
        api.getCashEntries({ startDate, endDate }),
        api.getBills({ startDate: prevStartDate, endDate: prevEndDate }),
        api.getDayNote(todayStr),
        isTodayOnly ? Promise.resolve(null) : api.getBills(todayStr),
        isTodayOnly ? Promise.resolve(null) : api.getCashEntries(todayStr),
      ]);
      setBills(b);
      setCashEntries(c);
      setPrevBills(pb);
      setTodayBills(tb ?? b);
      setTodayCashEntries(tc ?? c);
      setLastUpdatedTime(
        new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
      );
      setLastSavedNote(dn);
      // Requirement: Input always resets on reload/F5
      setCountedCashStr('');
      setClosingNote('');
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [startDate, endDate]);

  // Realtime subscription
  useEffect(() => {
    const unsub = api.subscribeRealtime(() => {
      fetchData();
    });
    return () => unsub();
  }, [startDate, endDate]);

  // Financial Calculations
  const validBills = bills.filter((b) => b.status === 'paid');
  const voidBills = bills.filter((b) => b.status === 'void');

  const totalRevenue = validBills.reduce((sum, b) => sum + b.total, 0);
  const cashSales = validBills
    .filter((b) => b.payment_method === 'cash')
    .reduce((sum, b) => sum + b.total, 0);
  const transferSales = validBills
    .filter((b) => b.payment_method === 'transfer')
    .reduce((sum, b) => sum + b.total, 0);

  // Cash In / Out
  const activeCashEntries = cashEntries.filter((e) => e.status === 'active');
  const totalIn = activeCashEntries
    .filter((e) => e.type === 'in')
    .reduce((sum, e) => sum + e.amount, 0);
  const totalOut = activeCashEntries
    .filter((e) => e.type === 'out')
    .reduce((sum, e) => sum + e.amount, 0);

  const netCash = cashSales + totalIn - totalOut;

  // Average Order Value (AOV)
  const aov = validBills.length > 0 ? Math.round(totalRevenue / validBills.length) : 0;

  // Comparison vs previous period
  const prevValidBills = prevBills.filter((b) => b.status === 'paid');
  const prevRevenue = prevValidBills.reduce((sum, b) => sum + b.total, 0);
  const revenueGrowthPct =
    prevRevenue > 0
      ? Math.round(((totalRevenue - prevRevenue) / prevRevenue) * 100)
      : totalRevenue > 0
      ? 100
      : 0;

  const prevOrderCount = prevValidBills.length;
  const orderGrowthPct =
    prevOrderCount > 0
      ? Math.round(((validBills.length - prevOrderCount) / prevOrderCount) * 100)
      : validBills.length > 0
      ? 100
      : 0;

  // Aggregated Items Sold (Top 5 Best Sellers)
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
  const topProducts = Object.values(itemsMap).sort((a, b) => b.qty - a.qty);
  const maxProductQty = topProducts.length > 0 ? topProducts[0].qty : 1;

  // Hourly Breakdown (from 06:00 to 22:00)
  const hourlyData = useMemo(() => {
    const hours = Array.from({ length: 17 }, (_, i) => i + 6); // 6 to 22
    const data = hours.map((h) => ({
      hour: h,
      label: `${String(h).padStart(2, '0')}:00`,
      revenue: 0,
      orders: 0,
    }));

    for (const bill of validBills) {
      const date = new Date(bill.created_at);
      // Vietnam timezone offset (UTC+7)
      const vnHour = (date.getUTCHours() + 7) % 24;
      const target = data.find((d) => d.hour === vnHour);
      if (target) {
        target.revenue += bill.total;
        target.orders += 1;
      }
    }
    return data;
  }, [validBills]);

  const maxHourlyRevenue = Math.max(...hourlyData.map((d) => d.revenue), 100000);

  // Payment Method Percentages for Donut Chart
  const cashPct = totalRevenue > 0 ? Math.round((cashSales / totalRevenue) * 100) : 0;
  const transferPct = totalRevenue > 0 ? 100 - cashPct : 0;

  // Filtered Recent Orders
  const filteredBills = useMemo(() => {
    let result = [...bills];
    if (searchQuery.trim()) {
      const q = removeVietnameseTones(searchQuery.trim().toLowerCase());
      result = result.filter((b) => {
        const matchCode = b.code.toLowerCase().includes(q);
        const matchItem = b.items.some((i) =>
          removeVietnameseTones(i.name_snapshot.toLowerCase()).includes(q)
        );
        return matchCode || matchItem;
      });
    }
    return result.slice(0, 7); // Display top 7 recent orders
  }, [bills, searchQuery]);

  // Today's net cash specifically for "Kiểm két & Chốt ca" (always scoped to todayStr)
  const todayCashSales = todayBills
    .filter((b) => b.status === 'paid' && b.payment_method === 'cash')
    .reduce((sum, b) => sum + b.total, 0);
  const todayCashIn = todayCashEntries
    .filter((e) => e.status === 'active' && e.type === 'in')
    .reduce((sum, e) => sum + e.amount, 0);
  const todayCashOut = todayCashEntries
    .filter((e) => e.status === 'active' && e.type === 'out')
    .reduce((sum, e) => sum + e.amount, 0);
  const todayNetCash = todayCashSales + todayCashIn - todayCashOut;

  // Drawer Reconciliation calculation
  const countedCash = countedCashStr !== '' ? parseVND(countedCashStr) : null;
  const discrepancy = countedCash !== null ? countedCash - todayNetCash : null;

  const handleSaveDayNote = async () => {
    if (countedCash === null) {
      alert('Vui lòng nhập số tiền đếm thực tế trong két');
      return;
    }
    try {
      setIsSavingNote(true);
      const updated = await api.saveDayNote(todayStr, countedCash, closingNote.trim() || null);
      setLastSavedNote(updated);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      alert('Lỗi khi lưu chốt két');
    } finally {
      setIsSavingNote(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-canvas overflow-hidden font-sans">
      {/* Top Bar */}
      <header className="h-14 bg-surface border-b border-line px-4 sm:px-6 flex items-center justify-between shrink-0 z-10">
        <div className="flex items-center gap-3">
          {onOpenDrawer && (
            <button
              onClick={onOpenDrawer}
              className="w-11 h-11 flex items-center justify-center rounded-[6px] border border-line bg-surface hover:bg-surface-muted text-ink transition-colors duration-150 cursor-pointer"
              title="Mở menu"
              aria-label="Mở menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-base font-semibold text-ink">
                Tổng quan
              </h1>
              <span className="hidden sm:inline text-xs text-ink-muted tabular-nums">
                · Cập nhật lúc {lastUpdatedTime}
              </span>
            </div>
            <p className="text-xs text-ink-muted hidden sm:block">
              {settings.shop_name} · {periodLabel}
            </p>
          </div>
        </div>

        {/* Period Selector & Action */}
        <div className="flex items-center gap-2">
          <div className="hidden md:flex items-center bg-surface-muted p-1 rounded-[6px] text-xs font-medium text-ink-muted border border-line">
            <button
              type="button"
              onClick={() => setPeriod('today')}
              className={`min-h-[36px] px-3 py-1.5 rounded-[6px] transition-colors duration-150 cursor-pointer ${
                period === 'today' ? 'bg-surface text-ink font-semibold' : 'hover:text-ink'
              }`}
            >
              Hôm nay
            </button>
            <button
              type="button"
              onClick={() => setPeriod('yesterday')}
              className={`min-h-[36px] px-3 py-1.5 rounded-[6px] transition-colors duration-150 cursor-pointer ${
                period === 'yesterday' ? 'bg-surface text-ink font-semibold' : 'hover:text-ink'
              }`}
            >
              Hôm qua
            </button>
            <button
              type="button"
              onClick={() => setPeriod('7days')}
              className={`min-h-[36px] px-3 py-1.5 rounded-[6px] transition-colors duration-150 cursor-pointer ${
                period === '7days' ? 'bg-surface text-ink font-semibold' : 'hover:text-ink'
              }`}
            >
              7 ngày
            </button>
            <button
              type="button"
              onClick={() => setPeriod('this_month')}
              className={`min-h-[36px] px-3 py-1.5 rounded-[6px] transition-colors duration-150 cursor-pointer ${
                period === 'this_month' ? 'bg-surface text-ink font-semibold' : 'hover:text-ink'
              }`}
            >
              Tháng này
            </button>
          </div>

          <button
            type="button"
            onClick={fetchData}
            className="w-11 h-11 flex items-center justify-center rounded-[6px] border border-line bg-surface hover:bg-surface-muted text-ink-muted hover:text-ink transition-colors duration-150 cursor-pointer"
            title="Làm mới dữ liệu"
            aria-label="Làm mới dữ liệu"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>

          {onNavigateToPos && (
            <button
              type="button"
              onClick={onNavigateToPos}
              className="min-h-[44px] flex items-center gap-2 px-4 py-2 bg-brand hover:bg-brand-hover text-brand-ink rounded-[6px] text-sm font-semibold transition-colors duration-150 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Bán hàng</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 max-w-[1360px] w-full mx-auto">
        {/* ROW 1: Hero Revenue + Compact Stat Strip */}
        <section className="bg-surface border-y sm:border border-line sm:rounded-[6px] divide-y divide-line">
          {/* Primary Hero Metric: Doanh thu */}
          <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-medium text-ink-muted block">
                Doanh thu · {periodLabel}
              </span>
              <div className="text-3xl sm:text-4xl font-bold text-brand tabular-nums mt-1">
                {formatVND(totalRevenue)}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-ink-muted tabular-nums">
              <span>
                Tiền mặt: <strong className="text-ink font-semibold">{formatVND(cashSales)}</strong>
              </span>
              <span>
                Chuyển khoản: <strong className="text-ink font-semibold">{formatVND(transferSales)}</strong>
              </span>
              <span className={revenueGrowthPct >= 0 ? 'text-success font-medium' : 'text-danger font-medium'}>
                So kỳ trước: {revenueGrowthPct >= 0 ? `+${revenueGrowthPct}%` : `${revenueGrowthPct}%`}
              </span>
            </div>
          </div>

          {/* Secondary Stats Row with Dividers */}
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-line">
            <div className="p-4 sm:px-6 flex items-center justify-between gap-3">
              <div>
                <span className="text-xs text-ink-muted block">Tiền mặt ròng (Két)</span>
                <span className="text-lg font-bold text-ink tabular-nums mt-0.5 block">
                  {formatVND(netCash)}
                </span>
                <span className="text-xs text-ink-muted tabular-nums">
                  Thu {formatVND(totalIn, false)} − Chi {formatVND(totalOut, false)}
                </span>
              </div>
              {onNavigateToCash && (
                <button
                  type="button"
                  onClick={onNavigateToCash}
                  className="min-h-[36px] px-2.5 py-1 rounded-[6px] bg-surface-muted hover:bg-line text-ink text-xs font-medium cursor-pointer transition-colors duration-150 shrink-0"
                >
                  Sổ quỹ →
                </button>
              )}
            </div>

            <div className="p-4 sm:px-6">
              <span className="text-xs text-ink-muted block">Đơn hoàn thành</span>
              <div className="flex items-baseline gap-2 mt-0.5 tabular-nums">
                <span className="text-lg font-bold text-ink">{validBills.length} đơn</span>
                <span className="text-xs text-ink-muted">
                  ({voidBills.length > 0 ? `${voidBills.length} hủy` : '0 hủy'})
                </span>
              </div>
              <span className={`text-xs tabular-nums ${orderGrowthPct >= 0 ? 'text-success' : 'text-danger'}`}>
                {orderGrowthPct >= 0 ? `+${orderGrowthPct}%` : `${orderGrowthPct}%`} so kỳ trước
              </span>
            </div>

            <div className="p-4 sm:px-6">
              <span className="text-xs text-ink-muted block">Giá trị trung bình / đơn</span>
              <span className="text-lg font-bold text-ink tabular-nums mt-0.5 block">
                {formatVND(aov)}
              </span>
              <span className="text-xs text-ink-muted tabular-nums">
                {validBills.length > 0
                  ? `~${Math.round(
                      validBills.reduce(
                        (sum, b) => sum + b.items.reduce((s, i) => s + i.qty, 0),
                        0
                      ) / validBills.length
                    )} ${industry.itemWord}/đơn`
                  : `0 ${industry.itemWord}`}
              </span>
            </div>
          </div>
        </section>

        {/* ROW 2: CHARTS (2/3 Bar Chart + 1/3 Payment Breakdown) */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Chart (2/3): Doanh thu theo khung giờ */}
          <div className="lg:col-span-2 bg-surface rounded-[6px] p-5 border border-line flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="font-semibold text-ink text-sm">
                  Doanh thu theo khung giờ
                </h3>
                <p className="text-xs text-ink-muted mt-0.5">
                  Từ 06:00 đến 22:00
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs text-ink-muted">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-[2px] bg-brand" />
                  <span>Giờ cao điểm</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-[2px] bg-line-strong" />
                  <span>Giờ khác</span>
                </div>
              </div>
            </div>

            {/* Custom Interactive Chart */}
            <div className="w-full h-52 pt-4">
              <div className="h-full w-full flex items-end gap-1.5 sm:gap-2">
                {hourlyData.map((d) => {
                  const heightPct = Math.round((d.revenue / maxHourlyRevenue) * 100);
                  const isPeak = d.revenue > 0 && d.revenue === maxHourlyRevenue;
                  return (
                    <div
                      key={d.hour}
                      className="flex-1 h-full flex flex-col items-center justify-end group relative"
                    >
                      {/* Tooltip on hover */}
                      <div className="opacity-0 group-hover:opacity-100 pointer-events-none absolute -top-11 z-20 bg-ink text-surface text-xs font-medium py-1 px-2.5 rounded-[6px] whitespace-nowrap shadow-overlay transition-opacity duration-150 flex flex-col items-center tabular-nums">
                        <span>
                          {d.label}: {formatVND(d.revenue)}
                        </span>
                        <span className="text-surface/70 text-xs">
                          {d.orders} đơn
                        </span>
                      </div>

                      {/* Bar Container */}
                      <div className="w-full bg-surface-muted rounded-t-[2px] h-full flex items-end justify-center overflow-hidden">
                        <div
                          style={{ height: `${Math.max(heightPct, d.revenue > 0 ? 6 : 2)}%` }}
                          className={`w-full transition-colors duration-150 rounded-t-[2px] ${
                            isPeak
                              ? 'bg-brand'
                              : d.revenue > 0
                              ? 'bg-ink-muted/60 group-hover:bg-brand'
                              : 'bg-line'
                          }`}
                        />
                      </div>

                      {/* X-axis Label */}
                      <span className="text-xs text-ink-muted mt-2 tabular-nums">
                        {d.hour % 2 === 0 ? `${d.hour}h` : ''}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Chart (1/3): Phương thức thanh toán */}
          <div className="bg-surface rounded-[6px] p-5 border border-line flex flex-col justify-between">
            <div>
              <h3 className="font-semibold text-ink text-sm">
                Phương thức thanh toán
              </h3>
              <p className="text-xs text-ink-muted mt-0.5">Tỷ lệ tiền mặt và chuyển khoản</p>
            </div>

            {/* SVG Donut */}
            <div className="flex flex-col items-center justify-center my-4">
              <div className="relative w-36 h-36 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="transparent"
                    stroke="var(--color-surface-muted)"
                    strokeWidth="12"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="transparent"
                    stroke="var(--color-brand)"
                    strokeWidth="12"
                    strokeDasharray={`${(cashPct * 251.2) / 100} 251.2`}
                    strokeDashoffset="0"
                    className="transition-all duration-300"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="transparent"
                    stroke="var(--color-info)"
                    strokeWidth="12"
                    strokeDasharray={`${(transferPct * 251.2) / 100} 251.2`}
                    strokeDashoffset={`${-((cashPct * 251.2) / 100)}`}
                    className="transition-all duration-300"
                  />
                </svg>

                {/* Center Label */}
                <div className="absolute text-center">
                  <span className="text-xs text-ink-muted block">Tổng</span>
                  <span className="text-sm font-bold text-ink block tabular-nums">
                    {formatVND(totalRevenue, false)}
                  </span>
                </div>
              </div>
            </div>

            {/* Legend */}
            <div className="space-y-2 pt-3 border-t border-line text-xs tabular-nums">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-[2px] bg-brand" />
                  <span className="text-ink-muted">Tiền mặt ({cashPct}%)</span>
                </div>
                <span className="font-semibold text-ink">{formatVND(cashSales)}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-[2px] bg-info" />
                  <span className="text-ink-muted">Chuyển khoản ({transferPct}%)</span>
                </div>
                <span className="font-semibold text-ink">{formatVND(transferSales)}</span>
              </div>
            </div>
          </div>
        </section>

        {/* ROW 3: RECENT ORDERS (65%) + SIDE PANELS (35%) */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Orders Table (2 Cols) */}
          <div className="lg:col-span-2 bg-surface rounded-[6px] p-5 border border-line flex flex-col justify-between">
            <div>
              {/* Header with Search */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="font-semibold text-ink text-sm">
                    Đơn hàng gần đây ({filteredBills.length})
                  </h3>
                  <p className="text-xs text-ink-muted mt-0.5">Bấm vào đơn để xem chi tiết hoặc in lại</p>
                </div>

                {/* Search Bar */}
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Tìm mã đơn hoặc món..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full min-h-[40px] pl-9 pr-3 py-1.5 bg-surface-muted border border-line rounded-[6px] text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:bg-surface focus:border-brand transition-colors duration-150"
                  />
                </div>
              </div>

              {/* Table */}
              {filteredBills.length === 0 ? (
                <div className="p-10 text-center text-ink-muted">
                  <Receipt className="w-8 h-8 mx-auto stroke-1 text-line-strong mb-2" />
                  <p className="text-xs font-medium text-ink-muted">
                    Chưa có đơn hàng nào trong khoảng thời gian này
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-line text-ink-muted text-xs font-medium">
                        <th className="py-2 pr-3 font-medium">Mã đơn</th>
                        <th className="py-2 pr-3 font-medium">Giờ</th>
                        <th className="py-2 pr-3 font-medium">Chi tiết {industry.itemWord}</th>
                        <th className="py-2 px-2 text-center font-medium">Thanh toán</th>
                        <th className="py-2 pl-2 text-right font-medium">Tổng tiền</th>
                        <th className="py-2 pl-3 text-center font-medium">Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {filteredBills.map((bill) => {
                        const isVoid = bill.status === 'void';
                        const itemCount = bill.items.reduce((s, i) => s + i.qty, 0);
                        const itemsSummary = bill.items
                          .map((i) => `${i.qty} ${i.name_snapshot}`)
                          .join(', ');

                        return (
                          <tr
                            key={bill.id}
                            onClick={() => setSelectedBill(bill)}
                            className="hover:bg-surface-muted cursor-pointer transition-colors duration-150"
                          >
                            <td className="py-2.5 pr-3 font-mono font-medium text-ink text-xs">
                              {bill.code}
                            </td>
                            <td className="py-2.5 pr-3 text-ink-muted text-xs tabular-nums">
                              {formatVietnamTime(bill.created_at)}
                            </td>
                            <td className="py-2.5 pr-3 max-w-[220px] truncate text-ink">
                              <span className="font-medium">{itemsSummary}</span>
                              <span className="text-xs text-ink-muted block">
                                {itemCount} {industry.itemWord}
                              </span>
                            </td>
                            <td className="py-2.5 px-2 text-center">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] text-xs font-medium ${
                                  bill.payment_method === 'cash'
                                    ? 'bg-success-soft text-success'
                                    : 'bg-info-soft text-info'
                                }`}
                              >
                                {bill.payment_method === 'cash' ? (
                                  <>
                                    <Banknote className="w-3 h-3" /> TM
                                  </>
                                ) : (
                                  <>
                                    <QrCode className="w-3 h-3" /> QR
                                  </>
                                )}
                              </span>
                            </td>
                            <td className="py-2.5 pl-2 text-right font-semibold text-ink tabular-nums">
                              {formatVND(bill.total)}
                            </td>
                            <td className="py-2.5 pl-3 text-center">
                              <span
                                className={`inline-block px-2 py-0.5 rounded-[6px] text-xs font-medium ${
                                  isVoid
                                    ? 'bg-danger-soft text-danger'
                                    : 'bg-surface-muted text-ink-muted'
                                }`}
                              >
                                {isVoid ? 'Đã hủy' : 'Hoàn thành'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Footer Link */}
            {onNavigateToBills && (
              <div className="pt-3 mt-3 border-t border-line flex justify-end">
                <button
                  type="button"
                  onClick={onNavigateToBills}
                  className="min-h-[36px] text-xs font-medium text-brand hover:text-brand-hover flex items-center gap-1 cursor-pointer"
                >
                  <span>Xem toàn bộ lịch sử hóa đơn</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Right Side Panels (1 Col: Top Selling & Quick Drawer Count) */}
          <div className="space-y-6">
            {/* Top 5 Products */}
            <div className="bg-surface rounded-[6px] p-5 border border-line">
              <div className="flex items-center justify-between mb-3.5">
                <h3 className="font-semibold text-ink text-sm">
                  {industry.topItemsTitle}
                </h3>
                <span className="text-xs text-ink-muted tabular-nums">{topProducts.length} {industry.itemWord}</span>
              </div>

              {topProducts.length === 0 ? (
                <p className="text-xs text-ink-muted text-center py-6">Chưa có dữ liệu bán hàng</p>
              ) : (
                <div className="space-y-3">
                  {topProducts.slice(0, 5).map((item, idx) => {
                    const widthPct = Math.round((item.qty / maxProductQty) * 100);
                    return (
                      <div key={item.name} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2 truncate pr-2">
                            <span className="w-5 text-ink-muted font-mono text-xs shrink-0">
                              {idx + 1}.
                            </span>
                            <span className="font-medium text-ink truncate">{item.name}</span>
                          </div>
                          <div className="text-right shrink-0 tabular-nums">
                            <span className="font-semibold text-ink">{item.qty}</span>{' '}
                            <span className="text-ink-muted text-xs">{industry.unitLabel}</span>
                          </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full bg-surface-muted rounded-full h-1.5 overflow-hidden">
                          <div
                            style={{ width: `${widthPct}%` }}
                            className={`h-full rounded-full ${
                              idx === 0 ? 'bg-brand' : 'bg-ink-muted/50'
                            }`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Quick Drawer Reconciliation */}
            <div className="bg-surface rounded-[6px] p-5 border border-line space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-ink text-sm">
                  Kiểm két & Chốt ca
                </h3>
                {lastSavedNote && lastSavedNote.counted_cash !== null && (
                  <span className="text-xs font-medium text-ink-muted bg-surface-muted px-2 py-0.5 rounded-[6px] tabular-nums">
                    Đã lưu: {formatVND(lastSavedNote.counted_cash, false)}
                  </span>
                )}
              </div>

              <div className="space-y-3 pt-1">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-ink-muted">Tiền mặt hệ thống (hôm nay)</span>
                  <span className="font-semibold text-ink tabular-nums">{formatVND(todayNetCash)}</span>
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink mb-1.5">
                    Tiền đếm thực tế
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Nhập số tiền đếm được..."
                    value={countedCashStr}
                    onChange={(e) => {
                      const rawDigits = e.target.value.replace(/[^\d]/g, '');
                      if (rawDigits === '') {
                        setCountedCashStr('');
                        return;
                      }
                      const parsed = parseInt(rawDigits, 10);
                      setCountedCashStr(formatVND(parsed, false));
                    }}
                    className="w-full min-h-[44px] px-3 py-2 bg-surface border border-line-strong rounded-[6px] text-sm font-semibold text-ink focus:outline-none focus:border-brand tabular-nums"
                  />
                </div>

                <div className="flex justify-between items-center text-xs pt-2 border-t border-line">
                  <span className="text-ink-muted">Chênh lệch</span>
                  <span
                    className={`font-semibold tabular-nums ${
                      discrepancy === null
                        ? 'text-ink-muted'
                        : discrepancy === 0
                        ? 'text-success'
                        : discrepancy > 0
                        ? 'text-info'
                        : 'text-danger'
                    }`}
                  >
                    {discrepancy === null
                      ? '--'
                      : discrepancy === 0
                      ? 'Khớp 100%'
                      : discrepancy > 0
                      ? `Thừa +${formatVND(discrepancy)}`
                      : `Thiếu ${formatVND(Math.abs(discrepancy))}`}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={isSavingNote}
                  onClick={handleSaveDayNote}
                  className="flex-1 min-h-[44px] py-2 bg-brand hover:bg-brand-hover text-brand-ink rounded-[6px] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saveSuccess ? 'Đã lưu!' : 'Lưu chốt két'}</span>
                </button>

                {onNavigateToSummary && (
                  <button
                    type="button"
                    onClick={onNavigateToSummary}
                    className="min-h-[44px] px-3 py-2 bg-surface hover:bg-surface-muted border border-line text-ink rounded-[6px] text-xs font-medium transition-colors duration-150 cursor-pointer"
                    title="Mở tổng kết & xuất file Excel"
                  >
                    Báo cáo đầy đủ
                  </button>
                )}
              </div>
            </div>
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
