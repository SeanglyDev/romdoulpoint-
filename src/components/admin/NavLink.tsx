"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "./Icon";
import type { IconName } from "./Icon";

export default function NavLink({
  href, label, icon, exact,
}: { href: string; label: string; icon: IconName; exact?: boolean }) {
  const path = usePathname();
  const active = exact ? path === href : path.startsWith(href);
  return (
    <Link href={href} aria-current={active ? "page" : undefined}
      className={`a-nav ${active ? "a-nav-active" : ""}`}>
      <Icon name={icon} />
      {label}
    </Link>
  );
}