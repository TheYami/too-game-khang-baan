import { DealsScreen } from "@/components/DealsScreen";
import { getHomeDeals } from "@/lib/deals/home";

// สร้างหน้าใหม่เบื้องหลังทุก 5 นาที
export const revalidate = 300;

export default async function HomePage() {
  // เกมฮิตลดราคาจาก Steam ไทย มีราคาบาทติดมาเลย หน้าแรกจึงโชว์ราคาบาทได้ตั้งแต่แรก
  const initialDeals = await getHomeDeals();
  return <DealsScreen mode="public" initialDeals={initialDeals} />;
}
