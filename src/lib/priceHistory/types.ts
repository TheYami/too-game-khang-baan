/** ราคาต่ำสุดที่เราเคยเห็นบน Steam ไทยของเกมหนึ่ง (บาท) */
export interface PriceLow {
  /** ราคาขายต่ำสุดที่เห็น */
  sale: number;
  /** ส่วนลด (%) ตอนนั้น */
  discountPercent: number;
  /** วันที่เห็นราคานั้นครั้งล่าสุด (unix วินาที) */
  at: number;
  /** เริ่มเก็บราคาเกมนี้ตั้งแต่ (unix วินาที) */
  since: number;
}
