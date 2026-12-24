import Link from "next/link";
import {
  ArrowUpRight,
  CalendarClock,
  CalendarDays,
  Clock,
  Download,
  FileSignature,
  Hourglass,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { prisma } from "@/lib/prisma";
import { money, thDate } from "@/lib/format";
import { HR_ATTENDANCE_STATUS, HR_LEAVE_TYPE, HR_OT_TYPE } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function HrDashboardPage() {
  const [employees, attendances, pendingLeaves, pendingOts, upcomingHolidays] = await Promise.all([
    prisma.hrEmployee.findMany({ orderBy: { seqNo: "asc" } }),
    prisma.hrAttendance.findMany({ include: { employee: true }, orderBy: { workDate: "desc" }, take: 8 }),
    prisma.hrLeaveRequest.findMany({
      where: { status: "PENDING" },
      include: { employee: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.hrOtAllowance.findMany({
      where: { status: "PENDING" },
      include: { employee: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.hrHoliday.findMany({
      where: { date: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } },
      orderBy: { date: "asc" },
      take: 5,
    }),
  ]);

  const totalEmp = employees.length;
  const fullTime = employees.filter((e) => e.employmentStatus === "FULL_TIME").length;
  const contract = employees.filter((e) => e.employmentStatus === "CONTRACT").length;
  const probation = employees.filter((e) => e.employmentStatus === "PROBATION").length;
  const totalMonthlyPayroll = employees.reduce(
    (s, e) => s + e.baseSalary + e.positionAllowance + e.skillAllowance + e.transportAllowance + e.colaAllowance,
    0,
  );

  // Pastel chart by department
  const deptMap = new Map<string, number>();
  for (const e of employees) deptMap.set(e.department, (deptMap.get(e.department) ?? 0) + 1);
  const deptEntries = Array.from(deptMap.entries()).sort((a, b) => b[1] - a[1]);
  const maxDept = Math.max(1, ...deptEntries.map(([, v]) => v));
  const barColors = ["bg-sky-300", "bg-indigo-300", "bg-emerald-300", "bg-amber-300", "bg-purple-300"];

  return (
    <div className="min-h-screen bg-slate-50">
      <TopBar title="Dashboard — ระบบบริหารทรัพยากรบุคคล (HR)" subtitle="ภาพรวมบุคลากร การมาทำงาน OT วันลา และปฏิทินวันหยุด" />

      <main className="mx-auto max-w-[1440px] space-y-6 p-6">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div>
            <h1 className="text-lg font-bold text-slate-900">Human Soft ERP · ศูนย์บริหารงานบุคคล</h1>
            <p className="mt-0.5 text-xs text-slate-500">
              ฐานเงินเดือนและค่าตอบแทนประจำรวมทั้งหมด{" "}
              <span className="font-bold text-navy-800">฿{money(totalMonthlyPayroll, 0)} / เดือน</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/api/export/hr?type=employees"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download size={14} /> Export รายชื่อพนักงาน CSV
            </a>
            <Link
              href="/hr/register"
              className="inline-flex items-center gap-1.5 rounded-lg bg-navy-800 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-900"
            >
              <UserPlus size={14} /> ขึ้นทะเบียนพนักงานใหม่
            </Link>
          </div>
        </div>

        {/* 4 KPI Cards (matching mockup style) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link href="/hr/employees" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-sky-300">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">พนักงานทั้งหมด (Total)</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                <Users size={16} />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">{totalEmp}</span>
              <span className="text-xs text-slate-500">คน</span>
            </div>
            <div className="mt-1 text-[11px] font-medium text-sky-600">อัตราการมาทำงานเฉลี่ย 99.0%</div>
          </Link>

          <Link href="/hr/employees" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-emerald-300">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">พนักงานประจำ (Full-Time)</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <ShieldCheck size={16} />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">{fullTime}</span>
              <span className="text-xs text-slate-500">คน</span>
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              {totalEmp > 0 ? Math.round((fullTime / totalEmp) * 100) : 0}% ของพนักงานทั้งหมด
            </div>
          </Link>

          <Link href="/hr/employees" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-indigo-300">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">สัญญาจ้าง (Contract)</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <FileSignature size={16} />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">{contract}</span>
              <span className="text-xs text-slate-500">คน</span>
            </div>
            <div className="mt-1 text-[11px] text-amber-600">ติดตามต่อสัญญารายปี</div>
          </Link>

          <Link href="/hr/employees" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-amber-300">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">ทดลองงาน (Probation)</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                <Hourglass size={16} />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">{probation}</span>
              <span className="text-xs text-slate-500">คน</span>
            </div>
            <div className="mt-1 text-[11px] text-slate-500">ประเมินผลรอบ 119 วัน</div>
          </Link>
        </div>

        {/* Middle Row: Department Chart + Latest Attendance */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">โครงสร้างพนักงานแยกตามแผนก</h2>
                <p className="text-xs text-slate-500">จำนวนบุคลากรปัจจุบันในแต่ละหน่วยงาน</p>
              </div>
              <Link href="/hr/employees" className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:underline">
                ดูรายชื่อทั้งหมด <ArrowUpRight size={13} />
              </Link>
            </div>
            <div className="space-y-3">
              {deptEntries.map(([dept, count], idx) => (
                <div key={dept} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">{dept}</span>
                    <span className="font-bold text-slate-900">{count} คน</span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${barColors[idx % barColors.length]}`}
                      style={{ width: `${Math.max(14, Math.round((count / maxDept) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">บันทึกเวลาเข้า-ออกงานล่าสุด</h2>
                <p className="text-xs text-slate-500">สถานะการลงเวลาประจำวัน</p>
              </div>
              <Link href="/hr/attendance" className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:underline">
                ไปหน้าบันทึกเวลา <ArrowUpRight size={13} />
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {attendances.slice(0, 5).map((a) => {
                const st = HR_ATTENDANCE_STATUS[a.status] ?? { label: a.status, cls: "bg-slate-100 text-slate-700" };
                return (
                  <div key={a.id} className="flex items-center justify-between py-2.5 text-xs">
                    <div>
                      <div className="font-semibold text-slate-800">
                        {a.employee.titleTh}{a.employee.firstNameTh} {a.employee.lastNameTh}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {a.employee.department} · {a.location || "-"}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-slate-700">
                        {a.checkIn ?? "--:--"} - {a.checkOut ?? "--:--"}
                      </span>
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${st.cls}`}>{st.label}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Row: Pending Leaves + Pending OT + Upcoming Holidays */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-800">
                <CalendarClock size={15} className="text-sky-600" /> คำขอลาหยุดรออนุมัติ ({pendingLeaves.length})
              </h3>
              <Link href="/hr/attendance" className="text-xs font-semibold text-navy-700 hover:underline">
                จัดการ →
              </Link>
            </div>
            {pendingLeaves.length === 0 ? (
              <div className="rounded-xl bg-emerald-50 p-4 text-center text-xs text-emerald-700">ไม่มีคำขอลารออนุมัติ</div>
            ) : (
              <div className="space-y-2.5">
                {pendingLeaves.map((lv) => {
                  const lt = HR_LEAVE_TYPE[lv.leaveType] ?? { label: lv.leaveType, cls: "bg-slate-100 text-slate-700" };
                  return (
                    <div key={lv.id} className="rounded-xl border border-amber-200 bg-amber-50/40 p-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800">
                          {lv.employee.firstNameTh} {lv.employee.lastNameTh}
                        </span>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${lt.cls}`}>
                          {lv.days} วัน
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] text-slate-600">{lt.label} · {thDate(lv.startDate)}</div>
                      <div className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">{lv.reason}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-800">
                <Clock size={15} className="text-indigo-600" /> เบี้ยเลี้ยง / OT รออนุมัติ ({pendingOts.length})
              </h3>
              <Link href="/hr/ot" className="text-xs font-semibold text-navy-700 hover:underline">
                จัดการ →
              </Link>
            </div>
            {pendingOts.length === 0 ? (
              <div className="rounded-xl bg-emerald-50 p-4 text-center text-xs text-emerald-700">ไม่มีรายการ OT รออนุมัติ</div>
            ) : (
              <div className="space-y-2.5">
                {pendingOts.map((o) => {
                  const otMeta = HR_OT_TYPE[o.otType] ?? { label: o.otType, cls: "bg-slate-100 text-slate-700" };
                  return (
                    <div key={o.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800">
                          {o.employee.firstNameTh} {o.employee.lastNameTh}
                        </span>
                        <span className="font-bold text-navy-800">฿{money(o.rateAmount, 0)}</span>
                      </div>
                      <div className="mt-1 text-[11px] text-slate-600">
                        {otMeta.label} · {o.hours} ชม.
                      </div>
                      <div className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">{o.reason}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-800">
                <CalendarDays size={15} className="text-emerald-600" /> วันหยุดประจำปีที่กำลังจะถึง
              </h3>
              <Link href="/hr/holidays" className="text-xs font-semibold text-navy-700 hover:underline">
                ปฏิทินทั้งหมด →
              </Link>
            </div>
            {upcomingHolidays.length === 0 ? (
              <div className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">ไม่มีวันหยุดเพิ่มเติมในปีนี้</div>
            ) : (
              <div className="space-y-2">
                {upcomingHolidays.map((h) => (
                  <div key={h.id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2 text-xs">
                    <span className="font-semibold text-slate-800">{h.nameTh}</span>
                    <span className="font-mono text-[11px] text-navy-700">{thDate(h.date)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
