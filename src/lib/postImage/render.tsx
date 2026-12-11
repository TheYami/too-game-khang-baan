import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";
import { loadCoverDataUrl, loadPostImageFonts, resolvePosterUrls } from "./assets";
import {
  POST_IMAGE_SIZE,
  type PostImageItem,
  type PostImageKind,
  type PostImageRequest,
} from "./types";

/**
 * วาดรูปโพสต์ Facebook ขนาด 1080×1350 (4:5) สไตล์โปสเตอร์เกม
 * ตัววาด (satori) รองรับ CSS แค่บางส่วน: ทุก div ที่มีลูกหลายตัวต้อง display: flex,
 * ไม่มี filter/blur — เงาและความลึกทำด้วย gradient ซ้อนกันแทน
 */

const W = POST_IMAGE_SIZE.width;
const H = POST_IMAGE_SIZE.height;
const PAD = 56;

const C = {
  bg: "#10141c",
  bgDeep: "#0a0d13",
  panel: "#1f2633",
  ember: "#f5822f",
  emberDark: "#c9611a",
  emberLight: "#ff9d52",
  gold: "#f7c04a",
  goldLight: "#ffd980",
  cream: "#f7edd8",
  dim: "#b3aa9a",
};

const KIND: Record<PostImageKind, { tag: string; headline: string; sub: string }> = {
  deal: { tag: "ลดราคาบน Steam", headline: "ดีลเด็ดวันนี้", sub: "เกมลดราคาบน Steam ที่คัดมาให้แล้ว" },
  new: { tag: "ออกใหม่บน Steam", headline: "เกมออกใหม่วันนี้", sub: "เกมใหม่ที่เพิ่งลง Steam" },
  upcoming: { tag: "Nintendo Switch", headline: "เตรียมวางขาย", sub: "เกม Nintendo ที่กำลังจะมา" },
  free: { tag: "แจกฟรี เก็บถาวร", headline: "เกมแจกฟรี", sub: "เกม PC แจกฟรีให้เก็บถาวร" },
};

const FOOTER: Record<PostImageKind, string> = {
  deal: "ราคาร้าน Steam ไทย",
  new: "ราคาร้าน Steam ไทย ณ วันวางขาย",
  upcoming: "วันวางขายตามที่ Nintendo ประกาศ",
  free: "กดรับก่อนหมดเขต แล้วเกมเป็นของคุณถาวร",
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

interface Art {
  src: string | null;
  /** true = ภาพปกแนวตั้ง 2:3, false = ปกแนวนอน (ใช้แทนตอนหาแนวตั้งไม่ได้) */
  portrait: boolean;
}

/* ---------- ชิ้นส่วนที่ใช้ร่วมกัน ---------- */

function Brand({ size = 1 }: { size?: number }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 16 * size,
        padding: `${8 * size}px ${24 * size}px ${8 * size}px ${8 * size}px`,
        borderRadius: 999,
        background: "rgba(10,13,19,0.78)",
        border: "2px solid rgba(247,192,74,0.55)",
      }}
    >
      <div
        style={{
          width: 60 * size,
          height: 60 * size,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 999,
          background: C.ember,
          border: `3px solid ${C.gold}`,
          fontFamily: "Silkscreen",
          fontSize: 22 * size,
          color: C.bg,
        }}
      >
        TG
      </div>
      <div style={{ display: "flex", fontSize: 32 * size, fontWeight: 700, color: C.cream }}>
        {siteConfig.name}
      </div>
    </div>
  );
}

function Pill({ children, tone }: { children: string; tone: "ember" | "glass" }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        padding: "12px 26px",
        borderRadius: 999,
        fontSize: 28,
        fontWeight: 700,
        ...(tone === "ember"
          ? { background: C.ember, color: C.bgDeep, boxShadow: `0 5px 0 0 ${C.emberDark}` }
          : {
              background: "rgba(255,255,255,0.10)",
              border: "2px solid rgba(255,255,255,0.18)",
              color: C.cream,
            }),
      }}
    >
      {children}
    </div>
  );
}

