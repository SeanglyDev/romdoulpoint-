import Icon from "./Icon";

export default function Logo({ size = 36, amber = false }: { size?: number; amber?: boolean }) {
  return (
    <span
      style={{ width: size, height: size }}
      className={`grid flex-none place-items-center rounded-xl ${
        amber ? "bg-[#E8A920] text-[#2D3170]" : "bg-[var(--primary)] text-[#E8A920]"
      }`}
    >
      <Icon name="cup" size={Math.round(size * 0.55)} />
    </span>
  );
}