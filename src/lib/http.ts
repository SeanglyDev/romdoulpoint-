export class AppError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

// Response.json can't handle BigInt, so convert BigInt to string
export function json(data: unknown, init?: ResponseInit) {
  return new Response(
    JSON.stringify(data, (_, v) => (typeof v === "bigint" ? v.toString() : v)),
    { ...init, headers: { "Content-Type": "application/json" } }
  );
}

export function handle(e: unknown) {
  if (e instanceof AppError) return json({ error: e.message }, { status: e.status });
  console.error(e);
  return json({ error: "Server error" }, { status: 500 });
}

export function parseId(s: string): bigint {
  if (!/^\d{1,15}$/.test(s)) throw new AppError("Invalid id", 400);
  return BigInt(s);
}

export async function readJson(req: Request) {
  return req.json().catch(() => null);
}