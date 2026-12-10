import type ExcelJS from 'exceljs';
import { BillWithItems, CashEntry, ShopSettings } from '../types/database';
import { IndustryConfig } from './industry';
import { formatVietnamDateTime } from './date';
import { removeVietnameseTones } from './search';
import { resolveShopTheme } from './theme';

export interface SoldItemSummary {
  name: string;
  qty: number;
  total: number;
}

export interface ExportReportXlsxParams {
  settings: ShopSettings;
  industry: IndustryConfig;
  periodLabel: string;
  activeStartDate: string;
  activeEndDate: string;
  isSingleDay: boolean;
  totalRevenue: number;
  cashSales: number;
  transferSales: number;
  totalDiscount: number;
  totalIn: number;
  totalOut: number;
  netCash: number;
  validBillsCount: number;
  voidBillsCount: number;
  itemsSold: SoldItemSummary[];
  bills: BillWithItems[];
  cashEntries: CashEntry[];
  countedCash: number | null;
  discrepancy: number | null;
  closingNote: string;
}

const MONEY_FMT = '#,##0;[Red]-#,##0';
const QTY_FMT = '#,##0';
const PCT_FMT = '0.0%';

const COLOR_INK = 'FF1C1917';
const COLOR_MUTED = 'FF57534E';
const COLOR_VOID = 'FF78716C';
const COLOR_BORDER = 'FFE7E5E4';
const COLOR_BORDER_TOTAL = 'FF57534E';
const COLOR_SUCCESS = 'FF15803D';
const COLOR_DANGER = 'FFB91C1C';
const COLOR_WHITE = 'FFFFFFFF';

const BASE_FONT: Partial<ExcelJS.Font> = {
  name: 'Arial',
  size: 10,
  color: { argb: COLOR_INK },
};

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: COLOR_BORDER } },
  bottom: { style: 'thin', color: { argb: COLOR_BORDER } },
  left: { style: 'thin', color: { argb: COLOR_BORDER } },
  right: { style: 'thin', color: { argb: COLOR_BORDER } },
};

const TOTAL_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'medium', color: { argb: COLOR_BORDER_TOTAL } },
  bottom: { style: 'thin', color: { argb: COLOR_BORDER } },
  left: { style: 'thin', color: { argb: COLOR_BORDER } },
  right: { style: 'thin', color: { argb: COLOR_BORDER } },
};

export function sanitizeSheetName(name: string): string {
  const cleaned = (name || 'Sheet')
    .replace(/[:\\/?*[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return (cleaned || 'Sheet').slice(0, 31);
}

export function slugifyShopName(name: string): string {
  const ascii = removeVietnameseTones(name || 'cua-hang')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return ascii || 'cua-hang';
}

export function buildReportFilename(
  shopName: string,
  activeStartDate: string,
  activeEndDate: string,
  isSingleDay: boolean
): string {
  const slug = slugifyShopName(shopName);
  if (isSingleDay || activeStartDate === activeEndDate) {
    return `TongKet_${slug}_${activeStartDate}.xlsx`;
  }
  return `TongKet_${slug}_${activeStartDate}_den_${activeEndDate}.xlsx`;
}

/**
 * Convert YYYY-MM-DD business_date to UTC midnight Date so Excel displays exact VN date.
 */
function toExcelDateFromYmd(ymd: string): Date | string {
  const parts = ymd?.split('-');
  if (!parts || parts.length !== 3) return ymd || '';
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  const d = Number(parts[2]);
  if (!y || !m || !d) return ymd;
  return new Date(Date.UTC(y, m - 1, d, 0, 0, 0));
}

/**
 * Convert ISO timestamp to Excel time-only Date in Asia/Ho_Chi_Minh timezone.
 */
function toExcelVnTime(isoString: string): Date | string {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  return new Date(Date.UTC(1899, 11, 30, hour, minute, 0));
}

function escapeHeaderFooterText(text: string): string {
  return (text || '').replace(/&/g, '&&');
}

function applyHeaderRowStyle(row: ExcelJS.Row, brandArgb: string, colCount: number) {
  row.height = 22;
  for (let c = 1; c <= colCount; c++) {
    const cell = row.getCell(c);
    cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: COLOR_WHITE } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: brandArgb } };
    cell.alignment = { vertical: 'middle', horizontal: cell.alignment?.horizontal || 'left' };
    cell.border = THIN_BORDER;
  }
}

