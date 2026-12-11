import { siteConfig } from "@/config/site";
import { formatUpcomingDate, shortSystems } from "@/lib/nintendo/format";
import type { UpcomingGame } from "@/lib/nintendo/types";
import { PERSONA } from "./facebookPost";

function describeGame(game: UpcomingGame): string {
  const lines = [
    `- ชื่อเกม: ${game.title}`,
    `- เครื่อง: ${game.systems.join(", ") || "Nintendo Switch"}`,
    `- วันวางขาย: ${formatUpcomingDate(game)} (ตามที่ Nintendo ประกาศ)`,
  ];
  if (game.publisher) lines.push(`- ค่ายเกม: ${game.publisher}`);
  if (game.genres.length > 0) lines.push(`- แนวเกม: ${game.genres.join(", ")}`);
  if (game.description) lines.push(`- คำโปรยจาก Nintendo: ${game.description}`);
  lines.push(`- ลิงก์หน้าเกม: ${game.storeUrl}`);
  return lines.join("\n");
}

const FACT_RULE =
  "เล่าเกมจากแนวเกมและคำโปรยที่ให้เท่านั้น ห้ามแต่งฟีเจอร์ เนื้อเรื่อง ราคา หรือวันวางขายขึ้นเอง ถ้าวันวางขายบอกแค่เดือนหรือปี ห้ามระบุวันที่เอง";

const hashtags = (games: UpcomingGame[]) => {
  const tags = [`#${siteConfig.facebookPageName}`, "#เกมใหม่", "#NintendoSwitch"];
  if (games.some((game) => shortSystems(game).includes("Switch 2"))) tags.push("#NintendoSwitch2");
  return tags.join(" ");
};

/** Prompt โพสต์บอกข่าวเกม Nintendo ที่กำลังจะวางขาย 1 เกม */
export function buildUpcomingPrompt(game: UpcomingGame): string {
  return `${PERSONA}

ช่วยเขียนโพสต์ Facebook บอกข่าวเกม Nintendo ที่กำลังจะวางขาย 1 โพสต์

ข้อมูลเกม
${describeGame(game)}

เงื่อนไขการเขียน
1. เปิดด้วยประโยคสั้น ๆ ชวนตื่นเต้นว่าเกมนี้กำลังจะมา พร้อมบอกวันวางขายให้ชัด
2. เล่าสั้น ๆ ว่าเป็นเกมแนวไหน น่ารอเพราะอะไร เหมาะกับใคร ${FACT_RULE}
3. ชวนคนอ่านคอมเมนต์ว่ารอเล่นเกมนี้ไหม หรือแท็กเพื่อนที่เป็นแฟนเกมนี้
4. วางลิงก์หน้าเกมไว้บรรทัดสุดท้ายก่อนแฮชแท็ก
5. ความยาวไม่เกิน 8 บรรทัด ใช้อีโมจิพอประมาณ ไม่ใช้คำหยาบ
6. ปิดท้ายด้วยแฮชแท็ก 3-5 อัน โดยต้องมี ${hashtags([game])}

ตอบกลับมาเฉพาะตัวโพสต์ที่พร้อมคัดลอกไปวางได้เลย`;
}

/** Prompt โพสต์รวมเกม Nintendo ที่กำลังจะวางขายหลายเกม */
export function buildUpcomingRoundupPrompt(games: UpcomingGame[]): string {
  const blocks = games
    .map((game, index) => `เกมที่ ${index + 1}\n${describeGame(game)}`)
    .join("\n\n");

  return `${PERSONA}

ช่วยเขียนโพสต์ Facebook แบบ "เกม Nintendo ที่กำลังจะมา" จากรายการเกม ${games.length} เกมด้านล่าง

${blocks}

เงื่อนไขการเขียน
1. เปิดด้วยประโยคสั้น ๆ ว่ามีเกม Nintendo น่ารอกำลังจะมากี่เกม
2. ไล่ทีละเกมตามวันวางขาย ข้อละ 1-2 บรรทัด: ชื่อเกม เครื่อง วันวางขาย และจุดน่ารอสั้น ๆ
3. ${FACT_RULE}
4. ปิดด้วยคำถามชวนคอมเมนต์ว่ารอเกมไหนที่สุด
5. ใช้อีโมจิพอประมาณ ไม่ใช้คำหยาบ และปิดท้ายด้วยแฮชแท็ก 3-5 อัน โดยต้องมี ${hashtags(games)}

ตอบกลับมาเฉพาะตัวโพสต์ที่พร้อมคัดลอกไปวางได้เลย`;
}
