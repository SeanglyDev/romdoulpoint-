export default function Donut({
  segments, total, label,
}: { segments: { value: number; color: string }[]; total: number; label: string }) {
  const r = 46;
  const c = 2 * Math.PI * r;
  return (
    <svg width="132" height="132" viewBox="0 0 120 120" role="img" aria-label={`${total} ${label}`}>
      <circle cx="60" cy="60" r={r} fill="none" stroke="var(--soft)" strokeWidth="18" />
      <g transform="rotate(-90 60 60)">
        {segments.map((s, i) => {
          const len = total > 0 ? (c * s.value) / total : 0;
          const offset = total > 0
            ? -(c * segments.slice(0, i).reduce((sum, segment) => sum + segment.value, 0)) / total
            : 0;
          return (
            <circle key={i} cx="60" cy="60" r={r} fill="none" stroke={s.color} strokeWidth="18"
              strokeDasharray={`${len} ${c - len}`} strokeDashoffset={offset} />
          );
        })}
      </g>
      <text x="60" y="60" textAnchor="middle" fontSize="26" fontWeight="700" fill="var(--ink)">{total}</text>
      <text x="60" y="76" textAnchor="middle" fontSize="11" fill="var(--muted)">{label}</text>
    </svg>
  );
}
