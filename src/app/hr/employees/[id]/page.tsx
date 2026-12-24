import { notFound } from "next/navigation";
import { TopBar } from "@/components/TopBar";
import { HrEmployeeDetailClient } from "@/components/HrEmployeeDetailClient";
import { prisma } from "@/lib/prisma";
import { thDate } from "@/lib/format";

export const dynamic = "force-dynamic";

function safeParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function calcTenure(startDate: Date): string {
  const now = new Date();
  let months = (now.getFullYear() - startDate.getFullYear()) * 12 + (now.getMonth() - startDate.getMonth());
  if (months < 0) months = 0;
  const years = Math.floor(months / 12);
  const rem = months % 12;
  return years === 0 ? `${rem} เดือน` : `${years} ปี ${rem} เดือน`;
}

export default async function HrEmployeeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const emp = await prisma.hrEmployee.findUnique({
    where: { id },
    include: {
      attendances: { orderBy: { workDate: "desc" }, take: 15 },
      leaveRequests: { orderBy: { createdAt: "desc" }, take: 15 },
      otAllowances: { where: { status: "APPROVED" } },
    },
  });

  if (!emp) notFound();

  const otHoursMonth = emp.otAllowances.reduce((s, o) => s + o.hours, 0);

  return (
    <div className="min-h-screen bg-slate-50">
      <TopBar title="ข้อมูลพนักงาน > รายละเอียดพนักงาน" subtitle={`${emp.empCode} · ${emp.titleTh}${emp.firstNameTh} ${emp.lastNameTh}`} />
      <main className="mx-auto max-w-[1440px] p-6">
        <HrEmployeeDetailClient
          emp={{
            id: emp.id,
            empCode: emp.empCode,
            fullNameTh: `${emp.titleTh} ${emp.firstNameTh} ${emp.lastNameTh}`,
            fullNameEn: [emp.titleEn, emp.firstNameEn, emp.lastNameEn].filter(Boolean).join(" "),
            initial: emp.firstNameTh.charAt(0) || "พ",
            employmentStatus: emp.employmentStatus,
            position: emp.position,
            department: emp.department,
            branch: emp.branch,
            startDateStr: thDate(emp.startDate),
            tenureStr: calcTenure(emp.startDate),
            phone: emp.phonePrimary,
            email: emp.corporateEmail || emp.personalEmail || "-",
            idCardNo: emp.idCardNo,
            bloodGroup: emp.bloodGroup || "-",
            bankProvider: emp.bankProvider,
            bankAccountNo: emp.bankAccountNo || "-",
            bankAccountName: emp.bankAccountName || `${emp.titleTh}${emp.firstNameTh} ${emp.lastNameTh}`,
            bankBranch: emp.bankBranch || "-",
            workSchedule: emp.workSchedule,
            probationDays: emp.probationDays,
            otEligible: emp.otEligible,
            noticePeriod: emp.noticePeriod,
            payrollCycle: emp.payrollCycle,
            baseSalary: emp.baseSalary,
            positionAllowance: emp.positionAllowance,
            skillAllowance: emp.skillAllowance,
            transportAllowance: emp.transportAllowance,
            colaAllowance: emp.colaAllowance,
            annualLeaveQuota: emp.annualLeaveQuota,
            annualLeaveUsed: emp.annualLeaveUsed,
            businessLeaveQuota: emp.businessLeaveQuota,
            businessLeaveUsed: emp.businessLeaveUsed,
            unpaidLeaveQuota: emp.unpaidLeaveQuota,
            unpaidLeaveUsed: emp.unpaidLeaveUsed,
            sickLeaveQuota: emp.sickLeaveQuota,
            sickLeaveUsed: emp.sickLeaveUsed,
            kpiGrade: emp.kpiGrade,
            kpiScore: emp.kpiScore,
            attendanceRate: emp.attendanceRate,
            otHoursMonth,
            documents: safeParse(emp.documents, []),
            educations: safeParse(emp.educations, []),
            attendances: emp.attendances.map((a) => ({
              id: a.id,
              workDate: thDate(a.workDate),
              checkIn: a.checkIn || "--:--",
              checkOut: a.checkOut || "--:--",
              status: a.status,
              location: a.location || "-",
            })),
            leaves: emp.leaveRequests.map((lv) => ({
              id: lv.id,
              leaveNo: lv.leaveNo,
              leaveType: lv.leaveType,
              startDate: thDate(lv.startDate),
              days: lv.days,
              reason: lv.reason,
              status: lv.status,
            })),
          }}
        />
      </main>
    </div>
  );
}
