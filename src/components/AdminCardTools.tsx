"use client";

/** สิ่งที่การ์ดเกมต้องรู้ในโหมดแอดมิน — ไม่ส่งมา = การ์ดของลูกค้า */
export interface AdminCardState {
  onCopyPrompt: () => void;
  onDownloadImage: () => void;
  imageBusy: boolean;
  selected: boolean;
  /** เลือกครบแล้ว เลือกเพิ่มไม่ได้ */
  selectDisabled: boolean;
  onToggleSelect: () => void;
}

/** ปุ่มของแอดมินบนการ์ดเกม: คัดลอก Prompt + ดาวน์โหลดรูปโพสต์ */
export function AdminCardActions({
  onCopyPrompt,
  onDownloadImage,
  imageBusy,
}: {
  onCopyPrompt: () => void;
  onDownloadImage: () => void;
  imageBusy: boolean;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <button
        type="button"
        onClick={onCopyPrompt}
        className="flex h-12 items-center justify-center gap-2 rounded-xl bg-gold-400 text-sm font-bold text-cabinet-950 transition active:translate-y-0.5 hover:bg-gold-300"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-5" aria-hidden>
          <rect x="9" y="9" width="12" height="12" rx="2" />
          <path d="M5 15V5a2 2 0 0 1 2-2h10" />
        </svg>
        คัดลอก Prompt
      </button>
      <button
        type="button"
        onClick={onDownloadImage}
        disabled={imageBusy}
        className="flex h-12 items-center justify-center gap-2 rounded-xl bg-gold-400 text-sm font-bold text-cabinet-950 transition active:translate-y-0.5 hover:bg-gold-300 disabled:opacity-60"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`size-5 ${imageBusy ? "animate-pulse" : ""}`} aria-hidden>
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="9" cy="9" r="2" />
          <path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" />
        </svg>
        {imageBusy ? "กำลังทำรูป" : "รูปโพสต์"}
      </button>
    </div>
  );
}

/** ปุ่มเลือกเกมลงรูปรวม มุมขวาบนของปก */
export function SelectToggle({
  selected,
  disabled,
  onToggle,
}: {
  selected: boolean;
  disabled: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={selected}
      aria-label="เลือกลงรูปรวม"
      onClick={onToggle}
      disabled={disabled && !selected}
      className={`absolute top-2 right-2 grid size-10 place-items-center rounded-full border-2 backdrop-blur-sm transition disabled:opacity-40 ${
        selected
          ? "border-gold-300 bg-gold-400 text-cabinet-950"
          : "border-cream/70 bg-cabinet-950/70 text-transparent hover:border-gold-300"
      }`}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="size-5" aria-hidden>
        <path d="M20 6 9 17l-5-5" />
      </svg>
    </button>
  );
}
