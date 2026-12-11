import { dealTagsConfig, dealsConfig, featuredConfig, gachaConfig, steamConfig } from "@/config/site";
import type { Deal } from "@/lib/cheapshark/types";

/**
 * เกมลดราคาจากร้าน Steam ไทย ผ่าน API ค้นหาร้านค้าของ Steam (IStoreQueryService / IStoreBrowseService)
 * ไม่ต้องใช้ API key แต่ Steam ไม่มีเอกสารทางการ — ดึงไม่ได้ = คืน null ให้ผู้เรียกถอยไปใช้ CheapShark
 * ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น
 */

const API_BASE = "https://api.steampowered.com";
export const STORE_ASSET_BASE = "https://shared.akamai.steamstatic.com/store_item_assets/";

/** เรียงตามยอดขาย (ค่าของ Steam ที่ไม่มีเอกสาร ทดสอบแล้วได้ลำดับเดียวกับหมวดขายดี) */
const SORT_TOP_SELLERS = 10;

export interface StoreItem {
  appid?: number;
  type?: number;
  name?: string;
  visible?: boolean;
  content_descriptorids?: number[];
  assets?: {
    asset_url_format?: string;
    header?: string;
    main_capsule?: string;
    library_capsule_2x?: string;
    library_hero?: string;
  };
  basic_info?: {
    short_description?: string;
    developers?: { name?: string }[];
    publishers?: { name?: string }[];
  };
  release?: { steam_release_date?: number; is_coming_soon?: boolean };
  screenshots?: { all_ages_screenshots?: { filename?: string }[] };
  is_free?: boolean;
  supported_languages?: { elanguage?: number; supported?: boolean; subtitles?: boolean }[];
  tagids?: number[];
  categories?: { supported_player_categoryids?: number[] };
  reviews?: {
    summary_filtered?: {
      review_count?: number;
      percent_positive?: number;
      review_score_label?: string;
    };
  };
  best_purchase_option?: {
    final_price_in_cents?: string;
    original_price_in_cents?: string;
    discount_pct?: number;
    active_discounts?: { discount_end_date?: number }[];
  };
}

/** โปรที่หมดเร็วสุดในบรรดาส่วนลดที่ซ้อนกันอยู่ (ไม่มีวันหมด = undefined) */
function discountEnd(item: StoreItem): number | undefined {
  const ends = (item.best_purchase_option?.active_discounts ?? [])
    .map((discount) => discount.discount_end_date ?? 0)
    .filter((end) => end > 0);
  return ends.length > 0 ? Math.min(...ends) : undefined;
}

const DATA_REQUEST = {
  include_assets: true,
  include_reviews: true,
  include_basic_info: true, // หมวดผู้เล่น (co-op / multiplayer)
  include_supported_languages: true,
  include_tag_count: 20,
};

const GENRE_IDS = new Set<number>(dealTagsConfig.genres.map((genre) => genre.id));

function hasThai(item: StoreItem): boolean {
  return (item.supported_languages ?? []).some(
    (language) =>
      language.elanguage === dealTagsConfig.thaiLanguageId && (language.supported || language.subtitles),
  );
}

function playWithFriends(item: StoreItem): boolean {
  const ids: readonly number[] = dealTagsConfig.friendsCategoryIds;
  return (item.categories?.supported_player_categoryids ?? []).some((id) => ids.includes(id));
}

export function context() {
  return {
    language: featuredConfig.language,
    country_code: steamConfig.countryCode.toUpperCase(),
  };
}

export function assetUrl(item: StoreItem, file: string | undefined): string {
  const format = item.assets?.asset_url_format;
  if (!format || !file) return "";
  return STORE_ASSET_BASE + format.replace("${FILENAME}", file);
}

export function hasExcludedContent(item: StoreItem): boolean {
  const excluded: readonly number[] = featuredConfig.excludedContentDescriptors;
  return (item.content_descriptorids ?? []).some((id) => excluded.includes(id));
}

