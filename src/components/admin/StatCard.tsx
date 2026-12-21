import Icon from "./Icon";
import type { IconName } from "./Icon";

export default function StatCard({
  icon, label, value, note, good, accent,
}: { icon: IconName; label: string; value: number; note: string; good?: boolean; accent?: boolean }) {
  return (
    <div className="a-card flex items-center gap-4">
      <div className={`a-icon ${accent ? "a-icon-accent" : ""}`}><Icon name={icon} /></div>
      <div>
        <div className="a-muted text-sm">{label}</div>
        <div className="text-[32px] font-bold leading-tight">{value.toLocaleString("en-US")}</div>
        <div className={`text-xs ${good ? "a-ok" : "a-muted"}`}>{note}</div>
      </div>
    </div>
  );
}