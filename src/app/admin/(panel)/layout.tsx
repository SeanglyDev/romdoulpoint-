import "../admin.css";
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { adminPage } from "@/lib/guard";
import Sidebar from "@/components/admin/Sidebar";

export default async function PanelLayout({ children }: { children: ReactNode }) {
  await adminPage();
  const dark = (await cookies()).get("theme")?.value === "dark";
  return (
    <div data-admin-root className={`admin ${dark ? "dark" : ""} lg:flex`}>
      <Sidebar />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}