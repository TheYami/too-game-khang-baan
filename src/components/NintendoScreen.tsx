"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { copyText } from "@/lib/clipboard";
import { shortSystems } from "@/lib/nintendo/format";
import type { UpcomingGame } from "@/lib/nintendo/types";
import { upcomingToPostItem } from "@/lib/postImage/client";
import { buildUpcomingPrompt, buildUpcomingRoundupPrompt } from "@/lib/prompt/upcomingPost";
import { usePostImages } from "@/hooks/usePostImages";
import { AppHeader } from "./AppHeader";
import { ArcadeLoader } from "./ArcadeLoader";
import { PostImagePreview } from "./PostImagePreview";
import { RoundupToolbar } from "./RoundupToolbar";
import { SectionTabs } from "./SectionTabs";
import { UpcomingGameCard } from "./UpcomingGameCard";
import { useToast } from "./ToastProvider";

interface NintendoScreenProps {
  mode: "public" | "admin";
  initialGames?: UpcomingGame[];
  headerAction?: ReactNode;
}

type Status = "idle" | "loading" | "refreshing";
type FilterId = "firstParty" | "switch2";

const FILTERS: { id: FilterId; label: string; test: (game: UpcomingGame) => boolean }[] = [
  { id: "firstParty", label: "เกมค่าย Nintendo", test: (game) => game.isFirstParty },
  { id: "switch2", label: "Switch 2", test: (game) => shortSystems(game).includes("Switch 2") },
];

const getGameId = (game: UpcomingGame) => game.id;
const getGameTitle = (game: UpcomingGame) => game.title;

export function NintendoScreen({ mode, initialGames = [], headerAction }: NintendoScreenProps) {
  const isAdmin = mode === "admin";
  const toast = useToast();

  const [allGames, setAllGames] = useState(initialGames);
  const [status, setStatus] = useState<Status>(initialGames.length > 0 ? "idle" : "loading");
  const [active, setActive] = useState<ReadonlySet<FilterId>>(() => new Set());
  const [now, setNow] = useState<Date | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const load = useCallback(async (next: Status) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setStatus(next);
    try {
      const response = await fetch("/api/nintendo", { signal: controller.signal });
      if (!response.ok) throw new Error(String(response.status));
      const body = (await response.json()) as { games?: UpcomingGame[] };
      setAllGames(body.games ?? []);
    } catch {
      // ดึงไม่ได้ก็คงรายการเดิมไว้
    }
    if (!controller.signal.aborted) setStatus("idle");
  }, []);

  useEffect(() => {
    setNow(new Date());
    if (initialGames.length === 0) void load("loading");
    return () => controllerRef.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const games = useMemo(() => {
    const tests = FILTERS.filter((filter) => active.has(filter.id)).map((filter) => filter.test);
    return allGames.filter((game) => tests.every((test) => test(game)));
  }, [allGames, active]);

  const toggleFilter = (id: FilterId) =>
    setActive((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const copyPrompt = useCallback(
    async (text: string, successMessage: string) => {
      const ok = await copyText(text);
      if (ok) toast.show(successMessage);
      else toast.show("คัดลอกไม่สำเร็จ ลองอีกครั้ง", "error");
    },
    [toast],
  );

  const images = usePostImages(games, getGameId, getGameTitle, upcomingToPostItem, "upcoming");
  const roundupGames = images.selectedList.length > 0 ? images.selectedList : games;

  const isBusy = status !== "idle";
  const showSkeleton = status === "loading" && allGames.length === 0;

  return (
    <>
      <AppHeader
        subtitle={isAdmin ? "เครื่องมือแอดมิน" : "เกม Nintendo ที่กำลังจะมา"}
        busy={isBusy}
        action={
          <>
            {headerAction}
            <button
              type="button"
              onClick={() => void load("refreshing")}
              disabled={isBusy}
              aria-label="รีเฟรชเกม Nintendo"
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
        <SectionTabs active="nintendo" mode={mode} />
        <div
          role="group"
          aria-label="ตัวกรองเกม Nintendo"
          className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4"
        >
          {FILTERS.map((filter) => {
            const selected = active.has(filter.id);
            return (
              <button
                key={filter.id}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleFilter(filter.id)}
                className={`h-10 shrink-0 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors ${
                  selected
                    ? "border-gold-400 bg-gold-400 text-cabinet-950"
                    : "border-cabinet-600 bg-cabinet-800 text-cream hover:border-gold-400/60"
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>
      </AppHeader>

      <main className="mx-auto max-w-5xl px-4 pt-4 pb-[calc(2rem+env(safe-area-inset-bottom))]">
        <div className="mb-3 flex min-h-11 items-center">
          <p className="text-sm text-cream-dim">
            {showSkeleton ? "กำลังโหลดเกม Nintendo" : `${games.length} เกมที่กำลังจะวางขาย`}
          </p>
        </div>

        {isAdmin && games.length > 1 && (
          <RoundupToolbar
            selectedCount={images.selectedList.length}
            imageCount={images.roundupCount}
            imageBusy={images.roundupBusy}
            onCopyPrompt={() =>
              copyPrompt(
                buildUpcomingRoundupPrompt(roundupGames),
                `คัดลอก Prompt รวม ${roundupGames.length} เกมแล้ว`,
              )
            }
            onDownloadImage={() => void images.downloadRoundup()}
            onClearSelection={images.clearSelection}
          />
        )}

        {showSkeleton ? (
          <ArcadeLoader />
        ) : games.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-20 text-center">
            <p className="font-pixel text-2xl text-gold-400">GAME OVER</p>
            <p className="text-cream-dim">
              {allGames.length === 0 ? "ยังดึงรายการเกม Nintendo ไม่ได้ตอนนี้" : "ไม่มีเกมตามตัวกรองนี้"}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {games.map((game) => (
              <UpcomingGameCard
                key={game.id}
                game={game}
                now={now}
                admin={
                  isAdmin
                    ? {
                        onCopyPrompt: () =>
                          void copyPrompt(
                            buildUpcomingPrompt(game),
                            `คัดลอก Prompt ของ ${game.title} แล้ว`,
                          ),
                        onDownloadImage: () => void images.downloadSingle(game),
                        imageBusy: images.isBusy(game),
                        selected: images.selectedIds.has(game.id),
                        selectDisabled: images.selectFull,
                        onToggleSelect: () => images.toggleSelect(game.id),
                      }
                    : undefined
                }
              />
            ))}
          </div>
        )}
        {isAdmin && <PostImagePreview image={images.preview} onClose={images.closePreview} />}
      </main>
    </>
  );
}
