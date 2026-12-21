import PageHeader from "@/components/admin/PageHeader";
import StatCard from "@/components/admin/StatCard";
import Avatar from "@/components/admin/Avatar";
import Ring from "@/components/charts/Ring";
import Donut from "@/components/charts/Donut";
import BarChart from "@/components/charts/BarChart";
import AreaChart from "@/components/charts/AreaChart";
import { getDashboard } from "@/lib/admin/dashboard";

function Legend({ items }: { items: { color: string; label: string; value?: number }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
      {items.map((i) => (
        <li key={i.label} className="a-muted flex items-center gap-2">
          <span className="a-dot" style={{ background: i.color }} />
          {i.label}
        </li>
      ))}
    </ul>
  );
}

export default async function DashboardPage() {
  const d = await getDashboard();
  const delta =
    d.pointsDeltaPct === null
      ? "No points yesterday"
      : `${d.pointsDeltaPct >= 0 ? "+" : "−"}${Math.abs(d.pointsDeltaPct)}% vs yesterday`;
  const p = d.progress;

  return (
    <>
      <PageHeader title="Dashboard" />
      <div className="mx-auto grid max-w-[1320px] gap-5 p-5 lg:p-8">
        <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard icon="users" label="Members" value={d.members.total} note={`+${d.members.newThisMonth} this month`} good />
          <StatCard icon="star" label="Points given today" value={d.pointsToday} note={delta} good={(d.pointsDeltaPct ?? 0) >= 0} />
          <StatCard icon="cup" label="Cups today" value={d.cupsToday} note={`Goal ${d.goal}`} />
          <StatCard icon="gift" label="Free drinks today" value={d.drinksToday} note={`${d.rings.redeemed}% of cups`} accent />
        </section>

        <section className="grid gap-5 lg:grid-cols-3">
          <div className="a-card">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold">Today</h2>
              <span className="a-muted flex items-center gap-2 text-sm"><span className="a-dot bg-[var(--ok)]" />Live</span>
            </div>
            <div className="flex flex-wrap justify-around gap-4">
              <Ring value={d.rings.goal} color="var(--primary)" label="Cups goal" />
              <Ring value={d.rings.returning} color="var(--accent)" label="Returning" />
              <Ring value={d.rings.redeemed} color="#6B6FD8" label="Redeemed" />
            </div>
          </div>

          <div className="a-card">
            <h2 className="mb-5 text-lg font-bold">Member progress</h2>
            <div className="flex flex-wrap items-center gap-6">
              <Donut total={p.total} label="members" segments={[
                { value: p.started, color: "var(--seg1)" },
                { value: p.close, color: "var(--primary)" },
                { value: p.ready, color: "var(--accent)" },
              ]} />
              <ul className="grid flex-1 gap-3 text-sm">
                {[
                  { c: "var(--seg1)", l: "Just started", v: p.started },
                  { c: "var(--primary)", l: "Close to reward", v: p.close },
                  { c: "var(--accent)", l: "Reward ready", v: p.ready },
                ].map((i) => (
                  <li key={i.l} className="flex items-center justify-between gap-4">
                    <span className="flex items-center gap-2"><span className="a-dot" style={{ background: i.c }} />{i.l}</span>
                    <span className="font-semibold">{i.v}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="a-card">
            <h2 className="mb-3 text-lg font-bold">Top members</h2>
            {d.top.length === 0 ? (
              <p className="a-muted py-6 text-sm">No points yet.</p>
            ) : (
              <ul>
                {d.top.map((m) => (
                  <li key={m.id.toString()} className="flex items-center justify-between border-b border-[var(--line)] py-3 last:border-0">
                    <span className="flex items-center gap-3"><Avatar name={m.name} id={Number(m.id)} />{m.name}</span>
                    <span className="font-semibold">{m.points_balance} pts</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="grid gap-5 lg:grid-cols-2">
          <div className="a-card">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold">Cups per day</h2>
              <Legend items={[{ color: "var(--primary)", label: "Cups" }, { color: "var(--accent)", label: "Points redeemed" }]} />
            </div>
            <BarChart data={d.week} label="Cups and points redeemed per day this week" />
          </div>
          <div className="a-card">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold">Points over time</h2>
              <Legend items={[{ color: "var(--primary)", label: "Issued" }, { color: "var(--accent)", label: "Redeemed" }]} />
            </div>
            <AreaChart data={d.weeks} label="Points issued and redeemed over the last 8 weeks" />
          </div>
        </section>
      </div>
    </>
  );
}
