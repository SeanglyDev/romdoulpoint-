"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/admin/Icon";
import { post } from "@/lib/api";

export default function AdminLoginForm() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const r = await post<{ role?: string }>("/api/auth/login", { phone, password, remember });
    if (r.ok && r.data.role !== "admin") {
      await fetch("/api/auth/logout", { method: "POST" });
      setLoading(false);
      return setError("This page is for admin only.");
    }
    setLoading(false);
    if (!r.ok) return setError(r.data.error ?? "Something went wrong");
    router.replace("/admin");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="a-card w-full max-w-[450px] !p-9">
      <h1 className="text-3xl font-bold">Admin sign in</h1>
      <p className="a-muted mt-2 text-sm">Enter your admin details to open the dashboard.</p>

      <label htmlFor="phone" className="a-muted mt-7 mb-1.5 block text-sm">Phone number</label>
      <input id="phone" type="tel" required autoComplete="username" className="a-input !h-[52px]"
        value={phone} onChange={(e) => setPhone(e.target.value)} />

      <label htmlFor="password" className="a-muted mt-5 mb-1.5 block text-sm">Password</label>
      <div className="relative">
        <input id="password" type={show ? "text" : "password"} required autoComplete="current-password"
          className="a-input !h-[52px] pr-12" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}
          className="a-muted absolute right-3 top-1/2 -translate-y-1/2">
          <Icon name={show ? "eyeOff" : "eye"} size={18} />
        </button>
      </div>

      <label className="a-muted mt-5 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
        Keep me signed in on this device
      </label>

      {error && <p role="alert" className="a-bad mt-4 text-sm">{error}</p>}

      <button type="submit" disabled={loading} className="a-btn mt-6 w-full !h-[52px]">
        {loading ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}