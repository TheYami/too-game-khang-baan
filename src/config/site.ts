/**
 * ค่าตั้งทั้งหมดของแอปอยู่ไฟล์นี้ไฟล์เดียว
 * แก้ชื่อเพจ / Affiliate Tag / เงื่อนไขการดึงดีล ได้ที่นี่โดยไม่ต้องแตะโค้ดส่วนอื่น
 */

export const siteConfig = {
  name: "ตู้เกมข้างบ้าน",
  tagline: "ชี้เป้าเกม PC ลดโหด",
  description:
    "รวมดีลเกม PC บน Steam ที่กำลังลดราคาหนัก ๆ อัปเดตตลอด ชี้เป้าให้ลูกเพจตู้เกมข้างบ้าน",
  /** ชื่อเพจ Facebook ที่ใช้ใน Prompt */
  facebookPageName: "ตู้เกมข้างบ้าน",
  /** ไม่ได้ตั้ง NEXT_PUBLIC_SITE_URL บน Vercel = ใช้โดเมน production ที่ Vercel ให้มา (รูปตัวอย่างลิงก์ต้องเป็น URL เต็ม) */
  url:
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000"),
  themeColor: "#161b26",
  backgroundColor: "#161b26",
} as const;

export const affiliateConfig = {
  /** Affiliate Tag ของเพจ — ตั้งผ่าน env หรือแก้ค่าหลัง ?? ตรงนี้ได้เลย เว้นว่าง = ไม่ต่อท้ายลิงก์ */
  tag: process.env.NEXT_PUBLIC_AFFILIATE_TAG ?? "",
  /** ชื่อ query parameter ที่เครือข่าย affiliate ของคุณใช้ */
  paramName: "ref",
  /**
   * ปลายทางของปุ่ม "ดูดีล / ซื้อเกม"
   * - "cheapshark" = ลิงก์ redirect ของ CheapShark (พาไปหน้าร้านพร้อมราคาดีล)
   * - "steam"      = หน้าร้าน Steam ของเกมโดยตรง
   */
  linkTarget: "cheapshark" as "cheapshark" | "steam",
} as const;

export const dealsConfig = {
  apiBaseUrl: "https://www.cheapshark.com/api/1.0",
  /** CheapShark ปฏิเสธคำขอฝั่งเซิร์ฟเวอร์ที่ไม่ระบุตัวตน จึงต้องส่งชื่อ client ไปด้วย */
  userAgent: "TooGameKhangBaan/1.0 (Next.js deals site)",
  /** 1 = Steam */
  storeID: "1",
  /** ราคา USD สูงสุด — CheapShark ถือว่า 50 = ไม่จำกัด (ต้องไม่จำกัด ไม่งั้นเกม AAA ที่ลดแล้วยังแพงจะหายไป) */
  upperPrice: 50,
  /**
   * การเรียงลำดับเริ่มต้น: "recommended" | "savings" | "reviews" | "price"
   * recommended = ลำดับเกมฮิตของ Steam (หน้าแรก) หรือคะแนน Metacritic (ตอนค้นหา/กรองลดโหด)
   */
  defaultSort: "recommended",
  /**
   * คะแนนรีวิว Steam ขั้นต่ำของรายการปกติ กันเกมที่ไม่มีใครรู้จักมาบังเกมดัง
   * (ไม่ใช้ตอนค้นหาด้วยชื่อ เพื่อให้หาเกมไหนก็เจอ) — ตั้ง 0 = ไม่กรอง
   */
  minSteamRating: 75,
  pageSize: 20,
  /** อายุ cache ของหน้าแรกฝั่งเซิร์ฟเวอร์ (วินาที) */
  revalidateSeconds: 300,
  /** ดึงใหม่อัตโนมัติขณะเปิดหน้าค้างไว้ (มิลลิวินาที) */
  autoRefreshMs: 5 * 60 * 1000,
} as const;

