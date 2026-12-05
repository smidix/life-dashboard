const MONTHS = [
  "januari",
  "februari",
  "mars",
  "april",
  "maj",
  "juni",
  "juli",
  "augusti",
  "september",
  "oktober",
  "november",
  "december",
] as const;

export const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Maj",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Okt",
  "Nov",
  "Dec",
] as const;

export const WEEKDAY_LETTERS = ["M", "T", "O", "T", "F", "L", "S"] as const;

const numberFormat = new Intl.NumberFormat("sv-SE");

export function svNumber(value: number, digits = 0): string {
  return new Intl.NumberFormat("sv-SE", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function svInteger(value: number): string {
  return numberFormat.format(Math.round(value));
}

export function parseISO(iso: string): Date {
  const [year, month, day] = iso.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function toISODate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function dayOfYear(iso: string): number {
  const date = parseISO(iso);
  const start = Date.UTC(date.getUTCFullYear(), 0, 1);
  return Math.floor((date.getTime() - start) / 86_400_000) + 1;
}

export function daysInYear(year: number): number {
  const start = Date.UTC(year, 0, 1);
  const next = Date.UTC(year + 1, 0, 1);
  return Math.round((next - start) / 86_400_000);
}

export function dateFromDayOfYear(year: number, day: number): string {
  return toISODate(new Date(Date.UTC(year, 0, day)));
}

export function formatDayMonth(iso: string): string {
  const date = parseISO(iso);
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
}

export function formatShort(iso: string): string {
  const date = parseISO(iso);
  const short = MONTHS_SHORT[date.getUTCMonth()].toLowerCase();
  return `${date.getUTCDate()} ${short}`;
}

export function formatMonthYear(iso: string): string {
  const date = parseISO(iso);
  const month = MONTHS[date.getUTCMonth()];
  return `${month.charAt(0).toUpperCase()}${month.slice(1)} ${date.getUTCFullYear()}`;
}

export function shiftMonth(iso: string, delta: number): string {
  const date = parseISO(iso);
  const day = date.getUTCDate();
  const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + delta, 1));
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, last));
  return toISODate(target);
}

export interface MonthCell {
  date: string;
  inMonth: boolean;
}

export function monthGrid(iso: string): MonthCell[] {
  const date = parseISO(iso);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const first = new Date(Date.UTC(year, month, 1));
  const lead = (first.getUTCDay() + 6) % 7;
  const start = new Date(first);
  start.setUTCDate(1 - lead);
  const cells: MonthCell[] = [];
  for (let index = 0; index < 42; index += 1) {
    const cell = new Date(start);
    cell.setUTCDate(start.getUTCDate() + index);
    cells.push({
      date: toISODate(cell),
      inMonth: cell.getUTCMonth() === month,
    });
  }
  return cells;
}

export function yearProgress(iso: string): number {
  const date = parseISO(iso);
  const total = daysInYear(date.getUTCFullYear());
  return (dayOfYear(iso) - 1) / Math.max(1, total - 1);
}

export function keptPercent(kept: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((kept / total) * 100);
}

export function stampOn(today: string): string {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  const seconds = String(now.getSeconds()).padStart(2, "0");
  return `${today}T${hours}:${minutes}:${seconds}`;
}

export function promiseDetail(promise: {
  area: string;
  kind: string;
  progress: number;
  target: number;
  status: string;
}): string {
  if (promise.status === "broken") {
    return `${promise.area}. Brutet, ${promise.progress} av ${promise.target}`;
  }
  if (promise.kind === "daily") {
    return `${promise.area}. Dag ${promise.progress} av ${promise.target}`;
  }
  return `${promise.area}. ${promise.progress} av ${promise.target} klara`;
}
