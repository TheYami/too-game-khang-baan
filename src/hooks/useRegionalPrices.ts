"use client";

import { useEffect, useRef, useState } from "react";
import type { Deal } from "@/lib/cheapshark/types";
import { requestRegionalPrices } from "@/lib/steam/clientPrices";
import type { RegionalPriceMap } from "@/lib/steam/types";

/**
 * เติมราคาบาทให้ดีลที่ยังไม่มี (ดีลจาก CheapShark) โดยถามผ่าน /api/steam-prices ของเราเอง
 * ดีลจาก Steam Featured มีราคาบาทติดมาแล้ว จึงข้ามไป
 * ถามเฉพาะเกมที่ยังไม่เคยถาม และล้มเงียบ (การ์ดจะโชว์ราคา USD ต่อไป)
 */
export function useRegionalPrices(deals: Deal[]): RegionalPriceMap {
  const [prices, setPrices] = useState<RegionalPriceMap>({});
  const requestedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const missing = deals
      .filter((deal) => !deal.regional)
      .map((deal) => deal.steamAppId)
      .filter(
        (id): id is string => Boolean(id) && !requestedRef.current.has(id as string),
      );
    const ids = [...new Set(missing)];
    if (ids.length === 0) return;

    ids.forEach((id) => requestedRef.current.add(id));
    let cancelled = false;

    void requestRegionalPrices(ids).then((incoming) => {
      if (cancelled) {
        // ถูกยกเลิกกลางทาง ปล่อยให้ขอใหม่ได้รอบถัดไป
        ids.forEach((id) => requestedRef.current.delete(id));
        return;
      }
      setPrices((current) => ({ ...current, ...incoming }));
    });

    return () => {
      cancelled = true;
    };
  }, [deals]);

  return prices;
}
