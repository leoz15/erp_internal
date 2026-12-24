import { TopBar } from "@/components/TopBar";
import { HrEvaluationsClient } from "@/components/HrEvaluationsClient";
import { prisma } from "@/lib/prisma";
import { thDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function HrEvaluationsPage() {
  const employees = await prisma.hrEmployee.findMany({
    include: { otAllowances: { where: { status: "APPROVED" } } },
    orderBy: { seqNo: "asc" },
  });

  const now = Date.now();

  return (
    <div className="min-h-screen bg-slate-50">
      <TopBar
        title="ประเมินผลงาน & ทดลองงาน (Performance & Probation)"
        subtitle="ติดตามคิวประเมินทดลองงาน 119 วัน ประเมิน KPI ประจำปี และดูประวัติการประเมินย้อนหลัง"
      />
      <main className="mx-auto max-w-[1440px] p-6">
        <HrEvaluationsClient
          employees={employees.map((e) => {
            const daysEmployed = Math.max(
              0,
              Math.floor((now - e.startDate.getTime()) / (1000 * 60 * 60 * 24)),
            );
            const probDays = e.probationDays || 119;
            return {
              id: e.id,
              empCode: e.empCode,
              fullName: `${e.titleTh}${e.firstNameTh} ${e.lastNameTh}`,
              department: e.department,
              position: e.position,
              employmentStatus: e.employmentStatus,
              probationDays: probDays,
              attendanceRate: e.attendanceRate,
              annualLeaveUsed: e.annualLeaveUsed,
              otHoursMonth: e.otAllowances.reduce((s, o) => s + o.hours, 0),
              startDateStr: thDate(e.startDate),
              daysEmployed,
              probationDaysLeft: probDays - daysEmployed,
              kpiGrade: e.kpiGrade,
              kpiScore: e.kpiScore,
            };
          })}
        />
      </main>
    </div>
  );
}
