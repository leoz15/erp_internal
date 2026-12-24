import clsx from "clsx";
import { STEPPER, STEPPER_ADVANCE, stepIndex } from "@/lib/constants";

/** Stepper มุมขวาบนของกล่องรายละเอียด (รองรับทั้งเบิกจ่ายทั่วไปและเบิกล่วงหน้า Budget Site) */
export function Stepper({ status, isAdvance = false }: { status: string; isAdvance?: boolean }) {
  const steps = isAdvance ? STEPPER_ADVANCE : STEPPER;
  const current = stepIndex(status, isAdvance);
  const isError = status === "RETURNED" || status === "REJECTED" || status === "CANCELLED";
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      {steps.map((s, idx) => {
        const done = idx < current || status === "COMPLETED";
        const active = idx === current && status !== "COMPLETED";
        return (
          <div key={s.key} className="flex items-center gap-1.5">
            {idx > 0 && <span className={clsx("h-px w-5", done ? "bg-brand-500" : "bg-slate-300")} />}
            <span
              className={clsx(
                "inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold",
                active && isError
                  ? "bg-rose-500 text-white"
                  : done || active
                    ? "bg-brand-600 text-white"
                    : "bg-slate-200 text-slate-500",
              )}
            >
              {idx + 1}
            </span>
            <span className={clsx(done || active ? "font-medium text-brand-700" : "text-slate-400")}>{s.label}</span>
          </div>
        );
      })}
    </div>
  );
}
