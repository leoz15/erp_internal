"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, ChevronRight, Plus, X } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import {
  CsRepairJob,
  CsRepairStatus,
  INITIAL_CS_PROJECTS,
  INITIAL_CS_REPAIR_JOBS,
  INITIAL_CS_TEAM,
} from "@/lib/csServiceMock";

type RepairFilterTab = "ALL" | "PENDING" | "ASSESSING" | "WAITING_PARTS" | "READY_TO_CLOSE";

const REPAIR_STATUS_STYLE: Record<
  CsRepairStatus,
  { label: string; badgeClass: string; actionLabel: string }
> = {
  ASSESSING: {
    label: "กำลังประเมินหน้างาน",
    badgeClass: "bg-[#113163] text-white",
    actionLabel: "ประเมินอาการ",
  },
  PENDING_URGENT: {
    label: "รอรับเรื่อง (ด่วน)",
    badgeClass: "bg-rose-100 text-rose-700",
    actionLabel: "รับเรื่อง",
  },
  PENDING: {
    label: "รอรับเรื่อง",
    badgeClass: "bg-slate-100 text-slate-600",
    actionLabel: "รับเรื่อง",
  },
  WAITING_PARTS: {
    label: "รออนุมัติสั่งอะไหล่",
    badgeClass: "bg-amber-100 text-amber-800",
    actionLabel: "ดูรายการอะไหล่",
  },
  READY_TO_CLOSE: {
    label: "ทดสอบผ่าน — รอปิดงาน",
    badgeClass: "bg-emerald-100 text-emerald-700",
    actionLabel: "เซ็นปิดงาน",
  },
  CLOSED: {
    label: "ปิดงานแล้ว",
    badgeClass: "bg-slate-100 text-slate-500",
    actionLabel: "ดูประวัติ",
  },
};

