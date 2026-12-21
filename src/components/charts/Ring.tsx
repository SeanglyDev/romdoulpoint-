export default function Ring({ value, color, label }: { value: number; color: string; label: string }) {
  const r = 38;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex flex-col items-center gap-2">
      <svg width="88" height="88" viewBox="0 0 88 88" role="img" aria-label={`${label} ${value}%`}>
        <circle cx="44" cy="44" r={r} fill="none" stroke="var(--soft)" strokeWidth="9" />
        <circle cx="44" cy="44" r={r} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round"
          strokeDasharray={`${(c * value) / 100} ${c}`} transform="rotate(-90 44 44)" />
      </svg>
      <div className="text-center">
        <div className="text-lg font-bold">{value}%</div>
        <div className="a-muted text-sm">{label}</div>
      </div>
    </div>
  );
}