"use client";

import { copyText } from "@/lib/clipboard";
import { useToast } from "./ToastProvider";

/** แชร์ลิงก์หน้านี้ — มือถือเปิดหน้าแชร์ของเครื่อง คอมพิวเตอร์คัดลอกลิงก์ */
export function ShareButton({ title, text }: { title: string; text: string }) {
  const toast = useToast();

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
      }
    }
    if (await copyText(url)) toast.show("คัดลอกลิงก์แล้ว");
    else toast.show("คัดลอกไม่สำเร็จ ลองอีกครั้ง", "error");
  };

  return (
    <button
      type="button"
      onClick={() => void share()}
      className="flex h-12 items-center justify-center gap-2 rounded-xl border border-cabinet-600 text-sm font-bold text-cream transition hover:border-ember-400 hover:text-ember-400 active:translate-y-0.5"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-5" aria-hidden>
        <circle cx="18" cy="5" r="3" />
        <circle cx="6" cy="12" r="3" />
        <circle cx="18" cy="19" r="3" />
        <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
      </svg>
      แชร์ดีลนี้ให้เพื่อน
    </button>
  );
}
