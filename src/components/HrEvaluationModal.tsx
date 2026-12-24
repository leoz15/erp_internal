"use client";

import { useMemo, useState, useTransition } from "react";
import clsx from "clsx";
import { Award, CheckCircle2, ClipboardCheck, X } from "lucide-react";
import { saveEmployeeEvaluationAction } from "@/app/hr/actions";
import {
  calcGradeFromScore,
  calcWeightedScore,
  getCriteriaByType,
  loadEvaluations,
  PROBATION_OUTCOME_META,
  saveEvaluations,
  type EvaluationType,
  type HrEvaluationRecord,
  type ProbationOutcome,
} from "@/lib/hrEvaluations";

export type EvaluableEmployee = {
  id: string;
  empCode: string;
  fullName: string;
  department: string;
  position: string;
  employmentStatus: string;
  probationDays: number;
  attendanceRate: number;
  annualLeaveUsed: number;
  otHoursMonth: number;
};

export function HrEvaluationModal({
  employee,
  defaultType = "ANNUAL",
  onClose,
  onSaved,
}: {
  employee: EvaluableEmployee;
  defaultType?: EvaluationType;
  onClose: () => void;
  onSaved: (record: HrEvaluationRecord) => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [evalType, setEvalType] = useState<EvaluationType>(defaultType);
  const [roundLabel, setRoundLabel] = useState(
    defaultType === "PROBATION"
      ? `ประเมินทดลองงาน (${employee.probationDays || 119} วัน)`
      : "ประเมินประจำปี พ.ศ. 2569",
  );
  const [evaluatorName, setEvaluatorName] = useState("อรทัย มั่นคง (HR Manager)");
  const [scores, setScores] = useState<Record<string, number>>({
    learning: 4,
    kpi: 4,
    quality: 4,
    discipline: 4,
    teamwork: 4,
    growth: 4,
  });
  const [probationOutcome, setProbationOutcome] = useState<ProbationOutcome>("PASS");
  const [comment, setComment] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const criteria = useMemo(() => getCriteriaByType(evalType), [evalType]);
  const totalScore = useMemo(() => calcWeightedScore(evalType, scores), [evalType, scores]);
  const gradeInfo = useMemo(() => calcGradeFromScore(totalScore), [totalScore]);

  const handleTypeChange = (next: EvaluationType) => {
    setEvalType(next);
    setRoundLabel(
      next === "PROBATION"
        ? `ประเมินทดลองงาน (${employee.probationDays || 119} วัน)`
        : "ประเมินประจำปี พ.ศ. 2569",
    );
  };

  const handleSave = () => {
    setErrorMsg(null);
    if (!roundLabel.trim()) {
      setErrorMsg("กรุณาระบุชื่อรอบการประเมิน");
      return;
    }

    const promoteToActive =
      evalType === "PROBATION" &&
      probationOutcome === "PASS" &&
      employee.employmentStatus === "PROBATION";

    startTransition(async () => {
      const res = await saveEmployeeEvaluationAction({
        employeeId: employee.id,
        kpiScore: totalScore,
        kpiGrade: gradeInfo.grade,
        promoteToActive,
      });

      if (!res.ok) {
        setErrorMsg(res.error || "ไม่สามารถบันทึกผลการประเมินได้");
        return;
      }

      const record: HrEvaluationRecord = {
        id: `EV-${Date.now()}`,
        employeeId: employee.id,
        empCode: employee.empCode,
        empName: employee.fullName,
        department: employee.department,
        position: employee.position,
        type: evalType,
        roundLabel: roundLabel.trim(),
        evaluatedAt: new Date().toISOString().slice(0, 10),
        evaluatorName: evaluatorName.trim() || "HR Manager",
        scores: Object.fromEntries(criteria.map((c) => [c.key, scores[c.key] ?? 4])),
        totalScore,
        grade: gradeInfo.grade,
        probationOutcome: evalType === "PROBATION" ? probationOutcome : undefined,
        comment: comment.trim(),
        attendanceSnapshot: employee.attendanceRate,
      };

      const existing = loadEvaluations();
      saveEvaluations([record, ...existing]);
      onSaved(record);
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              บันทึกผลการประเมินพนักงาน — {employee.fullName}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {employee.empCode} · {employee.position} · แผนก {employee.department}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5 text-xs">
          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 font-semibold text-rose-700">
              {errorMsg}
            </div>
          )}

          {/* Evaluation Type Toggle */}
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => handleTypeChange("PROBATION")}
              className={clsx(
                "inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition",
                evalType === "PROBATION"
                  ? "bg-white text-navy-800 shadow-xs"
                  : "text-slate-600 hover:text-slate-900",
              )}
            >
              <ClipboardCheck size={14} /> ประเมินทดลองงาน (Probation)
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange("ANNUAL")}
              className={clsx(
                "inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition",
                evalType === "ANNUAL"
                  ? "bg-white text-navy-800 shadow-xs"
                  : "text-slate-600 hover:text-slate-900",
              )}
            >
              <Award size={14} /> ประเมินประจำปี / KPI (Annual)
            </button>
          </div>

          {/* Real Employee Stats Snapshot */}
          <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-center">
            <div>
              <div className="text-[10px] text-slate-500">การมาทำงานตรงเวลา</div>
              <div className="mt-0.5 text-sm font-bold text-emerald-700">
                {employee.attendanceRate.toFixed(1)}%
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500">ลาพักร้อนที่ใช้ไป</div>
              <div className="mt-0.5 text-sm font-bold text-sky-700">
                {employee.annualLeaveUsed} วัน
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500">OT สะสมเดือนนี้</div>
              <div className="mt-0.5 text-sm font-bold text-navy-800">
                {employee.otHoursMonth} ชม.
              </div>
            </div>
          </div>

          {/* Round & Evaluator */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-slate-700">รอบการประเมิน *</label>
              <input
                value={roundLabel}
                onChange={(e) => setRoundLabel(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">ชื่อผู้ประเมิน</label>
              <input
                value={evaluatorName}
                onChange={(e) => setEvaluatorName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
          </div>

          {/* Criteria Scoring */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800">เกณฑ์การให้คะแนน (1 = ปรับปรุง, 5 = ดีเยี่ยม)</span>
              <span className="text-[11px] text-slate-500">น้ำหนักรวม 100%</span>
            </div>

            {criteria.map((c) => {
              const current = scores[c.key] ?? 4;
              return (
                <div
                  key={c.key}
                  className="flex flex-col justify-between gap-2.5 rounded-xl border border-slate-200 p-3 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{c.label}</span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                        {c.weight}%
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">{c.description}</div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setScores((prev) => ({ ...prev, [c.key]: n }))}
                        className={clsx(
                          "h-8 w-8 rounded-lg border text-xs font-bold transition",
                          current === n
                            ? "border-navy-800 bg-navy-800 text-white"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
                        )}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Score Summary Card */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div>
              <div className="text-[11px] text-slate-500">คะแนนถ่วงน้ำหนักรวม</div>
              <div className="text-xl font-bold text-navy-900">
                {totalScore.toFixed(2)} <span className="text-xs font-normal text-slate-500">/ 5.00</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className={`rounded-full border px-3 py-1 text-xs font-bold ${gradeInfo.cls}`}>
                เกรด {gradeInfo.grade} · {gradeInfo.label}
              </span>
            </div>
          </div>

          {/* Probation Outcome */}
          {evalType === "PROBATION" && (
            <div className="space-y-2">
              <label className="block font-bold text-slate-800">ผลการพิจารณาช่วงทดลองงาน</label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {(["PASS", "EXTEND", "FAIL"] as ProbationOutcome[]).map((outcome) => {
                  const meta = PROBATION_OUTCOME_META[outcome];
                  const active = probationOutcome === outcome;
                  return (
                    <button
                      key={outcome}
                      type="button"
                      onClick={() => setProbationOutcome(outcome)}
                      className={clsx(
                        "rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition",
                        active
                          ? "border-navy-800 bg-sky-50 text-navy-900 ring-1 ring-navy-800"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
                      )}
                    >
                      <div className="flex items-center gap-1.5">
                        {active && <CheckCircle2 size={14} className="text-navy-800" />}
                        <span>{meta.short}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
              {probationOutcome === "PASS" && employee.employmentStatus === "PROBATION" && (
                <p className="text-[11px] font-medium text-emerald-700">
                  * ระบบจะปรับสถานะพนักงานเป็น Active Employee / พนักงานประจำ ให้อัตโนมัติหลังบันทึก
                </p>
              )}
            </div>
          )}

          {/* Comment */}
          <div>
            <label className="mb-1 block font-semibold text-slate-700">ความคิดเห็น / ข้อเสนอแนะเพื่อการพัฒนา</label>
            <textarea
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="สรุปจุดเด่น สิ่งที่ควรพัฒนา หรือข้อเสนอปรับตำแหน่ง/เงินเดือน..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50/50 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={handleSave}
            className="rounded-lg bg-navy-800 px-5 py-2 text-xs font-semibold text-white hover:bg-navy-900 disabled:opacity-50"
          >
            {isPending ? "กำลังบันทึก..." : "บันทึกผลการประเมิน"}
          </button>
        </div>
      </div>
    </div>
  );
}
