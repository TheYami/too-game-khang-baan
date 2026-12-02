"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { PostImagePreviewData } from "@/components/PostImagePreview";
import { useToast } from "@/components/ToastProvider";
import { fetchPostImage, toFileName } from "@/lib/postImage/client";
import {
  MAX_ROUNDUP_ITEMS,
  type PostImageItem,
  type PostImageKind,
  type PostImageRequest,
} from "@/lib/postImage/types";

/**
 * การเลือกเกมและดาวน์โหลดรูปโพสต์ของหน้าแอดมิน
 * รูปรวมใช้เกมที่เลือกไว้ (ตามลำดับบนหน้า) ไม่ได้เลือกเลย = ใช้เกมแรก ๆ บนหน้าแทน
 */
export function usePostImages<T>(
  list: T[],
  getId: (item: T) => string,
  getTitle: (item: T) => string,
  toPostItem: (item: T) => PostImageItem,
  kind: PostImageKind,
) {
  const toast = useToast();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [busyKey, setBusyKey] = useState<string | null>(null);

  // เกมที่เลือกแต่หลุดจากรายการไปแล้ว (เช่น เปลี่ยนตัวกรอง) ไม่นับ
  const selectedInList = useMemo(
    () => list.filter((item) => selectedIds.has(getId(item))),
    [list, selectedIds, getId],
  );
  const roundupItems =
    selectedInList.length > 0 ? selectedInList : list.slice(0, MAX_ROUNDUP_ITEMS);

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const [preview, setPreview] = useState<PostImagePreviewData | null>(null);

  // ปิดพรีวิวแล้วคืนหน่วยความจำของรูป
  useEffect(() => {
    if (!preview) return;
    return () => URL.revokeObjectURL(preview.url);
  }, [preview]);

  const run = useCallback(
    async (key: string, request: PostImageRequest, name: string) => {
      setBusyKey(key);
      const blob = await fetchPostImage(request);
      setBusyKey(null);
      if (!blob) {
        toast.show("ทำรูปไม่สำเร็จ ลองอีกครั้ง", "error");
        return;
      }
      setPreview({ blob, url: URL.createObjectURL(blob), fileName: toFileName(name) });
    },
    [toast],
  );

  const downloadSingle = useCallback(
    (item: T) =>
      run(
        getId(item),
        { layout: "single", kind, items: [toPostItem(item)] },
        getTitle(item),
      ),
    [run, getId, getTitle, toPostItem, kind],
  );

  const downloadRoundup = useCallback(
    () =>
      run(
        "roundup",
        { layout: "roundup", kind, items: roundupItems.map(toPostItem) },
        kind === "new" ? "เกมออกใหม่วันนี้" : "ดีลเด็ดวันนี้",
      ),
    [run, kind, roundupItems, toPostItem],
  );

  return {
    /** เกมที่เลือกไว้ ตามลำดับบนหน้า */
    selectedList: selectedInList,
    selectedIds,
    roundupCount: roundupItems.length,
    roundupBusy: busyKey === "roundup",
    isBusy: (item: T) => busyKey === getId(item),
    selectFull: selectedInList.length >= MAX_ROUNDUP_ITEMS,
    toggleSelect,
    clearSelection: () => setSelectedIds(new Set()),
    downloadSingle,
    downloadRoundup,
    preview,
    closePreview: () => setPreview(null),
  };
}
