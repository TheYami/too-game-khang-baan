import type { Metadata } from "next";
import { AdminLogin } from "@/components/AdminLogin";
import { LogoutButton } from "@/components/LogoutButton";
import { NewReleasesScreen } from "@/components/NewReleasesScreen";
import { isAdminAuthed } from "@/lib/auth/adminSession";

export const metadata: Metadata = {
  title: "เกมออกใหม่ · แอดมิน",
  robots: { index: false, follow: false },
};

export default async function AdminNewReleasesPage() {
  if (!(await isAdminAuthed())) return <AdminLogin />;

  // ไม่ส่งรายการตั้งต้น ให้หน้าจอดึงจาก /api/new-releases เอง หน้าแอดมินจะได้ไม่ต้องรอ Steam ก่อนขึ้น
  return <NewReleasesScreen mode="admin" headerAction={<LogoutButton />} />;
}
