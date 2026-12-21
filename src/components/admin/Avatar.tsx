const palette = [
  ["#E9E9F8", "#2D3170"],
  ["#FBF0D3", "#7A4F00"],
  ["#DDF3E6", "#1E5E36"],
  ["#FBE3E1", "#8A2A22"],
];

export default function Avatar({ name, id, size = 36 }: { name: string; id: number; size?: number }) {
  const [bg, fg] = palette[id % palette.length];
  const parts = name.trim().split(/\s+/);
  const text = (parts.length > 1 ? parts[0][0] + parts[1][0] : parts[0].slice(0, 2)).toUpperCase();
  return (
    <span className="a-avatar" style={{ width: size, height: size, background: bg, color: fg }}>
      {text}
    </span>
  );
}