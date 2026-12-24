import Link from "next/link";
import clsx from "clsx";

export function KpiCard({
  label,
  value,
  sub,
  href,
  active,
  icon,
  tone = "blue",
}: {
  label: string;
  value: string | number;
  sub?: string;
  href?: string;
  active?: boolean;
  icon?: React.ReactNode;
  tone?: "blue" | "orange" | "green" | "red" | "purple" | "slate";
}) {
  const dot = {
    blue: "text-brand-600",
    orange: "text-amber-500",
    green: "text-emerald-600",
    red: "text-rose-500",
    purple: "text-violet-600",
    slate: "text-slate-500",
  }[tone];

  const inner = (
    <div
      className={clsx(
        "rounded-xl border bg-white px-4 py-3 transition",
        active ? "border-2 border-brand-600 shadow-xs" : "border-slate-200 hover:border-slate-300",
      )}
    >
      <div className="flex items-center gap-1.5 text-xs text-slate-500">
        <span className={dot}>{icon}</span>
        <span>{label}</span>
      </div>
      <div className={clsx("mt-1 text-2xl font-bold tabular-nums", active ? "text-brand-600" : "text-slate-800")}>
        {value}
      </div>
      {sub && <div className="mt-0.5 text-[11px] text-slate-400">{sub}</div>}
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