function applyPrintSetup(
  sheet: ExcelJS.Worksheet,
  shopName: string,
  orientation: 'portrait' | 'landscape',
  printTitlesRow?: string
) {
  sheet.pageSetup = {
    paperSize: 9, // A4
    orientation,
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    margins: {
      left: 0.35,
      right: 0.35,
      top: 0.5,
      bottom: 0.5,
      header: 0.25,
      footer: 0.25,
    },
    ...(printTitlesRow ? { printTitlesRow } : {}),
  };
  sheet.headerFooter = {
    oddFooter: `&L${escapeHeaderFooterText(shopName)}&RTrang &P/&N`,
  };
}

function autoFitColumns(
  sheet: ExcelJS.Worksheet,
  wrapCols: Set<number> = new Set(),
  minWidth = 8,
  maxWidth = 45
) {
  sheet.columns.forEach((col, index) => {
    const colIdx = index + 1;
    let maxLen = minWidth;
    col.eachCell?.({ includeEmpty: false }, (cell) => {
      const val = cell.value;
      if (val === null || val === undefined) return;
      let len = 0;
      if (val instanceof Date) {
        len = 11;
      } else if (typeof val === 'number') {
        len = val.toLocaleString('en-US').length + 2;
      } else if (typeof val === 'object' && 'formula' in val) {
        len = 14;
      } else {
        const str = String(val);
        // For wrapped text columns, cap line length contribution
        len = wrapCols.has(colIdx) ? Math.min(str.length, 32) : str.length;
      }
      if (len + 3 > maxLen) {
        maxLen = len + 3;
      }
    });
    col.width = Math.min(maxWidth, Math.max(minWidth, maxLen));
  });
}

