"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { dealsConfig } from "@/config/site";
import type { Deal } from "@/lib/cheapshark/types";

export type DealsStatus =
  | "loading" // โหลดครั้งแรก / เปลี่ยนเงื่อนไข ยังไม่มีอะไรให้โชว์
  | "refreshing" // มีข้อมูลโชว์อยู่ กำลังดึงใหม่เบื้องหลัง
  | "loadingMore"
  | "ready"
  | "error";

/** เงื่อนไขที่ส่งให้ /api/deals — ไม่มีอะไรเลย = เกมลดราคาเรียงตามยอดขาย */
export interface DealsRequest {
  q?: string;
  minDiscount?: number;
  genre?: number;
  friends?: boolean;
  thai?: boolean;
}

interface DealsState {
  deals: Deal[];
  status: DealsStatus;
  page: number;
  hasMore: boolean;
  updatedAt: number | null;
}

interface Page {
  deals: Deal[];
  hasMore: boolean;
}

function mergeDeals(current: Deal[], incoming: Deal[]): Deal[] {
  const seen = new Set(current.map((deal) => deal.id));
  return [...current, ...incoming.filter((deal) => !seen.has(deal.id))];
}

async function fetchPage(
  request: DealsRequest,
  page: number,
  signal: AbortSignal,
): Promise<Page> {
  const params = new URLSearchParams({ page: String(page) });
  if (request.q) params.set("q", request.q);
  if (request.minDiscount) params.set("minDiscount", String(request.minDiscount));
  if (request.genre) params.set("genre", String(request.genre));
  if (request.friends) params.set("friends", "1");
  if (request.thai) params.set("thai", "1");

  const response = await fetch(`/api/deals?${params.toString()}`, { signal });
  if (!response.ok) throw new Error(`/api/deals ตอบกลับ ${response.status}`);
  const body = (await response.json()) as Partial<Page>;
  return { deals: body.deals ?? [], hasMore: Boolean(body.hasMore) };
}

/**
 * ดึงดีลตามคำขอ + โหลดเพิ่ม + รีเฟรชอัตโนมัติ
 * initialDeals คือหน้าแรกที่เซิร์ฟเวอร์ render มาให้ก่อน (ของคำขอตั้งต้นเท่านั้น)
 */
export function useDeals(
  request: DealsRequest,
  initialDeals: Deal[] = [],
  initialHasMore = false,
) {
  const requestKey = JSON.stringify(request);

  const [state, setState] = useState<DealsState>({
    deals: initialDeals,
    status: initialDeals.length > 0 ? "refreshing" : "loading",
    page: 0,
    hasMore: initialHasMore,
    updatedAt: null,
  });

  const abortRef = useRef<AbortController | null>(null);
  const lastKeyRef = useRef(requestKey);
  const pageRef = useRef(0);

  const load = useCallback(
    async (page: number, mode: "replace" | "append") => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setState((s) => ({
        ...s,
        status:
          mode === "append"
            ? "loadingMore"
            : s.deals.length > 0
              ? "refreshing"
              : "loading",
      }));

      try {
        const current = JSON.parse(requestKey) as DealsRequest;
        const incoming = await fetchPage(current, page, controller.signal);
        if (controller.signal.aborted) return;
        pageRef.current = page;
        setState((s) => ({
          deals:
            mode === "append"
              ? mergeDeals(s.deals, incoming.deals)
              : incoming.deals,
          status: "ready",
          page,
          hasMore: incoming.hasMore,
          updatedAt: Date.now(),
        }));
      } catch {
        if (controller.signal.aborted) return;
        setState((s) => ({ ...s, status: "error" }));
      }
    },
    [requestKey],
  );

  // โหลดเมื่อเปิดหน้า และทุกครั้งที่คำขอเปลี่ยน
  useEffect(() => {
    if (lastKeyRef.current !== requestKey) {
      lastKeyRef.current = requestKey;
      pageRef.current = 0;
      setState((s) => ({ ...s, deals: [], page: 0, hasMore: false }));
    }
    void load(0, "replace");
    return () => abortRef.current?.abort();
  }, [requestKey, load]);

  // รีเฟรชอัตโนมัติ เฉพาะตอนแท็บเปิดอยู่และยังไม่ได้กดโหลดเพิ่ม
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible" && pageRef.current === 0) {
        void load(0, "replace");
      }
    }, dealsConfig.autoRefreshMs);
    return () => clearInterval(timer);
  }, [load]);

  const refresh = useCallback(() => load(0, "replace"), [load]);
  const loadMore = useCallback(
    () => load(pageRef.current + 1, "append"),
    [load],
  );

  return { ...state, refresh, loadMore };
}
