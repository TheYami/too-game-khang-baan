import { freeGamesConfig } from "@/config/site";
import { formatRegionalAmount } from "@/lib/deals/pricing";
import type { FreeGame } from "./types";

interface EpicOffer {
  startDate?: string;
  endDate?: string;
  discountSetting?: { discountPercentage?: number };
}

interface EpicElement {
  id: string;
  title: string;
  description?: string;
  offerType?: string;
  productSlug?: string | null;
  urlSlug?: string | null;
  keyImages?: { type: string; url: string }[];
  categories?: { path: string }[];
  catalogNs?: { mappings?: { pageSlug?: string; pageType?: string }[] | null };
  offerMappings?: { pageSlug?: string; pageType?: string }[] | null;
  price?: { totalPrice?: { originalPrice?: number; currencyInfo?: { decimals?: number } } };
  promotions?: {
    promotionalOffers?: { promotionalOffers?: EpicOffer[] }[];
    upcomingPromotionalOffers?: { promotionalOffers?: EpicOffer[] }[];
  } | null;
}

const seconds = (iso?: string) => {
  const time = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(time) ? Math.floor(time / 1000) : null;
};

/** ข้อเสนอที่ลดเหลือ 0 บาท (Epic ใส่ discountPercentage = 0 แปลว่าจ่าย 0%) */
function freeOffer(groups?: { promotionalOffers?: EpicOffer[] }[]): EpicOffer | undefined {
  return groups
    ?.flatMap((group) => group.promotionalOffers ?? [])
    .find((offer) => offer.discountSetting?.discountPercentage === 0);
}

/** รูปจาก CDN ของ Epic ย่อขนาดได้ด้วย query */
const sized = (url: string | undefined, width: number, height: number) =>
  url ? `${url}?h=${height}&resize=1&w=${width}` : null;

function image(element: EpicElement, ...types: string[]): string | undefined {
  for (const type of types) {
    const found = element.keyImages?.find((image) => image.type === type)?.url;
    if (found && /^https:\/\//.test(found)) return found;
  }
  return undefined;
}

function pageSlug(element: EpicElement): string | null {
  const mapped = [...(element.catalogNs?.mappings ?? []), ...(element.offerMappings ?? [])].find(
    (mapping) => mapping.pageType === "productHome" && mapping.pageSlug,
  )?.pageSlug;
  if (mapped) return mapped;
  const slug = element.productSlug?.replace(/\/home$/, "");
  return slug && slug !== "[]" ? slug : null;
}

function toFreeGame(element: EpicElement, nowSeconds: number): FreeGame | null {
  const current = freeOffer(element.promotions?.promotionalOffers);
  const upcoming = freeOffer(element.promotions?.upcomingPromotionalOffers);
  const offer = current ?? upcoming;
  if (!offer) return null;

  const startsAt = seconds(offer.startDate);
  const endsAt = seconds(offer.endDate);
  if (endsAt !== null && endsAt <= nowSeconds) return null;
  const status = current && (startsAt === null || startsAt <= nowSeconds) ? "now" : "upcoming";

  // เกมลับช่วงเทศกาล: อยู่ในตู้ "vaulted" และยังไม่เปิดชื่อ
  const vaulted = element.categories?.some((category) => category.path === "freegames/vaulted") ?? false;
  const mystery = vaulted && /^mystery game/i.test(element.title);
  const mysteryNumber = element.title.match(/mystery game\s*(\d+)/i)?.[1];
  const title = mystery ? `เกมลับ${mysteryNumber ? ` #${mysteryNumber}` : ""}` : element.title;

  const slug = vaulted ? null : pageSlug(element);
  const storeUrl = slug
    ? `${freeGamesConfig.epicStoreBase}/p/${slug}`
    : `${freeGamesConfig.epicStoreBase}/free-games`;

  const total = element.price?.totalPrice;
  const decimals = total?.currencyInfo?.decimals ?? 2;
  const original = total?.originalPrice ? total.originalPrice / 10 ** decimals : 0;

  const description = element.description?.trim();

  return {
    id: `epic:${element.id}`,
    store: "epic",
    title,
    cover: sized(image(element, "OfferImageWide", "DieselStoreFrontWide", "Thumbnail"), 854, 480),
    poster: sized(image(element, "OfferImageTall", "Thumbnail"), 600, 800),
    storeUrl,
    status,
    startsAt,
    endsAt,
    normalPrice: original > 0 ? formatRegionalAmount(original) : null,
    mystery,
    description: description && description !== element.title ? description : null,
  };
}

/** เกมที่ Epic แจกฟรีตอนนี้และที่ประกาศว่าจะแจก (ดึงไม่ได้ = รายการว่าง) */
export async function fetchEpicFreeGames(init: RequestInit): Promise<FreeGame[]> {
  try {
    const response = await fetch(freeGamesConfig.epicPromotionsUrl, init);
    if (!response.ok) return [];
    const body = (await response.json()) as {
      data?: { Catalog?: { searchStore?: { elements?: EpicElement[] } } };
    };
    const now = Math.floor(Date.now() / 1000);
    return (body.data?.Catalog?.searchStore?.elements ?? [])
      .map((element) => toFreeGame(element, now))
      .filter((game): game is FreeGame => game !== null);
  } catch {
    return [];
  }
}
