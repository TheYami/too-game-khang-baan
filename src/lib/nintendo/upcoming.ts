import { nintendoConfig } from "@/config/site";
import type { ReleasePrecision, UpcomingGame } from "./types";

interface NintendoDoc {
  fs_id?: string;
  title?: string;
  url?: string;
  pretty_date_s?: string;
  dates_released_dts?: string[];
  system_names_txt?: string[];
  publisher?: string;
  pretty_game_categories_txt?: string[];
  excerpt?: string;
  product_catalog_description_s?: string;
  image_url_h16x9_s?: string;
  eshop_removed_b?: boolean;
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** Nintendo โชว์วันที่ 4 แบบ: "04/03/2027", "May 2027", "2027", "TBD" */
function parsePrecision(pretty: string | undefined): ReleasePrecision {
  const text = (pretty ?? "").trim();
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(text)) return "day";
  if (new RegExp(`^(${MONTHS.join("|")}) \\d{4}$`).test(text)) return "month";
  if (/^\d{4}$/.test(text)) return "year";
  return "tbd";
}

/**
 * ภาพ 500w เล็กไปสำหรับรูปโพสต์ ขอขนาด 1600 แทน — Nintendo ใช้ 2 แบบ:
 * ไฟล์ตรง ".../image500w.jpg" และ CDN ที่ย่อตามพารามิเตอร์ ".../f_auto,q_auto,w_500/<id>"
 * (CDN ต้องขอเป็น jpg เพราะตัววาดรูปโพสต์อ่าน webp/avif ไม่ได้)
 */
function toLargeImage(url: string | undefined): string | null {
  if (!url?.startsWith("https://")) return null;
  return url
    .replace(/image500w\.jpg$/, "image1600w.jpg")
    .replace(/\/f_auto,q_auto,w_500\//, "/f_jpg,q_auto,w_1600/");
}

function toGame(doc: NintendoDoc, today: string): UpcomingGame | null {
  const title = doc.title?.trim();
  const first = doc.dates_released_dts?.[0];
  if (!title || !doc.fs_id || !doc.url || !first || doc.eshop_removed_b) return null;

  const precision = parsePrecision(doc.pretty_date_s);
  const releaseDate = precision === "tbd" ? null : first.slice(0, 10);
  // วางขายไปแล้ว (เช่น เวอร์ชันหนึ่งออกแล้ว ส่วนวันที่ที่สองเป็นค่าหลอก 2050)
  if (releaseDate && releaseDate < today) return null;

  const publisher = doc.publisher?.trim() ?? "";
  return {
    id: doc.fs_id,
    title,
    cover: toLargeImage(doc.image_url_h16x9_s),
    storeUrl: `${nintendoConfig.storeBase}${doc.url}`,
    releaseDate,
    precision,
    systems: doc.system_names_txt ?? [],
    publisher,
    isFirstParty: (nintendoConfig.firstPartyPublishers as readonly string[]).includes(publisher),
    genres: doc.pretty_game_categories_txt ?? [],
    description: (doc.excerpt ?? doc.product_catalog_description_s ?? "").trim(),
  };
}

const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: nintendoConfig.timeZone });

/** เกม Nintendo Switch / Switch 2 ที่ยังไม่วางขาย เรียงตามวันวางขาย (ยังไม่ประกาศวันอยู่ท้ายสุด) */
export async function fetchUpcomingNintendo(init?: RequestInit): Promise<UpcomingGame[]> {
  const params = new URLSearchParams({
    q: "*",
    fq: "type:GAME AND dates_released_dts:[NOW TO *]",
    sort: "dates_released_dts asc",
    rows: String(nintendoConfig.maxGames),
    wt: "json",
  });

  try {
    const response = await fetch(`${nintendoConfig.searchUrl}?${params}`, init);
    if (!response.ok) return [];
    const body = (await response.json()) as { response?: { docs?: NintendoDoc[] } };
    const today = dayKey.format(new Date());

    const seen = new Set<string>();
    const games: UpcomingGame[] = [];
    for (const doc of body.response?.docs ?? []) {
      const game = toGame(doc, today);
      if (!game) continue;
      // บางเกมมีหลายรายการ (คนละรุ่น/คนละหน้า) ชื่อเดียวกัน
      const key = game.title.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      games.push(game);
    }

    const sortKey = (game: UpcomingGame) => game.releaseDate ?? "9999-12-31";
    return games.sort(
      (a, b) => sortKey(a).localeCompare(sortKey(b)) || a.title.localeCompare(b.title),
    );
  } catch {
    return [];
  }
}
