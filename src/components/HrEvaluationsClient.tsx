"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  Search,
} from "lucide-react";
import { HR_EMPLOYMENT_STATUS } from "@/lib/constants";
import {
  calcGradeFromScore,
  loadEvaluations,
  PROBATION_OUTCOME_META,
  type EvaluationType,
  type HrEvaluationRecord,
} from "@/lib/hrEvaluations";
import { HrEvaluationModal, type EvaluableEmployee } from "./HrEvaluationModal";

export type HrEvalEmployeeRow = EvaluableEmployee & {
  startDateStr: string;
  daysEmployed: number;
  probationDaysLeft: number;
  kpiGrade: string;
  kpiScore: number;
};

export function HrEvaluationsClient({ employees }: { employees: HrEvalEmployeeRow[] }) {
  const router = useRouter();
  const [tab, setTab] = useState<"PROBATION" | "ANNUAL" | "HISTORY">("PROBATION");
  const [search, setSearch] = useState("");
  const [history, setHistory] = useState<HrEvaluationRecord[]>([]);
  const [target, setTarget] = useState<{ emp: HrEvalEmployeeRow; type: EvaluationType } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setHistory(loadEvaluations());
  }, []);

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  };

  const probationQueue = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees
      .filter((e) => e.employmentStatus === "PROBATION")
      .filter(
        (e) =>
          !q ||
          e.fullName.toLowerCase().includes(q) ||
          e.empCode.toLowerCase().includes(q) ||
          e.department.toLowerCase().includes(q),
      );
  }, [employees, search]);

  const annualList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter(
      (e) =>
        !q ||
        e.fullName.toLowerCase().includes(q) ||
        e.empCode.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q),
    );
  }, [employees, search]);

  const avgScore = useMemo(() => {
    if (employees.length === 0) return 0;
    return employees.reduce((s, e) => s + e.kpiScore, 0) / employees.length;
  }, [employees]);

  const handleSaved = (record: HrEvaluationRecord) => {
    setHistory((prev) => [record, ...prev]);
    setTarget(null);
    flash(`บันทึกผลประเมิน ${record.empName} เรียบร้อย (เกรด ${record.grade} · ${record.totalScore.toFixed(2)}/5.00)`);
    router.refresh();
  };

  return (
    <div className="space-y-5">
      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          <CheckCircle2 size={16} />
          <span>{toast}</span>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs text-slate-500">อยู่ระหว่างทดลองงาน</div>
          <div className="mt-1.5 text-2xl font-bold text-amber-600">
            {employees.filter((e) => e.employmentStatus === "PROBATION").length}{" "}
            <span className="text-xs font-normal text-slate-500">คน</span>
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">ติดตามเกณฑ์ 119 วัน</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs text-slate-500">พนักงานทั้งหมด (รอบประจำปี)</div>
          <div className="mt-1.5 text-2xl font-bold text-navy-800">
            {employees.length} <span className="text-xs font-normal text-slate-500">คน</span>
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">ปี พ.ศ. 2569</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs text-slate-500">คะแนน KPI เฉลี่ยทั้งองค์กร</div>
          <div className="mt-1.5 text-2xl font-bold text-emerald-600">
            {avgScore.toFixed(2)} <span className="text-xs font-normal text-slate-500">/ 5.00</span>
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">
            เกรดเฉลี่ย {calcGradeFromScore(avgScore).grade}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs text-slate-500">ประวัติการประเมินที่บันทึก</div>
          <div className="mt-1.5 text-2xl font-bold text-sky-700">
            {history.length} <span className="text-xs font-normal text-slate-500">ครั้ง</span>
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">รวมทดลองงาน & ประจำปี</div>
        </div>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setTab("PROBATION")}
            className={clsx(
              "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition",
              tab === "PROBATION" ? "bg-white text-navy-800 shadow-xs" : "text-slate-600 hover:text-slate-900",
            )}
          >
            <Clock size={14} /> คิวประเมินทดลองงาน ({probationQueue.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("ANNUAL")}
            className={clsx(
              "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition",
              tab === "ANNUAL" ? "bg-white text-navy-800 shadow-xs" : "text-slate-600 hover:text-slate-900",
            )}
          >
            <Award size={14} /> ประเมินประจำปี / KPI ({annualList.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("HISTORY")}
            className={clsx(
              "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition",
              tab === "HISTORY" ? "bg-white text-navy-800 shadow-xs" : "text-slate-600 hover:text-slate-900",
            )}
          >
            <ClipboardCheck size={14} /> ประวัติการประเมิน ({history.length})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาชื่อ, รหัสพนักงาน, แผนก..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-3 text-xs focus:border-navy-800 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Tab 1: Probation Queue */}
      {tab === "PROBATION" && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">พนักงาน / แผนก</th>
                  <th className="px-4 py-3">วันที่เริ่มงาน</th>
                  <th className="px-4 py-3 text-center">อายุงานทดลอง</th>
                  <th className="px-4 py-3 text-center">กำหนดครบโปร</th>
                  <th className="px-4 py-3 text-center">ความตรงเวลา</th>
                  <th className="px-4 py-3 text-right">ดำเนินการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {probationQueue.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-slate-400">
                      ไม่มีพนักงานที่อยู่ระหว่างทดลองงานในขณะนี้
                    </td>
                  </tr>
                ) : (
                  probationQueue.map((emp) => (
                    <tr key={emp.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <Link href={`/hr/employees/${emp.id}`} className="font-semibold text-slate-900 hover:text-navy-800 hover:underline">
                          {emp.fullName}
                        </Link>
                        <div className="text-[11px] text-slate-500">
                          {emp.empCode} · {emp.position} · {emp.department}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{emp.startDateStr}</td>
                      <td className="px-4 py-3 text-center font-semibold text-slate-800">
                        {emp.daysEmployed} / {emp.probationDays} วัน
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={clsx(
                            "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                            emp.probationDaysLeft <= 0
                              ? "border-rose-200 bg-rose-50 text-rose-700"
                              : emp.probationDaysLeft <= 30
                                ? "border-amber-200 bg-amber-50 text-amber-800"
                                : "border-slate-200 bg-slate-50 text-slate-600",
                          )}
                        >
                          {emp.probationDaysLeft <= 0
                            ? `ครบกำหนดแล้ว (${Math.abs(emp.probationDaysLeft)} วัน)`
                            : `เหลือ ${emp.probationDaysLeft} วัน`}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center font-semibold text-emerald-700">
                        {emp.attendanceRate.toFixed(1)}%
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setTarget({ emp, type: "PROBATION" })}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-navy-800 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-navy-900"
                        >
                          <ClipboardCheck size={13} /> ประเมินทดลองงาน
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Annual KPI */}
      {tab === "ANNUAL" && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">พนักงาน / แผนก</th>
                  <th className="px-4 py-3">สถานะพนักงาน</th>
                  <th className="px-4 py-3 text-center">มาทำงานตรงเวลา</th>
                  <th className="px-4 py-3 text-center">คะแนนล่าสุด</th>
                  <th className="px-4 py-3 text-center">เกรดล่าสุด</th>
                  <th className="px-4 py-3 text-right">ดำเนินการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {annualList.map((emp) => {
                  const st = HR_EMPLOYMENT_STATUS[emp.employmentStatus] ?? {
                    short: emp.employmentStatus,
                    cls: "bg-slate-100 text-slate-700",
                  };
                  const gradeInfo = calcGradeFromScore(emp.kpiScore);
                  return (
                    <tr key={emp.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <Link href={`/hr/employees/${emp.id}`} className="inline-flex items-center gap-1 font-semibold text-slate-900 hover:text-navy-800 hover:underline">
                          {emp.fullName}
                          <ExternalLink size={11} className="text-slate-400" />
                        </Link>
                        <div className="text-[11px] text-slate-500">
                          {emp.empCode} · {emp.position} · {emp.department}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${st.cls}`}>
                          {st.short}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center font-semibold text-emerald-700">
                        {emp.attendanceRate.toFixed(1)}%
                      </td>
                      <td className="px-4 py-3 text-center font-mono font-bold text-slate-900">
                        {emp.kpiScore.toFixed(2)} / 5.00
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${gradeInfo.cls}`}>
                          เกรด {emp.kpiGrade}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setTarget({ emp, type: "ANNUAL" })}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-navy-800 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-navy-900"
                        >
                          <Award size={13} /> ประเมิน KPI
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: History */}
      {tab === "HISTORY" && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">วันที่ประเมิน</th>
                  <th className="px-4 py-3">พนักงาน</th>
                  <th className="px-4 py-3">ประเภท / รอบ</th>
                  <th className="px-4 py-3 text-center">คะแนน / เกรด</th>
                  <th className="px-4 py-3">ผลทดลองงาน</th>
                  <th className="px-4 py-3">ผู้ประเมิน</th>
                  <th className="px-4 py-3">ความเห็น</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-10 text-center text-slate-400">
                      ยังไม่มีประวัติการประเมินที่บันทึกไว้ กดปุ่ม &ldquo;ประเมินทดลองงาน&rdquo; หรือ &ldquo;ประเมิน KPI&rdquo; เพื่อเริ่มต้น
                    </td>
                  </tr>
                ) : (
                  history.map((h) => {
                    const gradeInfo = calcGradeFromScore(h.totalScore);
                    return (
                      <tr key={h.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-mono text-slate-600">{h.evaluatedAt}</td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">{h.empName}</div>
                          <div className="text-[11px] text-slate-500">
                            {h.empCode} · {h.department}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={clsx(
                              "inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                              h.type === "PROBATION"
                                ? "border-amber-200 bg-amber-50 text-amber-800"
                                : "border-sky-200 bg-sky-50 text-sky-700",
                            )}
                          >
                            {h.type === "PROBATION" ? "ทดลองงาน" : "ประจำปี / KPI"}
                          </span>
                          <div className="mt-0.5 text-[11px] text-slate-600">{h.roundLabel}</div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="font-mono font-bold text-slate-900">{h.totalScore.toFixed(2)}</div>
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${gradeInfo.cls}`}>
                            เกรด {h.grade}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {h.probationOutcome ? (
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${PROBATION_OUTCOME_META[h.probationOutcome].cls}`}
                            >
                              {PROBATION_OUTCOME_META[h.probationOutcome].short}
                            </span>
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{h.evaluatorName}</td>
                        <td className="px-4 py-3 text-slate-600">{h.comment || "-"}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Evaluation Modal */}
      {target && (
        <HrEvaluationModal
          employee={target.emp}
          defaultType={target.type}
          onClose={() => setTarget(null)}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}
