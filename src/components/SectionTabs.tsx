import Link from "next/link";

export type SectionId = "deals" | "new" | "free" | "nintendo";

const SECTIONS: { id: SectionId; icon: string; label: string; path: string }[] = [
  { id: "deals", icon: "🔥", label: "ลดราคา", path: "" },
  { id: "new", icon: "🆕", label: "ออกใหม่", path: "/new" },
  { id: "free", icon: "🎁", label: "แจกฟรี", path: "/free" },
  { id: "nintendo", icon: "🎮", label: "Nintendo", path: "/nintendo" },
];

/** สลับระหว่างหน้าเกมลดราคา เกมออกใหม่ เกมแจกฟรี และเกม Nintendo — ฝั่งแอดมินอยู่ใต้ /admin */
export function SectionTabs({
  active,
  mode,
}: {
  active: SectionId;
  mode: "public" | "admin";
}) {
  const base = mode === "admin" ? "/admin" : "";

  return (
    <nav className="grid grid-cols-4 gap-1 rounded-xl border border-cabinet-700 bg-cabinet-950/60 p-1">
      {SECTIONS.map((section) => {
        const isActive = section.id === active;
        return (
          <Link
            key={section.id}
            href={`${base}${section.path}` || "/"}
            aria-current={isActive ? "page" : undefined}
            className={`flex h-10 items-center justify-center gap-1 rounded-lg text-xs font-semibold whitespace-nowrap transition sm:text-sm ${
              isActive
                ? "bg-ember-500 text-cabinet-950"
                : "text-cream-dim hover:text-cream"
            }`}
          >
            <span aria-hidden>{section.icon}</span>
            {section.label}
          </Link>
        );
      })}
    </nav>
  );
}
