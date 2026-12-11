"use client";

import { newReleasesConfig } from "@/config/site";
import Link from "next/link";
import { gamePagePath, withAffiliateTag } from "@/lib/deals/links";
import {
  formatDiscountEnd,
  formatRelease,
  getNewReleasePrice,
  getReleaseDay,
} from "@/lib/newReleases/format";
import type { NewRelease } from "@/lib/steam/newReleases";
import { AdminCardActions, SelectToggle, type AdminCardState } from "./AdminCardTools";

interface NewReleaseCardProps {
  game: NewRelease;
  /** วันนี้ตามเวลาไทย (YYYY-MM-DD) — null = ยังไม่รู้ (ก่อน hydrate) */
  today: string | null;
  /** ส่งมาเฉพาะโหมดแอดมิน */
  admin?: AdminCardState;
}

export function NewReleaseCard({ game, today, admin }: NewReleaseCardProps) {
  const price = getNewReleasePrice(game);
  const isFirstDay = today !== null && getReleaseDay(game) === today;
  const released = formatRelease(game);

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-cabinet-700 bg-cabinet-800 shadow-lg shadow-black/20">
      <div className="relative aspect-[460/215] bg-cabinet-700">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={game.cover}
          alt={`ปกเกม ${game.title}`}
          loading="lazy"
          className="size-full object-cover"
        />
        {price && price.discountPercent > 0 && (
          <span className="absolute top-2 left-2 rounded-lg bg-ember-500 px-2 py-1 font-pixel text-sm text-cabinet-950 shadow-[0_2px_0_0_var(--color-ember-600)]">
            -{price.discountPercent}%
          </span>
        )}
        {isFirstDay && (
          <span className="absolute right-2 bottom-2 rounded-full border border-emerald-300/70 bg-cabinet-950/85 px-2.5 py-1 text-xs font-semibold text-emerald-300 backdrop-blur-sm">
            {newReleasesConfig.badgeLabel}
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
            <Link href={gamePagePath(game.appId)} className="hover:text-gold-300">
              {game.title}
            </Link>
          </h2>
          {released && (
            <p className="text-xs text-cream-dim">วางขาย {released}</p>
          )}
          {game.developers.length > 0 && (
            <p className="truncate text-xs text-cream-dim">{game.developers[0]}</p>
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

        {price && (
          <div className="space-y-1">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl leading-none font-bold text-gold-400">
                {price.sale}
              </span>
              {price.discountPercent > 0 && (
                <s className="text-sm text-cream-dim">{price.normal}</s>
              )}
            </div>
            {game.discountEndsAt && (
              <p className="text-xs text-ember-400">
                โปรถึง {formatDiscountEnd(game.discountEndsAt)}
              </p>
            )}
          </div>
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
            href={withAffiliateTag(game.storeUrl)}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className={`flex h-12 items-center justify-center rounded-xl text-sm font-bold transition active:translate-y-0.5 ${
              admin
                ? "border border-cabinet-600 text-cream hover:border-ember-400 hover:text-ember-400"
                : "bg-ember-500 text-cabinet-950 hover:bg-ember-400"
            }`}
          >
            ดูเกมบน Steam
          </a>
        </div>
      </div>
    </article>
  );
}
