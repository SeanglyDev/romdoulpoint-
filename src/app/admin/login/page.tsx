import "../admin.css";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/guard";
import Icon from "@/components/admin/Icon";
import Logo from "@/components/admin/Logo";
import AdminLoginForm from "./login-form";

export const metadata = { title: "Admin sign in" };

export default async function AdminLoginPage() {
  const isAdmin = await requireUser().then((u) => u.role === "admin").catch(() => false);
  if (isAdmin) redirect("/admin");

  return (
    <div className="admin dark grid min-h-screen lg:grid-cols-2" style={{ ["--field" as string]: "var(--bg)" }}>
      <section
        className="hidden flex-col justify-between p-12 text-white lg:flex"
        style={{ background: "linear-gradient(135deg,#2D3170,#3B4090)" }}
      >
        <div className="flex items-center gap-3">
          <Logo size={42} amber />
          <span className="text-lg font-bold">[SHOP NAME]</span>
        </div>
        <div>
          <h2 className="text-5xl font-bold">Every cup counts.</h2>
          <p className="mt-4 max-w-md text-white/80">
            Add points after each purchase, see who is close to a free drink, and keep today&rsquo;s
            activity in one place.
          </p>
          <div className="mt-8 w-fit rounded-2xl border border-white/20 bg-white/10 p-5">
            <div className="mb-4 flex justify-between gap-10 text-sm text-white/80">
              <span>Free drink card</span><span>10 stamps</span>
            </div>
            <div className="grid grid-cols-5 gap-3">
              {Array.from({ length: 10 }, (_, i) =>
                i === 5 ? (
                  <span key={i} className="h-[46px] w-[46px] rounded-full border border-dashed border-white/40" />
                ) : (
                  <span key={i} className="grid h-[46px] w-[46px] place-items-center rounded-full bg-[#E8A920] text-[#2D3170]">
                    <Icon name="cup" size={20} />
                  </span>
                ),
              )}
            </div>
          </div>
        </div>
        <div className="text-sm text-white/70">Admin access only</div>
      </section>

      <section className="grid place-items-center p-6">
        <AdminLoginForm />
      </section>
    </div>
  );
}