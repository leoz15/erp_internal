import { TopBar } from "@/components/TopBar";
import { HrAttendanceClient } from "@/components/HrAttendanceClient";
import { prisma } from "@/lib/prisma";
import { thDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function HrAttendancePage() {
  const [employees, attendances, leaves] = await Promise.all([
    prisma.hrEmployee.findMany({ orderBy: { seqNo: "asc" } }),
    prisma.hrAttendance.findMany({ include: { employee: true }, orderBy: { workDate: "desc" }, take: 50 }),
    prisma.hrLeaveRequest.findMany({ include: { employee: true }, orderBy: { createdAt: "desc" }, take: 50 }),
  ]);

  return (
    <div className="min-h-screen bg-slate-50">
      <TopBar title="บันทึกเวลา & วันลา (Time Attendance & Leave)" subtitle="ลงเวลาเข้า-ออกงาน ตรวจสอบสถานะมาสาย/WFH และอนุมัติคำขอลาหยุด" />
      <main className="mx-auto max-w-[1440px] p-6">
        <HrAttendanceClient
          employees={employees.map((e) => ({
            id: e.id,
            empCode: e.empCode,
            name: `${e.titleTh}${e.firstNameTh} ${e.lastNameTh}`,
            department: e.department,
          }))}
          attendances={attendances.map((a) => ({
            id: a.id,
            empCode: a.employee.empCode,
            empName: `${a.employee.titleTh}${a.employee.firstNameTh} ${a.employee.lastNameTh}`,
            department: a.employee.department,
            workDate: thDate(a.workDate),
            checkIn: a.checkIn || "--:--",
            checkOut: a.checkOut || "--:--",
            workHours: a.workHours,
            status: a.status,
            location: a.location || "-",
            note: a.note,
          }))}
          leaves={leaves.map((lv) => ({
            id: lv.id,
            leaveNo: lv.leaveNo,
            empCode: lv.employee.empCode,
            empName: `${lv.employee.titleTh}${lv.employee.firstNameTh} ${lv.employee.lastNameTh}`,
            department: lv.employee.department,
            leaveType: lv.leaveType,
            startDate: thDate(lv.startDate),
            endDate: thDate(lv.endDate),
            days: lv.days,
            reason: lv.reason,
            attachmentUrl: lv.attachmentUrl,
            attachmentName: lv.attachmentName,
            status: lv.status,
            approvedBy: lv.approvedBy,
          }))}
        />
      </main>
    </div>
  );
}
