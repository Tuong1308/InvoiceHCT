import React, { useState, useEffect, useMemo } from 'react';
import { BillWithItems, CashEntry, ShopSettings, DayNote } from '../../types/database';
import { api } from '../../lib/api';
import { formatVND, parseVND } from '../../lib/money';
import {
  getVietnamBusinessDate,
  formatVietnamTime,
  formatVietnamDate,
  formatVietnamDateTime,
} from '../../lib/date';
import { getIndustryConfig } from '../../lib/industry';
import {
  FileText,
  Calendar,
  Save,
  CheckCircle2,
  Receipt,
  Wallet,
  Coffee,
  Shirt,
  FileSpreadsheet,
  CalendarRange,
  CalendarDays,
} from 'lucide-react';

type PeriodMode = 'today' | 'single' | 'range' | 'month';

interface DaySummaryProps {
  settings: ShopSettings;
}

export const DaySummary: React.FC<DaySummaryProps> = ({ settings }) => {
  const industry = getIndustryConfig(settings.business_type);
  const ItemIcon = settings.business_type === 'fashion' ? Shirt : Coffee;
  const todayStr = getVietnamBusinessDate();

  // Period Selection Mode
  const [mode, setMode] = useState<PeriodMode>('today');
  const [singleDate, setSingleDate] = useState<string>(todayStr);
  const [startDate, setStartDate] = useState<string>(todayStr);
  const [endDate, setEndDate] = useState<string>(todayStr);
  const [selectedMonth, setSelectedMonth] = useState<string>(() => todayStr.slice(0, 7)); // YYYY-MM

  // Data State
  const [bills, setBills] = useState<BillWithItems[]>([]);
  const [cashEntries, setCashEntries] = useState<CashEntry[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Form for counted cash (for single day reconciliation)
  const [lastSavedNote, setLastSavedNote] = useState<DayNote | null>(null);
  const [countedCashStr, setCountedCashStr] = useState<string>('');
  const [closingNote, setClosingNote] = useState<string>('');
  const [isSavingNote, setIsSavingNote] = useState<boolean>(false);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);
  const [exportNotice, setExportNotice] = useState<boolean>(false);

  // Calculate active date range based on mode
  const { activeStartDate, activeEndDate, periodLabel, isSingleDay } = useMemo(() => {
    if (mode === 'today') {
      return {
        activeStartDate: todayStr,
        activeEndDate: todayStr,
        periodLabel: `Hôm nay (${formatVietnamDate(todayStr)})`,
        isSingleDay: true,
      };
    }
    if (mode === 'single') {
      return {
        activeStartDate: singleDate,
        activeEndDate: singleDate,
        periodLabel: `Ngày ${formatVietnamDate(singleDate)}`,
        isSingleDay: true,
      };
    }
    if (mode === 'month') {
      const [year, month] = selectedMonth.split('-').map(Number);
      const lastDay = new Date(year, month, 0).getDate();
      const start = `${selectedMonth}-01`;
      const end = `${selectedMonth}-${String(lastDay).padStart(2, '0')}`;
      return {
        activeStartDate: start,
        activeEndDate: end,
        periodLabel: `Tháng ${month}/${year} (${formatVietnamDate(start)} - ${formatVietnamDate(end)})`,
        isSingleDay: false,
      };
    }
    // range mode
    const start = startDate <= endDate ? startDate : endDate;
    const end = startDate <= endDate ? endDate : startDate;
    return {
      activeStartDate: start,
      activeEndDate: end,
      periodLabel: `Từ ${formatVietnamDate(start)} đến ${formatVietnamDate(end)}`,
      isSingleDay: start === end,
    };
  }, [mode, todayStr, singleDate, startDate, endDate, selectedMonth]);

  // Fetch summary data
  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [b, c] = await Promise.all([
        api.getBills({ startDate: activeStartDate, endDate: activeEndDate }),
        api.getCashEntries({ startDate: activeStartDate, endDate: activeEndDate }),
      ]);
      setBills(b);
      setCashEntries(c);

      // Fetch day note if single day
      if (isSingleDay) {
        const dn = await api.getDayNote(activeStartDate);
        setLastSavedNote(dn);
        // Requirement: Do not prefill counted cash input on reload (F5) so user enters fresh count
        setCountedCashStr('');
        setClosingNote('');
      } else {
        setLastSavedNote(null);
        setCountedCashStr('');
        setClosingNote('');
      }
    } catch (err) {
      console.error('Error fetching day summary:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeStartDate, activeEndDate, isSingleDay]);

  // Financial Calculations
  const validBills = bills.filter((b) => b.status === 'paid');
  const voidBills = bills.filter((b) => b.status === 'void');

  const cashSales = validBills
    .filter((b) => b.payment_method === 'cash')
    .reduce((sum, b) => sum + b.total, 0);

  const transferSales = validBills
    .filter((b) => b.payment_method === 'transfer')
    .reduce((sum, b) => sum + b.total, 0);

  const totalRevenue = cashSales + transferSales;

  const activeCashEntries = cashEntries.filter((e) => e.status === 'active');
  const totalIn = activeCashEntries
    .filter((e) => e.type === 'in')
    .reduce((sum, e) => sum + e.amount, 0);

  const totalOut = activeCashEntries
    .filter((e) => e.type === 'out')
    .reduce((sum, e) => sum + e.amount, 0);

  const netCash = cashSales + totalIn - totalOut;

  // Actual cash difference for single day
  const countedCash = countedCashStr ? parseVND(countedCashStr) : null;
  const discrepancy = countedCash !== null ? countedCash - netCash : null;

  // Items sold aggregated across selected period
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
  const itemsSold = Object.values(itemsMap).sort((a, b) => b.qty - a.qty);

  // Save Day Note (Reconciliation)
  const handleSaveDayNote = async () => {
    if (countedCash === null) {
      alert('Vui lòng nhập số tiền đếm thực tế trong két trước khi lưu');
      return;
    }
    try {
      setIsSavingNote(true);
      const updated = await api.saveDayNote(activeStartDate, countedCash, closingNote.trim() || null);
      setLastSavedNote(updated);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      alert('Lỗi khi lưu chốt két');
    } finally {
      setIsSavingNote(false);
    }
  };

  // Export to Google Sheets & Excel CSV (Safe, No Formula Errors)
  const handleExportGoogleSheet = () => {
    // Escape cell values for CSV: sanitize leading '=', '+', '-', '@'
    const escapeCsv = (val: string | number | null | undefined): string => {
      if (val === null || val === undefined) return '""';
      let str = String(val).replace(/"/g, '""').trim();
      // If starts with =, +, -, @, prepend ' to prevent Google Sheets from interpreting as a formula
      if (/^[=+\-@]/.test(str)) {
        str = "'" + str;
      }
      return `"${str}"`;
    };

    const rows: string[][] = [
      [escapeCsv(`BÁO CÁO TỔNG KẾT BÁN HÀNG - ${periodLabel.toUpperCase()}`), '""', '""'],
      [escapeCsv('Tên tiệm:'), escapeCsv(settings.shop_name), '""'],
      [escapeCsv('Địa chỉ:'), escapeCsv(settings.address), '""'],
      [escapeCsv('Số điện thoại:'), escapeCsv(settings.phone), '""'],
      [escapeCsv('Thời gian xuất file:'), escapeCsv(formatVietnamDateTime(new Date().toISOString())), '""'],
      [],
      [escapeCsv('--- PHẦN 1: TỔNG QUAN DOANH THU & TIỀN MẶT ---'), '""', '""'],
      [escapeCsv('Chỉ tiêu'), escapeCsv('Số tiền (VND)'), escapeCsv('Ghi chú')],
      [escapeCsv('TỔNG DOANH THU'), escapeCsv(totalRevenue), escapeCsv('Bao gồm Tiền mặt và Chuyển khoản')],
      [escapeCsv('Tiền mặt bán hàng'), escapeCsv(cashSales), escapeCsv('Doanh thu từ đơn thanh toán tiền mặt')],
      [escapeCsv('Chuyển khoản ngân hàng'), escapeCsv(transferSales), escapeCsv('Doanh thu từ đơn chuyển khoản VietQR')],
      [escapeCsv('Tổng thu ngoài quỹ'), escapeCsv(totalIn), escapeCsv('Các khoản thu tiền mặt phát sinh')],
      [escapeCsv('Tổng chi quỹ'), escapeCsv(totalOut), escapeCsv('Các khoản chi tiền mặt (mua đá, phụ phí...)')],
      [escapeCsv('Tiền mặt ròng (trong két)'), escapeCsv(netCash), escapeCsv('Công thức: Tiền mặt bán hàng + Thu ngoài - Chi')],
    ];

    if (isSingleDay) {
      const effectiveCountedCash = countedCash !== null ? countedCash : (lastSavedNote?.counted_cash ?? null);
      const effectiveDiscrepancy = effectiveCountedCash !== null ? effectiveCountedCash - netCash : null;
      const effectiveNote = closingNote.trim() || lastSavedNote?.note || '';

      rows.push(
        [
          escapeCsv('Tiền đếm thực tế trong két'),
          escapeCsv(effectiveCountedCash !== null ? effectiveCountedCash : 'Chưa đếm'),
          escapeCsv(effectiveCountedCash !== null ? 'Số tiền thực tế kiểm đếm' : 'Chưa nhập số tiền kiểm két')
        ],
        [
          escapeCsv('Chênh lệch kiểm két'),
          escapeCsv(effectiveDiscrepancy !== null ? effectiveDiscrepancy : '--'),
          escapeCsv(
            effectiveDiscrepancy === null
              ? '--'
              : effectiveDiscrepancy === 0
              ? 'Khớp 100%'
              : effectiveDiscrepancy > 0
              ? 'Thừa tiền'
              : 'Thiếu tiền'
          )
        ],
        [escapeCsv('Ghi chú chốt két'), escapeCsv(effectiveNote), '""']
      );
    }

    rows.push(
      [],
      [escapeCsv('--- PHẦN 2: THỐNG KÊ ĐƠN HÀNG ---'), '""', '""'],
      [escapeCsv('Chỉ tiêu'), escapeCsv('Số lượng đơn'), '""'],
      [escapeCsv('Đơn hàng hợp lệ (Đã thanh toán)'), escapeCsv(validBills.length), '""'],
      [escapeCsv('Đơn hàng đã huỷ'), escapeCsv(voidBills.length), '""'],
      [],
      [escapeCsv('--- PHẦN 3: BẢNG MÓN BÁN ĐƯỢC ---'), '""', '""', '""'],
      [escapeCsv('STT'), escapeCsv('Tên món'), escapeCsv('Số lượng bán'), escapeCsv('Tổng doanh thu món (VND)')],
      ...itemsSold.map((item, idx) => [
        escapeCsv(idx + 1),
        escapeCsv(item.name),
        escapeCsv(item.qty),
        escapeCsv(item.total),
      ]),
      [],
      [escapeCsv('--- PHẦN 4: DANH SÁCH CHI TIẾT TẤT CẢ HOÁ ĐƠN ---'), '""', '""', '""', '""', '""', '""', '""'],
      [
        escapeCsv('Mã bill'),
        escapeCsv('Ngày bán'),
        escapeCsv('Giờ tạo'),
        escapeCsv('Phương thức'),
        escapeCsv('Trạng thái'),
        escapeCsv('Tiền khách đưa (VND)'),
        escapeCsv('Tiền thối (VND)'),
        escapeCsv('Tổng tiền (VND)'),
      ],
      ...bills.map((b) => [
        escapeCsv(b.code),
        escapeCsv(formatVietnamDate(b.business_date)),
        escapeCsv(formatVietnamTime(b.created_at)),
        escapeCsv(b.payment_method === 'cash' ? 'Tiền mặt' : 'Chuyển khoản'),
        escapeCsv(b.status === 'void' ? 'ĐÃ HUỶ' : 'Hợp lệ'),
        escapeCsv(b.cash_received !== null ? b.cash_received : ''),
        escapeCsv(b.change_amount !== null ? b.change_amount : ''),
        escapeCsv(b.total),
      ]),
      [],
      [escapeCsv('--- PHẦN 5: DANH SÁCH THU CHI QUỸ TIỀN MẶT ---'), '""', '""', '""', '""', '""'],
      [
        escapeCsv('Loại phiếu'),
        escapeCsv('Ngày ghi'),
        escapeCsv('Giờ tạo'),
        escapeCsv('Nội dung ghi chú'),
        escapeCsv('Trạng thái'),
        escapeCsv('Số tiền (VND)'),
      ],
      ...cashEntries.map((c) => [
        escapeCsv(c.type === 'in' ? 'Thu ngoài' : 'Chi tiền'),
        escapeCsv(formatVietnamDate(c.business_date)),
        escapeCsv(formatVietnamTime(c.created_at)),
        escapeCsv(c.note),
        escapeCsv(c.status === 'void' ? 'ĐÃ HUỶ' : 'Hợp lệ'),
        escapeCsv(c.type === 'in' ? c.amount : -c.amount),
      ])
    );

    // UTF-8 BOM so Excel & Google Sheets display Vietnamese correctly without #ERROR!
    const csvContent = '\uFEFF' + rows.map((r) => r.join(',')).join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const sanitizedFilename = `Tong_Ket_${activeStartDate}_den_${activeEndDate}.csv`;
    link.setAttribute('download', sanitizedFilename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setExportNotice(true);
    setTimeout(() => setExportNotice(false), 5000);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-canvas overflow-hidden">
      {/* Top Filter & Period Control Bar */}
      <div className="p-4 bg-surface border-b border-line shrink-0 space-y-3">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-ink-muted" />
            <div>
              <h2 className="text-base font-semibold text-ink leading-tight">Tổng kết & Báo cáo</h2>
              <p className="text-xs text-ink-muted">{periodLabel}</p>
            </div>
          </div>

          {/* Export Button */}
          <button
            type="button"
            onClick={handleExportGoogleSheet}
            className="min-h-[44px] px-4 py-2 bg-brand hover:bg-brand-hover text-brand-ink rounded-[6px] text-xs font-semibold flex items-center gap-2 transition-colors duration-150 cursor-pointer shrink-0"
            title="Tải file mở trực tiếp trên Google Sheets và Microsoft Excel"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Xuất Google Sheets / Excel</span>
          </button>
        </div>

        {/* Period Selector Tabs */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-line">
          <div className="inline-flex bg-surface-muted p-1 rounded-[6px] gap-1 text-xs font-medium text-ink-muted border border-line">
            <button
              type="button"
              onClick={() => setMode('today')}
              className={`min-h-[36px] px-3 py-1.5 rounded-[6px] transition-colors duration-150 cursor-pointer ${
                mode === 'today' ? 'bg-surface text-ink font-semibold' : 'hover:text-ink'
              }`}
            >
              Hôm nay
            </button>
            <button
              type="button"
              onClick={() => setMode('single')}
              className={`min-h-[36px] px-3 py-1.5 rounded-[6px] transition-colors duration-150 cursor-pointer ${
                mode === 'single' ? 'bg-surface text-ink font-semibold' : 'hover:text-ink'
              }`}
            >
              1 Ngày
            </button>
            <button
              type="button"
              onClick={() => setMode('range')}
              className={`min-h-[36px] px-3 py-1.5 rounded-[6px] transition-colors duration-150 cursor-pointer ${
                mode === 'range' ? 'bg-surface text-ink font-semibold' : 'hover:text-ink'
              }`}
            >
              Nhiều ngày
            </button>
            <button
              type="button"
              onClick={() => setMode('month')}
              className={`min-h-[36px] px-3 py-1.5 rounded-[6px] transition-colors duration-150 cursor-pointer ${
                mode === 'month' ? 'bg-surface text-ink font-semibold' : 'hover:text-ink'
              }`}
            >
              Theo tháng
            </button>
          </div>

          {/* Inputs for selected mode */}
          {mode === 'single' && (
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-ink-muted" />
              <input
                type="date"
                value={singleDate}
                onChange={(e) => setSingleDate(e.target.value)}
                className="min-h-[40px] px-3 py-1.5 bg-surface border border-line-strong rounded-[6px] text-xs sm:text-sm font-medium text-ink focus:outline-none focus:border-brand"
              />
            </div>
          )}

          {mode === 'range' && (
            <div className="flex flex-wrap items-center gap-2">
              <CalendarRange className="w-4 h-4 text-ink-muted" />
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-ink-muted">Từ:</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="min-h-[40px] px-2.5 py-1 bg-surface border border-line-strong rounded-[6px] text-xs font-medium text-ink focus:outline-none focus:border-brand"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-ink-muted">Đến:</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="min-h-[40px] px-2.5 py-1 bg-surface border border-line-strong rounded-[6px] text-xs font-medium text-ink focus:outline-none focus:border-brand"
                />
              </div>
            </div>
          )}

          {mode === 'month' && (
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-ink-muted" />
              <span className="text-xs text-ink-muted">Chọn tháng:</span>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="min-h-[40px] px-3 py-1.5 bg-surface border border-line-strong rounded-[6px] text-xs sm:text-sm font-medium text-ink focus:outline-none focus:border-brand"
              />
            </div>
          )}
        </div>
      </div>

      {/* Export Success Toast */}
      {exportNotice && (
        <div className="bg-success-soft border-b border-success/30 px-4 py-2.5 text-xs text-success flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              <b>Đã tải file báo cáo thành công.</b> Bạn có thể mở trực tiếp bằng Microsoft Excel hoặc Google Sheets.
            </span>
          </div>
          <button
            onClick={() => setExportNotice(false)}
            className="text-xs font-medium text-success hover:underline cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Report Document Body */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-5xl w-full mx-auto space-y-5">
        <div className="bg-surface rounded-[6px] p-5 sm:p-6 border border-line space-y-6">
          {/* Report Title */}
          <div className="text-center pb-4 border-b border-line">
            <h1 className="text-lg font-bold text-ink uppercase">
              Báo cáo tổng kết doanh thu
            </h1>
            <p className="text-sm font-medium text-ink-muted mt-0.5">{periodLabel}</p>
            <p className="text-xs text-ink-muted mt-1">{settings.shop_name} · SĐT: {settings.phone}</p>
          </div>

          {/* Key Summary Row with Dividers */}
          <div className="grid grid-cols-2 md:grid-cols-4 border border-line rounded-[6px] divide-y md:divide-y-0 md:divide-x divide-line">
            <div className="p-3.5">
              <span className="text-xs text-ink-muted font-medium block">Tổng doanh thu</span>
              <span className="text-xl font-bold text-brand block mt-0.5 tabular-nums">
                {formatVND(totalRevenue)}
              </span>
              <span className="text-xs text-ink-muted tabular-nums">
                TM: {formatVND(cashSales, false)} | CK: {formatVND(transferSales, false)}
              </span>
            </div>

            <div className="p-3.5">
              <span className="text-xs text-ink-muted font-medium block">Tiền mặt ròng (két)</span>
              <span className="text-xl font-bold text-ink block mt-0.5 tabular-nums">
                {formatVND(netCash)}
              </span>
              <span className="text-xs text-ink-muted">
                Bán hàng + Thu − Chi
              </span>
            </div>

            <div className="p-3.5">
              <span className="text-xs text-ink-muted font-medium block">Số lượng đơn</span>
              <span className="text-xl font-bold text-ink block mt-0.5 tabular-nums">
                {validBills.length} đơn
              </span>
              <span className="text-xs text-ink-muted">
                {voidBills.length > 0 ? `(${voidBills.length} đơn đã hủy)` : '0 đơn hủy'}
              </span>
            </div>

            <div className="p-3.5">
              <span className="text-xs text-ink-muted font-medium block">Thu ngoài / Chi quỹ</span>
              <span className="text-xl font-bold text-ink block mt-0.5 tabular-nums">
                +{formatVND(totalIn, false)} / -{formatVND(totalOut, false)}
              </span>
              <span className="text-xs text-ink-muted">
                {activeCashEntries.length} phiếu thu chi
              </span>
            </div>
          </div>

          {/* Cash Drawer Reconciliation (Only when 1 single day is selected) */}
          {isSingleDay && (
            <div className="p-4 sm:p-5 bg-surface-muted rounded-[6px] border border-line space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-ink text-sm flex items-center gap-1.5">
                  <Wallet className="w-4 h-4 text-ink-muted" />
                  <span>Kiểm két cuối ngày ({formatVietnamDate(activeStartDate)})</span>
                </h3>
                {lastSavedNote && lastSavedNote.counted_cash !== null && (
                  <div className="flex items-center gap-2 text-xs bg-surface px-3 py-1 rounded-[6px] border border-line tabular-nums">
                    <span className="text-ink-muted">Đã lưu:</span>
                    <span className="font-semibold text-ink">{formatVND(lastSavedNote.counted_cash)}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setCountedCashStr(formatVND(lastSavedNote.counted_cash!, false));
                        setClosingNote(lastSavedNote.note || '');
                      }}
                      className="ml-1 text-xs font-medium text-brand underline hover:text-brand-hover cursor-pointer"
                    >
                      Điền lại
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="block text-xs font-medium text-ink-muted mb-1">
                    Tiền mặt ròng theo hệ thống
                  </label>
                  <div className="min-h-[44px] flex items-center px-3 py-2 bg-surface border border-line rounded-[6px] font-semibold text-sm text-ink tabular-nums">
                    {formatVND(netCash)}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink-muted mb-1">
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
                    className="w-full min-h-[44px] px-3 py-2 bg-surface border border-line-strong rounded-[6px] font-semibold text-sm text-ink focus:outline-none focus:border-brand tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink-muted mb-1">
                    Chênh lệch (Thực tế − Hệ thống)
                  </label>
                  <div
                    className={`min-h-[44px] flex items-center px-3 py-2 rounded-[6px] font-semibold text-sm border tabular-nums ${
                      discrepancy === null
                        ? 'bg-surface text-ink-muted border-line'
                        : discrepancy === 0
                        ? 'bg-success-soft text-success border-success/30'
                        : discrepancy > 0
                        ? 'bg-info-soft text-info border-info/30'
                        : 'bg-danger-soft text-danger border-danger/30'
                    }`}
                  >
                    {discrepancy === null
                      ? '--'
                      : discrepancy === 0
                      ? 'Khớp 100%'
                      : discrepancy > 0
                      ? `Thừa +${formatVND(discrepancy)}`
                      : `Thiếu ${formatVND(Math.abs(discrepancy))}`}
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <input
                  type="text"
                  placeholder="Ghi chú chốt két (tùy chọn)..."
                  value={closingNote}
                  onChange={(e) => setClosingNote(e.target.value)}
                  className="flex-1 min-h-[44px] px-3 py-2 bg-surface border border-line-strong rounded-[6px] text-xs text-ink focus:outline-none focus:border-brand"
                />
                <button
                  type="button"
                  disabled={isSavingNote}
                  onClick={handleSaveDayNote}
                  className="min-h-[44px] px-4 py-2 bg-brand hover:bg-brand-hover text-brand-ink rounded-[6px] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Lưu chốt két</span>
                </button>
              </div>

              {savedSuccess && (
                <p className="text-xs text-success font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Đã lưu thông tin chốt két!
                </p>
              )}
            </div>
          )}

          {/* Section: Items Sold Table */}
          <div className="space-y-2">
            <h3 className="font-semibold text-ink text-sm flex items-center gap-1.5">
              <ItemIcon className="w-4 h-4 text-ink-muted" />
              <span>Bảng {industry.itemsSoldTitle.toLowerCase()} ({itemsSold.length})</span>
            </h3>

            {isLoading ? (
              <p className="text-xs text-ink-muted">Đang tải dữ liệu...</p>
            ) : itemsSold.length === 0 ? (
              <p className="text-xs text-ink-muted">Không có {industry.itemWord} nào bán được trong kỳ này</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-line text-ink-muted text-xs font-medium">
                      <th className="py-2 text-left font-medium">{industry.itemNameLabel}</th>
                      <th className="py-2 text-center font-medium">Số lượng</th>
                      <th className="py-2 text-right font-medium">Tổng thành tiền</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {itemsSold.map((item, idx) => (
                      <tr key={idx}>
                        <td className="py-2 font-medium text-ink">{item.name}</td>
                        <td className="py-2 text-center font-semibold text-ink tabular-nums">{item.qty}</td>
                        <td className="py-2 text-right font-semibold text-ink tabular-nums">{formatVND(item.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Section: Bills List */}
          <div className="space-y-2">
            <h3 className="font-semibold text-ink text-sm flex items-center gap-1.5">
              <Receipt className="w-4 h-4 text-ink-muted" />
              <span>Danh sách hóa đơn ({bills.length})</span>
            </h3>

            {isLoading ? (
              <p className="text-xs text-ink-muted">Đang tải dữ liệu...</p>
            ) : bills.length === 0 ? (
              <p className="text-xs text-ink-muted">Không có hóa đơn nào trong khoảng thời gian này</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-line text-ink-muted font-medium">
                      <th className="py-2 text-left font-medium">Mã đơn</th>
                      <th className="py-2 text-left font-medium">Ngày</th>
                      <th className="py-2 text-left font-medium">Giờ</th>
                      <th className="py-2 text-left font-medium">Phương thức</th>
                      <th className="py-2 text-left font-medium">Trạng thái</th>
                      <th className="py-2 text-right font-medium">Tổng tiền</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {bills.map((b) => (
                      <tr key={b.id} className={b.status === 'void' ? 'opacity-50 line-through' : ''}>
                        <td className="py-2 font-mono font-medium">{b.code}</td>
                        <td className="py-2 text-ink-muted tabular-nums">{formatVietnamDate(b.business_date)}</td>
                        <td className="py-2 text-ink-muted tabular-nums">{formatVietnamTime(b.created_at)}</td>
                        <td className="py-2">{b.payment_method === 'cash' ? 'Tiền mặt' : 'Chuyển khoản'}</td>
                        <td className="py-2">
                          {b.status === 'void' ? (
                            <span className="text-danger font-medium">Đã hủy</span>
                          ) : (
                            <span className="text-success font-medium">Hợp lệ</span>
                          )}
                        </td>
                        <td className="py-2 text-right font-semibold tabular-nums">{formatVND(b.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Section: Cash entries list */}
          <div className="space-y-2">
            <h3 className="font-semibold text-ink text-sm flex items-center gap-1.5">
              <Wallet className="w-4 h-4 text-ink-muted" />
              <span>Danh sách thu chi quỹ ({cashEntries.length})</span>
            </h3>

            {isLoading ? (
              <p className="text-xs text-ink-muted">Đang tải dữ liệu...</p>
            ) : cashEntries.length === 0 ? (
              <p className="text-xs text-ink-muted">Không có khoản thu chi nào trong kỳ này</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-line text-ink-muted font-medium">
                      <th className="py-2 text-left font-medium">Loại</th>
                      <th className="py-2 text-left font-medium">Ngày</th>
                      <th className="py-2 text-left font-medium">Giờ</th>
                      <th className="py-2 text-left font-medium">Ghi chú</th>
                      <th className="py-2 text-left font-medium">Trạng thái</th>
                      <th className="py-2 text-right font-medium">Số tiền</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {cashEntries.map((c) => (
                      <tr key={c.id} className={c.status === 'void' ? 'opacity-50 line-through' : ''}>
                        <td className="py-2 font-medium">
                          {c.type === 'in' ? (
                            <span className="text-success">Thu ngoài</span>
                          ) : (
                            <span className="text-danger">Chi tiền</span>
                          )}
                        </td>
                        <td className="py-2 text-ink-muted tabular-nums">{formatVietnamDate(c.business_date)}</td>
                        <td className="py-2 text-ink-muted tabular-nums">{formatVietnamTime(c.created_at)}</td>
                        <td className="py-2">{c.note}</td>
                        <td className="py-2">
                          {c.status === 'void' ? (
                            <span className="text-danger font-medium">Đã hủy</span>
                          ) : (
                            <span className="text-success font-medium">Hợp lệ</span>
                          )}
                        </td>
                        <td className="py-2 text-right font-semibold tabular-nums">
                          {c.type === 'in' ? `+${formatVND(c.amount)}` : `-${formatVND(c.amount)}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
