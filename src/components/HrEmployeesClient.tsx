"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, FileSignature, Hourglass, Search, ShieldCheck, UserPlus, Users, X } from "lucide-react";
import { HR_EMPLOYMENT_STATUS } from "@/lib/constants";

export type HrEmployeeListRow = {
  id: string;
  seqNo: number;
  empCode: string;
  fullNameTh: string;
  fullNameEn: string;
  initial: string;
  position: string;
  department: string;
  employmentStatus: string;
  startDateStr: string;
  tenureStr: string;
  email: string;
  phone: string;
};

export function HrEmployeesClient({ employees }: { employees: HrEmployeeListRow[] }) {
  const [query, setQuery] = useState("");
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const departments = Array.from(new Set(employees.map((e) => e.department)));

  const q = query.trim().toLowerCase();
  const filtered = employees.filter((e) => {
    if (deptFilter !== "ALL" && e.department !== deptFilter) return false;
    if (statusFilter !== "ALL" && e.employmentStatus !== statusFilter) return false;
    if (!q) return true;
    return (
      e.fullNameTh.toLowerCase().includes(q) ||
      e.fullNameEn.toLowerCase().includes(q) ||
      e.empCode.toLowerCase().includes(q) ||
      e.position.toLowerCase().includes(q) ||
      e.department.toLowerCase().includes(q)
    );
  });

  const totalEmp = employees.length;
  const fullTime = employees.filter((e) => e.employmentStatus === "FULL_TIME").length;
  const contract = employees.filter((e) => e.employmentStatus === "CONTRACT").length;
  const probation = employees.filter((e) => e.employmentStatus === "PROBATION").length;

  return (
    <div className="space-y-5">
      {/* 4 KPI Cards matching Image 8 */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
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
          <div className="mt-1 text-[11px] font-medium text-sky-600">อัปเดตล่าสุดจากฐานข้อมูล HR</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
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
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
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
          <div className="mt-1 text-[11px] text-amber-600">สัญญาจ้างรายปี / โครงการ</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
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
        </div>
      </div>

      {/* Filter & Table Card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
          <div className="relative flex-1 sm:max-w-sm">
            <Search size={14} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหาชื่อ, รหัสพนักงาน, แผนก, ตำแหน่ง..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-8 pl-8 text-xs focus:border-navy-600 focus:bg-white focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
            >
              <option value="ALL">ทุกแผนก</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
            >
              <option value="ALL">สถานะการทำงานทั้งหมด</option>
              {Object.entries(HR_EMPLOYMENT_STATUS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>

            <Link
              href="/hr/register"
              className="inline-flex items-center gap-1.5 rounded-lg bg-navy-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-navy-900"
            >
              <UserPlus size={14} /> ขึ้นทะเบียนใหม่
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold text-slate-500">
              <tr>
                <th className="px-4 py-3">ลำดับ</th>
                <th className="px-4 py-3">ชื่อ</th>
                <th className="px-4 py-3">ตำแหน่ง</th>
                <th className="px-4 py-3">แผนก</th>
                <th className="px-4 py-3">สถานะการทำงาน</th>
                <th className="px-4 py-3">อายุงาน</th>
                <th className="px-4 py-3">ติดต่อ</th>
                <th className="px-4 py-3 text-center">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((e, idx) => {
                const st = HR_EMPLOYMENT_STATUS[e.employmentStatus] ?? { label: e.employmentStatus, cls: "bg-slate-100 text-slate-700" };
                return (
                  <tr key={e.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 text-slate-500">{idx + 1}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-800 text-xs font-bold text-white">
                          {e.initial}
                        </div>
                        <div>
                          <Link href={`/hr/employees/${e.id}`} className="font-bold text-slate-900 hover:text-navy-700 hover:underline">
                            {e.fullNameTh}
                          </Link>
                          <div className="text-[11px] text-slate-500">
                            {e.fullNameEn || "-"} · <span className="font-mono">{e.empCode}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-800">{e.position}</div>
                      <div className="text-[11px] text-slate-500">{e.department}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-md bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-700">
                        {e.department}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${st.cls}`}>
                        {st.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-800">{e.startDateStr}</div>
                      <div className="text-[11px] text-slate-500">{e.tenureStr}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="text-slate-700">{e.email || "-"}</div>
                      <div className="font-mono text-[11px] text-slate-500">{e.phone}</div>
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <Link
                        href={`/hr/employees/${e.id}`}
                        title="ดูรายละเอียดพนักงาน"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-navy-800"
                      >
                        <Eye size={16} />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          แสดง {filtered.length} จาก {employees.length} รายการ
        </div>
      </div>
    </div>
  );
}
