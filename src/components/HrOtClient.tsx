"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { CheckCircle2, Clock, Download, Plus, Wallet, X, XCircle } from "lucide-react";
import { HR_OT_TYPE, HR_REQUEST_STATUS } from "@/lib/constants";
import { money } from "@/lib/format";
import { createOtRequestAction, decideOtRequestAction } from "@/app/hr/actions";

export type HrOtRow = {
  id: string;
  otNo: string;
  empCode: string;
  empName: string;
  department: string;
  workDate: string;
  otType: string;
  hours: number;
  rateAmount: number;
  project: string | null;
  reason: string;
  status: string;
  approvedBy: string | null;
};

export function HrOtClient({
  employees,
  rows,
}: {
  employees: { id: string; empCode: string; name: string; department: string }[];
  rows: HrOtRow[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showCreate, setShowCreate] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [employeeId, setEmployeeId] = useState(employees[0]?.id ?? "");
  const [workDate, setWorkDate] = useState(new Date().toISOString().slice(0, 10));
  const [otType, setOtType] = useState("OT_1_5X");
  const [hours, setHours] = useState("3");
  const [rateAmount, setRateAmount] = useState("");
  const [project, setProject] = useState("");
  const [reason, setReason] = useState("");

  const flash = (type: "ok" | "err", text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 4000);
  };

  const approvedHours = rows.filter((r) => r.status === "APPROVED").reduce((s, r) => s + r.hours, 0);
  const approvedTotal = rows.filter((r) => r.status === "APPROVED").reduce((s, r) => s + r.rateAmount, 0);
  const pendingCount = rows.filter((r) => r.status === "PENDING").length;

  const handleCreate = () => {
    startTransition(async () => {
      const res = await createOtRequestAction({
        employeeId,
        workDate,
        otType,
        hours: Number(hours),
        rateAmount: rateAmount ? Number(rateAmount) : undefined,
        project,
        reason,
      });
      if (!res.ok) return flash("err", res.error);
      setShowCreate(false);
      setReason("");
      setProject("");
      setRateAmount("");
      flash("ok", `บันทึกคำขอเบี้ยเลี้ยง / OT เลขที่ ${res.data?.otNo} สำเร็จ`);
      router.refresh();
    });
  };

  const handleDecide = (id: string, decision: "APPROVED" | "REJECTED") => {
    startTransition(async () => {
      const res = await decideOtRequestAction(id, decision, "อรทัย มั่นคง (HR Manager)");
      if (!res.ok) return flash("err", res.error);
      flash("ok", decision === "APPROVED" ? "อนุมัติรายการ OT/เบี้ยเลี้ยงแล้ว" : "ไม่อนุมัติรายการแล้ว");
      router.refresh();
    });
  };

  return (
    <div className="space-y-5">
      {banner && (
        <div
          className={clsx(
            "rounded-xl border px-4 py-3 text-xs font-semibold",
            banner.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800",
          )}
        >
          {banner.text}
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>ชั่วโมง OT อนุมัติแล้ว</span>
            <Clock size={16} className="text-sky-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{approvedHours} ชม.</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>ยอดค่าล่วงเวลา & เบี้ยเลี้ยงอนุมัติแล้ว</span>
            <Wallet size={16} className="text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-700">฿{money(approvedTotal, 0)}</div>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-5 shadow-xs">
          <div className="text-xs font-medium text-amber-800">รายการรออนุมัติ</div>
          <div className="mt-2 text-2xl font-bold text-amber-700">{pendingCount} รายการ</div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="text-xs text-slate-600">
          ระบบคำนวณค่า OT อัตโนมัติจากฐานเงินเดือนพนักงาน (1.5x / 2.0x / 3.0x) หรือระบุยอดเบี้ยเลี้ยงเหมาจ่าย
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/api/export/hr?type=ot"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download size={14} /> Export CSV
          </a>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy-800 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-900"
          >
            <Plus size={14} /> ยื่นขอเบี้ยเลี้ยง / OT
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">เลขที่</th>
                <th className="px-4 py-3">พนักงาน / แผนก</th>
                <th className="px-4 py-3">วันที่ปฏิบัติงาน</th>
                <th className="px-4 py-3">ประเภท OT / เบี้ยเลี้ยง</th>
                <th className="px-4 py-3 text-right">ชั่วโมง</th>
                <th className="px-4 py-3 text-right">ยอดเงิน (บาท)</th>
                <th className="px-4 py-3">รายละเอียด / โครงการ</th>
                <th className="px-4 py-3">สถานะ</th>
                <th className="px-4 py-3 text-right">อนุมัติ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => {
                const otMeta = HR_OT_TYPE[r.otType] ?? { label: r.otType, cls: "bg-slate-100 text-slate-700" };
                const st = HR_REQUEST_STATUS[r.status] ?? { label: r.status, cls: "bg-slate-100 text-slate-700" };
                return (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono font-bold text-navy-800">{r.otNo}</td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-800">{r.empName}</div>
                      <div className="text-[11px] text-slate-500">
                        {r.empCode} · {r.department}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{r.workDate}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${otMeta.cls}`}>{otMeta.label}</span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold">{r.hours}</td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-slate-900">฿{money(r.rateAmount, 0)}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800">{r.reason}</div>
                      {r.project && <div className="text-[11px] text-slate-500">โครงการ: {r.project}</div>}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${st.cls}`}>{st.label}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {r.status === "PENDING" ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleDecide(r.id, "APPROVED")}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                          >
                            <CheckCircle2 size={12} /> อนุมัติ
                          </button>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleDecide(r.id, "REJECTED")}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <XCircle size={12} /> ปฏิเสธ
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400">{r.approvedBy || "-"}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">ยื่นคำขอเบี้ยเลี้ยง / ค่าล่วงเวลา (OT)</h3>
              <button type="button" onClick={() => setShowCreate(false)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">พนักงาน</label>
                  <select value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2">
                    {employees.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name} ({e.department})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">วันที่ปฏิบัติงาน</label>
                  <input type="date" value={workDate} onChange={(e) => setWorkDate(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="mb-1 block font-semibold text-slate-700">ประเภท</label>
                  <select value={otType} onChange={(e) => setOtType(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2">
                    {Object.entries(HR_OT_TYPE).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">จำนวนชั่วโมง</label>
                  <input type="number" step="0.5" min={0} value={hours} onChange={(e) => setHours(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">ยอดเงิน (เว้นว่างให้คำนวณอัตโนมัติ)</label>
                  <input type="number" value={rateAmount} onChange={(e) => setRateAmount(e.target.value)} placeholder="คำนวณจากฐานเงินเดือน" className="w-full rounded-lg border border-slate-200 px-3 py-2" />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">โครงการ / หน้างาน</label>
                  <input value={project} onChange={(e) => setProject(e.target.value)} placeholder="เช่น รพ.แกลง" className="w-full rounded-lg border border-slate-200 px-3 py-2" />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">รายละเอียดงาน / เหตุผล *</label>
                <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="ระบุงานที่ปฏิบัติล่วงเวลาหรือเบี้ยเลี้ยง..." className="w-full rounded-lg border border-slate-200 px-3 py-2" />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setShowCreate(false)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600">
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleCreate}
                className="rounded-lg bg-navy-800 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-900 disabled:opacity-50"
              >
                ส่งคำขออนุมัติ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
