import { siteConfig } from "@/config/site";
import { formatFreeWindow, STORE_NAME } from "@/lib/freeGames/format";
import type { FreeGame } from "@/lib/freeGames/types";
import { PERSONA } from "./facebookPost";

function describeGame(game: FreeGame): string {
  const lines = [
    `- ชื่อเกม: ${game.mystery ? `${game.title} (Epic ยังไม่เปิดเผยชื่อเกม)` : game.title}`,
    `- ร้าน: ${STORE_NAME[game.store]} (PC)`,
    `- สถานะ: ${game.status === "now" ? "กดรับฟรีได้แล้วตอนนี้ รับแล้วเก็บถาวร" : "ยังไม่เริ่มแจก"}`,
  ];
  const window = formatFreeWindow(game);
  if (window) lines.push(`- ${window} (เวลาไทย)`);
  if (game.normalPrice) lines.push(`- ราคาปกติ: ${game.normalPrice}`);
  if (game.description) lines.push(`- คำโปรยจากร้าน: ${game.description}`);
  lines.push(`- ลิงก์กดรับ: ${game.storeUrl}`);
  return lines.join("\n");
}

const FACT_RULE =
  "เล่าเกมจากข้อมูลที่ให้เท่านั้น ห้ามแต่งแนวเกม เนื้อเรื่อง หรือวันแจกขึ้นเอง ถ้าเป็นเกมลับ ห้ามเดาชื่อเกม";

const hashtags = (games: FreeGame[]) => {
  const tags = [`#${siteConfig.facebookPageName}`, "#เกมฟรี", "#แจกเกมฟรี"];
  if (games.some((game) => game.store === "epic")) tags.push("#EpicGames");
  if (games.some((game) => game.store === "steam")) tags.push("#Steam");
  return tags.join(" ");
};

/** Prompt โพสต์บอกข่าวเกมแจกฟรี 1 เกม */
export function buildFreeGamePrompt(game: FreeGame): string {
  return `${PERSONA}

ช่วยเขียนโพสต์ Facebook บอกข่าวเกม PC แจกฟรี 1 โพสต์

ข้อมูลเกม
${describeGame(game)}

เงื่อนไขการเขียน
1. เปิดด้วยประโยคสั้น ๆ ชวนรีบไปกดรับ บอกให้ชัดว่าฟรีบนร้านไหน และ${game.status === "now" ? "หมดเขตเมื่อไหร่" : "เริ่มแจกเมื่อไหร่ ชวนตั้งเตือนไว้"}
2. ถ้ามีราคาปกติ ให้บอกว่าปกติราคาเท่าไหร่ จะได้เห็นว่าคุ้ม
3. ${FACT_RULE}
4. ย้ำว่ากดรับแล้วเกมเป็นของเราถาวร และชวนแท็กเพื่อนมารับด้วยกัน
5. วางลิงก์กดรับไว้บรรทัดสุดท้ายก่อนแฮชแท็ก
6. ความยาวไม่เกิน 7 บรรทัด ใช้อีโมจิพอประมาณ ไม่ใช้คำหยาบ
7. ปิดท้ายด้วยแฮชแท็ก 3-5 อัน โดยต้องมี ${hashtags([game])}

ตอบกลับมาเฉพาะตัวโพสต์ที่พร้อมคัดลอกไปวางได้เลย`;
}

/** Prompt โพสต์รวมเกมแจกฟรีหลายเกม */
export function buildFreeGamesRoundupPrompt(games: FreeGame[]): string {
  const blocks = games
    .map((game, index) => `เกมที่ ${index + 1}\n${describeGame(game)}`)
    .join("\n\n");

  return `${PERSONA}

ช่วยเขียนโพสต์ Facebook แบบ "สรุปเกมแจกฟรี" จากรายการเกม ${games.length} เกมด้านล่าง

${blocks}

เงื่อนไขการเขียน
1. เปิดด้วยประโยคสั้น ๆ ว่ามีเกมแจกฟรีกี่เกม
2. แยกให้ชัดระหว่างเกมที่กดรับได้แล้ว กับเกมที่ยังไม่เริ่มแจก ไล่ทีละเกม ข้อละ 1-2 บรรทัด: ชื่อเกม ร้าน วันหมดเขตหรือวันเริ่มแจก และลิงก์กดรับ
3. ${FACT_RULE}
4. ปิดด้วยการชวนแท็กเพื่อนมารับด้วยกัน
5. ใช้อีโมจิพอประมาณ ไม่ใช้คำหยาบ และปิดท้ายด้วยแฮชแท็ก 3-5 อัน โดยต้องมี ${hashtags(games)}

ตอบกลับมาเฉพาะตัวโพสต์ที่พร้อมคัดลอกไปวางได้เลย`;
}
