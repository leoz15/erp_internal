import { daysUntil, thDate } from "@/lib/format";

/** แสดงวันที่กำหนดเสร็จ + ป้าย "เหลือ X วัน" / "เกิน X วัน" ตาม CI เดิม */
export function DueDateCell({ dueDate, done }: { dueDate: Date | string; done?: boolean }) {
  const days = daysUntil(dueDate);
  return (
    <div className="leading-tight">
      <div>{thDate(dueDate)}</div>
      {!done && (
        <span
          className={
            days < 0
              ? "mt-0.5 inline-block rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-medium text-rose-600"
              : days <= 3
                ? "mt-0.5 inline-block rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-medium text-rose-500"
                : "mt-0.5 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500"
          }
        >
          {days < 0 ? `เกิน ${Math.abs(days)} วัน` : days === 0 ? "ครบวันนี้" : `เหลือ ${days} วัน`}
        </span>
      )}
    </div>
  );
}