/** สติกเกอร์ส่วนลดเอียง ๆ แบบป้ายลดราคาในร้าน */
function DiscountSticker({ percent, size, rotate }: { percent: number; size: number; rotate: number }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: `${size * 0.16}px ${size * 0.3}px ${size * 0.2}px`,
        borderRadius: size * 0.22,
        backgroundImage: `linear-gradient(160deg, ${C.emberLight} 0%, ${C.ember} 55%, ${C.emberDark} 100%)`,
        border: `${Math.max(3, Math.round(size * 0.05))}px solid ${C.goldLight}`,
        boxShadow: `0 ${Math.round(size * 0.1)}px 0 0 rgba(0,0,0,0.45)`,
        transform: `rotate(${rotate}deg)`,
      }}
    >
      <div style={{ display: "flex", fontSize: size * 0.28, fontWeight: 800, color: C.bgDeep, lineHeight: 1.1 }}>
        ลด
      </div>
      <div style={{ display: "flex", fontFamily: "Silkscreen", fontSize: size, lineHeight: 1, color: C.bgDeep }}>
        {`${percent}%`}
      </div>
    </div>
  );
}

function Footer({ kind }: { kind: PostImageKind }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        paddingTop: 22,
        borderTop: "2px solid rgba(247,192,74,0.35)",
        fontSize: 26,
        color: C.dim,
      }}
    >
      <div style={{ display: "flex" }}>{FOOTER[kind]}</div>
      <div style={{ display: "flex" }}>{dateFormatter.format(new Date())}</div>
    </div>
  );
}

function ArtImage({ art, width, height }: { art: Art; width: number; height: number }) {
  if (!art.src) {
    return (
      <div
        style={{
          width,
          height,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundImage: `linear-gradient(160deg, ${C.panel}, ${C.bgDeep})`,
          fontFamily: "Silkscreen",
          fontSize: Math.round(width / 8),
          color: "rgba(255,255,255,0.12)",
        }}
      >
        GAME
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={art.src}
      width={width}
      height={height}
      alt=""
      style={{ width, height, objectFit: "cover", objectPosition: "center top" }}
    />
  );
}

function Price({ item, saleSize }: { item: PostImageItem; saleSize: number }) {
  const hasDiscount = item.discountPercent > 0 && item.normal && item.normal !== item.sale;
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: Math.round(saleSize * 0.18) }}>
      <div
        style={{
          display: "flex",
          fontSize: saleSize,
          fontWeight: 800,
          lineHeight: 1,
          color: C.gold,
          textShadow: "0 4px 18px rgba(0,0,0,0.55)",
        }}
      >
        {item.sale}
      </div>
      {hasDiscount && (
        <div
          style={{
            display: "flex",
            marginBottom: Math.round(saleSize * 0.08),
            fontSize: Math.max(22, Math.round(saleSize * 0.36)),
            fontWeight: 700,
            color: C.dim,
            textDecoration: "line-through",
          }}
        >
          {item.normal}
        </div>
      )}
    </div>
  );
}

/* ---------- รูปเกมเดียว: โปสเตอร์เต็มกรอบ ---------- */

/** ราคาของรูปเกมเดียว: ราคาลดตัวใหญ่ ราคาเดิมเป็นบรรทัดเล็กด้านล่าง (เว้นที่ด้านขวาให้สติกเกอร์) */
function SinglePrice({ item }: { item: PostImageItem }) {
  const hasDiscount = item.discountPercent > 0 && item.normal && item.normal !== item.sale;
  const length = Array.from(item.sale).length;
  const saleSize = length > 12 ? 100 : length > 7 ? 128 : 150;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div
        style={{
          display: "flex",
          fontSize: saleSize,
          fontWeight: 800,
          lineHeight: 1,
          color: C.gold,
          textShadow: "0 4px 18px rgba(0,0,0,0.55)",
        }}
      >
        {item.sale}
      </div>
      {hasDiscount && (
        <div style={{ display: "flex", gap: 12, fontSize: 34, color: C.dim }}>
          <div style={{ display: "flex" }}>ราคาปกติ</div>
          <div style={{ display: "flex", fontWeight: 700, textDecoration: "line-through" }}>
            {item.normal}
          </div>
        </div>
      )}
    </div>
  );
}

