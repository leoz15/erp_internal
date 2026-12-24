import { TopBar } from "@/components/TopBar";
import { HrEmployeesClient } from "@/components/HrEmployeesClient";
import { prisma } from "@/lib/prisma";
import { thDate } from "@/lib/format";

export const dynamic = "force-dynamic";

function calcTenure(startDate: Date): string {
  const now = new Date();
  let months = (now.getFullYear() - startDate.getFullYear()) * 12 + (now.getMonth() - startDate.getMonth());
  if (months < 0) months = 0;
  const years = Math.floor(months / 12);
  const rem = months % 12;
  if (years === 0 && rem === 0) return "เริ่มงานใหม่";
  if (years === 0) return `${rem} เดือน`;
  return `${years} ปี ${rem} เดือน`;
}

export default async function HrEmployeesPage() {
  const employees = await prisma.hrEmployee.findMany({ orderBy: { seqNo: "asc" } });

  return (
    <div className="min-h-screen bg-slate-50">
      <TopBar title="รายชื่อพนักงาน (Employee Directory)" subtitle="ค้นหา กรองตามแผนก สถานะการทำงาน และดูรายละเอียดประวัติพนักงาน" />
      <main className="mx-auto max-w-[1440px] p-6">
        <HrEmployeesClient
          employees={employees.map((e) => ({
            id: e.id,
            seqNo: e.seqNo,
            empCode: e.empCode,
            fullNameTh: `${e.titleTh}${e.firstNameTh} ${e.lastNameTh}`,
            fullNameEn: [e.firstNameEn, e.lastNameEn].filter(Boolean).join(" "),
            initial: e.firstNameTh.charAt(0) || "พ",
            position: e.position,
            department: e.department,
            employmentStatus: e.employmentStatus,
            startDateStr: thDate(e.startDate),
            tenureStr: calcTenure(e.startDate),
            email: e.corporateEmail || e.personalEmail || "-",
            phone: e.phonePrimary,
          }))}
        />
      </main>
    </div>
  );
}
