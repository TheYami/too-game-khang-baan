/** ข้อมูลที่หน้าแอดมินส่งไปวาดรูปโพสต์ — ส่งเป็นข้อความที่จัดรูปแล้ว รูปจะได้ตรงกับการ์ดเป๊ะ */
export interface PostImageItem {
  title: string;
  /** URL รูปปกแนวนอน (ต้องเป็นโดเมนของ Steam/CheapShark) — ใช้เมื่อหาภาพแนวตั้งไม่ได้ */
  cover: string;
  /** รหัสเกมบน Steam — เซิร์ฟเวอร์ใช้หาภาพปกแนวตั้ง 600×900 ของเกม */
  appId?: string;
  /** URL ภาพปกแนวตั้งโดยตรง (เช่น Epic) — ใช้เมื่อไม่มี appId */
  poster?: string;
  /** ราคาที่จัดรูปแล้ว เช่น "฿474.75" หรือ "ฟรี" */
  sale: string;
  normal: string;
  discountPercent: number;
  /** บรรทัดเสริมใต้ราคา เช่น "รีวิว 92%" หรือ "โปรถึง 16 ธ.ค. 2569 01:00 น." */
  note?: string;
}

export type PostImageKind = "deal" | "new" | "upcoming" | "free";

export interface PostImageRequest {
  layout: "single" | "roundup";
  kind: PostImageKind;
  items: PostImageItem[];
}

export const POST_IMAGE_SIZE = { width: 1080, height: 1350 } as const;
export const MAX_ROUNDUP_ITEMS = 6;
