import { DealsScreen } from "@/components/DealsScreen";
import { getDeals } from "@/lib/deals/home";

// สร้างหน้าใหม่เบื้องหลังทุก 5 นาที
export const revalidate = 300;

export default async function HomePage() {
  // เกมลดราคาหน้าแรกจากร้าน Steam ไทย มีราคาบาทติดมาเลย จึงโชว์ราคาบาทได้ตั้งแต่แรก
  const { deals, hasMore } = await getDeals();
  return <DealsScreen mode="public" initialDeals={deals} initialHasMore={hasMore} />;
}
