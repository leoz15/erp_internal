import { TopBar } from "@/components/TopBar";
import { HrHolidaysClient } from "@/components/HrHolidaysClient";
import { prisma } from "@/lib/prisma";
import { thDate } from "@/lib/format";

export const dynamic = "force-dynamic";

const TH_DAYS = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"];

export default async function HrHolidaysPage() {
  const holidays = await prisma.hrHoliday.findMany({ orderBy: { date: "asc" } });

  return (
    <div className="min-h-screen bg-slate-50">
      <TopBar title="วันหยุดประจำปี (Annual Holidays)" subtitle="ปฏิทินวันหยุดตามประเพณี วันหยุดชดเชย และวันหยุดพิเศษบริษัท" />
      <main className="mx-auto max-w-[1440px] p-6">
        <HrHolidaysClient
          holidays={holidays.map((h) => {
            const y = h.date.getFullYear();
            const m = h.date.getMonth();
            const d = h.date.getDate();
            const isoDate = `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
            return {
              id: h.id,
              isoDate,
              year: y,
              month: m,
              day: d,
              dateStr: thDate(h.date),
              dayOfWeek: `วัน${TH_DAYS[h.date.getDay()]}`,
              monthLabel: `${m + 1}`,
              nameTh: h.nameTh,
              nameEn: h.nameEn,
              holidayType: h.holidayType,
              yearBe: h.yearBe,
            };
          })}
        />
      </main>
    </div>
  );
}
