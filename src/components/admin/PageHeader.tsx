import { adminPage } from "@/lib/guard";
import ThemeToggle from "./ThemeToggle";
import LogoutButton from "./LogoutButton";

const dateFmt = new Intl.DateTimeFormat("en-GB", {
  weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Phnom_Penh",
});

export default async function PageHeader({ title }: { title: string }) {
  const admin = await adminPage();
  const parts = admin.name.trim().split(/\s+/);
  const initials = (parts.length > 1 ? parts[0][0] + parts[1][0] : parts[0].slice(0, 2)).toUpperCase();
  return (
    <header className="flex items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--card)] px-5 py-4 lg:px-8">
      <h1 className="text-2xl font-bold">{title}</h1>
      <div className="flex items-center gap-3">
        <span className="a-muted hidden text-sm sm:block">{dateFmt.format(new Date())}</span>
        <ThemeToggle />
        <span className="a-avatar h-10 w-10 bg-[#E8A920] text-[#2D3170]" title={admin.name}>{initials}</span>
        <LogoutButton />
      </div>
    </header>
  );
}