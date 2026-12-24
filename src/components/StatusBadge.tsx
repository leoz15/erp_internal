import clsx from "clsx";
import { PAYMENT_STATUS, REQUEST_STATUS, type Tone } from "@/lib/constants";

const TONE: Record<Tone, string> = {
  orange: "border-orange-400 bg-orange-50 text-orange-600",
  amber: "border-amber-400 bg-amber-50 text-amber-700",
  blue: "border-sky-400 bg-sky-50 text-sky-700",
  green: "border-emerald-400 bg-emerald-50 text-emerald-700",
  red: "border-rose-400 bg-rose-50 text-rose-600",
  purple: "border-violet-400 bg-violet-50 text-violet-700",
  gray: "border-slate-300 bg-slate-100 text-slate-600",
};

export function StatusBadge({ label, tone = "gray" }: { label: string; tone?: Tone }) {
  return (
    <span className={clsx("inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap", TONE[tone])}>
      {label}
    </span>
  );
}

export function RequestStatusBadge({ status }: { status: string }) {
  const s = REQUEST_STATUS[status as keyof typeof REQUEST_STATUS] ?? { label: status, tone: "gray" as const };
  return <StatusBadge label={s.label} tone={s.tone} />;
}

export function PaymentStatusBadge({ status }: { status: string }) {
  const s = PAYMENT_STATUS[status as keyof typeof PAYMENT_STATUS] ?? { label: status, tone: "gray" as const };
  return <StatusBadge label={s.label} tone={s.tone} />;
}

