import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { DealCard } from "@/components/DealCard";
import { DealEndLine } from "@/components/DealEndLine";
import { ShareButton } from "@/components/ShareButton";
import { dealsConfig } from "@/config/site";
import { buildDealUrl, gamePagePath, withAffiliateTag } from "@/lib/deals/links";
import { getDisplayPrice } from "@/lib/deals/pricing";
import { getPriceLowLabel } from "@/lib/priceHistory/label";
import { fetchSteamGame, type SteamGame } from "@/lib/steam/game";
import { fetchStoreDeals } from "@/lib/steam/storeDeals";

// ราคาและโปรเปลี่ยนได้ทุกวัน สร้างหน้าใหม่เบื้องหลังทุก 5 นาที
export const revalidate = 300;

interface GamePageProps {
  params: Promise<{ appId: string }>;
}

const MORE_DEALS = 6;

function priceOf(game: SteamGame) {
  return game.deal ? getDisplayPrice(game.deal, game.deal.regional) : null;
}

/** "ลด 60% เหลือ ฿159.60" / "ราคา ฿399" / "เล่นฟรี" */
function priceHeadline(game: SteamGame): string {
  const price = priceOf(game);
  if (!price) return game.isFree ? "เล่นฟรี" : "ดูราคาบน Steam";
  return price.savingsPercent > 0
    ? `ลด ${price.savingsPercent}% เหลือ ${price.sale}`
    : `ราคา ${price.sale}`;
}

export async function generateMetadata({ params }: GamePageProps): Promise<Metadata> {
  const { appId } = await params;
  const game = await fetchSteamGame(appId);
  if (!game) return { title: "ไม่พบเกม" };

  const title = `${game.title} ${priceHeadline(game)}`;
  const description = game.description.slice(0, 160) || `${game.title} บน Steam ราคาร้านไทย`;
  return {
    title,
    description,
    alternates: { canonical: gamePagePath(appId) },
    openGraph: { title, description, url: gamePagePath(appId), type: "website", locale: "th_TH" },
    twitter: { card: "summary_large_image", title, description },
  };
}

const releaseFormatter = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Bangkok",
});

function ratingTone(percent: number): string {
  if (percent >= 80) return "bg-emerald-400/15 text-emerald-300";
  if (percent >= 60) return "bg-gold-400/15 text-gold-300";
  return "bg-red-400/15 text-red-300";
}

