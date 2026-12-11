"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { featuredConfig } from "@/config/site";
import type { Deal } from "@/lib/cheapshark/types";
import { useNow } from "@/hooks/useNow";
import { formatDealEnd, formatTimeLeft, isEndingSoon } from "@/lib/deals/discountEnd";
import { getCoverUrl } from "@/lib/deals/format";
import { buildDealUrl, gamePagePath } from "@/lib/deals/links";
import { getDisplayPrice } from "@/lib/deals/pricing";
import { genreLabels } from "@/lib/deals/tags";
import { getPriceLowLabel } from "@/lib/priceHistory/label";
import type { RegionalPrice } from "@/lib/steam/types";
import { AdminCardActions, SelectToggle, type AdminCardState } from "./AdminCardTools";

interface DealCardProps {
  deal: Deal;
  /** ราคาบาทจาก Steam ไทย — ยังไม่มี/ดึงไม่ได้ การ์ดจะโชว์ราคา USD */
  regionalPrice?: RegionalPrice;
  /** ส่งมาเฉพาะโหมดแอดมิน — มีแล้วการ์ดจะโชว์ปุ่มคัดลอก Prompt/รูปโพสต์ และปุ่มเลือก */
  admin?: AdminCardState;
}

function ratingTone(percent: number): string {
  if (percent >= 80) return "bg-emerald-400/15 text-emerald-300";
  if (percent >= 60) return "bg-gold-400/15 text-gold-300";
  return "bg-red-400/15 text-red-300";
}

/** เกม Steam กดปก/ชื่อไปหน้าเกมบนเว็บเรา เกมอื่นไม่มีหน้า */
function GameLink({
  appId,
  className,
  children,
}: {
  appId: string | null;
  className?: string;
  children: ReactNode;
}) {
  if (!appId) return <div className={className}>{children}</div>;
  return (
    <Link href={gamePagePath(appId)} className={className}>
      {children}
    </Link>
  );
}

export function DealCard({ deal, regionalPrice, admin }: DealCardProps) {
  const price = getDisplayPrice(deal, regionalPrice);
  const [cover, setCover] = useState(() => getCoverUrl(deal));
  const imgRef = useRef<HTMLImageElement>(null);
  const now = useNow();
  const endsAt = deal.discountEndsAt;
  const endingSoon = now !== null && isEndingSoon(endsAt, now);
  const genres = genreLabels(deal, 2);
  const lowLabel = getPriceLowLabel(deal.priceLow, (regionalPrice ?? deal.regional)?.sale);
  const useThumb = () => setCover(deal.thumb);

  // รูปที่พังไปก่อน React ทำงาน (ตอน SSR) จะไม่ยิง onError จึงเช็คซ้ำตอน mount
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) setCover(deal.thumb);
  }, [deal.thumb]);

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-cabinet-700 bg-cabinet-800 shadow-lg shadow-black/20">
      <div className="relative aspect-[460/215] bg-cabinet-700">
        {/* ใช้ <img> ธรรมดา เพื่อให้ export เป็น static/Capacitor ได้โดยไม่ต้องมี image server */}
        <GameLink appId={deal.steamAppId} className="block size-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={imgRef}
            src={cover}
            alt={`ปกเกม ${deal.title}`}
            loading="lazy"
            onError={cover === deal.thumb ? undefined : useThumb}
            className="size-full object-cover"
          />
        </GameLink>
        {price.savingsPercent > 0 && (
          <span className="absolute top-2 left-2 rounded-lg bg-ember-500 px-2 py-1 font-pixel text-sm text-cabinet-950 shadow-[0_2px_0_0_var(--color-ember-600)]">
            -{price.savingsPercent}%
          </span>
        )}
        {endingSoon && endsAt && (
          <span className="absolute bottom-2 left-2 rounded-full bg-red-500 px-2.5 py-1 text-xs font-bold text-white shadow-[0_2px_0_0_#991b1b]">
            ⏰ {formatTimeLeft(endsAt, now)}
          </span>
        )}
        {deal.hot && (
          <span className="absolute right-2 bottom-2 rounded-full border border-gold-400/70 bg-cabinet-950/85 px-2.5 py-1 text-xs font-semibold text-gold-300 backdrop-blur-sm">
            {featuredConfig.badgeLabel}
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
        <h2 className="line-clamp-2 min-h-[2.75rem] text-base leading-snug font-semibold text-cream">
          <GameLink appId={deal.steamAppId} className="hover:text-gold-300">
            {deal.title}
          </GameLink>
        </h2>

        <div className="flex items-end justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <span className="text-2xl leading-none font-bold text-gold-400">
              {price.sale}
            </span>
            {price.savingsPercent > 0 && (
              <s className="text-sm text-cream-dim">{price.normal}</s>
            )}
          </div>
          {deal.steamRatingPercent !== null ? (
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${ratingTone(deal.steamRatingPercent)}`}
            >
              รีวิว {deal.steamRatingPercent}%
            </span>
          ) : (
            <span className="rounded-full bg-cabinet-700 px-2.5 py-1 text-xs whitespace-nowrap text-cream-dim">
              ยังไม่มีรีวิว
            </span>
          )}
        </div>

        {(deal.hasThai || deal.playWithFriends || genres.length > 0) && (
          <ul className="-mt-1 flex flex-wrap gap-1.5 text-xs">
            {deal.hasThai && (
              <li className="rounded-full border border-sky-400/40 bg-sky-400/10 px-2 py-0.5 font-semibold text-sky-300">
                🇹🇭 ภาษาไทย
              </li>
            )}
            {deal.playWithFriends && (
              <li className="rounded-full border border-violet-400/40 bg-violet-400/10 px-2 py-0.5 font-semibold text-violet-300">
                👥 เล่นกับเพื่อน
              </li>
            )}
            {genres.map((label) => (
              <li key={label} className="rounded-full bg-cabinet-700 px-2 py-0.5 text-cream-dim">
                {label}
              </li>
            ))}
          </ul>
        )}

        {lowLabel && (
          <p
            className={`-mt-1 text-xs ${
              lowLabel.kind === "lowest" ? "font-semibold text-emerald-300" : "text-cream-dim"
            }`}
          >
            {lowLabel.kind === "lowest" && "🏆 "}
            {lowLabel.text}
          </p>
        )}

        {endsAt && (
          <p className={`-mt-1 text-xs ${endingSoon ? "font-semibold text-red-300" : "text-cream-dim"}`}>
            โปรถึง {formatDealEnd(endsAt)}
            {now !== null && ` · ${formatTimeLeft(endsAt, now)}`}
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
            href={buildDealUrl(deal)}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className={`flex h-12 items-center justify-center rounded-xl text-sm font-bold transition active:translate-y-0.5 ${
              admin
                ? "border border-cabinet-600 text-cream hover:border-ember-400 hover:text-ember-400"
                : "bg-ember-500 text-cabinet-950 hover:bg-ember-400"
            }`}
          >
            ดูดีล / ซื้อเกม
          </a>
        </div>
      </div>
    </article>
  );
}