function SingleLayout({ item, art, kind }: { item: PostImageItem; art: Art; kind: PostImageKind }) {
  // ภาพแนวตั้งวางเต็มกรอบ ภาพแนวนอนวางครึ่งบนแล้วให้เงาไล่สีรับต่อ
  const artHeight = art.portrait ? H : 760;
  const longTitle = Array.from(item.title).length > 26;

  return (
    <div style={{ width: W, height: H, display: "flex", position: "relative", background: C.bgDeep }}>
      <div style={{ display: "flex", position: "absolute", top: 0, left: 0 }}>
        <ArtImage art={art} width={W} height={artHeight} />
      </div>

      {/* เงาไล่จากบนและล่าง ให้ตัวหนังสืออ่านออกบนภาพทุกแบบ */}
      <div
        style={{
          display: "flex",
          position: "absolute",
          top: 0,
          left: 0,
          width: W,
          height: H,
          // ภาพแนวนอนจบที่ artHeight — เงาต้องทึบสนิทก่อนถึงขอบภาพ ไม่งั้นเห็นรอยต่อ
          backgroundImage: art.portrait
            ? `linear-gradient(180deg, rgba(10,13,19,0.70) 0%, rgba(10,13,19,0) 16%, rgba(10,13,19,0) 36%, rgba(10,13,19,0.72) 52%, rgba(10,13,19,0.96) 64%, ${C.bgDeep} 78%)`
            : `linear-gradient(180deg, rgba(10,13,19,0.70) 0%, rgba(10,13,19,0) 14%, rgba(10,13,19,0) 30%, rgba(10,13,19,0.80) 46%, ${C.bgDeep} ${Math.round((artHeight / H) * 100) - 1}%)`,
        }}
      />
      {/* แสงส้มจาง ๆ มุมล่าง ให้โทนเข้ากับแบรนด์ */}
      <div
        style={{
          display: "flex",
          position: "absolute",
          bottom: -300,
          left: -260,
          width: 1000,
          height: 760,
          backgroundImage: "radial-gradient(circle, rgba(245,130,47,0.26) 0%, rgba(245,130,47,0) 65%)",
        }}
      />

      <div
        style={{
          width: W,
          height: H,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: PAD,
          position: "relative",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <Brand />
          <Pill tone="ember">{KIND[kind].tag}</Pill>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", fontSize: 30, fontWeight: 700, letterSpacing: 2, color: C.emberLight }}>
            {KIND[kind].headline}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: longTitle ? 64 : 82,
              fontWeight: 800,
              lineHeight: 1.12,
              color: C.cream,
              textShadow: "0 4px 24px rgba(0,0,0,0.6)",
            }}
          >
            {clip(item.title, 48)}
          </div>
          {/* สติกเกอร์อยู่ข้างราคา ไม่วางบนภาพ จะได้ไม่บังโลโก้เกม */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <SinglePrice item={item} />
            {item.discountPercent > 0 && (
              <DiscountSticker percent={item.discountPercent} size={96} rotate={-6} />
            )}
          </div>
          {item.note && (
            <div style={{ display: "flex" }}>
              <Pill tone="glass">{item.note}</Pill>
            </div>
          )}
          <Footer kind={kind} />
        </div>
      </div>
    </div>
  );
}

/* ---------- รูปรวม: ตารางโปสเตอร์ ---------- */

function gridShape(count: number): { cols: number; rows: number } {
  if (count <= 2) return { cols: count, rows: 1 };
  if (count === 3) return { cols: 3, rows: 1 };
  if (count === 4) return { cols: 2, rows: 2 };
  return { cols: 3, rows: 2 };
}

function RoundupLayout({ items, arts, kind }: { items: PostImageItem[]; arts: Art[]; kind: PostImageKind }) {
  const gap = 22;
  const { cols, rows } = gridShape(items.length);
  const gridHeight = 880;
  const tileWidth = Math.floor((W - PAD * 2 - gap * (cols - 1)) / cols);
  const tileHeight = Math.floor(Math.min(tileWidth * 1.5, (gridHeight - gap * (rows - 1)) / rows));
  const small = cols >= 3;

  return (
    <div
      style={{
        width: W,
        height: H,
        display: "flex",
        flexDirection: "column",
        padding: PAD,
        position: "relative",
        backgroundImage: `linear-gradient(165deg, #263042 0%, ${C.bg} 45%, ${C.bgDeep} 100%)`,
      }}
    >
      <div
        style={{
          display: "flex",
          position: "absolute",
          top: -320,
          right: -260,
          width: 900,
          height: 900,
          backgroundImage: "radial-gradient(circle, rgba(245,130,47,0.30) 0%, rgba(245,130,47,0) 62%)",
        }}
      />

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Brand size={0.9} />
        <Pill tone="ember">{KIND[kind].tag}</Pill>
      </div>

      <div style={{ display: "flex", flexDirection: "column", marginTop: 30, gap: 4 }}>
        <div
          style={{
            display: "flex",
            fontSize: 92,
            fontWeight: 800,
            lineHeight: 1.1,
            color: C.gold,
            textShadow: "0 6px 0 rgba(201,97,26,0.55)",
          }}
        >
          {KIND[kind].headline}
        </div>
        <div style={{ display: "flex", fontSize: 32, color: C.cream }}>
          {`${items.length} ${KIND[kind].sub}`}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignContent: "center",
          justifyContent: "center",
          flexGrow: 1,
          gap,
          margin: "20px 0",
        }}
      >
        {items.map((item, index) => (
          <div
            key={index}
            style={{
              width: tileWidth,
              height: tileHeight,
              display: "flex",
              position: "relative",
              borderRadius: 22,
              overflow: "hidden",
              border: "2px solid rgba(255,255,255,0.14)",
              background: C.panel,
            }}
          >
            <ArtImage art={arts[index]} width={tileWidth} height={tileHeight} />
            <div
              style={{
                display: "flex",
                position: "absolute",
                top: 0,
                left: 0,
                width: tileWidth,
                height: tileHeight,
                backgroundImage:
                  "linear-gradient(180deg, rgba(10,13,19,0) 40%, rgba(10,13,19,0.82) 68%, rgba(10,13,19,0.97) 100%)",
              }}
            />
            {item.discountPercent > 0 && (
              <div style={{ display: "flex", position: "absolute", top: 14, left: 14 }}>
                <div
                  style={{
                    display: "flex",
                    padding: small ? "6px 12px" : "8px 16px",
                    borderRadius: 12,
                    background: C.ember,
                    border: `3px solid ${C.goldLight}`,
                    fontFamily: "Silkscreen",
                    fontSize: small ? 28 : 36,
                    color: C.bgDeep,
                  }}
                >
                  {`-${item.discountPercent}%`}
                </div>
              </div>
            )}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                position: "absolute",
                left: 18,
                right: 18,
                bottom: 16,
                gap: 6,
              }}
            >
              <div style={{ display: "flex", fontSize: small ? 24 : 32, fontWeight: 700, lineHeight: 1.2, color: C.cream }}>
                {clip(item.title, small ? 30 : 40)}
              </div>
              <Price item={item} saleSize={small ? 40 : 56} />
            </div>
          </div>
        ))}
      </div>

      <Footer kind={kind} />
    </div>
  );
}

