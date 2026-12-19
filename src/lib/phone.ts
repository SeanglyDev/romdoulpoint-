export function normalizePhone(input?: string): string | null | "invalid" {
  if (!input) return null;
  let p = input.replace(/[\s\-()]/g, "");
  if (p === "") return null;
  if (p.startsWith("+")) {
    /* keep */
  } else if (p.startsWith("855")) p = "+" + p;
  else if (p.startsWith("0")) p = "+855" + p.slice(1);
  else return "invalid";
  return /^\+\d{8,15}$/.test(p) ? p : "invalid";
}