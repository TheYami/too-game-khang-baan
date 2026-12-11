import { isPriceHistoryEnabled } from "@/lib/priceHistory/store";
import { recordDailyPrices } from "@/lib/priceHistory/record";

// ไล่ Steam 10 หน้า + เขียนฐานข้อมูล ใช้เวลาไม่กี่วินาที แต่เผื่อไว้
export const maxDuration = 60;

/**
 * GET /api/cron/price-history — Vercel Cron เรียกวันละครั้ง (ดู vercel.json)
 * Vercel ส่ง "Authorization: Bearer <CRON_SECRET>" มาให้เอง ถ้าตั้ง CRON_SECRET ไว้
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authorized = secret
    ? request.headers.get("authorization") === `Bearer ${secret}`
    : process.env.NODE_ENV !== "production";
  if (!authorized) return Response.json({ error: "unauthorized" }, { status: 401 });

  if (!isPriceHistoryEnabled()) {
    return Response.json({ error: "price history store is not configured" }, { status: 503 });
  }

  const result = await recordDailyPrices();
  return Response.json(result, {
    status: result.saved ? 200 : 502,
    headers: { "Cache-Control": "no-store" },
  });
}
