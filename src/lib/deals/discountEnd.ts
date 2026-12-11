import { quickFilterThresholds } from "@/config/site";

const HOUR = 60 * 60 * 1000;

const endFormatter = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Bangkok",
});
const shortDateFormatter = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  timeZone: "Asia/Bangkok",
});

/** "18 ธ.ค. 01:00 น." ตามเวลาไทย */
export function formatDealEnd(endsAt: number): string {
  return `${endFormatter.format(new Date(endsAt * 1000))} น.`;
}

/** "18 ธ.ค." — ใช้บนรูปโพสต์ที่ที่จำกัด */
export function formatDealEndShort(endsAt: number): string {
  return shortDateFormatter.format(new Date(endsAt * 1000));
}

export function msLeft(endsAt: number, now: number): number {
  return endsAt * 1000 - now;
}

export function isEndingSoon(endsAt: number | undefined, now: number): boolean {
  if (!endsAt) return false;
  const left = msLeft(endsAt, now);
  return left > 0 && left <= quickFilterThresholds.endingSoonHours * HOUR;
}

/** "เหลือ 3 วัน" / "เหลือ 5 ชม." / "เหลือไม่ถึง 1 ชม." / "หมดโปรแล้ว" */
export function formatTimeLeft(endsAt: number, now: number): string {
  const left = msLeft(endsAt, now);
  if (left <= 0) return "หมดโปรแล้ว";
  if (left < HOUR) return "เหลือไม่ถึง 1 ชม.";
  if (left < 24 * HOUR) return `เหลือ ${Math.floor(left / HOUR)} ชม.`;
  return `เหลือ ${Math.floor(left / (24 * HOUR))} วัน`;
}
