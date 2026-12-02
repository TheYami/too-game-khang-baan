import { newReleasesConfig } from "@/config/site";
import { formatRegionalAmount } from "@/lib/deals/pricing";
import type { NewRelease } from "@/lib/steam/newReleases";

const dayKeyFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: newReleasesConfig.timeZone,
});

/** วันที่ "วันนี้" ตามเวลาไทย ในรูป YYYY-MM-DD */
export function getToday(now: Date = new Date()): string {
  return dayKeyFormatter.format(now);
}

/** วันวางขายตามเวลาไทย (YYYY-MM-DD) — ไม่มีเวลาจริงก็ใช้วันที่จากหน้าเว็บ Steam */
export function getReleaseDay(game: NewRelease): string | null {
  if (game.releasedAt) return dayKeyFormatter.format(new Date(game.releasedAt * 1000));
  return game.releaseDate;
}

const dateTimeFormatter = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: newReleasesConfig.timeZone,
});

const dateOnlyFormatter = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** "2 ธ.ค. 2569 01:31 น." หรือแค่วันที่ถ้าไม่มีเวลาจริง */
export function formatRelease(game: NewRelease): string | null {
  if (game.releasedAt) {
    return `${dateTimeFormatter.format(new Date(game.releasedAt * 1000))} น.`;
  }
  if (game.releaseDate) {
    return dateOnlyFormatter.format(new Date(`${game.releaseDate}T00:00:00Z`));
  }
  return null;
}

/** วันหมดโปรตามเวลาไทย */
export function formatDiscountEnd(unixSeconds: number): string {
  return `${dateTimeFormatter.format(new Date(unixSeconds * 1000))} น.`;
}

export interface NewReleasePrice {
  sale: string;
  normal: string;
  discountPercent: number;
}

/** ราคาที่พร้อมโชว์ — การ์ดและ Prompt ใช้ตัวเดียวกัน */
export function getNewReleasePrice(game: NewRelease): NewReleasePrice | null {
  if (game.price) {
    return {
      sale: formatRegionalAmount(game.price.sale),
      normal: formatRegionalAmount(game.price.normal),
      discountPercent: game.price.discountPercent,
    };
  }
  if (game.isFree) return { sale: "ฟรี", normal: "ฟรี", discountPercent: 0 };
  return null;
}
