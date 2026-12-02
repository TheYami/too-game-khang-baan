"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { copyText } from "@/lib/clipboard";
import { getReleaseDay, getToday } from "@/lib/newReleases/format";
import {
  buildNewReleasePrompt,
  buildNewReleasesRoundupPrompt,
} from "@/lib/prompt/newReleasePost";
import type { NewRelease } from "@/lib/steam/newReleases";
import { usePostImages } from "@/hooks/usePostImages";
import { newReleaseToPostItem } from "@/lib/postImage/client";
import { AppHeader } from "./AppHeader";
import { PostImagePreview } from "./PostImagePreview";
import { RoundupToolbar } from "./RoundupToolbar";
import { ArcadeLoader } from "./ArcadeLoader";
import { NewReleaseCard } from "./NewReleaseCard";
import { SectionTabs } from "./SectionTabs";
import { useToast } from "./ToastProvider";

interface NewReleasesScreenProps {
  mode: "public" | "admin";
  initialGames?: NewRelease[];
  headerAction?: ReactNode;
}

type Status = "idle" | "loading" | "refreshing";

const getGameId = (game: NewRelease) => game.id;
const getGameTitle = (game: NewRelease) => game.title;

export function NewReleasesScreen({
  mode,
  initialGames = [],
  headerAction,
}: NewReleasesScreenProps) {
  const isAdmin = mode === "admin";
  const toast = useToast();

  const [games, setGames] = useState(initialGames);
  const [status, setStatus] = useState<Status>(
    initialGames.length > 0 ? "idle" : "loading",
  );
  // คำนวณหลัง hydrate เพราะหน้านี้ cache ไว้ฝั่งเซิร์ฟเวอร์ วันที่ตอน render อาจเก่ากว่าตอนเปิดดู
  const [today, setToday] = useState<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const load = useCallback(async (next: Status) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setStatus(next);
    try {
      const response = await fetch("/api/new-releases", {
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(String(response.status));
      const body = (await response.json()) as { games?: NewRelease[] };
      setGames(body.games ?? []);
    } catch {
      // ดึงไม่ได้ก็คงรายการเดิมไว้ ไม่โชว์แถบ error
    }
    if (!controller.signal.aborted) setStatus("idle");
  }, []);

  useEffect(() => {
    setToday(getToday());
    if (initialGames.length === 0) void load("loading");
    return () => controllerRef.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const copyPrompt = useCallback(
    async (text: string, successMessage: string) => {
      const ok = await copyText(text);
      if (ok) toast.show(successMessage);
      else toast.show("คัดลอกไม่สำเร็จ ลองอีกครั้ง", "error");
    },
    [toast],
  );

  const handleCopyGame = useCallback(
    (game: NewRelease) =>
      copyPrompt(buildNewReleasePrompt(game), `คัดลอก Prompt ของ ${game.title} แล้ว`),
    [copyPrompt],
  );

  const images = usePostImages(games, getGameId, getGameTitle, newReleaseToPostItem, "new");
  const roundupGames = images.selectedList.length > 0 ? images.selectedList : games;

  const firstDayCount =
    today === null
      ? 0
      : games.filter((game) => getReleaseDay(game) === today).length;
  const isBusy = status !== "idle";
  const showSkeleton = status === "loading" && games.length === 0;

  return (
    <>
      <AppHeader
        subtitle={isAdmin ? "เครื่องมือแอดมิน" : "เกมใหม่ล่าสุดบน Steam"}
        busy={isBusy}
        action={
          <>
            {headerAction}
            <button
              type="button"
              onClick={() => void load("refreshing")}
              disabled={isBusy}
              aria-label="รีเฟรชเกมออกใหม่"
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
        <SectionTabs active="new" mode={mode} />
      </AppHeader>

      <main className="mx-auto max-w-5xl px-4 pt-4 pb-[calc(2rem+env(safe-area-inset-bottom))]">
        <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <p className="text-sm text-cream-dim">
            {showSkeleton
              ? "กำลังโหลดเกมออกใหม่"
              : `${games.length} เกม${firstDayCount > 0 ? ` · วางขายวันแรก ${firstDayCount} เกม` : ""}`}
          </p>
        </div>

        {isAdmin && games.length > 1 && (
          <RoundupToolbar
            selectedCount={images.selectedList.length}
            imageCount={images.roundupCount}
            imageBusy={images.roundupBusy}
            onCopyPrompt={() =>
              copyPrompt(
                buildNewReleasesRoundupPrompt(roundupGames),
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
            <p className="text-cream-dim">ยังดึงรายการเกมออกใหม่ไม่ได้ตอนนี้</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {games.map((game) => (
              <NewReleaseCard
                key={game.id}
                game={game}
                today={today}
                admin={
                  isAdmin
                    ? {
                        onCopyPrompt: () => void handleCopyGame(game),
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
        {isAdmin && (
          <PostImagePreview image={images.preview} onClose={images.closePreview} />
        )}
      </main>
    </>
  );
}
