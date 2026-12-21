import { niceScale } from "./scale";

type Bar = { label: string; a: number; b: number };

export default function BarChart({ data, label }: { data: Bar[]; label: string }) {
  const W = 560, H = 250, L = 40, R = 8, T = 10, B = 28;
  const pw = W - L - R, ph = H - T - B;
  const { step, max } = niceScale(Math.max(0, ...data.flatMap((d) => [d.a, d.b])));
  const y = (v: number) => T + ph - (v / max) * ph;
  const h = (v: number) => (v / max) * ph;
  const gw = pw / data.length;
  const bw = Math.min(22, gw * 0.28);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={label}>
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <line x1={L} x2={W - R} y1={y(i * step)} y2={y(i * step)} stroke="var(--line)" />
          <text x={L - 8} y={y(i * step) + 4} textAnchor="end" fontSize="12" fill="var(--muted)">{i * step}</text>
        </g>
      ))}
      {data.map((d, i) => {
        const cx = L + gw * i + gw / 2;
        return (
          <g key={d.label}>
            <rect x={cx - bw - 2} y={y(d.a)} width={bw} height={h(d.a)} rx="3" fill="var(--primary)" />
            <rect x={cx + 2} y={y(d.b)} width={bw} height={h(d.b)} rx="3" fill="var(--accent)" />
            <text x={cx} y={H - 8} textAnchor="middle" fontSize="12" fill="var(--muted)">{d.label}</text>
          </g>
        );
      })}
    </svg>
  );
}