/** รายการหลักของหน้าแรก: เกมที่กำลังลดราคาบนร้าน Steam ไทย เรียงตามยอดขาย */
export const featuredConfig = {
  /** ภาษาของข้อความที่ Steam ส่งมา (ชื่อเกม แนวเกม ป้ายรีวิว) */
  language: "thai",
  revalidateSeconds: 600,
  /** ป้ายบนการ์ดของเกมขายดีอันดับต้น ๆ */
  badgeLabel: "🔥 เกมฮิตลดราคา",
  /** ติดป้ายให้เกมขายดี N อันดับแรกของรายการ */
  hotRankLimit: 10,
  /**
   * ตัดเกมที่มีเนื้อหาทางเพศออก (รหัสคำอธิบายเนื้อหาของ Steam)
   * 3 = เนื้อหาทางเพศสำหรับผู้ใหญ่เท่านั้น, 4 = ภาพโป๊/เนื้อหาทางเพศบ่อยครั้ง
   */
  excludedContentDescriptors: [3, 4],
} as const;

/** หน้า "เกมออกใหม่": รายการ New Releases ของหน้าร้าน Steam */
export const newReleasesConfig = {
  /** อายุ cache ของรายการเกมออกใหม่ (วินาที) */
  revalidateSeconds: 1800,
  /** รายละเอียดเกม (วันวางขาย แนวเกม ผู้พัฒนา) แทบไม่เปลี่ยน จึงเก็บนานกว่า */
  detailsRevalidateSeconds: 24 * 60 * 60,
  /**
   * เขตเวลาที่ใช้โชว์วันวางขายและนับ "วันนี้" — ตรงกับแอป Steam ของคนไทย
   * (หน้าเว็บ Steam โชว์วันที่ตามเวลาสหรัฐฯ เกมที่ออกตีหนึ่งเวลาไทยจึงช้ากว่าหนึ่งวัน)
   */
  timeZone: "Asia/Bangkok",
  badgeLabel: "🆕 วางขายวันแรก",
} as const;

/** ราคาหน้าร้าน Steam ตามประเทศ — ใช้โชว์ราคาบาทแทน USD */
export const steamConfig = {
  /** รหัสประเทศของร้าน Steam ที่ลูกเพจใช้ซื้อ */
  countryCode: "th",
  /** สัญลักษณ์ที่โชว์หน้าราคา */
  currencySymbol: "฿",
  /** Steam ให้ cache ราคาได้ 1 ชั่วโมง เราเก็บ 10 นาทีเพื่อให้ราคาสดกว่า */
  revalidateSeconds: 600,
  maxAppsPerRequest: 60,
  /** ใช้เทียบราคาเฉพาะเกมที่ Steam ไม่มีราคาบาทให้ (ไม่เคยโชว์ให้ผู้ใช้เห็น) */
  approxThbPerUsd: 35,
} as const;

/** ฟีเจอร์ "สุ่มเกมน่าเล่น" */
export const gachaConfig = {
  /** สุ่มจากเกมที่คะแนนรีวิว Steam ไม่ต่ำกว่านี้ */
  minSteamRating: 80,
  /** ต้องมีคนรีวิวอย่างน้อยเท่านี้ กันเกมที่มีรีวิวไม่กี่อันแต่ได้ 100% */
  minReviewCount: 200,
  /** สุ่มจากเกมขายดีที่ลดราคาอยู่ N อันดับแรกของร้าน Steam ไทย */
  poolSize: 300,
  /** ตัวเลือกงบเป็นบาท — เพิ่ม/ลดได้ตามใจ */
  budgetsThb: [150, 300],
  /** เวลาที่ลูกเต๋าหมุนก่อนเฉลยเกม (มิลลิวินาที) */
  rollMs: 1100,
} as const;

/** เกณฑ์ของปุ่มกรองด่วน */
export const quickFilterThresholds = {
  bigDiscountPercent: 75,
  goodRatingPercent: 80,
  /** เกณฑ์ "ราคาถูก" เป็นบาท ตามราคาร้าน Steam ไทย */
  cheapPriceThb: 150,
  /** ใช้เฉพาะเกมที่ Steam ไม่มีราคาบาทให้ */
  cheapPriceUsd: 5,
  /** โปรที่เหลือไม่เกินกี่ชั่วโมงนับว่า "ใกล้หมดโปร" (ป้ายสีแดง + ตัวกรอง) */
  endingSoonHours: 48,
} as const;