export default async function GamePage({ params }: GamePageProps) {
  const { appId } = await params;
  const [game, more] = await Promise.all([
    fetchSteamGame(appId),
    fetchStoreDeals({ page: 0 }, { next: { revalidate: dealsConfig.revalidateSeconds } }),
  ]);
  if (!game) notFound();

  const price = priceOf(game);
  const deal = game.deal;
  const lowLabel = getPriceLowLabel(deal?.priceLow, deal?.regional?.sale);
  const buyUrl = deal ? buildDealUrl(deal) : withAffiliateTag(game.storeUrl);
  const otherDeals = (more?.deals ?? []).filter((d) => d.steamAppId !== appId).slice(0, MORE_DEALS);
  const people = [...new Set([...game.developers, ...game.publishers])];

  return (
    <>
      <AppHeader
        subtitle="ชี้เป้าเกม PC ลดโหด"
        action={
          <Link
            href="/"
            className="flex h-11 shrink-0 items-center rounded-full border border-cabinet-600 px-4 text-sm font-semibold text-cream transition hover:border-ember-400 hover:text-ember-400"
          >
            ดีลทั้งหมด
          </Link>
        }
      />

      <main className="mx-auto max-w-5xl px-4 pt-4 pb-[calc(2rem+env(safe-area-inset-bottom))]">
        <div className="relative overflow-hidden rounded-2xl border border-cabinet-700 bg-cabinet-800">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={game.hero}
            alt={`ภาพเกม ${game.title}`}
            className="aspect-[460/215] w-full object-cover sm:aspect-[3/1]"
          />
          {price && price.savingsPercent > 0 && (
            <span className="absolute top-3 left-3 rounded-xl bg-ember-500 px-3 py-1.5 font-pixel text-xl text-cabinet-950 shadow-[0_3px_0_0_var(--color-ember-600)]">
              -{price.savingsPercent}%
            </span>
          )}
        </div>

        {/* มือถือ: ชื่อ → กล่องราคา → รายละเอียด / จอกว้าง: กล่องราคาอยู่คอลัมน์ขวา */}
        <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-2 lg:col-start-1">
            <h2 className="text-2xl leading-tight font-bold text-cream sm:text-3xl">{game.title}</h2>
            <p className="text-sm text-cream-dim">
              {[
                people.slice(0, 2).join(", "),
                game.releasedAt ? `วางขาย ${releaseFormatter.format(new Date(game.releasedAt * 1000))}` : "",
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {game.genres.length > 0 && (
              <ul className="flex flex-wrap gap-1.5 pt-1">
                {game.genres.slice(0, 5).map((genre) => (
                  <li key={genre} className="rounded-full bg-cabinet-700 px-3 py-1 text-xs text-cream-dim">
                    {genre}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <aside className="lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
            <div className="space-y-4 rounded-2xl border border-cabinet-700 bg-cabinet-800 p-5 shadow-lg shadow-black/20">
              <div className="space-y-1">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-4xl leading-none font-bold text-gold-400">
                    {price ? price.sale : game.isFree ? "ฟรี" : "—"}
                  </span>
                  {price && price.savingsPercent > 0 && (
                    <s className="text-base text-cream-dim">{price.normal}</s>
                  )}
                </div>
                {price && <p className="text-xs text-cream-dim">ราคาร้าน Steam ไทย</p>}
              </div>

              {lowLabel && (
                <p
                  className={`text-sm ${
                    lowLabel.kind === "lowest" ? "font-semibold text-emerald-300" : "text-cream-dim"
                  }`}
                >
                  {lowLabel.kind === "lowest" && "🏆 "}
                  {lowLabel.text}
                </p>
              )}

              {deal?.discountEndsAt && <DealEndLine endsAt={deal.discountEndsAt} className="text-sm" />}

              {deal && deal.steamRatingPercent !== null && (
                <p className="flex flex-wrap items-center gap-2 text-sm text-cream-dim">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${ratingTone(deal.steamRatingPercent)}`}>
                    รีวิว {deal.steamRatingPercent}%
                  </span>
                  {deal.steamRatingCount > 0 && `${deal.steamRatingCount.toLocaleString("en-US")} รีวิว`}
                </p>
              )}

              <div className="flex flex-col gap-2">
                <a
                  href={buyUrl}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="flex h-12 items-center justify-center rounded-xl bg-ember-500 text-sm font-bold text-cabinet-950 transition hover:bg-ember-400 active:translate-y-0.5"
                >
                  ซื้อบน Steam
                </a>
                <ShareButton title={game.title} text={`${game.title} ${priceHeadline(game)}`} />
              </div>
            </div>
          </aside>

          <div className="space-y-5 lg:col-start-1">
            {game.description && (
              <p className="leading-relaxed whitespace-pre-line text-cream/90">{game.description}</p>
            )}

            {game.screenshots.length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                {game.screenshots.map((src) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={src}
                    src={src}
                    alt={`ภาพในเกม ${game.title}`}
                    loading="lazy"
                    className="aspect-video w-full rounded-xl border border-cabinet-700 object-cover"
                  />
                ))}
              </div>
            )}
          </div>

        </div>

        {otherDeals.length > 0 && (
          <section className="mt-10 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-cream">ดีลอื่นที่ลดอยู่ตอนนี้</h2>
              <Link href="/" className="text-sm font-semibold text-ember-400 hover:text-ember-300">
                ดูทั้งหมด
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {otherDeals.map((other) => (
                <DealCard key={other.id} deal={other} regionalPrice={other.regional} />
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  );
}