export function CsRepairsClient() {
  const [jobs, setJobs] = useState<CsRepairJob[]>(INITIAL_CS_REPAIR_JOBS);
  const [filter, setFilter] = useState<RepairFilterTab>("ALL");

  const [activeJob, setActiveJob] = useState<CsRepairJob | null>(null);
  const [assignTech, setAssignTech] = useState("ช่างธนพล วงศ์สุวรรณ");
  const [noteInput, setNoteInput] = useState("");
  const [partsInput, setPartsInput] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [newSite, setNewSite] = useState(INITIAL_CS_PROJECTS[0].siteName);
  const [newModel, setNewModel] = useState("Ricoh IM C3000");
  const [newSn, setNewSn] = useState("SN-PRN-90421");
  const [newSymptom, setNewSymptom] = useState("");
  const [newUrgent, setNewUrgent] = useState(false);

  const technicians = INITIAL_CS_TEAM.filter((t) => t.role === "TECHNICIAN");

  const kpis = useMemo(
    () => ({
      pending: jobs.filter((j) => j.status === "PENDING" || j.status === "PENDING_URGENT").length,
      assessing: jobs.filter((j) => j.status === "ASSESSING").length,
      waitingParts: jobs.filter((j) => j.status === "WAITING_PARTS").length,
      readyToClose: jobs.filter((j) => j.status === "READY_TO_CLOSE").length,
    }),
    [jobs]
  );

  const filtered = useMemo(() => {
    if (filter === "ALL") return jobs;
    if (filter === "PENDING") {
      return jobs.filter((j) => j.status === "PENDING" || j.status === "PENDING_URGENT");
    }
    return jobs.filter((j) => j.status === filter);
  }, [jobs, filter]);

  function openJobAction(job: CsRepairJob) {
    setActiveJob(job);
    setAssignTech(
      job.technician === "รอจ่ายงานช่าง" ? technicians[0]?.name ?? "ช่างธนพล วงศ์สุวรรณ" : job.technician
    );
    setNoteInput(job.assessmentNote ?? "");
    setPartsInput(job.partsRequested ?? "");
  }

  function updateJobStatus(nextStatus: CsRepairStatus) {
    if (!activeJob) return;
    setJobs((prev) =>
      prev.map((j) =>
        j.id === activeJob.id
          ? {
              ...j,
              status: nextStatus,
              technician:
                activeJob.status === "PENDING" || activeJob.status === "PENDING_URGENT"
                  ? assignTech
                  : j.technician,
              assessmentNote: noteInput || j.assessmentNote,
              partsRequested: partsInput || j.partsRequested,
            }
          : j
      )
    );
    setActiveJob(null);
  }

  function handleCreateJob(e: React.FormEvent) {
    e.preventDefault();
    const nextNum = 6844 + jobs.length;
    const created: CsRepairJob = {
      id: `JOB-${Date.now()}`,
      jobCode: `CS-2026-${nextNum}`,
      siteName: newSite,
      machineModel: newModel.trim() || "Ricoh IM C3000",
      serialNo: newSn.trim() || "SN-NEW-001",
      symptom: newSymptom.trim() || "แจ้งตรวจเช็กอาการเครื่องพิมพ์หน้างาน",
      technician: "รอจ่ายงานช่าง",
      reportedAt: "15/12/2026 09:30",
      status: newUrgent ? "PENDING_URGENT" : "PENDING",
    };
    setJobs((prev) => [created, ...prev]);
    setCreateOpen(false);
    setNewSymptom("");
    setNewUrgent(false);
  }

  return (
    <div className="min-h-screen bg-[#F7F9FC]">
      <TopBar title="แจ้งซ่อมและประเมินอาการ" />

      <main className="mx-auto max-w-[1440px] space-y-5 p-6">
        {/* 4 KPI Summary Cards */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/90 bg-white px-5 py-4 shadow-2xs">
            <div className="text-[12px] font-medium text-slate-500">รอรับเรื่อง / จ่ายงาน</div>
            <div className="mt-2 text-[26px] font-bold leading-none text-orange-600">
              {kpis.pending}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200/90 bg-white px-5 py-4 shadow-2xs">
            <div className="text-[12px] font-medium text-slate-500">กำลังประเมินหน้างาน</div>
            <div className="mt-2 text-[26px] font-bold leading-none text-[#113163]">
              {kpis.assessing}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200/90 bg-white px-5 py-4 shadow-2xs">
            <div className="text-[12px] font-medium text-slate-500">รออนุมัติสั่งอะไหล่</div>
            <div className="mt-2 text-[26px] font-bold leading-none text-amber-700">
              {kpis.waitingParts}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200/90 bg-white px-5 py-4 shadow-2xs">
            <div className="text-[12px] font-medium text-slate-500">ทดสอบผ่าน — รอปิดงาน</div>
            <div className="mt-2 text-[26px] font-bold leading-none text-emerald-600">
              {kpis.readyToClose}
            </div>
          </div>
        </section>

        {/* Filter Pills + Create CTA */}
        <section className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { key: "ALL", label: `ทั้งหมด (${jobs.length})` },
                { key: "PENDING", label: `รอรับเรื่อง (${kpis.pending})` },
                { key: "ASSESSING", label: `กำลังประเมิน (${kpis.assessing})` },
                { key: "WAITING_PARTS", label: `สั่งอะไหล่ (${kpis.waitingParts})` },
                { key: "READY_TO_CLOSE", label: `รอปิดงาน (${kpis.readyToClose})` },
              ] as const
            ).map((pill) => {
              const active = filter === pill.key;
              return (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setFilter(pill.key)}
                  className={`rounded-full px-4 py-1.5 text-[12px] font-semibold transition ${
                    active
                      ? "bg-[#113163] text-white shadow-2xs"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#113163] px-4 py-2.5 text-[13px] font-semibold text-white shadow-xs transition hover:bg-[#0d254c]"
          >
            <Plus className="h-4 w-4" />
            เปิดใบงานแจ้งซ่อมใหม่
          </button>
        </section>

        {/* Repair Jobs Table */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[12px] font-semibold text-slate-500">
                  <th className="px-5 py-3.5">รหัสใบงาน</th>
                  <th className="px-4 py-3.5">ไซต์งาน / เครื่องปริ้น</th>
                  <th className="px-4 py-3.5">อาการที่ลูกค้าแจ้ง</th>
                  <th className="px-4 py-3.5">ช่างผู้รับผิดชอบ</th>
                  <th className="px-4 py-3.5">วันที่แจ้ง</th>
                  <th className="px-4 py-3.5 text-center">สถานะ</th>
                  <th className="px-5 py-3.5 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                      ไม่พบรายการใบงานแจ้งซ่อมในหมวดนี้
                    </td>
                  </tr>
                ) : (
                  filtered.map((job) => {
                    const st = REPAIR_STATUS_STYLE[job.status];
                    return (
                      <tr key={job.id} className="transition hover:bg-slate-50/70">
                        <td className="px-5 py-4 font-mono font-bold text-[#1D4ED8]">
                          {job.jobCode}
                        </td>
                        <td className="px-4 py-4">
                          <div className="font-semibold text-slate-900">{job.siteName}</div>
                          <div className="mt-0.5 text-[12px] text-slate-400">
                            {job.machineModel} • {job.serialNo}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-slate-700">{job.symptom}</td>
                        <td className="px-4 py-4 text-slate-600">{job.technician}</td>
                        <td className="px-4 py-4 text-[12px] text-slate-500">{job.reportedAt}</td>
                        <td className="px-4 py-4 text-center">
                          <span
                            className={`inline-block rounded-lg px-3 py-1.5 text-[11px] font-semibold ${st.badgeClass}`}
                          >
                            {st.label}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => openJobAction(job)}
                            className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] transition hover:text-[#113163]"
                          >
                            {st.actionLabel}
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Action / Workflow Modal */}
      {activeJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-[16px] font-bold text-slate-900">
                  {activeJob.jobCode} — {REPAIR_STATUS_STYLE[activeJob.status].actionLabel}
                </h2>
                <p className="text-[12px] text-slate-500">
                  {activeJob.siteName} ({activeJob.machineModel} • {activeJob.serialNo})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveJob(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 px-6 py-5 text-[13px]">
              <div className="rounded-xl bg-slate-50 p-3.5">
                <div className="text-[11px] text-slate-400">อาการที่ลูกค้าแจ้ง</div>
                <div className="mt-0.5 font-semibold text-slate-800">{activeJob.symptom}</div>
              </div>

              {(activeJob.status === "PENDING" || activeJob.status === "PENDING_URGENT") && (
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                    มอบหมายช่างเข้าประเมินหน้างาน
                  </label>
                  <select
                    value={assignTech}
                    onChange={(e) => setAssignTech(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 focus:border-[#113163] focus:outline-none"
                  >
                    {technicians.map((t) => (
                      <option key={t.id} value={t.name}>
                        {t.name} ({t.zone})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                  บันทึกผลประเมินอาการ / การแก้ไขหน้างาน
                </label>
                <textarea
                  rows={3}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="ระบุสาเหตุและผลการทดสอบเครื่อง..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 focus:border-[#113163] focus:outline-none"
                />
              </div>

              {(activeJob.status === "ASSESSING" || activeJob.status === "WAITING_PARTS") && (
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                    รายการอะไหล่ที่ขอเบิก / สั่งซื้อ (ถ้ามี)
                  </label>
                  <input
                    value={partsInput}
                    onChange={(e) => setPartsInput(e.target.value)}
                    placeholder="เช่น ชุด Fuser Unit 1 ชุด หรือ Drum Unit"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 focus:border-[#113163] focus:outline-none"
                  />
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setActiveJob(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-[13px] font-semibold text-slate-700"
              >
                ปิด
              </button>

              {(activeJob.status === "PENDING" || activeJob.status === "PENDING_URGENT") && (
                <button
                  type="button"
                  onClick={() => updateJobStatus("ASSESSING")}
                  className="rounded-xl bg-[#113163] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#0d254c]"
                >
                  ยืนยันรับเรื่อง & จ่ายงานช่าง
                </button>
              )}

              {activeJob.status === "ASSESSING" && (
                <>
                  <button
                    type="button"
                    onClick={() => updateJobStatus("WAITING_PARTS")}
                    className="rounded-xl bg-amber-600 px-4 py-2 text-[13px] font-semibold text-white hover:bg-amber-700"
                  >
                    ขออนุมัติสั่งอะไหล่
                  </button>
                  <button
                    type="button"
                    onClick={() => updateJobStatus("READY_TO_CLOSE")}
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white hover:bg-emerald-700"
                  >
                    ทดสอบผ่าน → รอปิดงาน
                  </button>
                </>
              )}

              {activeJob.status === "WAITING_PARTS" && (
                <button
                  type="button"
                  onClick={() => updateJobStatus("READY_TO_CLOSE")}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white hover:bg-emerald-700"
                >
                  อนุมัติอะไหล่ & ทดสอบผ่าน
                </button>
              )}

              {activeJob.status === "READY_TO_CLOSE" && (
                <button
                  type="button"
                  onClick={() => updateJobStatus("CLOSED")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  ยืนยันเซ็นปิดงาน
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create Repair Job Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
          <form
            onSubmit={handleCreateJob}
            className="w-full max-w-lg rounded-2xl bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h2 className="text-[16px] font-bold text-slate-900">เปิดใบงานแจ้งซ่อมใหม่</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3.5 px-6 py-5 text-[13px]">
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                  ไซต์งานลูกค้า
                </label>
                <select
                  value={newSite}
                  onChange={(e) => setNewSite(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 focus:border-[#113163] focus:outline-none"
                >
                  {INITIAL_CS_PROJECTS.map((p) => (
                    <option key={p.id} value={p.siteName}>
                      {p.siteName} ({p.code})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                    รุ่นเครื่องปริ้น
                  </label>
                  <input
                    required
                    value={newModel}
                    onChange={(e) => setNewModel(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 focus:border-[#113163] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                    Serial Number
                  </label>
                  <input
                    required
                    value={newSn}
                    onChange={(e) => setNewSn(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 focus:border-[#113163] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                  อาการที่ลูกค้าแจ้ง
                </label>
                <textarea
                  required
                  rows={3}
                  value={newSymptom}
                  onChange={(e) => setNewSymptom(e.target.value)}
                  placeholder="เช่น กระดาษติดถาด 1 หรือขึ้นรหัส Error..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 focus:border-[#113163] focus:outline-none"
                />
              </div>
              <label className="flex items-center gap-2 text-[12px] font-semibold text-rose-700">
                <input
                  type="checkbox"
                  checked={newUrgent}
                  onChange={(e) => setNewUrgent(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300"
                />
                งานเร่งด่วน (รอรับเรื่องด่วน)
              </label>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-[13px] font-semibold text-slate-700"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#113163] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#0d254c]"
              >
                บันทึกเปิดใบงาน
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
