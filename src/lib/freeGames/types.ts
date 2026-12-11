export type FreeGameStore = "epic" | "steam";

/** เกมที่แจกให้เก็บถาวรฟรี (กดรับแล้วเป็นของเราเลย) */
export interface FreeGame {
  /** ไม่ซ้ำกันข้ามร้าน เช่น "epic:abc" หรือ "steam:123" */
  id: string;
  store: FreeGameStore;
  title: string;
  /** ภาพแนวนอนสำหรับการ์ด */
  cover: string | null;
  /** ภาพแนวตั้งสำหรับรูปโพสต์ (Steam ใช้ appId หาเองฝั่งเซิร์ฟเวอร์) */
  poster: string | null;
  /** รหัสเกมบน Steam — มีเฉพาะ store = "steam" */
  appId?: string;
  storeUrl: string;
  /** "now" = กดรับได้ตอนนี้, "upcoming" = จะแจกเร็ว ๆ นี้ */
  status: "now" | "upcoming";
  /** เริ่มแจก / หมดเขต (unix วินาที) */
  startsAt: number | null;
  endsAt: number | null;
  /** ราคาปกติที่จัดรูปแล้ว เช่น "฿969" (ไม่รู้ = null) */
  normalPrice: string | null;
  /** เกมลับที่ Epic ยังไม่เปิดชื่อ */
  mystery: boolean;
  description: string | null;
}
