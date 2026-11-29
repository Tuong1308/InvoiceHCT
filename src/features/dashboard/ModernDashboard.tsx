import React, { useState, useEffect, useMemo } from 'react';
import { BillWithItems, CashEntry, ShopSettings, DayNote } from '../../types/database';
import { api } from '../../lib/api';
import { formatVND, parseVND } from '../../lib/money';
import {
  getVietnamBusinessDate,
  formatVietnamTime,
  formatVietnamDate,
} from '../../lib/date';
import { removeVietnameseTones } from '../../lib/search';
import { getIndustryConfig } from '../../lib/industry';
import { BillDetailModal } from '../bills/BillDetailModal';
import {
  ShoppingBag,
  Receipt,
  Wallet,
  QrCode,
  Banknote,
  Search,
  ChevronRight,
  Coffee,
  Shirt,
  Save,
  ArrowUpRight,
  ArrowDownRight,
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
  const ItemIcon = settings.business_type === 'fashion' ? Shirt : Coffee;
  const todayStr = getVietnamBusinessDate();

  // Period Selection
  const [period, setPeriod] = useState<PeriodFilter>('today');

  // Data State
  const [bills, setBills] = useState<BillWithItems[]>([]);
  const [cashEntries, setCashEntries] = useState<CashEntry[]>([]);
  const [prevBills, setPrevBills] = useState<BillWithItems[]>([]);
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

  // Compute active date range based on period
  const { startDate, endDate, prevStartDate, prevEndDate, periodLabel } = useMemo(() => {
    const today = new Date();
    const formatDate = (d: Date) => d.toISOString().slice(0, 10);

    if (period === 'today') {
      const yesterday = new Date(today);
      yesterday.setDate(today.getDate() - 1);
      return {
        startDate: todayStr,
        endDate: todayStr,
        prevStartDate: formatDate(yesterday),
        prevEndDate: formatDate(yesterday),
        periodLabel: `Hôm nay (${formatVietnamDate(todayStr)})`,
      };
    }

    if (period === 'yesterday') {
      const yesterday = new Date(today);
      yesterday.setDate(today.getDate() - 1);
      const dayBefore = new Date(today);
      dayBefore.setDate(today.getDate() - 2);
      const yStr = formatDate(yesterday);
      const dbStr = formatDate(dayBefore);
      return {
        startDate: yStr,
        endDate: yStr,
        prevStartDate: dbStr,
        prevEndDate: dbStr,
        periodLabel: `Hôm qua (${formatVietnamDate(yStr)})`,
      };
    }

    if (period === '7days') {
      const start = new Date(today);
      start.setDate(today.getDate() - 6);
      const prevStart = new Date(today);
      prevStart.setDate(today.getDate() - 13);
      const prevEnd = new Date(today);
      prevEnd.setDate(today.getDate() - 7);
      return {
        startDate: formatDate(start),
        endDate: todayStr,
        prevStartDate: formatDate(prevStart),
        prevEndDate: formatDate(prevEnd),
        periodLabel: '7 ngày qua',
      };
    }

    if (period === '30days') {
      const start = new Date(today);
      start.setDate(today.getDate() - 29);
      const prevStart = new Date(today);
      prevStart.setDate(today.getDate() - 59);
      const prevEnd = new Date(today);
      prevEnd.setDate(today.getDate() - 30);
      return {
        startDate: formatDate(start),
        endDate: todayStr,
        prevStartDate: formatDate(prevStart),
        prevEndDate: formatDate(prevEnd),
        periodLabel: '30 ngày qua',
      };
    }

    // this_month
    const y = today.getFullYear();
    const m = today.getMonth();
    const firstDay = new Date(y, m, 1);
    const lastDay = new Date(y, m + 1, 0);
    const prevMonthFirst = new Date(y, m - 1, 1);
    const prevMonthLast = new Date(y, m, 0);
    return {
      startDate: formatDate(firstDay),
      endDate: formatDate(lastDay),
      prevStartDate: formatDate(prevMonthFirst),
      prevEndDate: formatDate(prevMonthLast),
      periodLabel: `Tháng ${m + 1}/${y}`,
    };
  }, [period, todayStr]);

  // Fetch Data
  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [b, c, pb, dn] = await Promise.all([
        api.getBills({ startDate, endDate }),
        api.getCashEntries({ startDate, endDate }),
        api.getBills({ startDate: prevStartDate, endDate: prevEndDate }),
        api.getDayNote(todayStr),
      ]);
      setBills(b);
      setCashEntries(c);
      setPrevBills(pb);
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

  // Drawer Reconciliation calculation
  const countedCash = countedCashStr ? parseVND(countedCashStr) : null;
  const discrepancy = countedCash !== null ? countedCash - netCash : null;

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
    <div className="flex-1 flex flex-col h-full bg-[#F6F6F4] overflow-hidden font-sans">
      {/* Top Bar */}
      <header className="h-14 bg-white border-b border-zinc-200 px-4 sm:px-6 flex items-center justify-between shrink-0 z-10">
        <div className="flex items-center gap-3">
          {onOpenDrawer && (
            <button
              onClick={onOpenDrawer}
              className="w-9 h-9 flex items-center justify-center rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-700 transition-colors cursor-pointer"
              title="Mở menu"
            >
              <Menu className="w-4 h-4" />
            </button>
          )}
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-semibold text-zinc-900">
                Tổng quan hoạt động
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Trực tuyến
              </span>
            </div>
            <p className="text-xs text-zinc-500 hidden sm:block">
              {settings.shop_name} · {periodLabel}
            </p>
          </div>
        </div>

        {/* Period Selector & Action */}
        <div className="flex items-center gap-2">
          <div className="hidden md:flex items-center bg-zinc-100 p-0.5 rounded-lg text-xs font-medium text-zinc-600 border border-zinc-200">
            <button
              type="button"
              onClick={() => setPeriod('today')}
              className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                period === 'today' ? 'bg-white text-zinc-900 shadow-sm' : 'hover:text-zinc-900'
              }`}
            >
              Hôm nay
            </button>
            <button
              type="button"
              onClick={() => setPeriod('yesterday')}
              className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                period === 'yesterday' ? 'bg-white text-zinc-900 shadow-sm' : 'hover:text-zinc-900'
              }`}
            >
              Hôm qua
            </button>
            <button
              type="button"
              onClick={() => setPeriod('7days')}
              className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                period === '7days' ? 'bg-white text-zinc-900 shadow-sm' : 'hover:text-zinc-900'
              }`}
            >
              7 ngày
            </button>
            <button
              type="button"
              onClick={() => setPeriod('this_month')}
              className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                period === 'this_month' ? 'bg-white text-zinc-900 shadow-sm' : 'hover:text-zinc-900'
              }`}
            >
              Tháng này
            </button>
          </div>

          <button
            type="button"
            onClick={fetchData}
            className="w-9 h-9 flex items-center justify-center rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-600 transition-colors cursor-pointer"
            title="Làm mới dữ liệu"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>

          {onNavigateToPos && (
            <button
              type="button"
              onClick={onNavigateToPos}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Bán hàng</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 max-w-[1440px] w-full mx-auto">
        {/* ROW 1: 4 KPI CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Doanh thu */}
          <div className="bg-white rounded-lg p-4 sm:p-5 border border-zinc-200">
            <div className="flex items-center justify-between text-zinc-500 mb-2">
              <span className="text-xs font-medium">Tổng doanh thu</span>
              <Receipt className="w-4 h-4 text-zinc-400" />
            </div>
            <div className="text-2xl font-bold text-zinc-900 tabular-nums">
              {formatVND(totalRevenue)}
            </div>
            <div className="mt-2.5 flex items-center justify-between text-xs">
              <div className="text-zinc-500 truncate tabular-nums">
                TM: <span className="font-medium text-zinc-700">{formatVND(cashSales, false)}</span> · CK:{' '}
                <span className="font-medium text-zinc-700">{formatVND(transferSales, false)}</span>
              </div>
              <div
                className={`flex items-center font-medium gap-0.5 tabular-nums ${
                  revenueGrowthPct >= 0 ? 'text-emerald-600' : 'text-red-600'
                }`}
              >
                {revenueGrowthPct >= 0 ? (
                  <ArrowUpRight className="w-3.5 h-3.5" />
                ) : (
                  <ArrowDownRight className="w-3.5 h-3.5" />
                )}
                <span>{revenueGrowthPct >= 0 ? `+${revenueGrowthPct}%` : `${revenueGrowthPct}%`}</span>
              </div>
            </div>
          </div>

          {/* Card 2: Tiền mặt ròng trong két */}
          <div className="bg-white rounded-lg p-4 sm:p-5 border border-zinc-200">
            <div className="flex items-center justify-between text-zinc-500 mb-2">
              <span className="text-xs font-medium">Tiền mặt ròng (Két)</span>
              <Wallet className="w-4 h-4 text-zinc-400" />
            </div>
            <div className="text-2xl font-bold text-emerald-700 tabular-nums">
              {formatVND(netCash)}
            </div>
            <div className="mt-2.5 flex items-center justify-between text-xs gap-2">
              <span className="text-zinc-500 truncate tabular-nums">
                Thu {formatVND(totalIn, false)} − Chi {formatVND(totalOut, false)}
              </span>
              {onNavigateToCash ? (
                <button
                  type="button"
                  onClick={onNavigateToCash}
                  className="font-medium text-zinc-700 hover:text-zinc-900 bg-zinc-100 hover:bg-zinc-200 px-2 py-0.5 rounded text-xs cursor-pointer transition-colors shrink-0"
                >
                  Sổ quỹ →
                </button>
              ) : null}
            </div>
          </div>

          {/* Card 3: Số đơn hàng */}
          <div className="bg-white rounded-lg p-4 sm:p-5 border border-zinc-200">
            <div className="flex items-center justify-between text-zinc-500 mb-2">
              <span className="text-xs font-medium">Số đơn hoàn thành</span>
              <ShoppingBag className="w-4 h-4 text-zinc-400" />
            </div>
            <div className="text-2xl font-bold text-zinc-900 tabular-nums">
              {validBills.length}{' '}
              <span className="text-sm font-medium text-zinc-500">đơn</span>
            </div>
            <div className="mt-2.5 flex items-center justify-between text-xs">
              <span className="text-zinc-500">
                {voidBills.length > 0 ? (
                  <span className="text-red-600 font-medium">{voidBills.length} đơn đã hủy</span>
                ) : (
                  '0 đơn hủy'
                )}
              </span>
              <div
                className={`flex items-center font-medium gap-0.5 tabular-nums ${
                  orderGrowthPct >= 0 ? 'text-emerald-600' : 'text-red-600'
                }`}
              >
                {orderGrowthPct >= 0 ? (
                  <ArrowUpRight className="w-3.5 h-3.5" />
                ) : (
                  <ArrowDownRight className="w-3.5 h-3.5" />
                )}
                <span>{orderGrowthPct >= 0 ? `+${orderGrowthPct}%` : `${orderGrowthPct}%`}</span>
              </div>
            </div>
          </div>

          {/* Card 4: Giá trị trung bình đơn (AOV) */}
          <div className="bg-white rounded-lg p-4 sm:p-5 border border-zinc-200">
            <div className="flex items-center justify-between text-zinc-500 mb-2">
              <span className="text-xs font-medium">Giá trị TB / Đơn</span>
              <ItemIcon className="w-4 h-4 text-zinc-400" />
            </div>
            <div className="text-2xl font-bold text-zinc-900 tabular-nums">
              {formatVND(aov)}
            </div>
            <div className="mt-2.5 flex items-center justify-between text-xs text-zinc-500 tabular-nums">
              <span>{topProducts.length} {industry.itemWord} đã bán</span>
              <span className="font-medium text-zinc-700 bg-zinc-100 px-2 py-0.5 rounded">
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
        </div>

        {/* ROW 2: CHARTS (2/3 Area/Bar Chart + 1/3 Donut Chart) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left Chart (2/3): Doanh thu & Đơn theo khung giờ */}
          <div className="lg:col-span-2 bg-white rounded-lg p-5 border border-zinc-200 flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="font-semibold text-zinc-900 text-sm sm:text-base">
                  Doanh thu theo khung giờ
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Thống kê theo giờ thực tế trong ngày (06:00 - 22:00)
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-zinc-900" />
                  <span className="text-zinc-600">Giờ cao điểm</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-zinc-400" />
                  <span className="text-zinc-600">Doanh thu</span>
                </div>
              </div>
            </div>

            {/* Custom Interactive Chart */}
            <div className="w-full h-56 pt-4">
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
                      <div className="opacity-0 group-hover:opacity-100 pointer-events-none absolute -top-11 z-20 bg-zinc-900 text-white text-[11px] font-medium py-1 px-2.5 rounded-md whitespace-nowrap shadow-md transition-opacity flex flex-col items-center tabular-nums">
                        <span>
                          {d.label}: {formatVND(d.revenue)}
                        </span>
                        <span className="text-zinc-400 text-[10px]">
                          {d.orders} đơn hàng
                        </span>
                      </div>

                      {/* Bar Container */}
                      <div className="w-full bg-zinc-100 rounded-t h-full flex items-end justify-center overflow-hidden">
                        <div
                          style={{ height: `${Math.max(heightPct, d.revenue > 0 ? 6 : 2)}%` }}
                          className={`w-full transition-colors rounded-t ${
                            isPeak
                              ? 'bg-zinc-900'
                              : d.revenue > 0
                              ? 'bg-zinc-400 group-hover:bg-zinc-600'
                              : 'bg-zinc-200/70'
                          }`}
                        />
                      </div>

                      {/* X-axis Label */}
                      <span className="text-[10px] text-zinc-400 font-medium mt-2 tabular-nums">
                        {d.hour % 2 === 0 ? `${d.hour}h` : ''}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Chart (1/3): Donut Chart Phương thức thanh toán */}
          <div className="bg-white rounded-lg p-5 border border-zinc-200 flex flex-col justify-between">
            <div>
              <h3 className="font-semibold text-zinc-900 text-sm sm:text-base">
                Phương thức thanh toán
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">Tỷ lệ tiền mặt và chuyển khoản</p>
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
                    stroke="#F4F4F5"
                    strokeWidth="12"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="transparent"
                    stroke="#10B981"
                    strokeWidth="12"
                    strokeDasharray={`${(cashPct * 251.2) / 100} 251.2`}
                    strokeDashoffset="0"
                    className="transition-all duration-500"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="transparent"
                    stroke="#2563EB"
                    strokeWidth="12"
                    strokeDasharray={`${(transferPct * 251.2) / 100} 251.2`}
                    strokeDashoffset={`${-((cashPct * 251.2) / 100)}`}
                    className="transition-all duration-500"
                  />
                </svg>

                {/* Center Label */}
                <div className="absolute text-center">
                  <span className="text-[11px] text-zinc-400 block">Tổng</span>
                  <span className="text-sm font-bold text-zinc-900 block tabular-nums">
                    {formatVND(totalRevenue, false)}
                  </span>
                </div>
              </div>
            </div>

            {/* Legend */}
            <div className="space-y-2 pt-3 border-t border-zinc-100 text-xs tabular-nums">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                  <span className="text-zinc-600">Tiền mặt ({cashPct}%)</span>
                </div>
                <span className="font-semibold text-zinc-900">{formatVND(cashSales)}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-sm bg-blue-600" />
                  <span className="text-zinc-600">VietQR ({transferPct}%)</span>
                </div>
                <span className="font-semibold text-zinc-900">{formatVND(transferSales)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ROW 3: RECENT ORDERS (65%) + SIDE PANELS (35%) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Recent Orders Table (2 Cols) */}
          <div className="lg:col-span-2 bg-white rounded-lg p-5 border border-zinc-200 flex flex-col justify-between">
            <div>
              {/* Header with Search */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="font-semibold text-zinc-900 text-sm sm:text-base">
                    Đơn hàng gần đây ({filteredBills.length})
                  </h3>
                  <p className="text-xs text-zinc-500 mt-0.5">Bấm vào đơn để xem chi tiết hoặc in lại</p>
                </div>

                {/* Search Bar */}
                <div className="relative w-full sm:w-60">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Tìm mã đơn hoặc món..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 bg-zinc-50 border border-zinc-200 rounded-lg text-xs text-zinc-900 focus:outline-none focus:bg-white focus:border-zinc-900"
                  />
                </div>
              </div>

              {/* Table */}
              {filteredBills.length === 0 ? (
                <div className="p-10 text-center text-zinc-400">
                  <Receipt className="w-8 h-8 mx-auto stroke-1 text-zinc-300 mb-2" />
                  <p className="text-xs font-medium text-zinc-500">
                    Chưa có đơn hàng nào trong khoảng thời gian này
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-zinc-200 text-zinc-500 text-xs font-medium">
                        <th className="pb-2.5 font-medium">Mã đơn</th>
                        <th className="pb-2.5 font-medium">Thời gian</th>
                        <th className="pb-2.5 font-medium">Chi tiết {industry.itemWord}</th>
                        <th className="pb-2.5 text-center font-medium">Thanh toán</th>
                        <th className="pb-2.5 text-right font-medium">Tổng tiền</th>
                        <th className="pb-2.5 text-center font-medium">Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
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
                            className="hover:bg-zinc-50 cursor-pointer transition-colors"
                          >
                            <td className="py-3 font-mono font-medium text-zinc-900 text-xs">
                              {bill.code}
                            </td>
                            <td className="py-3 text-zinc-500 text-xs tabular-nums">
                              {formatVietnamTime(bill.created_at)}
                            </td>
                            <td className="py-3 max-w-[200px] truncate text-zinc-700">
                              <span className="font-medium">{itemsSummary}</span>
                              <span className="text-[11px] text-zinc-400 block">
                                ({itemCount} {industry.itemWord})
                              </span>
                            </td>
                            <td className="py-3 text-center">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium ${
                                  bill.payment_method === 'cash'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-blue-50 text-blue-700 border border-blue-200'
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
                            <td className="py-3 text-right font-semibold text-zinc-900 tabular-nums">
                              {formatVND(bill.total)}
                            </td>
                            <td className="py-3 text-center">
                              <span
                                className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium ${
                                  isVoid
                                    ? 'bg-red-50 text-red-700 border border-red-200'
                                    : 'bg-zinc-100 text-zinc-700'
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
              <div className="pt-3 border-t border-zinc-100 flex justify-end">
                <button
                  type="button"
                  onClick={onNavigateToBills}
                  className="text-xs font-medium text-zinc-700 hover:text-zinc-900 flex items-center gap-1 cursor-pointer"
                >
                  <span>Xem toàn bộ lịch sử hóa đơn</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Right Side Panels (1 Col: Top Selling & Quick Drawer Count) */}
          <div className="space-y-5">
            {/* Top 5 Products */}
            <div className="bg-white rounded-lg p-5 border border-zinc-200">
              <div className="flex items-center justify-between mb-3.5">
                <h3 className="font-semibold text-zinc-900 text-sm">
                  {industry.topItemsTitle}
                </h3>
                <span className="text-xs text-zinc-400">{topProducts.length} {industry.itemWord}</span>
              </div>

              {topProducts.length === 0 ? (
                <p className="text-xs text-zinc-400 text-center py-6">Chưa có dữ liệu bán hàng</p>
              ) : (
                <div className="space-y-3">
                  {topProducts.slice(0, 5).map((item, idx) => {
                    const widthPct = Math.round((item.qty / maxProductQty) * 100);
                    return (
                      <div key={item.name} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2 truncate pr-2">
                            <span className="w-5 text-zinc-400 font-mono text-[11px] shrink-0">
                              {idx + 1}.
                            </span>
                            <span className="font-medium text-zinc-800 truncate">{item.name}</span>
                          </div>
                          <div className="text-right shrink-0 tabular-nums">
                            <span className="font-semibold text-zinc-900">{item.qty}</span>{' '}
                            <span className="text-zinc-400 text-[11px]">{industry.unitLabel}</span>
                          </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full bg-zinc-100 rounded-full h-1.5 overflow-hidden">
                          <div
                            style={{ width: `${widthPct}%` }}
                            className={`h-full rounded-full ${
                              idx === 0 ? 'bg-zinc-900' : 'bg-zinc-400'
                            }`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Quick Drawer Reconciliation Card */}
            <div className="bg-white rounded-lg p-5 border border-zinc-200 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-zinc-900 text-sm">
                  Kiểm két & Chốt ca
                </h3>
                {lastSavedNote && lastSavedNote.counted_cash !== null && (
                  <span className="text-[11px] font-medium text-zinc-600 bg-zinc-100 px-2 py-0.5 rounded tabular-nums">
                    Đã lưu: {formatVND(lastSavedNote.counted_cash, false)}
                  </span>
                )}
              </div>

              <div className="bg-zinc-50 p-3 rounded-lg border border-zinc-200 space-y-2.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-zinc-600">Tiền mặt theo hệ thống</span>
                  <span className="font-semibold text-zinc-900 tabular-nums">{formatVND(netCash)}</span>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Tiền đếm thực tế trong két
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Nhập số tiền đếm được..."
                    value={countedCashStr}
                    onChange={(e) => {
                      const parsed = parseVND(e.target.value);
                      setCountedCashStr(parsed > 0 ? formatVND(parsed, false) : '');
                    }}
                    className="w-full px-3 py-1.5 bg-white border border-zinc-300 rounded-md text-xs font-semibold text-zinc-900 focus:outline-none focus:border-zinc-900 tabular-nums"
                  />
                </div>

                <div className="flex justify-between items-center text-xs pt-2 border-t border-zinc-200">
                  <span className="text-zinc-600">Chênh lệch</span>
                  <span
                    className={`font-semibold tabular-nums ${
                      discrepancy === null
                        ? 'text-zinc-400'
                        : discrepancy === 0
                        ? 'text-emerald-700'
                        : discrepancy > 0
                        ? 'text-blue-700'
                        : 'text-red-700'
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

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isSavingNote}
                  onClick={handleSaveDayNote}
                  className="flex-1 py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saveSuccess ? 'Đã lưu!' : 'Lưu chốt két'}</span>
                </button>

                {onNavigateToSummary && (
                  <button
                    type="button"
                    onClick={onNavigateToSummary}
                    className="px-3 py-2 bg-white hover:bg-zinc-100 border border-zinc-200 text-zinc-700 rounded-lg text-xs font-medium transition-colors cursor-pointer"
                    title="Mở tổng kết & xuất file Google Sheets"
                  >
                    Báo cáo đầy đủ
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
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
