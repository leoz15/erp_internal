import { TopBar } from "@/components/TopBar";
import { HrOtClient } from "@/components/HrOtClient";
import { prisma } from "@/lib/prisma";
import { thDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function HrOtPage() {
  const [employees, rows] = await Promise.all([
    prisma.hrEmployee.findMany({ orderBy: { seqNo: "asc" } }),
    prisma.hrOtAllowance.findMany({ include: { employee: true }, orderBy: { createdAt: "desc" } }),
  ]);

  return (
    <div className="min-h-screen bg-slate-50">
      <TopBar title="เบี้ยเลี้ยง & ค่าล่วงเวลา (OT)" subtitle="ยื่นคำขอ อนุมัติ และคำนวณค่าล่วงเวลา 1.5x / 2x / 3x และเบี้ยเลี้ยงหน้างาน" />
      <main className="mx-auto max-w-[1440px] p-6">
        <HrOtClient
          employees={employees.map((e) => ({
            id: e.id,
            empCode: e.empCode,
            name: `${e.titleTh}${e.firstNameTh} ${e.lastNameTh}`,
            department: e.department,
          }))}
          rows={rows.map((r) => ({
            id: r.id,
            otNo: r.otNo,
            empCode: r.employee.empCode,
            empName: `${r.employee.titleTh}${r.employee.firstNameTh} ${r.employee.lastNameTh}`,
            department: r.employee.department,
            workDate: thDate(r.workDate),
            otType: r.otType,
            hours: r.hours,
            rateAmount: r.rateAmount,
            project: r.project,
            reason: r.reason,
            status: r.status,
            approvedBy: r.approvedBy,
          }))}
        />
      </main>
    </div>
  );
}
