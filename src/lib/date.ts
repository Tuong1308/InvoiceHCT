/**
 * Date and timezone utilities for Asia/Ho_Chi_Minh (UTC+7)
 * Uses Intl.DateTimeFormat so results are immune to client machine timezone or DST.
 */

const VN_TZ = 'Asia/Ho_Chi_Minh';

interface VnParts {
  year: string;
  month: string;
  day: string;
  hour: string;
  minute: string;
}

function getVietnamParts(date = new Date()): VnParts {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: VN_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '00';

  const rawHour = get('hour');
  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour: rawHour === '24' ? '00' : rawHour,
    minute: get('minute'),
  };
}

export function getVietnamDate(date = new Date()): Date {
  const utc = date.getTime() + date.getTimezoneOffset() * 60000;
  return new Date(utc + 3600000 * 7);
}

/**
 * Returns YYYY-MM-DD representing Vietnam business date
 */
export function getVietnamBusinessDate(date = new Date()): string {
  const p = getVietnamParts(date);
  return `${p.year}-${p.month}-${p.day}`;
}

/**
 * Pure calendar arithmetic on YYYY-MM-DD strings (immune to timezone/UTC shifts).
 */
export function addDaysToYmd(ymd: string, deltaDays: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const utcDate = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const year = utcDate.getUTCFullYear();
  const month = String(utcDate.getUTCMonth() + 1).padStart(2, '0');
  const day = String(utcDate.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns DDMMYY string for bill code generation (e.g. 141126 for 14/11/2026)
 */
export function getVietnamBillPrefix(date = new Date()): string {
  const p = getVietnamParts(date);
  return `${p.day}${p.month}${p.year.slice(-2)}`;
}

/**
 * Format datetime for display: DD/MM/YYYY HH:mm
 */
export function formatVietnamDateTime(isoString: string): string {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const p = getVietnamParts(date);
  return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}`;
}

/**
 * Format date for display: DD/MM/YYYY
 */
export function formatVietnamDate(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}

/**
 * Format time for display: HH:mm
 */
export function formatVietnamTime(isoString: string): string {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const p = getVietnamParts(date);
  return `${p.hour}:${p.minute}`;
}
