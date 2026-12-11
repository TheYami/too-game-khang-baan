import type { Metadata } from "next";
import { AdminLogin } from "@/components/AdminLogin";
import { LogoutButton } from "@/components/LogoutButton";
import { NintendoScreen } from "@/components/NintendoScreen";
import { isAdminAuthed } from "@/lib/auth/adminSession";

export const metadata: Metadata = {
  title: "เกม Nintendo · แอดมิน",
  robots: { index: false, follow: false },
};

export default async function AdminNintendoPage() {
  if (!(await isAdminAuthed())) return <AdminLogin />;
  return <NintendoScreen mode="admin" headerAction={<LogoutButton />} />;
}
