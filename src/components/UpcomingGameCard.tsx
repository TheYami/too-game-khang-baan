"use client";

import {
  daysUntilRelease,
  formatCountdown,
  formatUpcomingDate,
  shortSystems,
} from "@/lib/nintendo/format";
import type { UpcomingGame } from "@/lib/nintendo/types";
import { AdminCardActions, SelectToggle, type AdminCardState } from "./AdminCardTools";

interface UpcomingGameCardProps {
  game: UpcomingGame;
  /** นับวันหลัง hydrate เท่านั้น หน้านี้ cache ฝั่งเซิร์ฟเวอร์ */
  now: Date | null;
  admin?: AdminCardState;
}

export function UpcomingGameCard({ game, now, admin }: UpcomingGameCardProps) {
  const days = now ? daysUntilRelease(game, now) : null;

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
            SOON
          </div>
        )}
        <div className="absolute top-2 left-2 flex gap-1.5">
          {shortSystems(game).map((system) => (
            <span
              key={system}
              className="rounded-lg bg-[#e60012] px-2 py-1 text-xs font-bold text-white shadow-[0_2px_0_0_#9b000c]"
            >
              {system}
            </span>
          ))}
        </div>
        {days !== null && (
          <span className="absolute right-2 bottom-2 rounded-full border border-gold-400/70 bg-cabinet-950/85 px-2.5 py-1 text-xs font-semibold text-gold-400 backdrop-blur-sm">
            {formatCountdown(days)}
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
          <p className="text-sm font-semibold text-gold-400">
            วางขาย {formatUpcomingDate(game)}
          </p>
          {game.publisher && (
            <p className="truncate text-xs text-cream-dim">
              {game.publisher}
              {game.isFirstParty && " · เกมค่าย Nintendo"}
            </p>
          )}
        </div>

        {game.genres.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {game.genres.slice(0, 3).map((genre) => (
              <li
                key={genre}
                className="rounded-full bg-cabinet-700 px-2.5 py-1 text-xs text-cream-dim"
              >
                {genre}
              </li>
            ))}
          </ul>
        )}

        {game.description && (
          <p className="line-clamp-3 text-sm leading-relaxed text-cream-dim">
            {game.description}
          </p>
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
            ดูเกมบน Nintendo
          </a>
        </div>
      </div>
    </article>
  );
}
