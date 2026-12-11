import { isAdminAuthed } from "@/lib/auth/adminSession";
import { renderPostImage } from "@/lib/postImage/render";
import {
  MAX_ROUNDUP_ITEMS,
  type PostImageItem,
  type PostImageRequest,
} from "@/lib/postImage/types";

/**
 * POST /api/post-image → PNG 1080×1350 สำหรับโพสต์ Facebook (เฉพาะแอดมิน)
 * body: { layout: "single" | "roundup", kind: PostImageKind, items: PostImageItem[] }
 */

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.slice(0, max) : "";
}

function parseItem(raw: unknown): PostImageItem | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const title = text(item.title, 200);
  const sale = text(item.sale, 40);
  if (!title || !sale) return null;
  const percent = Number(item.discountPercent);
  return {
    title,
    cover: text(item.cover, 500),
    appId: /^\d{1,10}$/.test(text(item.appId, 10)) ? text(item.appId, 10) : undefined,
    poster: text(item.poster, 500) || undefined,
    sale,
    normal: text(item.normal, 40),
    discountPercent: Number.isFinite(percent) ? Math.min(100, Math.max(0, Math.round(percent))) : 0,
    note: text(item.note, 80) || undefined,
  };
}

function parseRequest(raw: unknown): PostImageRequest | null {
  if (!raw || typeof raw !== "object") return null;
  const body = raw as Record<string, unknown>;
  const layout = body.layout === "roundup" ? "roundup" : body.layout === "single" ? "single" : null;
  const kind =
    body.kind === "new" || body.kind === "deal" || body.kind === "upcoming" || body.kind === "free"
      ? body.kind
      : null;
  if (!layout || !kind || !Array.isArray(body.items)) return null;

  const limit = layout === "single" ? 1 : MAX_ROUNDUP_ITEMS;
  const items = body.items
    .slice(0, limit)
    .map(parseItem)
    .filter((item): item is PostImageItem => item !== null);
  if (items.length === 0) return null;
  return { layout, kind, items };
}

export async function POST(request: Request) {
  if (!(await isAdminAuthed())) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const parsed = parseRequest(await request.json().catch(() => null));
  if (!parsed) return Response.json({ error: "bad request" }, { status: 400 });

  try {
    const image = await renderPostImage(parsed);
    image.headers.set("Cache-Control", "no-store");
    return image;
  } catch {
    return Response.json({ error: "render failed" }, { status: 500 });
  }
}