/** แปลงรายการของ Steam เป็น Deal — ไม่มีราคาให้ซื้อ (เช่น ยังไม่วางขาย) = null */
export function toDeal(item: StoreItem, hot: boolean): Deal | null {
  const option = item.best_purchase_option;
  if (!item.appid || !item.name || !option?.final_price_in_cents) return null;

  const sale = Number(option.final_price_in_cents) / 100;
  const normal = Number(option.original_price_in_cents ?? option.final_price_in_cents) / 100;
  const discount = option.discount_pct ?? 0;
  const appId = String(item.appid);
  const cover = assetUrl(item, item.assets?.header);
  const review = item.reviews?.summary_filtered;
  const hasReviews = (review?.review_count ?? 0) > 0;

  return {
    id: `steam-${appId}`,
    gameId: appId,
    steamAppId: appId,
    title: item.name,
    thumb: assetUrl(item, item.assets?.main_capsule) || cover,
    cover,
    // ราคา USD ไม่มีจาก Steam ไทย ใส่ค่าประมาณไว้ให้ตัวเทียบราคาทำงานได้ (ไม่เคยโชว์ เพราะมีราคาบาทจริงเสมอ)
    normalPrice: normal / steamConfig.approxThbPerUsd,
    salePrice: sale / steamConfig.approxThbPerUsd,
    savings: discount,
    steamRatingPercent: hasReviews ? (review?.percent_positive ?? null) : null,
    steamRatingText: hasReviews ? (review?.review_score_label ?? null) : null,
    steamRatingCount: review?.review_count ?? 0,
    metacriticScore: null,
    source: "steam",
    regional: { currency: "THB", normal, sale, discountPercent: discount },
    storeUrl: `https://store.steampowered.com/app/${appId}/`,
    hot,
    discountEndsAt: discount > 0 ? discountEnd(item) : undefined,
    hasThai: hasThai(item),
    playWithFriends: playWithFriends(item),
    genreIds: (item.tagids ?? []).filter((id) => GENRE_IDS.has(id)),
  };
}

