import { dealTagsConfig } from "@/config/site";
import type { Deal } from "@/lib/cheapshark/types";

const GENRE_LABEL = new Map<number, string>(dealTagsConfig.genres.map((item) => [item.id, item.label]));

/** ชื่อแนวเกมภาษาไทยตามลำดับแท็กของ Steam (สำคัญสุดก่อน) */
export function genreLabels(deal: Deal, limit = 3): string[] {
  return (deal.genreIds ?? [])
    .map((id) => GENRE_LABEL.get(id))
    .filter((label): label is string => Boolean(label))
    .slice(0, limit);
}
