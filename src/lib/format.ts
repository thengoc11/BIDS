const DAY = 86_400_000;
const TZ = "Asia/Ho_Chi_Minh";
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * The demo dataset is anchored to a fixed reference date so the seeded deadlines,
 * expiries and "days remaining" values always tell the same story, and so
 * server and client renders agree during prerender.
 */
export const DEMO_NOW_ISO = "2026-12-26T09:15:00+07:00";

export function demoNow(): Date {
  return new Date(DEMO_NOW_ISO);
}

export function toDate(value: string | Date): Date {
  return value instanceof Date ? value : new Date(value);
}

export function fmtTY(value: number, digits = 1): string {
  const ty = value / 1_000_000_000;
  const text = ty.toLocaleString("vi-VN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  });
  return `${text} tỷ`;
}

export function fmtVND(value: number): string {
  return `${value.toLocaleString("vi-VN")} ₫`;
}

export function fmtNum(value: number, digits = 0): string {
  return value.toLocaleString("vi-VN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  });
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function partsInTZ(value: string | Date) {
  const d = toDate(value);
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const out: Record<string, string> = {};
  for (const p of fmt.formatToParts(d)) out[p.type] = p.value;
  return out;
}

export function fmtDate(value: string | Date): string {
  if (typeof value === "string" && DATE_ONLY.test(value)) {
    const [y, m, d] = value.split("-");
    return `${d}/${m}/${y}`;
  }
  const p = partsInTZ(value);
  return `${p.day}/${p.month}/${p.year}`;
}

export function fmtDateTime(value: string | Date): string {
  if (typeof value === "string" && DATE_ONLY.test(value)) return fmtDate(value);
  const p = partsInTZ(value);
  return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}`;
}

export function fmtDeadline(value: string): string {
  const p = partsInTZ(value);
  return `${p.day}/${p.month}/${p.year} · ${p.hour}:${p.minute}`;
}

export function fmtTime(value: string | Date): string {
  const p = partsInTZ(value);
  return `${pad(Number(p.hour))}:${p.minute}`;
}

export function daysFromNow(value: string | Date, now: Date = demoNow()): number {
  return Math.ceil((toDate(value).getTime() - now.getTime()) / DAY);
}

export function daysBetween(from: string | Date, to: string | Date): number {
  return Math.round((toDate(to).getTime() - toDate(from).getTime()) / DAY);
}

export function addDays(value: string | Date, days: number): Date {
  return new Date(toDate(value).getTime() + days * DAY);
}

/** Expiry dates are stored as YYYY-MM-DD and stay valid through the whole day. */
export function isStillValid(
  expiryDate: string | undefined,
  at: string | Date = demoNow(),
): boolean {
  if (!expiryDate) return true;
  const base = typeof expiryDate === "string" && DATE_ONLY.test(expiryDate)
    ? `${expiryDate}T23:59:59+07:00`
    : expiryDate;
  return new Date(base).getTime() >= toDate(at).getTime();
}

export function addYears(dateStr: string, years: number): string {
  const d = new Date(dateStr);
  d.setFullYear(d.getFullYear() + years);
  return d.toISOString().slice(0, 10);
}

export function norm(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

export function fmtFileSize(bytes: number): string {
  if (!bytes) return "—";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function todayISO(): string {
  return new Date().toISOString();
}

/** Converts an ISO instant to the value format of <input type="datetime-local"> in Vietnam time. */
export function toVietnamLocalInput(value: string | Date): string {
  const p = partsInTZ(value);
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** Converts a datetime-local value (understood as Vietnam time) back to an ISO instant. */
export function fromVietnamLocalInput(value: string): string {
  return value.length === 16 ? `${value}:00+07:00` : `${value}+07:00`;
}

/** Date (YYYY-MM-DD) in Vietnam time, used for deadlines set "N days from now". */
export function isoDayOffset(days: number): string {
  const d = new Date(Date.now() + days * DAY);
  return d.toISOString().slice(0, 10);
}
