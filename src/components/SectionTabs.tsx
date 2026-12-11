import Link from "next/link";

export type SectionId = "deals" | "new" | "nintendo";

const SECTIONS: { id: SectionId; label: string; path: string }[] = [
  { id: "deals", label: "🔥 เกมลดราคา", path: "" },
  { id: "new", label: "🆕 เกมออกใหม่", path: "/new" },
  { id: "nintendo", label: "🎮 Nintendo", path: "/nintendo" },
];

/** สลับระหว่างหน้าเกมลดราคา เกมออกใหม่ และเกม Nintendo — ฝั่งแอดมินอยู่ใต้ /admin */
export function SectionTabs({
  active,
  mode,
}: {
  active: SectionId;
  mode: "public" | "admin";
}) {
  const base = mode === "admin" ? "/admin" : "";

  return (
    <nav className="grid grid-cols-3 gap-1 rounded-xl border border-cabinet-700 bg-cabinet-950/60 p-1">
      {SECTIONS.map((section) => {
        const isActive = section.id === active;
        return (
          <Link
            key={section.id}
            href={`${base}${section.path}` || "/"}
            aria-current={isActive ? "page" : undefined}
            className={`flex h-10 items-center justify-center rounded-lg text-sm font-semibold transition ${
              isActive
                ? "bg-ember-500 text-cabinet-950"
                : "text-cream-dim hover:text-cream"
            }`}
          >
            {section.label}
          </Link>
        );
      })}
    </nav>
  );
}
