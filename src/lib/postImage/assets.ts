/**
 * ฟอนต์และรูปปกสำหรับวาดรูปโพสต์ — ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น
 * ตัววาดรูป (satori) ไม่มีฟอนต์ไทยในตัวและอ่าน woff2 ไม่ได้ จึงโหลด woff จาก Fontsource
 */

type FontWeight = 400 | 700 | 800;

interface FontSpec {
  name: string;
  weight: FontWeight;
  file: string;
}

const FONT_BASE = "https://cdn.jsdelivr.net/fontsource/fonts";

const FONTS: FontSpec[] = [
  { name: "Prompt", weight: 800, file: "prompt@5.2.8/latin-800-normal.woff" },
  { name: "Prompt", weight: 800, file: "prompt@5.2.8/thai-800-normal.woff" },
  { name: "Prompt", weight: 700, file: "prompt@5.2.8/latin-700-normal.woff" },
  { name: "Prompt", weight: 700, file: "prompt@5.2.8/thai-700-normal.woff" },
  { name: "Prompt", weight: 400, file: "prompt@5.2.8/latin-400-normal.woff" },
  { name: "Prompt", weight: 400, file: "prompt@5.2.8/thai-400-normal.woff" },
  { name: "Silkscreen", weight: 400, file: "silkscreen@5.2.8/latin-400-normal.woff" },
  // ไฟล์ Prompt ชุดย่อยไม่มีตัว ฿ จึงโหลด Noto Sans Thai ไว้เป็นตัวสำรองให้ตัวอักษรที่ขาด
  { name: "Noto Sans Thai", weight: 700, file: "noto-sans-thai@5.2.8/thai-700-normal.woff" },
  { name: "Noto Sans Thai", weight: 400, file: "noto-sans-thai@5.2.8/thai-400-normal.woff" },
];

export interface LoadedFont {
  name: string;
  data: ArrayBuffer;
  weight: FontWeight;
  style: "normal";
}

let fontsPromise: Promise<LoadedFont[]> | null = null;

/** โหลดครั้งเดียวต่อ instance แล้วเก็บไว้ในหน่วยความจำ */
export function loadPostImageFonts(): Promise<LoadedFont[]> {
  fontsPromise ??= Promise.all(
    FONTS.map(async (font) => {
      const response = await fetch(`${FONT_BASE}/${font.file}`, {
        cache: "force-cache",
      });
      if (!response.ok) throw new Error(`font ${font.file}: ${response.status}`);
      return {
        name: font.name,
        weight: font.weight,
        style: "normal" as const,
        data: await response.arrayBuffer(),
      };
    }),
  ).catch((error) => {
    fontsPromise = null; // ให้ลองใหม่รอบหน้า
    throw error;
  });
  return fontsPromise;
}

const ALLOWED_IMAGE_HOSTS = ["steamstatic.com", "steampowered.com", "cheapshark.com", "nintendo.com", "nintendo.eu", "epicgames.com"];

function isAllowedImageUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    return (
      url.protocol === "https:" &&
      ALLOWED_IMAGE_HOSTS.some(
        (host) => url.hostname === host || url.hostname.endsWith(`.${host}`),
      )
    );
  } catch {
    return false;
  }
}

/** ดึงรูปปกมาเป็น data URL ก่อน — รูปเสียจะได้ไม่ทำให้ทั้งรูปโพสต์พัง (คืน null แทน) */
export async function loadCoverDataUrl(raw: string): Promise<string | null> {
  if (!isAllowedImageUrl(raw)) return null;
  try {
    const response = await fetch(raw, { cache: "force-cache" });
    if (!response.ok) return null;
    const type = response.headers.get("content-type") ?? "image/jpeg";
    if (!/^image\/(jpeg|png)/.test(type)) return null;
    const buffer = Buffer.from(await response.arrayBuffer());
    return `data:${type.split(";")[0]};base64,${buffer.toString("base64")}`;
  } catch {
    return null;
  }
}

interface AssetItem {
  appid?: number;
  assets?: { asset_url_format?: string; library_capsule_2x?: string; library_capsule?: string };
}

/**
 * ภาพปกแนวตั้ง 600×900 (@2x) ของแต่ละเกม จาก IStoreBrowseService — ขอทีเดียวทุกเกม
 * (path ตรงแบบ library_600x900.jpg ใช้ไม่ได้ทุกเกมแล้ว ต้องอ่านชื่อไฟล์จริงจาก API)
 */
export async function resolvePosterUrls(appIds: string[]): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  const ids = [...new Set(appIds)].filter(Boolean);
  if (ids.length === 0) return result;

  const input = {
    ids: ids.map((appid) => ({ appid: Number(appid) })),
    context: { language: "english", country_code: "TH" },
    data_request: { include_assets: true },
  };
  try {
    const response = await fetch(
      `https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=${encodeURIComponent(JSON.stringify(input))}`,
      { next: { revalidate: 86400 } },
    );
    if (!response.ok) return result;
    const body = (await response.json()) as { response?: { store_items?: AssetItem[] } };
    for (const item of body.response?.store_items ?? []) {
      const format = item.assets?.asset_url_format;
      const file = item.assets?.library_capsule_2x ?? item.assets?.library_capsule;
      if (item.appid && format && file) {
        result.set(
          String(item.appid),
          `https://shared.akamai.steamstatic.com/store_item_assets/${format.replace("${FILENAME}", file)}`,
        );
      }
    }
  } catch {
    // ไม่มีภาพแนวตั้ง = ใช้ปกแนวนอนแทน
  }
  return result;
}
