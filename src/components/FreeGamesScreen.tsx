"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { copyText } from "@/lib/clipboard";
import type { FreeGame } from "@/lib/freeGames/types";
import { freeGameToPostItem } from "@/lib/postImage/client";
import { buildFreeGamePrompt, buildFreeGamesRoundupPrompt } from "@/lib/prompt/freeGamePost";
import { usePostImages } from "@/hooks/usePostImages";
import { AppHeader } from "./AppHeader";
import { ArcadeLoader } from "./ArcadeLoader";
import { PostImagePreview } from "./PostImagePreview";
import { RoundupToolbar } from "./RoundupToolbar";
import { SectionTabs } from "./SectionTabs";
import { FreeGameCard } from "./FreeGameCard";
import { useToast } from "./ToastProvider";

interface FreeGamesScreenProps {
  mode: "public" | "admin";
  initialGames?: FreeGame[];
  headerAction?: ReactNode;
}

type Status = "idle" | "loading" | "refreshing";
type FilterId = "epic" | "steam";

const FILTERS: { id: FilterId; label: string }[] = [
  { id: "epic", label: "Epic Games" },
  { id: "steam", label: "Steam" },
];

const getGameId = (game: FreeGame) => game.id;
const getGameTitle = (game: FreeGame) => game.title;

export function FreeGamesScreen({ mode, initialGames = [], headerAction }: FreeGamesScreenProps) {
  const isAdmin = mode === "admin";
  const toast = useToast();

  const [allGames, setAllGames] = useState(initialGames);
  const [status, setStatus] = useState<Status>(initialGames.length > 0 ? "idle" : "loading");
  const [active, setActive] = useState<ReadonlySet<FilterId>>(() => new Set());
  const [now, setNow] = useState<number | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const load = useCallback(async (next: Status) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setStatus(next);
    try {
      const response = await fetch("/api/free-games", { signal: controller.signal });
      if (!response.ok) throw new Error(String(response.status));
      const body = (await response.json()) as { games?: FreeGame[] };
      setAllGames(body.games ?? []);
    } catch {
      // ดึงไม่ได้ก็คงรายการเดิมไว้
    }
    if (!controller.signal.aborted) setStatus("idle");
  }, []);

  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    if (initialGames.length === 0) void load("loading");
    return () => {
      window.clearInterval(timer);
      controllerRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const games = useMemo(() => {
    // เลือกร้านไหนก็โชว์ร้านนั้น (ไม่เลือก = ทุกร้าน)
    return active.size === 0 ? allGames : allGames.filter((game) => active.has(game.store));
  }, [allGames, active]);

  const toggleFilter = (id: FilterId) =>
    setActive((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else {
        next.clear();
        next.add(id);
      }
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

  const images = usePostImages(games, getGameId, getGameTitle, freeGameToPostItem, "free");
  const roundupGames = images.selectedList.length > 0 ? images.selectedList : games;

  const liveCount = games.filter((game) => game.status === "now").length;
  const isBusy = status !== "idle";
  const showSkeleton = status === "loading" && allGames.length === 0;

  return (
    <>
      <AppHeader
        subtitle={isAdmin ? "เครื่องมือแอดมิน" : "เกม PC แจกฟรีเก็บถาวร"}
        busy={isBusy}
        action={
          <>
            {headerAction}
            <button
              type="button"
              onClick={() => void load("refreshing")}
              disabled={isBusy}
              aria-label="รีเฟรชเกมแจกฟรี"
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
        <SectionTabs active="free" mode={mode} />
        <div
          role="group"
          aria-label="เลือกร้านเกม"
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
            {showSkeleton
              ? "กำลังโหลดเกมแจกฟรี"
              : `แจกอยู่ ${liveCount} เกม${games.length > liveCount ? ` · เร็ว ๆ นี้ ${games.length - liveCount} เกม` : ""}`}
          </p>
        </div>

        {isAdmin && games.length > 1 && (
          <RoundupToolbar
            selectedCount={images.selectedList.length}
            imageCount={images.roundupCount}
            imageBusy={images.roundupBusy}
            onCopyPrompt={() =>
              copyPrompt(
                buildFreeGamesRoundupPrompt(roundupGames),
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
              {allGames.length === 0 ? "ตอนนี้ยังไม่มีเกมแจกฟรี" : "ร้านนี้ยังไม่มีเกมแจกฟรี"}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {games.map((game) => (
              <FreeGameCard
                key={game.id}
                game={game}
                now={now}
                admin={
                  isAdmin
                    ? {
                        onCopyPrompt: () =>
                          void copyPrompt(
                            buildFreeGamePrompt(game),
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
