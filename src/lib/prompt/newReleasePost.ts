import { siteConfig } from "@/config/site";
import { withAffiliateTag } from "@/lib/deals/links";
import {
  formatDiscountEnd,
  formatRelease,
  getNewReleasePrice,
} from "@/lib/newReleases/format";
import type { NewRelease } from "@/lib/steam/newReleases";
import { PERSONA } from "./facebookPost";

function describeGame(game: NewRelease): string {
  const price = getNewReleasePrice(game);
  const lines = [`- ชื่อเกม: ${game.title}`, `- ร้านค้า: Steam`];

  const released = formatRelease(game);
  if (released) lines.push(`- วันวางจำหน่าย (เวลาไทย): ${released}`);
  if (!price) {
    lines.push(`- ราคา: ไม่มีข้อมูล`);
  } else if (price.sale === "ฟรี") {
    lines.push(`- ราคา: เล่นฟรี`);
  } else if (price.discountPercent > 0) {
    lines.push(
      `- ราคาปกติ: ${price.normal} (ราคาร้าน Steam ไทย)`,
      `- ราคาโปรเปิดตัว: ${price.sale} (ลด ${price.discountPercent}%)`,
    );
    if (game.discountEndsAt) {
      lines.push(`- โปรหมดเขต (เวลาไทย): ${formatDiscountEnd(game.discountEndsAt)}`);
    }
  } else {
    lines.push(`- ราคา: ${price.sale} (ราคาร้าน Steam ไทย)`);
  }
  if (game.genres.length > 0) lines.push(`- แนวเกม: ${game.genres.join(", ")}`);
  if (game.developers.length > 0) {
    lines.push(`- ผู้พัฒนา: ${game.developers.join(", ")}`);
  }
  if (game.description) lines.push(`- คำโปรยจากหน้าร้าน: ${game.description}`);
  lines.push(`- ลิงก์ร้านค้า: ${withAffiliateTag(game.storeUrl)}`);
  return lines.join("\n");
}

const FACT_RULE =
  "เล่าเกมจากแนวเกมและคำโปรยที่ให้เท่านั้น ห้ามแต่งฟีเจอร์ เนื้อเรื่อง หรือคะแนนรีวิวขึ้นเอง ใช้ตัวเลขราคาตามข้อมูลที่ให้ ห้ามแปลงสกุลเงิน";

/** Prompt โพสต์แนะนำเกมออกใหม่ 1 เกม */
export function buildNewReleasePrompt(game: NewRelease): string {
  return `${PERSONA}

ช่วยเขียนโพสต์ Facebook แนะนำเกมที่เพิ่งวางจำหน่ายบน Steam 1 โพสต์

ข้อมูลเกม
${describeGame(game)}

เงื่อนไขการเขียน
1. เปิดด้วยประโยคสั้น ๆ ที่บอกว่าเกมนี้เพิ่งออกวันแรก ให้คนเลื่อนฟีดหยุดดู
2. เล่าสั้น ๆ ว่าเป็นเกมแนวไหน เล่นแล้วได้อะไร เหมาะกับใคร ${FACT_RULE}
3. บอกราคาให้ชัด ถ้ามีโปรลดราคาเปิดตัว ให้ชวนรีบดูพร้อมบอกวันหมดโปรตามข้อมูล ถ้าไม่มีวันหมดโปรให้ ห้ามระบุเอง
4. ปิดด้วยประโยคชวนกดลิงก์ แล้ววางลิงก์ร้านค้าไว้บรรทัดสุดท้ายก่อนแฮชแท็ก
5. ความยาวไม่เกิน 8 บรรทัด ใช้อีโมจิพอประมาณ ไม่ใช้คำหยาบ
6. ปิดท้ายด้วยแฮชแท็ก 3-5 อัน โดยต้องมี #${siteConfig.facebookPageName} และ #เกมออกใหม่

ตอบกลับมาเฉพาะตัวโพสต์ที่พร้อมคัดลอกไปวางได้เลย`;
}

/** Prompt โพสต์รวมเกมออกใหม่หลายเกมในโพสต์เดียว */
export function buildNewReleasesRoundupPrompt(games: NewRelease[]): string {
  const blocks = games
    .map((game, index) => `เกมที่ ${index + 1}\n${describeGame(game)}`)
    .join("\n\n");

  return `${PERSONA}

ช่วยเขียนโพสต์ Facebook แบบ "เกมออกใหม่วันนี้บน Steam" จากรายการเกม ${games.length} เกมด้านล่าง

${blocks}

เงื่อนไขการเขียน
1. เปิดด้วยประโยคสั้น ๆ ที่บอกว่าวันนี้มีเกมใหม่ลง Steam กี่เกม
2. ไล่ทีละเกมเป็นข้อ ๆ ข้อละ 1-2 บรรทัด: ชื่อเกม แนวเกม ราคา และจุดเด่นสั้น ๆ พร้อมลิงก์ร้านค้าของเกมนั้น
3. ${FACT_RULE}
4. ปิดด้วยประโยคชวนแชร์ให้เพื่อนที่กำลังหาเกมใหม่เล่น
5. ใช้อีโมจิพอประมาณ ไม่ใช้คำหยาบ และปิดท้ายด้วยแฮชแท็ก 3-5 อัน โดยต้องมี #${siteConfig.facebookPageName} และ #เกมออกใหม่

ตอบกลับมาเฉพาะตัวโพสต์ที่พร้อมคัดลอกไปวางได้เลย`;
}
