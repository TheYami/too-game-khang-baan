import { affiliateConfig, siteConfig } from "@/config/site";
import type { Deal } from "@/lib/cheapshark/types";

/** ลิงก์ของปุ่ม "ดูดีล / ซื้อเกม" พร้อมต่อ Affiliate Tag จาก config */
export function buildDealUrl(deal: Deal): string {
  let url: string;
  if (deal.storeUrl) {
    // เกมจาก Steam Featured ไม่มี dealID ของ CheapShark จึงลิงก์ไปหน้าร้าน Steam โดยตรง
    url = deal.storeUrl;
  } else if (affiliateConfig.linkTarget === "steam" && deal.steamAppId) {
    url = `https://store.steampowered.com/app/${deal.steamAppId}/`;
  } else {
    // dealID จาก CheapShark ถูก URL-encode มาแล้ว จึงต่อสตริงตรง ๆ ไม่ encode ซ้ำ
    url = `https://www.cheapshark.com/redirect?dealID=${deal.id}`;
  }

  return withAffiliateTag(url);
}

/** ต่อ Affiliate Tag จาก config ท้ายลิงก์ (ไม่ได้ตั้ง tag = คืนลิงก์เดิม) */
export function withAffiliateTag(url: string): string {
  if (!affiliateConfig.tag) return url;
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}${affiliateConfig.paramName}=${encodeURIComponent(affiliateConfig.tag)}`;
}

/** หน้าเกมบนเว็บเรา (เฉพาะเกม Steam) */
export function gamePagePath(appId: string): string {
  return `/game/${appId}`;
}

/**
 * ลิงก์เต็มของหน้าเกม ใช้ใน Prompt — ในเบราว์เซอร์ใช้โดเมนที่เปิดอยู่จริง
 * (ไม่ต้องพึ่ง NEXT_PUBLIC_SITE_URL ว่าตั้งไว้ถูกไหม)
 */
export function gamePageUrl(appId: string): string {
  const origin = typeof window !== "undefined" ? window.location.origin : siteConfig.url;
  return `${origin}${gamePagePath(appId)}`;
}