export async function callApi<T>(path: string, input: unknown, init: RequestInit): Promise<T | null> {
  const params = new URLSearchParams({ input_json: JSON.stringify(input) });
  try {
    const response = await fetch(`${API_BASE}/${path}?${params.toString()}`, init);
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export interface StoreDealsPage {
  deals: Deal[];
  hasMore: boolean;
}

export interface StoreDealsFilters {
  /** แนวเกม (id แท็ก Steam) */
  genre?: number;
  /** เฉพาะเกมเล่นกับเพื่อนได้ */
  friends?: boolean;
  /** เฉพาะเกมที่มีภาษาไทย */
  thai?: boolean;
}

/**
 * เกมที่กำลังลดราคา เรียงตามยอดขาย ทีละหน้า (page เริ่มที่ 0)
 * แนวเกม/เล่นกับเพื่อน กรองที่ Steam เลย · ภาษาไทย Steam กรองให้ไม่ได้
 * เลยไล่ทีละ 100 เกมแล้วคัดเอง (หน้าหนึ่งจะได้ไม่ครบ 20 แต่กดโหลดเพิ่มได้)
 */
export async function fetchStoreDeals(
  {
    page = 0,
    minDiscount = 1,
    genre,
    friends,
    thai,
  }: { page?: number; minDiscount?: number } & StoreDealsFilters,
  init: RequestInit = {},
): Promise<StoreDealsPage | null> {
  const tagGroups: number[][] = [];
  if (genre) tagGroups.push([genre]);
  if (friends) tagGroups.push([...dealTagsConfig.friendsTagIds]);

  // แท็กเล่นกับเพื่อนของ Steam กว้างกว่าหมวดผู้เล่น — คัดซ้ำให้ตรงกับป้ายบนการ์ด
  const keep = (deal: Deal) => (!thai || deal.hasThai) && (!friends || deal.playWithFriends);
  const size = thai ? dealTagsConfig.thaiScanPageSize : dealsConfig.pageSize;
  const result = await queryDiscounted(page * size, size, minDiscount, init, tagGroups);
  return result && { ...result, deals: result.deals.filter(keep) };
}

/** ช่วงอันดับขายดีที่ลดราคาอยู่ (start/count ตามอันดับ, count สูงสุด 100 ต่อคำขอ) */
export async function queryDiscounted(
  start: number,
  count: number,
  minDiscount: number,
  init: RequestInit,
  /** แต่ละกลุ่ม = ต้องมีอย่างน้อยหนึ่งแท็ก, ทุกกลุ่มต้องผ่าน */
  tagGroups: number[][] = [],
): Promise<StoreDealsPage | null> {
  const body = await callApi<{
    response?: { metadata?: { total_matching_records?: number }; store_items?: StoreItem[] };
  }>(
    "IStoreQueryService/Query/v1/",
    {
      query: {
        start,
        count,
        sort: SORT_TOP_SELLERS,
        filters: {
          released_only: true,
          type_filters: { include_games: true },
          price_filters: { min_discount_percent: Math.max(1, minDiscount) },
          content_descriptors_excluded: featuredConfig.excludedContentDescriptors,
          ...(tagGroups.length > 0 && {
            tagids_must_match: tagGroups.map((tagids) => ({ tagids })),
          }),
        },
      },
      context: context(),
      data_request: DATA_REQUEST,
    },
    init,
  );
  const result = body?.response;
  if (!result?.store_items) return null;

  const deals = result.store_items
    .map((item, index) =>
      hasExcludedContent(item)
        ? null
        : toDeal(
            item,
            start + index < featuredConfig.hotRankLimit && minDiscount <= 1 && tagGroups.length === 0,
          ),
    )
    .filter((deal): deal is Deal => deal !== null);

  const total = result.metadata?.total_matching_records ?? 0;
  return { deals, hasMore: start + count < total };
}

/**
 * กองเกมสำหรับปุ่มสุ่ม: เกมขายดีที่ลดราคาอยู่ N อันดับแรก คัดเฉพาะรีวิวดีและมีคนรีวิวพอ
 * budgetThb 0 = ไม่จำกัดงบ — ดึงไม่ได้ = null
 */
export async function fetchGachaPool(
  budgetThb: number,
  init: RequestInit = {},
): Promise<Deal[] | null> {
  const chunks: Promise<StoreDealsPage | null>[] = [];
  for (let start = 0; start < gachaConfig.poolSize; start += 100) {
    chunks.push(queryDiscounted(start, Math.min(100, gachaConfig.poolSize - start), 1, init));
  }
  const pages = await Promise.all(chunks);
  if (pages.every((page) => page === null)) return null;

  return pages
    .flatMap((page) => page?.deals ?? [])
    .filter(
      (deal) =>
        (deal.steamRatingPercent ?? 0) >= gachaConfig.minSteamRating &&
        deal.steamRatingCount >= gachaConfig.minReviewCount &&
        (budgetThb <= 0 || (deal.regional?.sale ?? Infinity) <= budgetThb),
    )
    .map((deal) => ({ ...deal, hot: false }));
}

/**
 * ค้นหาเกมด้วยชื่อ — ใช้ช่องค้นหาของหน้าร้าน แล้วดึงราคา/รีวิวทีเดียวทุกเกม
 * คืนทุกเกมที่ขายอยู่ ไม่ว่าจะลดราคาหรือไม่ (คนค้นหาอยากเจอเกมนั้นจริง ๆ)
 */
export async function searchStoreDeals(
  term: string,
  init: RequestInit = {},
): Promise<Deal[] | null> {
  const params = new URLSearchParams({
    term,
    cc: steamConfig.countryCode,
    l: featuredConfig.language,
  });

  let appIds: number[];
  try {
    const response = await fetch(
      `https://store.steampowered.com/api/storesearch/?${params.toString()}`,
      init,
    );
    if (!response.ok) return null;
    const body = (await response.json()) as { items?: { id: number; type: string }[] };
    appIds = (body.items ?? []).filter((item) => item.type === "app").map((item) => item.id);
  } catch {
    return null;
  }
  if (appIds.length === 0) return [];

  const body = await callApi<{ response?: { store_items?: StoreItem[] } }>(
    "IStoreBrowseService/GetItems/v1/",
    {
      ids: appIds.map((appid) => ({ appid })),
      context: context(),
      data_request: DATA_REQUEST,
    },
    init,
  );
  const items = body?.response?.store_items;
  if (!items) return null;

  // คงลำดับความเกี่ยวข้องของช่องค้นหา เอาเฉพาะตัวเกม (ไม่เอา DLC/เพลงประกอบ)
  return items
    .filter((item) => item.type === 0 && item.visible !== false && !hasExcludedContent(item))
    .map((item) => toDeal(item, false))
    .filter((deal): deal is Deal => deal !== null);
}
