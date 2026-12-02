"use client";

/** แถบเครื่องมือโพสต์รวมของแอดมิน: Prompt รวม + รูปรวม + ล้างเกมที่เลือก */
export function RoundupToolbar({
  selectedCount,
  imageCount,
  imageBusy,
  onCopyPrompt,
  onDownloadImage,
  onClearSelection,
}: {
  selectedCount: number;
  imageCount: number;
  imageBusy: boolean;
  onCopyPrompt: () => void;
  onDownloadImage: () => void;
  onClearSelection: () => void;
}) {
  const buttonClass =
    "h-11 rounded-xl border border-gold-400/60 px-4 text-sm font-semibold text-gold-300 transition hover:bg-gold-400/10 disabled:opacity-60";

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <button type="button" onClick={onCopyPrompt} className={buttonClass}>
        {selectedCount > 0 ? `Prompt รวม ${selectedCount} เกมที่เลือก` : "คัดลอก Prompt รวม"}
      </button>
      <button
        type="button"
        onClick={onDownloadImage}
        disabled={imageBusy}
        className={buttonClass}
      >
        {imageBusy ? "กำลังทำรูป" : `รูปรวม ${imageCount} เกม`}
      </button>
      {selectedCount > 0 && (
        <button
          type="button"
          onClick={onClearSelection}
          className="h-11 rounded-xl px-3 text-sm text-cream-dim transition hover:text-cream"
        >
          ล้างที่เลือก
        </button>
      )}
    </div>
  );
}
