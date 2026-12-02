"use client";

import { useEffect, useMemo, useRef } from "react";
import { canShareFile, saveBlob } from "@/lib/postImage/client";

export interface PostImagePreviewData {
  blob: Blob;
  url: string;
  fileName: string;
}

/** หน้าต่างพรีวิวรูปโพสต์: ดูรูปก่อน แล้วเลือกดาวน์โหลดหรือแชร์ */
export function PostImagePreview({
  image,
  onClose,
}: {
  image: PostImagePreviewData | null;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (image && !dialog.open) dialog.showModal();
    if (!image && dialog.open) dialog.close();
  }, [image]);

  const file = useMemo(
    () =>
      image ? new File([image.blob], image.fileName, { type: "image/png" }) : null,
    [image],
  );
  const shareable = file !== null && canShareFile(file);

  const share = async () => {
    if (!file) return;
    try {
      await navigator.share({ files: [file] });
    } catch {
      // ผู้ใช้กดยกเลิก
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      aria-label="รูปโพสต์"
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border-2 border-gold-400 bg-cabinet-900 p-0 text-cream shadow-2xl shadow-black/60 backdrop:bg-black/75 backdrop:backdrop-blur-sm"
    >
      {image && (
        <div className="flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold">รูปโพสต์</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิด"
              className="grid size-11 place-items-center rounded-full text-cream-dim hover:bg-cabinet-700 hover:text-cream"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-5" aria-hidden>
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image.url}
            alt="รูปโพสต์"
            className="max-h-[65vh] w-full rounded-xl object-contain"
          />

          <div className={`grid gap-2 ${shareable ? "grid-cols-2" : "grid-cols-1"}`}>
            <button
              type="button"
              onClick={() => saveBlob(image.url, image.fileName)}
              className="h-12 rounded-xl bg-gold-400 text-sm font-bold text-cabinet-950 transition hover:bg-gold-300 active:translate-y-0.5"
            >
              ดาวน์โหลด
            </button>
            {shareable && (
              <button
                type="button"
                onClick={() => void share()}
                className="h-12 rounded-xl border-2 border-gold-400 text-sm font-bold text-gold-300 transition hover:bg-gold-400/10 active:translate-y-0.5"
              >
                แชร์
              </button>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
