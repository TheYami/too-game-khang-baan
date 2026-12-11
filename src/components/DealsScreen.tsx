"use client";

import { useCallback, useMemo, useState, type ReactNode } from "react";
import { useDeals, type DealsRequest } from "@/hooks/useDeals";
import { getRegionalPrice } from "@/lib/deals/pricing";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useRegionalPrices } from "@/hooks/useRegionalPrices";
import type { Deal } from "@/lib/cheapshark/types";
import { copyText } from "@/lib/clipboard";
import {
  applyQuickFilters,
  DEFAULT_SORT,
  SORT_OPTIONS,
  sortDeals,
  isDefaultRequest,
  toDealsRequest,
  type QuickFilterId,
  type SortId,
} from "@/lib/deals/filters";
import {
  buildFacebookPostPrompt,
  buildRoundupPostPrompt,
} from "@/lib/prompt/facebookPost";
import { AppHeader } from "./AppHeader";
import { ArcadeLoader } from "./ArcadeLoader";
import { DealCard } from "./DealCard";
import { GachaLauncher } from "./GachaLauncher";
import { QuickFilters } from "./QuickFilters";
import { usePostImages } from "@/hooks/usePostImages";
import { dealToPostItem } from "@/lib/postImage/client";
import { PostImagePreview } from "./PostImagePreview";
import { RoundupToolbar } from "./RoundupToolbar";
import { SearchBar } from "./SearchBar";
import { SectionTabs } from "./SectionTabs";
import { useToast } from "./ToastProvider";
import { dealTagsConfig } from "@/config/site";

interface DealsScreenProps {
  mode: "public" | "admin";
  /** ดีลหน้าแรกที่เซิร์ฟเวอร์ดึงมาให้ */
  initialDeals?: Deal[];
  initialHasMore?: boolean;
  /** ปุ่มเสริมบนหัว วางก่อนปุ่มรีเฟรช (เช่น ออกจากระบบ) */
  headerAction?: ReactNode;
}

const getDealId = (deal: Deal) => deal.id;
const getDealTitle = (deal: Deal) => deal.title;

const timeFormatter = new Intl.DateTimeFormat("th-TH", {
  hour: "2-digit",
  minute: "2-digit",
});

