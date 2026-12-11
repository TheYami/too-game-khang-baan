import type { Metadata } from "next";
import { AdminLogin } from "@/components/AdminLogin";
import { FreeGamesScreen } from "@/components/FreeGamesScreen";
import { LogoutButton } from "@/components/LogoutButton";
import { isAdminAuthed } from "@/lib/auth/adminSession";

export const metadata: Metadata = {
  title: "เกมแจกฟรี · แอดมิน",
  robots: { index: false, follow: false },
};

export default async function AdminFreeGamesPage() {
  if (!(await isAdminAuthed())) return <AdminLogin />;
  return <FreeGamesScreen mode="admin" headerAction={<LogoutButton />} />;
}
