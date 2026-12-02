/**
 * ฟอนต์และรูปปกสำหรับวาดรูปโพสต์ — ใช้ฝั่งเซิร์ฟเวอร์เท่านั้น
 * ตัววาดรูป (satori) ไม่มีฟอนต์ไทยในตัวและอ่าน woff2 ไม่ได้ จึงโหลด woff จาก Fontsource
 */

type FontWeight = 400 | 700;

interface FontSpec {
  name: string;
  weight: FontWeight;
  file: string;
}

const FONT_BASE = "https://cdn.jsdelivr.net/fontsource/fonts";

const FONTS: FontSpec[] = [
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

const ALLOWED_IMAGE_HOSTS = ["steamstatic.com", "steampowered.com", "cheapshark.com"];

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