export function DealsScreen({
  mode,
  initialDeals = [],
  initialHasMore = false,
  headerAction,
}: DealsScreenProps) {
  const isAdmin = mode === "admin";
  const toast = useToast();

  const [search, setSearch] = useState("");
  const [activeFilters, setActiveFilters] = useState<Set<QuickFilterId>>(
    () => new Set(),
  );
  const debouncedSearch = useDebouncedValue(search);

  const [sort, setSort] = useState<SortId>(DEFAULT_SORT);
  const [genre, setGenre] = useState<number | null>(null);

  const request = useMemo<DealsRequest>(
    () => toDealsRequest(debouncedSearch, activeFilters, genre),
    [debouncedSearch, activeFilters, genre],
  );
  // หน้าแรกจากเซิร์ฟเวอร์คือคำขอตั้งต้น (ไม่ค้น ไม่กรอง) จึงใช้ได้เฉพาะคำขอนั้น
  const isInitialRequest = isDefaultRequest(request);

  const { deals, status, hasMore, updatedAt, refresh, loadMore } = useDeals(
    request,
    isInitialRequest ? initialDeals : [],
    isInitialRequest && initialHasMore,
  );

  const regionalPrices = useRegionalPrices(deals);

  // กรองและเรียงด้วยราคา/ส่วนลดของร้านไทย ให้ตรงกับตัวเลขที่โชว์บนการ์ด
  const visibleDeals = useMemo(
    () =>
      sortDeals(
        applyQuickFilters(deals, activeFilters, regionalPrices),
        sort,
        regionalPrices,
      ),
    [deals, activeFilters, sort, regionalPrices],
  );

  const toggleFilter = useCallback((id: QuickFilterId) => {
    setActiveFilters((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const copyPrompt = useCallback(
    async (text: string, successMessage: string) => {
      const ok = await copyText(text);
      if (ok) toast.show(successMessage);
      else toast.show("คัดลอกไม่สำเร็จ ลองอีกครั้ง", "error");
    },
    [toast],
  );

  const handleCopyDeal = useCallback(
    (deal: Deal) =>
      copyPrompt(
        buildFacebookPostPrompt(deal, getRegionalPrice(deal, regionalPrices)),
        `คัดลอก Prompt ของ ${deal.title} แล้ว`,
      ),
    [copyPrompt, regionalPrices],
  );

  const toPostItem = useCallback(
    (deal: Deal) => dealToPostItem(deal, getRegionalPrice(deal, regionalPrices)),
    [regionalPrices],
  );
  const images = usePostImages(visibleDeals, getDealId, getDealTitle, toPostItem, "deal");
  // เลือกเกมไว้ = Prompt รวมใช้เฉพาะเกมที่เลือก ให้ตรงกับรูปรวม
  const roundupDeals =
    images.selectedList.length > 0 ? images.selectedList : visibleDeals;

  const isBusy = status === "loading" || status === "refreshing";
  const showSkeleton = status === "loading" && deals.length === 0;

  return (
    <>
      <AppHeader
        subtitle={isAdmin ? "เครื่องมือแอดมิน" : "ชี้เป้าเกม PC ลดโหด"}
        busy={isBusy || status === "loadingMore"}
        action={
          <>
          {headerAction}
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={isBusy}
            aria-label="รีเฟรชดีล"
            className="grid size-11 shrink-0 place-items-center rounded-full border border-cabinet-600 text-cream transition hover:border-ember-400 hover:text-ember-400 disabled:opacity-60"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`size-5 ${isBusy ? "animate-spin" : ""}`}
              aria-hidden
            >
              <path d="M21 12a9 9 0 1 1-2.6-6.4" />
              <path d="M21 4v5h-5" />
            </svg>
          </button>
          </>
        }
      >
        <SectionTabs active="deals" mode={mode} />
        <SearchBar value={search} onChange={setSearch} />
        <QuickFilters active={activeFilters} onToggle={toggleFilter} />
      </AppHeader>

      <main className="mx-auto max-w-5xl px-4 pt-4 pb-[calc(2rem+env(safe-area-inset-bottom))]">
        {!isAdmin && <GachaLauncher />}

        <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <p className="text-sm text-cream-dim">
            {showSkeleton ? "กำลังโหลดดีล" : `${visibleDeals.length} ดีล`}
            {updatedAt !== null && ` · อัปเดต ${timeFormatter.format(updatedAt)}`}
          </p>
          <div className="flex gap-2">
            <SelectBox
              label="แนวเกม"
              value={genre === null ? "" : String(genre)}
              onChange={(value) => setGenre(value ? Number(value) : null)}
              options={GENRE_OPTIONS}
            />
            <SelectBox
              label="เรียงลำดับ"
              value={sort}
              onChange={(value) => setSort(value as SortId)}
              options={SORT_OPTIONS.map((option) => ({ value: option.id, label: option.label }))}
            />
          </div>
        </div>

        {isAdmin && visibleDeals.length > 1 && (
          <RoundupToolbar
            selectedCount={images.selectedList.length}
            imageCount={images.roundupCount}
            imageBusy={images.roundupBusy}
            onCopyPrompt={() =>
              copyPrompt(
                buildRoundupPostPrompt(roundupDeals, regionalPrices),
                `คัดลอก Prompt รวม ${roundupDeals.length} ดีลแล้ว`,
              )
            }
            onDownloadImage={() => void images.downloadRoundup()}
            onClearSelection={images.clearSelection}
          />
        )}

        {showSkeleton ? (
          <ArcadeLoader />
        ) : visibleDeals.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-20 text-center">
            <p className="font-pixel text-2xl text-gold-400">GAME OVER</p>
            <p className="text-cream-dim">ยังไม่มีดีลที่ตรงเงื่อนไขตอนนี้</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleDeals.map((deal) => (
              <DealCard
                key={deal.id}
                deal={deal}
                regionalPrice={getRegionalPrice(deal, regionalPrices)}
                admin={
                  isAdmin
                    ? {
                        onCopyPrompt: () => void handleCopyDeal(deal),
                        onDownloadImage: () => void images.downloadSingle(deal),
                        imageBusy: images.isBusy(deal),
                        selected: images.selectedIds.has(deal.id),
                        selectDisabled: images.selectFull,
                        onToggleSelect: () => images.toggleSelect(deal.id),
                      }
                    : undefined
                }
              />
            ))}
          </div>
        )}

        {isAdmin && (
          <PostImagePreview image={images.preview} onClose={images.closePreview} />
        )}

        {hasMore && deals.length > 0 && (
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={() => void loadMore()}
              disabled={status === "loadingMore"}
              className="h-12 w-full max-w-xs rounded-xl border border-cabinet-600 text-sm font-semibold text-cream transition hover:border-ember-400 hover:text-ember-400 disabled:opacity-60"
            >
              {status === "loadingMore" ? "กำลังโหลด" : "ดูดีลเพิ่ม"}
            </button>
          </div>
        )}
      </main>
    </>
  );
}

const GENRE_OPTIONS = [
  { value: "", label: "ทุกแนวเกม" },
  ...dealTagsConfig.genres.map((item) => ({ value: String(item.id), label: item.label })),
];

function SelectBox({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={label}
        className="h-11 max-w-44 appearance-none truncate rounded-xl border border-cabinet-600 bg-cabinet-800 pr-9 pl-3 text-sm font-medium text-cream focus:border-ember-400 focus:ring-2 focus:ring-ember-400/30 focus:outline-none"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-cream-dim"
        aria-hidden
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </div>
  );
}
