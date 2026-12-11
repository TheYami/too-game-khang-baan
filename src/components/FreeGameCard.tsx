"use client";

import { formatFreeCountdown, formatFreeWindow, STORE_NAME } from "@/lib/freeGames/format";
import type { FreeGame } from "@/lib/freeGames/types";
import { AdminCardActions, SelectToggle, type AdminCardState } from "./AdminCardTools";

interface FreeGameCardProps {
  game: FreeGame;
  /** นับเวลาหลัง hydrate เท่านั้น หน้านี้ cache ฝั่งเซิร์ฟเวอร์ */
  now: number | null;
  admin?: AdminCardState;
}

const STORE_BADGE: Record<FreeGame["store"], string> = {
  epic: "bg-cream text-cabinet-950",
  steam: "bg-[#1b2838] text-[#66c0f4] border border-[#66c0f4]/40",
};

export function FreeGameCard({ game, now, admin }: FreeGameCardProps) {
  const live = game.status === "now";
  const countdown = now !== null ? formatFreeCountdown(game, now) : null;
  const window = formatFreeWindow(game);

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-cabinet-700 bg-cabinet-800 shadow-lg shadow-black/20">
      <div className="relative aspect-video bg-cabinet-700">
        {game.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={game.cover}
            alt={`ปกเกม ${game.title}`}
            loading="lazy"
            className="size-full object-cover"
          />
        ) : (
          <div className="grid size-full place-items-center font-pixel text-2xl text-cream/15">
            FREE
          </div>
        )}
        <div className="absolute top-2 left-2 flex gap-1.5">
          <span
            className={`rounded-lg px-2 py-1 text-xs font-bold shadow-[0_2px_0_0_rgba(0,0,0,0.35)] ${STORE_BADGE[game.store]}`}
          >
            {STORE_NAME[game.store]}
          </span>
          <span
            className={`rounded-lg px-2 py-1 text-xs font-bold shadow-[0_2px_0_0_rgba(0,0,0,0.35)] ${
              live ? "bg-emerald-400 text-cabinet-950" : "bg-cabinet-950/85 text-gold-400"
            }`}
          >
            {live ? "ฟรีตอนนี้" : "เร็ว ๆ นี้"}
          </span>
        </div>
        {countdown && (
          <span className="absolute right-2 bottom-2 rounded-full border border-gold-400/70 bg-cabinet-950/85 px-2.5 py-1 text-xs font-semibold text-gold-400 backdrop-blur-sm">
            {countdown}
          </span>
        )}
        {admin && (
          <SelectToggle
            selected={admin.selected}
            disabled={admin.selectDisabled}
            onToggle={admin.onToggleSelect}
          />
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="space-y-1">
          <h2 className="line-clamp-2 text-base leading-snug font-semibold text-cream">
            {game.title}
          </h2>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-emerald-300">ฟรี</span>
            {game.normalPrice && (
              <span className="text-sm text-cream-dim line-through">{game.normalPrice}</span>
            )}
          </div>
          {window && (
            <p className={`text-sm font-semibold ${live ? "text-gold-400" : "text-cream-dim"}`}>
              {window}
            </p>
          )}
        </div>

        {game.description && (
          <p className="line-clamp-3 text-sm leading-relaxed text-cream-dim">{game.description}</p>
        )}

        <div className="mt-auto flex flex-col gap-2">
          {admin && (
            <AdminCardActions
              onCopyPrompt={admin.onCopyPrompt}
              onDownloadImage={admin.onDownloadImage}
              imageBusy={admin.imageBusy}
            />
          )}
          <a
            href={game.storeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`flex h-12 items-center justify-center rounded-xl text-sm font-bold transition active:translate-y-0.5 ${
              admin
                ? "border border-cabinet-600 text-cream hover:border-ember-400 hover:text-ember-400"
                : "bg-ember-500 text-cabinet-950 hover:bg-ember-400"
            }`}
          >
            {live ? `กดรับฟรีบน ${STORE_NAME[game.store]}` : `ดูเกมบน ${STORE_NAME[game.store]}`}
          </a>
        </div>
      </div>
    </article>
  );
}