export const nintendoConfig = {
  /** อายุ cache ของรายการเกม Nintendo ที่กำลังจะวางขาย (วินาที) — ตารางวางขายเปลี่ยนไม่บ่อย */
  revalidateSeconds: 3 * 60 * 60,
  /**
   * ใช้ระบบค้นหาของ Nintendo ยุโรป เพราะเปิดให้อ่านได้โดยไม่ต้องใช้ key และมีชื่อเกมภาษาอังกฤษ
   * (ไม่มี eShop ไทย) วันวางขายจึงเป็นของโซนยุโรป ซึ่งส่วนใหญ่ตรงกับโซนอื่น
   */
  searchUrl: "https://searching.nintendo-europe.com/en/select",
  storeBase: "https://www.nintendo.com",
  maxGames: 200,
  timeZone: "Asia/Bangkok",
  /** ค่ายที่นับเป็นเกมของ Nintendo เอง */
  firstPartyPublishers: ["Nintendo", "The Pokémon Company"],
} as const;

export const priceHistoryConfig = {
  /** เก็บราคาเกมขายดีที่ลดราคาอยู่กี่อันดับแรกต่อวัน (ทีละ 100) */
  trackTopGames: 1000,
  /** เก็บมาไม่ถึงกี่วัน ยังไม่ขึ้นป้าย "ถูกสุดในรอบ…" (วันแรก ๆ ทุกเกมจะถูกสุดหมด) */
  minTrackedDays: 30,
  /** อายุ cache ของราคาต่ำสุดที่อ่านจากฐานข้อมูล (วินาที) — อัปเดตวันละครั้งอยู่แล้ว */
  readRevalidateSeconds: 30 * 60,
  redisKey: "tgkb:price-low",
} as const;

export const freeGamesConfig = {
  /** ดึงรายการเกมแจกฟรีใหม่ทุก 1 ชั่วโมง (Epic เปลี่ยนเกมตอนห้าทุ่มเวลาไทย) */
  revalidateSeconds: 60 * 60,
  epicPromotionsUrl:
    "https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=th&country=TH&allowCountries=TH",
  epicStoreBase: "https://store.epicgames.com/th",
  /** ไล่หาเกมลด 100% บน Steam จากเกมลดราคาขายดีกี่อันดับแรก (ทีละ 100) */
  steamScanTop: 1000,
} as const;

export const dealTagsConfig = {
  /** ELanguage ของ Steam: 9 = ภาษาไทย */
  thaiLanguageId: 9,
  /** แท็ก Steam ที่นับว่า "เล่นกับเพื่อนได้": เล่นแบบร่วมมือกัน, ผู้เล่นหลายคน */
  friendsTagIds: [1685, 3859],
  /** หมวดผู้เล่นของ Steam ที่นับว่าเล่นกับเพื่อนได้ (ใช้ติดป้ายบนการ์ด) */
  friendsCategoryIds: [1, 9, 24, 27, 36, 37, 38, 39, 47, 48, 49],
  /** แนวเกมให้เลือก (id = แท็กของ Steam) */
  genres: [
    { id: 19, label: "แอ็กชัน" },
    { id: 21, label: "ผจญภัย" },
    { id: 122, label: "RPG" },
    { id: 9, label: "วางแผน" },
    { id: 599, label: "จำลองสถานการณ์" },
    { id: 1667, label: "สยองขวัญ" },
    { id: 1662, label: "เอาชีวิตรอด" },
    { id: 1695, label: "โลกเปิด" },
    { id: 1663, label: "ยิง FPS" },
    { id: 1743, label: "ต่อสู้" },
    { id: 699, label: "แข่งรถ" },
    { id: 701, label: "กีฬา" },
    { id: 1664, label: "ปริศนา" },
    { id: 1716, label: "โร้กไลก์" },
    { id: 29482, label: "โซลส์ไลก์" },
    { id: 597, label: "เล่นชิล" },
    { id: 492, label: "อินดี้" },
  ],
  /** ตอนกรองภาษาไทย ไล่ดูทีละกี่เกมต่อหน้า (Steam กรองภาษาไม่ได้ ต้องคัดเอง) */
  thaiScanPageSize: 100,
} as const;

export type GenreId = (typeof dealTagsConfig.genres)[number]["id"];
