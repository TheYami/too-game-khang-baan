"use client";

import { useEffect, useState } from "react";

/**
 * เวลาปัจจุบันที่อัปเดตเองทุกนาที — null จนกว่าจะ mount
 * (หน้าดีล cache ฝั่งเซิร์ฟเวอร์ ถ้านับเวลาตอน render จะได้ค่าเก่าและ hydrate ไม่ตรง)
 */
export function useNow(intervalMs = 60_000): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}
