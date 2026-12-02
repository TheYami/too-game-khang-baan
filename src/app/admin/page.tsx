import type { Metadata } from "next";
import { AdminLogin } from "@/components/AdminLogin";
import { DealsScreen } from "@/components/DealsScreen";
import { LogoutButton } from "@/components/LogoutButton";
import { isAdminAuthed } from "@/lib/auth/adminSession";

export const metadata: Metadata = {
  title: "เครื่องมือแอดมิน",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  if (!(await isAdminAuthed())) return <AdminLogin />;

  return <DealsScreen mode="admin" headerAction={<LogoutButton />} />;
}
