import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";
import { loadCoverDataUrl, loadPostImageFonts } from "./assets";
import {
  POST_IMAGE_SIZE,
  type PostImageItem,
  type PostImageKind,
  type PostImageRequest,
} from "./types";

/**
 * วาดรูปโพสต์ Facebook ขนาด 1080×1350 (4:5)
 * ตัววาด (satori) รองรับ CSS แค่บางส่วน: ทุก div ที่มีลูกหลายตัวต้อง display: flex
 */

const C = {
  bg: "#10141c",
  panel: "#1f2633",
  line: "#2b3445",
  ember: "#f5822f",
  emberDark: "#c9611a",
  emberLight: "#ff9d52",
  gold: "#f7c04a",
  cream: "#f7edd8",
  dim: "#b3aa9a",
};

const KIND_LABEL: Record<PostImageKind, { tag: string; headline: string }> = {
  deal: { tag: "ดีลเกมลดราคา", headline: "ดีลเด็ดวันนี้" },
  new: { tag: "เกมออกใหม่", headline: "เกมออกใหม่วันนี้" },
};

const dateFormatter = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Bangkok",
});

/** ตัดข้อความยาวเอง เพราะ satori ตัดบรรทัดภาษาไทยไม่ค่อยสวย */
function clip(text: string, max: number): string {
  const chars = Array.from(text);
  return chars.length > max ? `${chars.slice(0, max - 1).join("").trimEnd()}…` : text;
}

function Header({ kind }: { kind: PostImageKind }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
        <div
          style={{
            width: 84,
            height: 84,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 20,
            border: `5px solid ${C.gold}`,
            background: C.ember,
            boxShadow: `0 6px 0 0 ${C.emberDark}`,
            fontFamily: "Silkscreen",
            fontSize: 32,
            color: C.bg,
          }}
        >
          TG
        </div>
        <div style={{ display: "flex", fontSize: 46, fontWeight: 700, color: C.cream }}>
          {siteConfig.name}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          padding: "12px 28px",
          borderRadius: 999,
          border: `3px solid ${C.gold}`,
          fontSize: 32,
          fontWeight: 700,
          color: C.gold,
        }}
      >
        {KIND_LABEL[kind].tag}
      </div>
    </div>
  );
}

function Footer() {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        fontSize: 28,
        color: C.dim,
        borderTop: `2px solid ${C.line}`,
        paddingTop: 24,
      }}
    >
      <div style={{ display: "flex" }}>ราคาร้าน Steam ไทย</div>
      <div style={{ display: "flex" }}>{dateFormatter.format(new Date())}</div>
    </div>
  );
}

function Cover({
  src,
  width,
  height,
  radius,
}: {
  src: string | null;
  width: number;
  height: number;
  radius: number;
}) {
  if (!src) {
    return (
      <div
        style={{
          width,
          height,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: radius,
          background: C.panel,
          fontFamily: "Silkscreen",
          fontSize: 48,
          color: C.line,
        }}
      >
        GAME
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      width={width}
      height={height}
      alt=""
      style={{ width, height, borderRadius: radius, objectFit: "cover" }}
    />
  );
}

function DiscountBadge({ percent, size }: { percent: number; size: number }) {
  return (
    <div
      style={{
        display: "flex",
        padding: `${size * 0.18}px ${size * 0.32}px`,
        borderRadius: size * 0.25,
        background: C.ember,
        boxShadow: `0 ${size * 0.08}px 0 0 ${C.emberDark}`,
        fontFamily: "Silkscreen",
        fontSize: size,
        color: C.bg,
      }}
    >
      -{percent}%
    </div>
  );
}

function SingleLayout({ item, cover, kind }: { item: PostImageItem; cover: string | null; kind: PostImageKind }) {
  const coverWidth = POST_IMAGE_SIZE.width - 128;
  const coverHeight = Math.round((coverWidth * 215) / 460);
  const hasDiscount = item.discountPercent > 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", flexGrow: 1 }}>
      <Header kind={kind} />

      <div style={{ display: "flex", position: "relative", marginTop: 48 }}>
        <div
          style={{
            display: "flex",
            borderRadius: 36,
            border: `5px solid ${C.gold}`,
            overflow: "hidden",
          }}
        >
          <Cover src={cover} width={coverWidth - 10} height={coverHeight} radius={30} />
        </div>
        {hasDiscount && (
          <div style={{ display: "flex", position: "absolute", top: -28, left: -16 }}>
            <DiscountBadge percent={item.discountPercent} size={72} />
          </div>
        )}
      </div>

      <div
        style={{
          display: "flex",
          marginTop: 48,
          fontSize: 66,
          fontWeight: 700,
          lineHeight: 1.25,
          color: C.cream,
        }}
      >
        {clip(item.title, 52)}
      </div>

      <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, justifyContent: "center", gap: 18 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 32 }}>
          <div style={{ display: "flex", fontSize: 150, fontWeight: 700, lineHeight: 1, color: C.gold }}>
            {item.sale}
          </div>
          {hasDiscount && (
            <div
              style={{
                display: "flex",
                fontSize: 60,
                color: C.dim,
                textDecoration: "line-through",
              }}
            >
              {item.normal}
            </div>
          )}
        </div>
        {item.note && (
          <div style={{ display: "flex", fontSize: 40, color: C.emberLight }}>{item.note}</div>
        )}
      </div>

      <Footer />
    </div>
  );
}

