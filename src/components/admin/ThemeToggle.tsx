"use client";

import Icon from "./Icon";

export default function ThemeToggle() {
  function toggle() {
    const root = document.querySelector("[data-admin-root]");
    if (!root) return;
    const dark = root.classList.toggle("dark");
    document.cookie = `theme=${dark ? "dark" : "light"}; path=/; max-age=31536000; samesite=lax`;
  }
  return (
    <button type="button" onClick={toggle} className="a-iconbtn" aria-label="Toggle dark mode">
      <Icon name="moon" size={18} />
    </button>
  );
}