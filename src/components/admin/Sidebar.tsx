import Logo from "./Logo";
import NavLink from "./NavLink";
import type { IconName } from "./Icon";

const items: { href: string; label: string; icon: IconName; exact?: boolean }[] = [
  { href: "/admin", label: "Dashboard", icon: "dashboard", exact: true },
  { href: "/admin/add-points", label: "Add points", icon: "plus" },
  { href: "/admin/members", label: "Members", icon: "users" },
  { href: "/admin/activity", label: "Activity", icon: "list" },
  { href: "/admin/settings", label: "Settings", icon: "settings" },
];

export default function Sidebar() {
  return (
    <aside className="flex flex-col border-b border-[var(--line)] bg-[var(--card)] lg:sticky lg:top-0 lg:h-screen lg:w-[230px] lg:flex-none lg:border-b-0 lg:border-r">
      <div className="flex items-center gap-3 px-5 py-4 lg:py-6">
        <Logo />
        <span className="text-lg font-bold">[SHOP NAME]</span>
      </div>
      <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:pb-0">
        {items.map((i) => <NavLink key={i.href} {...i} />)}
      </nav>
      <div className="a-muted mt-auto hidden px-5 py-5 text-sm lg:block">Signed in as Admin</div>
    </aside>
  );
}