export async function renderPostImage(request: PostImageRequest): Promise<ImageResponse> {
  const posters = await resolvePosterUrls(
    request.items.map((item) => item.appId ?? "").filter(Boolean),
  );

  const [fonts, arts] = await Promise.all([
    loadPostImageFonts(),
    Promise.all(
      request.items.map(async (item): Promise<Art> => {
        const posterUrl = (item.appId ? posters.get(item.appId) : undefined) ?? item.poster;
        if (posterUrl) {
          const src = await loadCoverDataUrl(posterUrl);
          if (src) return { src, portrait: true };
        }
        return { src: await loadCoverDataUrl(item.cover), portrait: false };
      }),
    ),
  ]);

  return new ImageResponse(
    request.layout === "single" ? (
      <SingleLayout item={request.items[0]} art={arts[0]} kind={request.kind} />
    ) : (
      <RoundupLayout items={request.items} arts={arts} kind={request.kind} />
    ),
    { ...POST_IMAGE_SIZE, fonts },
  );
}

/* ---------- รูปตัวอย่างลิงก์ (Open Graph) 1200×630 สำหรับหน้าเกม ---------- */

export const LINK_PREVIEW_SIZE = { width: 1200, height: 630 } as const;

function LinkPreviewLayout({ item, art }: { item: PostImageItem; art: Art }) {
  const { width: OW, height: OH } = LINK_PREVIEW_SIZE;
  const artWidth = art.portrait ? 420 : 560;
  const artHeight = art.portrait ? 630 : 262;
  const longTitle = Array.from(item.title).length > 24;

  return (
    <div
      style={{
        width: OW,
        height: OH,
        display: "flex",
        position: "relative",
        backgroundImage: `linear-gradient(150deg, #263042 0%, ${C.bg} 50%, ${C.bgDeep} 100%)`,
      }}
    >
      <div
        style={{
          display: "flex",
          position: "absolute",
          bottom: -320,
          left: -220,
          width: 900,
          height: 760,
          backgroundImage: "radial-gradient(circle, rgba(245,130,47,0.26) 0%, rgba(245,130,47,0) 65%)",
        }}
      />

      {/* ภาพเกม: ปกแนวตั้งชิดขวาเต็มความสูง / ปกแนวนอนวางเป็นการ์ด */}
      <div
        style={{
          display: "flex",
          position: "absolute",
          right: art.portrait ? 0 : 48,
          top: art.portrait ? 0 : (OH - artHeight) / 2,
          borderRadius: art.portrait ? 0 : 20,
          overflow: "hidden",
          border: art.portrait ? "none" : "2px solid rgba(255,255,255,0.16)",
        }}
      >
        <ArtImage art={art} width={artWidth} height={artHeight} />
        {art.portrait && (
          <div
            style={{
              display: "flex",
              position: "absolute",
              top: 0,
              left: 0,
              width: artWidth,
              height: artHeight,
              backgroundImage: `linear-gradient(90deg, ${C.bg} 0%, rgba(16,20,28,0) 28%)`,
            }}
          />
        )}
      </div>

      <div
        style={{
          width: OW - artWidth - (art.portrait ? 0 : 48),
          height: OH,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "48px 40px 44px 56px",
          position: "relative",
        }}
      >
        <div style={{ display: "flex" }}>
          <Brand size={0.85} />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              display: "flex",
              fontSize: longTitle ? 52 : 64,
              fontWeight: 800,
              lineHeight: 1.12,
              color: C.cream,
            }}
          >
            {clip(item.title, 46)}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
            <Price item={item} saleSize={Array.from(item.sale).length > 8 ? 76 : 92} />
          </div>
          {item.note && (
            <div style={{ display: "flex" }}>
              <Pill tone="glass">{item.note}</Pill>
            </div>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          {item.discountPercent > 0 && (
            <DiscountSticker percent={item.discountPercent} size={64} rotate={-5} />
          )}
          <div style={{ display: "flex", fontSize: 26, color: C.dim }}>ราคาร้าน Steam ไทย</div>
        </div>
      </div>
    </div>
  );
}

export async function renderLinkPreview(item: PostImageItem): Promise<ImageResponse> {
  const posters = await resolvePosterUrls(item.appId ? [item.appId] : []);
  const posterUrl = item.appId ? posters.get(item.appId) : undefined;

  const [fonts, art] = await Promise.all([
    loadPostImageFonts(),
    (async (): Promise<Art> => {
      if (posterUrl) {
        const src = await loadCoverDataUrl(posterUrl);
        if (src) return { src, portrait: true };
      }
      return { src: await loadCoverDataUrl(item.cover), portrait: false };
    })(),
  ]);

  return new ImageResponse(<LinkPreviewLayout item={item} art={art} />, {
    ...LINK_PREVIEW_SIZE,
    fonts,
  });
}