export async function exportReportXlsx(params: ExportReportXlsxParams): Promise<Blob> {
  const ExcelJSModule = await import('exceljs');
  const ExcelJSClass = (ExcelJSModule as any).default ?? ExcelJSModule;

  const {
    settings,
    industry,
    periodLabel,
    isSingleDay,
    totalRevenue,
    cashSales,
    transferSales,
    totalDiscount,
    totalIn,
    totalOut,
    netCash,
    validBillsCount,
    voidBillsCount,
    itemsSold,
    bills,
    cashEntries,
    countedCash,
    discrepancy,
    closingNote,
  } = params;

  const shopTheme = resolveShopTheme({ shopName: settings.shop_name });
  const brandArgb =
    shopTheme === 'butterman'
      ? 'FF141210'
      : settings.business_type === 'fashion'
        ? 'FFB91C1C'
        : 'FF3399CC';

  const workbook: ExcelJS.Workbook = new ExcelJSClass.Workbook();
  workbook.creator = settings.shop_name || 'POS';
  workbook.created = new Date();

  // ============================================================
  // SHEET 1: TỔNG QUAN
  // ============================================================
  const overviewSheet = workbook.addWorksheet('Tổng quan', {
    views: [{ showGridLines: false }],
  });

  overviewSheet.mergeCells('A1:C1');
  const r1 = overviewSheet.getCell('A1');
  r1.value = settings.shop_name;
  r1.font = { name: 'Arial', size: 14, bold: true, color: { argb: COLOR_INK } };
  overviewSheet.getRow(1).height = 24;

  overviewSheet.mergeCells('A2:C2');
  const r2 = overviewSheet.getCell('A2');
  r2.value = `${settings.address} · SĐT: ${settings.phone}`;
  r2.font = { name: 'Arial', size: 10, color: { argb: COLOR_MUTED } };

  overviewSheet.mergeCells('A3:C3');
  const r3 = overviewSheet.getCell('A3');
  r3.value = `Báo cáo tổng kết: ${periodLabel} · Xuất lúc: ${formatVietnamDateTime(new Date().toISOString())}`;
  r3.font = { name: 'Arial', size: 10, color: { argb: COLOR_MUTED } };

  overviewSheet.addRow([]);

  // Block 1: Doanh thu & tiền mặt
  const revTitleRow = overviewSheet.addRow(['Doanh thu & tiền mặt']);
  revTitleRow.font = { name: 'Arial', size: 10, bold: true, color: { argb: COLOR_INK } };

  const revHeaderRow = overviewSheet.addRow(['Chỉ tiêu', 'Số tiền (VND)', 'Ghi chú']);
  revHeaderRow.getCell(2).alignment = { horizontal: 'right', vertical: 'middle' };
  applyHeaderRowStyle(revHeaderRow, brandArgb, 3);

  const revenueRows: Array<{
    label: string;
    value: number;
    note: string;
    bold?: boolean;
  }> = [
    {
      label: 'Tổng doanh thu',
      value: totalRevenue,
      note: 'Bao gồm Tiền mặt và Chuyển khoản',
      bold: true,
    },
    {
      label: 'Tiền mặt',
      value: cashSales,
      note: 'Doanh thu thanh toán tiền mặt',
    },
    {
      label: 'Chuyển khoản',
      value: transferSales,
      note: 'Doanh thu chuyển khoản VietQR',
    },
    {
      label: 'Tổng giảm giá',
      value: totalDiscount,
      note: 'Tổng tiền đã giảm trên hóa đơn hợp lệ',
    },
    {
      label: 'Thu ngoài',
      value: totalIn,
      note: 'Khoản thu tiền mặt ngoài bán hàng',
    },
    {
      label: 'Chi quỹ',
      value: -totalOut,
      note: 'Khoản chi tiền mặt từ két',
    },
    {
      label: 'Tiền mặt ròng trong két',
      value: netCash,
      note: 'Tiền mặt + Thu ngoài − Chi quỹ',
      bold: true,
    },
  ];

  for (const item of revenueRows) {
    const row = overviewSheet.addRow([item.label, item.value, item.note]);
    row.eachCell((cell, colNum) => {
      cell.font = { ...BASE_FONT, bold: Boolean(item.bold) };
      cell.border = item.bold ? TOTAL_BORDER : THIN_BORDER;
      cell.alignment = {
        vertical: 'middle',
        horizontal: colNum === 2 ? 'right' : 'left',
        ...(colNum === 3 ? { wrapText: true } : {}),
      };
    });
    row.getCell(2).numFmt = MONEY_FMT;
  }

  // Block 2 (Optional): Chốt két
  if (isSingleDay) {
    overviewSheet.addRow([]);
    const cashTitleRow = overviewSheet.addRow(['Chốt két']);
    cashTitleRow.font = { name: 'Arial', size: 10, bold: true, color: { argb: COLOR_INK } };

    const cashHeaderRow = overviewSheet.addRow(['Chỉ tiêu', 'Số tiền (VND)', 'Ghi chú']);
    cashHeaderRow.getCell(2).alignment = { horizontal: 'right', vertical: 'middle' };
    applyHeaderRowStyle(cashHeaderRow, brandArgb, 3);

    const countedRow = overviewSheet.addRow([
      'Tiền đếm thực tế',
      countedCash !== null ? countedCash : 'Chưa đếm',
      countedCash !== null ? 'Số tiền thực tế kiểm đếm' : 'Chưa nhập số tiền kiểm két',
    ]);
    countedRow.eachCell((cell, colNum) => {
      cell.font = BASE_FONT;
      cell.border = THIN_BORDER;
      cell.alignment = {
        vertical: 'middle',
        horizontal: colNum === 2 && countedCash !== null ? 'right' : 'left',
      };
    });
    if (countedCash !== null) {
      countedRow.getCell(2).numFmt = MONEY_FMT;
    }

    const diffValue =
      discrepancy === null ? '--' : discrepancy === 0 ? 'Khớp' : discrepancy;
    const diffNote =
      discrepancy === null
        ? 'Chưa đối soát'
        : discrepancy === 0
        ? 'Khớp 100% với hệ thống'
        : discrepancy > 0
        ? 'Thừa tiền so với hệ thống'
        : 'Thiếu tiền so với hệ thống';
    const diffRow = overviewSheet.addRow(['Chênh lệch', diffValue, diffNote]);
    diffRow.eachCell((cell, colNum) => {
      cell.font = {
        ...BASE_FONT,
        bold: discrepancy !== null,
        color: {
          argb:
            discrepancy === null
              ? COLOR_MUTED
              : discrepancy < 0
              ? COLOR_DANGER
              : discrepancy > 0
              ? COLOR_SUCCESS
              : COLOR_INK,
        },
      };
      cell.border = THIN_BORDER;
      cell.alignment = {
        vertical: 'middle',
        horizontal: colNum === 2 && typeof diffValue === 'number' ? 'right' : 'left',
      };
    });
    if (typeof diffValue === 'number') {
      diffRow.getCell(2).numFmt = MONEY_FMT;
    }

    const noteRow = overviewSheet.addRow(['Ghi chú', closingNote || '', '']);
    noteRow.eachCell((cell, colNum) => {
      cell.font = BASE_FONT;
      cell.border = THIN_BORDER;
      cell.alignment = {
        vertical: 'middle',
        horizontal: 'left',
        ...(colNum === 2 ? { wrapText: true } : {}),
      };
    });
  }

  // Block 3: Đơn hàng
  overviewSheet.addRow([]);
  const orderTitleRow = overviewSheet.addRow(['Đơn hàng']);
  orderTitleRow.font = { name: 'Arial', size: 10, bold: true, color: { argb: COLOR_INK } };

  const orderHeaderRow = overviewSheet.addRow(['Chỉ tiêu', 'Giá trị', 'Ghi chú']);
  orderHeaderRow.getCell(2).alignment = { horizontal: 'right', vertical: 'middle' };
  applyHeaderRowStyle(orderHeaderRow, brandArgb, 3);

  const aov = validBillsCount > 0 ? Math.round(totalRevenue / validBillsCount) : 0;
  const orderRows = [
    { label: 'Đơn hợp lệ', value: validBillsCount, note: 'Đã thanh toán', fmt: QTY_FMT },
    { label: 'Đơn đã huỷ', value: voidBillsCount, note: 'Không tính vào doanh thu', fmt: QTY_FMT },
    { label: 'Giá trị TB/đơn', value: aov, note: 'Tổng doanh thu / Đơn hợp lệ (VND)', fmt: MONEY_FMT },
  ];

  for (const item of orderRows) {
    const row = overviewSheet.addRow([item.label, item.value, item.note]);
    row.eachCell((cell, colNum) => {
      cell.font = BASE_FONT;
      cell.border = THIN_BORDER;
      cell.alignment = {
        vertical: 'middle',
        horizontal: colNum === 2 ? 'right' : 'left',
      };
    });
    row.getCell(2).numFmt = item.fmt;
  }

  autoFitColumns(overviewSheet, new Set([2, 3]), 12, 45);
  overviewSheet.getColumn(1).width = Math.max(overviewSheet.getColumn(1).width || 24, 28);
  overviewSheet.getColumn(2).width = Math.max(overviewSheet.getColumn(2).width || 18, 20);
  overviewSheet.getColumn(3).width = Math.max(overviewSheet.getColumn(3).width || 32, 36);
  applyPrintSetup(overviewSheet, settings.shop_name, 'portrait');

  // ============================================================
  // SHEET 2: MÓN / SẢN PHẨM BÁN ĐƯỢC
  // ============================================================
  const itemsSheetName = sanitizeSheetName(industry.itemsSoldTitle);
  const itemsSheet = workbook.addWorksheet(itemsSheetName, {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  const itemsHeader = itemsSheet.addRow([
    'STT',
    industry.itemNameLabel,
    'SL bán',
    'Doanh số gốc (VND)',
    '% doanh số',
  ]);
  itemsHeader.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
  itemsHeader.getCell(2).alignment = { horizontal: 'left', vertical: 'middle' };
  itemsHeader.getCell(3).alignment = { horizontal: 'right', vertical: 'middle' };
  itemsHeader.getCell(4).alignment = { horizontal: 'right', vertical: 'middle' };
  itemsHeader.getCell(5).alignment = { horizontal: 'right', vertical: 'middle' };
  applyHeaderRowStyle(itemsHeader, brandArgb, 5);

  const itemsTotalRowNum = itemsSold.length + 2;

  itemsSold.forEach((item, idx) => {
    const rowNum = idx + 2;
    const row = itemsSheet.addRow([
      idx + 1,
      item.name,
      item.qty,
      item.total,
      { formula: `IF($D$${itemsTotalRowNum}>0,D${rowNum}/$D$${itemsTotalRowNum},0)` },
    ]);
    row.eachCell((cell, colNum) => {
      cell.font = BASE_FONT;
      cell.border = THIN_BORDER;
      cell.alignment = {
        vertical: 'middle',
        horizontal: colNum === 1 ? 'center' : colNum === 2 ? 'left' : 'right',
      };
    });
    row.getCell(3).numFmt = QTY_FMT;
    row.getCell(4).numFmt = MONEY_FMT;
    row.getCell(5).numFmt = PCT_FMT;
  });

  const itemsTotalRow = itemsSheet.addRow([
    '',
    'Tổng cộng',
    itemsSold.length > 0 ? { formula: `SUM(C2:C${itemsSold.length + 1})` } : 0,
    itemsSold.length > 0 ? { formula: `SUM(D2:D${itemsSold.length + 1})` } : 0,
    itemsSold.length > 0
      ? { formula: `IF(D${itemsTotalRowNum}>0,SUM(E2:E${itemsSold.length + 1}),0)` }
      : 0,
  ]);
  itemsTotalRow.eachCell((cell, colNum) => {
    cell.font = { ...BASE_FONT, bold: true };
    cell.border = TOTAL_BORDER;
    cell.alignment = {
      vertical: 'middle',
      horizontal: colNum === 1 ? 'center' : colNum === 2 ? 'left' : 'right',
    };
  });
  itemsTotalRow.getCell(3).numFmt = QTY_FMT;
  itemsTotalRow.getCell(4).numFmt = MONEY_FMT;
  itemsTotalRow.getCell(5).numFmt = PCT_FMT;

  if (totalDiscount > 0) {
    itemsSheet.addRow([]);
    const noteRow = itemsSheet.addRow([
      '',
      `Ghi chú: Doanh số từng món tính theo giá gốc trước giảm giá (tổng giảm giá kỳ này: -${totalDiscount.toLocaleString('vi-VN')}đ). Doanh thu thực thu sau giảm xem tại sheet Tổng quan / Hoá đơn.`,
    ]);
    noteRow.getCell(2).font = { name: 'Arial', size: 9, italic: true, color: { argb: COLOR_MUTED } };
  }

  autoFitColumns(itemsSheet);
  applyPrintSetup(itemsSheet, settings.shop_name, 'portrait', '1:1');

  // ============================================================
  // SHEET 3: HOÁ ĐƠN
  // ============================================================
  const billsSheet = workbook.addWorksheet('Hoá đơn', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  const billsHeader = billsSheet.addRow([
    'Mã bill',
    'Ngày',
    'Giờ',
    'Thanh toán',
    'Trạng thái',
    'Tạm tính (VND)',
    'Giảm (%)',
    'Tiền giảm (VND)',
    'Tổng tiền (VND)',
    'Khách đưa (VND)',
    'Tiền thối (VND)',
    'Lý do huỷ',
  ]);
  const billsCenterCols = new Set([1, 2, 3, 5]);
  const billsRightCols = new Set([6, 7, 8, 9, 10, 11]);
  for (let c = 1; c <= 12; c++) {
    billsHeader.getCell(c).alignment = {
      vertical: 'middle',
      horizontal: billsCenterCols.has(c) ? 'center' : billsRightCols.has(c) ? 'right' : 'left',
    };
  }
  applyHeaderRowStyle(billsHeader, brandArgb, 12);

  bills.forEach((b) => {
    const isVoid = b.status === 'void';
    const subtotalVal = b.subtotal ?? b.total;
    const discountPctVal = (b.discount_percent ?? 0) / 100;
    const discountAmtVal = b.discount_amount ?? 0;

    const row = billsSheet.addRow([
      b.code,
      toExcelDateFromYmd(b.business_date),
      toExcelVnTime(b.created_at),
      b.payment_method === 'cash' ? 'Tiền mặt' : 'Chuyển khoản',
      isVoid ? 'Đã huỷ' : 'Hợp lệ',
      subtotalVal,
      discountPctVal,
      discountAmtVal,
      b.total,
      b.cash_received !== null && b.cash_received !== undefined ? b.cash_received : '',
      b.change_amount !== null && b.change_amount !== undefined ? b.change_amount : '',
      b.void_reason || '',
    ]);

    row.eachCell((cell, colNum) => {
      cell.font = {
        ...BASE_FONT,
        color: {
          argb: isVoid ? (colNum === 5 ? COLOR_DANGER : COLOR_VOID) : COLOR_INK,
        },
      };
      cell.border = THIN_BORDER;
      cell.alignment = {
        vertical: 'middle',
        horizontal: billsCenterCols.has(colNum)
          ? 'center'
          : billsRightCols.has(colNum)
          ? 'right'
          : 'left',
        ...(colNum === 12 ? { wrapText: true } : {}),
      };
    });

    row.getCell(2).numFmt = 'dd/mm/yyyy';
    row.getCell(3).numFmt = 'HH:mm';
    row.getCell(6).numFmt = MONEY_FMT;
    row.getCell(7).numFmt = PCT_FMT;
    row.getCell(8).numFmt = MONEY_FMT;
    row.getCell(9).numFmt = MONEY_FMT;
    if (b.cash_received !== null && b.cash_received !== undefined) {
      row.getCell(10).numFmt = MONEY_FMT;
    }
    if (b.change_amount !== null && b.change_amount !== undefined) {
      row.getCell(11).numFmt = MONEY_FMT;
    }
  });

  const lastBillRow = bills.length + 1;
  const billsTotalRow = billsSheet.addRow([
    '',
    '',
    '',
    '',
    'Tổng hợp lệ',
    bills.length > 0 ? { formula: `SUMIFS(F2:F${lastBillRow},E2:E${lastBillRow},"Hợp lệ")` } : 0,
    '',
    bills.length > 0 ? { formula: `SUMIFS(H2:H${lastBillRow},E2:E${lastBillRow},"Hợp lệ")` } : 0,
    bills.length > 0 ? { formula: `SUMIFS(I2:I${lastBillRow},E2:E${lastBillRow},"Hợp lệ")` } : 0,
    '',
    '',
    '',
  ]);
  billsTotalRow.eachCell((cell, colNum) => {
    cell.font = { ...BASE_FONT, bold: true };
    cell.border = TOTAL_BORDER;
    cell.alignment = {
      vertical: 'middle',
      horizontal: billsCenterCols.has(colNum)
        ? 'center'
        : billsRightCols.has(colNum)
        ? 'right'
        : 'left',
    };
  });
  billsTotalRow.getCell(6).numFmt = MONEY_FMT;
  billsTotalRow.getCell(8).numFmt = MONEY_FMT;
  billsTotalRow.getCell(9).numFmt = MONEY_FMT;

  billsSheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: 12 },
  };
  autoFitColumns(billsSheet, new Set([12]));
  applyPrintSetup(billsSheet, settings.shop_name, 'landscape', '1:1');

  // ============================================================
  // SHEET 4: THU CHI
  // ============================================================
  const cashSheet = workbook.addWorksheet('Thu chi', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  const cashHeader = cashSheet.addRow([
    'Loại',
    'Ngày',
    'Giờ',
    'Nội dung',
    'Trạng thái',
    'Số tiền (VND)',
  ]);
  const cashCenterCols = new Set([2, 3, 5]);
  for (let c = 1; c <= 6; c++) {
    cashHeader.getCell(c).alignment = {
      vertical: 'middle',
      horizontal: cashCenterCols.has(c) ? 'center' : c === 6 ? 'right' : 'left',
    };
  }
  applyHeaderRowStyle(cashHeader, brandArgb, 6);

  cashEntries.forEach((c) => {
    const isVoid = c.status === 'void';
    const signedAmount = c.type === 'in' ? c.amount : -c.amount;

    const row = cashSheet.addRow([
      c.type === 'in' ? 'Thu ngoài' : 'Chi tiền',
      toExcelDateFromYmd(c.business_date),
      toExcelVnTime(c.created_at),
      c.note,
      isVoid ? 'Đã huỷ' : 'Hợp lệ',
      signedAmount,
    ]);

    row.eachCell((cell, colNum) => {
      cell.font = {
        ...BASE_FONT,
        color: {
          argb: isVoid ? (colNum === 5 ? COLOR_DANGER : COLOR_VOID) : COLOR_INK,
        },
      };
      cell.border = THIN_BORDER;
      cell.alignment = {
        vertical: 'middle',
        horizontal: cashCenterCols.has(colNum) ? 'center' : colNum === 6 ? 'right' : 'left',
        ...(colNum === 4 ? { wrapText: true } : {}),
      };
    });

    row.getCell(2).numFmt = 'dd/mm/yyyy';
    row.getCell(3).numFmt = 'HH:mm';
    row.getCell(6).numFmt = MONEY_FMT;
  });

  const lastCashRow = cashEntries.length + 1;
  const cashTotalRow = cashSheet.addRow([
    '',
    '',
    '',
    '',
    'Tổng hợp lệ',
    cashEntries.length > 0
      ? { formula: `SUMIFS(F2:F${lastCashRow},E2:E${lastCashRow},"Hợp lệ")` }
      : 0,
  ]);
  cashTotalRow.eachCell((cell, colNum) => {
    cell.font = { ...BASE_FONT, bold: true };
    cell.border = TOTAL_BORDER;
    cell.alignment = {
      vertical: 'middle',
      horizontal: cashCenterCols.has(colNum) ? 'center' : colNum === 6 ? 'right' : 'left',
    };
  });
  cashTotalRow.getCell(6).numFmt = MONEY_FMT;

  cashSheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: 6 },
  };
  autoFitColumns(cashSheet, new Set([4]));
  applyPrintSetup(cashSheet, settings.shop_name, 'portrait', '1:1');

  const buffer = await workbook.xlsx.writeBuffer();
  return new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}
