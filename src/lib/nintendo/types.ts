/** ความละเอียดของวันวางขายที่ Nintendo ประกาศ */
export type ReleasePrecision = "day" | "month" | "year" | "tbd";

export interface UpcomingGame {
  id: string;
  title: string;
  /** ภาพปก 16:9 (null = Nintendo ยังไม่มีรูป) */
  cover: string | null;
  storeUrl: string;
  /** YYYY-MM-DD — ถ้าประกาศแค่เดือน/ปี จะเป็นวันสุดท้ายของช่วงนั้น, tbd = null */
  releaseDate: string | null;
  precision: ReleasePrecision;
  systems: string[];
  publisher: string;
  isFirstParty: boolean;
  genres: string[];
  description: string;
}