function RoundupLayout({
  items,
  covers,
  kind,
}: {
  items: PostImageItem[];
  covers: (string | null)[];
  kind: PostImageKind;
}) {
  const gap = 24;
  const tileWidth = (POST_IMAGE_SIZE.width - 128 - gap) / 2;
  const compact = items.length > 4;
  const coverHeight = compact ? 160 : Math.round((tileWidth * 215) / 460);

  return (
    <div style={{ display: "flex", flexDirection: "column", flexGrow: 1 }}>
      <Header kind={kind} />

      <div style={{ display: "flex", alignItems: "baseline", gap: 24, marginTop: 28 }}>
        <div style={{ display: "flex", fontSize: 64, fontWeight: 700, lineHeight: 1.3, color: C.gold }}>
          {KIND_LABEL[kind].headline}
        </div>
        <div style={{ display: "flex", fontSize: 40, color: C.cream }}>
          {items.length} เกม
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignContent: "center",
          flexGrow: 1,
          gap,
          marginTop: 20,
          marginBottom: 20,
        }}
      >
        {items.map((item, index) => (
          <div
            key={index}
            style={{
              width: tileWidth,
              display: "flex",
              flexDirection: "column",
              borderRadius: 24,
              border: `2px solid ${C.line}`,
              background: C.panel,
              overflow: "hidden",
            }}
          >
            <div style={{ display: "flex", position: "relative" }}>
              <Cover src={covers[index]} width={tileWidth - 4} height={coverHeight} radius={0} />
              {item.discountPercent > 0 && (
                <div style={{ display: "flex", position: "absolute", top: 12, left: 12 }}>
                  <DiscountBadge percent={item.discountPercent} size={30} />
                </div>
              )}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4, padding: compact ? "12px 18px 14px" : "16px 20px 18px" }}>
              <div style={{ display: "flex", fontSize: compact ? 28 : 30, fontWeight: 700, lineHeight: 1.25, color: C.cream }}>
                {clip(item.title, 24)}
              </div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
                <div style={{ display: "flex", fontSize: compact ? 38 : 44, fontWeight: 700, lineHeight: 1.25, color: C.gold }}>
                  {item.sale}
                </div>
                {item.discountPercent > 0 && (
                  <div style={{ display: "flex", fontSize: 26, color: C.dim, textDecoration: "line-through" }}>
                    {item.normal}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <Footer />
    </div>
  );
}

export async function renderPostImage(request: PostImageRequest): Promise<ImageResponse> {
  const [fonts, covers] = await Promise.all([
    loadPostImageFonts(),
    Promise.all(request.items.map((item) => loadCoverDataUrl(item.cover))),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: 64,
          background: `linear-gradient(160deg, #1f2633 0%, ${C.bg} 55%, #0b0e14 100%)`,
          fontFamily: "Prompt",
          color: C.cream,
        }}
      >
        {request.layout === "single" ? (
          <SingleLayout item={request.items[0]} cover={covers[0]} kind={request.kind} />
        ) : (
          <RoundupLayout items={request.items} covers={covers} kind={request.kind} />
        )}
      </div>
    ),
    { ...POST_IMAGE_SIZE, fonts },
  );
}
