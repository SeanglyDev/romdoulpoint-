import { niceScale } from "./scale";

type Pt = { label: string; a: number; b: number };

export default function AreaChart({ data, label }: { data: Pt[]; label: string }) {
  const W = 560, H = 250, L = 40, R = 12, T = 10, B = 28;
  const pw = W - L - R, ph = H - T - B;
  const { step, max } = niceScale(Math.max(0, ...data.flatMap((d) => [d.a, d.b])));
  const x = (i: number) => L + (pw * i) / Math.max(1, data.length - 1);
  const y = (v: number) => T + ph - (v / max) * ph;
  const line = (k: "a" | "b") =>
    data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(d[k]).toFixed(1)}`).join(" ");
  const base = y(0);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={label}>
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <line x1={L} x2={W - R} y1={y(i * step)} y2={y(i * step)} stroke="var(--line)" />
          <text x={L - 8} y={y(i * step) + 4} textAnchor="end" fontSize="12" fill="var(--muted)">{i * step}</text>
        </g>
      ))}
      <path d={`${line("a")} L${x(data.length - 1)} ${base} L${x(0)} ${base} Z`} fill="var(--primary)" opacity="0.12" />
      <path d={line("a")} fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinejoin="round" />
      <path d={line("b")} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" />
      {data.map((d, i) => (
        <g key={d.label}>
          <circle cx={x(i)} cy={y(d.a)} r="3.5" fill="var(--card)" stroke="var(--primary)" strokeWidth="2" />
          <circle cx={x(i)} cy={y(d.b)} r="3.5" fill="var(--card)" stroke="var(--accent)" strokeWidth="2" />
          <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="12" fill="var(--muted)">{d.label}</text>
        </g>
      ))}
    </svg>
  );
}