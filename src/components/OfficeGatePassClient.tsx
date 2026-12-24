"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  LogIn,
  LogOut,
  MapPin,
  Plus,
  QrCode,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import { OFFICE_REQ_STATUS } from "@/lib/constants";
import { QrCodeSvg } from "@/components/QrCodeSvg";
import {
  approveRequisitionAction,
  createRequisitionAction,
  rejectRequisitionAction,
  securityCheckinGatePassAction,
  securityCheckoutGatePassAction,
} from "@/app/office/actions";

export type GatePassRow = {
  id: string;
  reqNo: string;
  requesterName: string;
  departmentName: string;
  purpose: string;
  destination: string | null;
  outDate: string | null;
  dueDate: string | null;
  isOverdue: boolean;
  approvalSteps: number;
  currentStep: number;
  approvedByStep1: string | null;
  approvedByStep2: string | null;
  gatePassQr: string | null;
  checkoutBy: string | null;
  checkedOutAt: string | null;
  checkoutPhotoUrl: string | null;
  checkinBy: string | null;
  checkedInAt: string | null;
  checkinPhotoUrl: string | null;
  status: string;
  statusReason: string | null;
  items: { id: string; label: string; assetCode: string | null }[];
};

export function OfficeGatePassClient({
  users,
  availableAssets,
  gatePasses,
}: {
  users: { id: string; name: string; department: string }[];
  availableAssets: { id: string; assetCode: string; serialNumber: string; itemName: string }[];
  gatePasses: GatePassRow[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Create Gate Pass modal
  const [showCreate, setShowCreate] = useState(false);
  const [requesterId, setRequesterId] = useState(users[0]?.id ?? "");
  const [destination, setDestination] = useState("");
  const [purpose, setPurpose] = useState("");
  const [outDate, setOutDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState("");
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);

  // QR Pass modal
  const [qrPass, setQrPass] = useState<GatePassRow | null>(null);

  // Security Checkout / Checkin modals
  const [checkoutPass, setCheckoutPass] = useState<GatePassRow | null>(null);
  const [checkoutPhoto, setCheckoutPhoto] = useState("");

  const [checkinPass, setCheckinPass] = useState<GatePassRow | null>(null);
  const [checkinCondition, setCheckinCondition] = useState<"AVAILABLE" | "DAMAGED">("AVAILABLE");
  const [checkinPhoto, setCheckinPhoto] = useState("");

  // Reject modal
  const [rejectPass, setRejectPass] = useState<GatePassRow | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const overdueList = gatePasses.filter((g) => g.isOverdue);

  const flash = (type: "ok" | "err", text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 4000);
  };

  const toggleAsset = (id: string) => {
    setSelectedAssetIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleCreate = () => {
    startTransition(async () => {
      const res = await createRequisitionAction({
        reqType: "EXTERNAL_GATE_PASS",
        requesterId,
        purpose,
        destination,
        outDate,
        dueDate,
        consumables: [],
        assetIds: selectedAssetIds,
      });
      if (!res.ok) return flash("err", res.error);
      setShowCreate(false);
      setDestination("");
      setPurpose("");
      setDueDate("");
      setSelectedAssetIds([]);
      flash("ok", `สร้างใบขอเบิกออกภายนอก (Gate Pass) ${res.data?.reqNo} สำเร็จ — รออนุมัติ 2 ขั้น`);
      router.refresh();
    });
  };

  const handleApprove = (g: GatePassRow) => {
    const actor = g.currentStep === 0 ? "สมพร ใจดี (หัวหน้าแผนก)" : "อรทัย มั่นคง (ธุรการ/คลัง)";
    startTransition(async () => {
      const res = await approveRequisitionAction(g.id, actor);
      if (!res.ok) return flash("err", res.error);
      flash(
        "ok",
        g.currentStep + 1 >= g.approvalSteps
          ? `อนุมัติครบ 2 ขั้นแล้ว — สร้าง Digital Gate Pass QR สำหรับ ${g.reqNo} เรียบร้อย`
          : `อนุมัติขั้นที่ 1/2 สำหรับ ${g.reqNo} สำเร็จ — รออนุมัติขั้นที่ 2`,
      );
      router.refresh();
    });
  };

  const handleReject = () => {
    if (!rejectPass) return;
    startTransition(async () => {
      const res = await rejectRequisitionAction(rejectPass.id, "สมพร ใจดี", rejectReason);
      if (!res.ok) return flash("err", res.error);
      setRejectPass(null);
      setRejectReason("");
      flash("ok", `ไม่อนุมัติ ${rejectPass.reqNo} และคืนสถานะครุภัณฑ์แล้ว`);
      router.refresh();
    });
  };

  const handleCheckout = () => {
    if (!checkoutPass) return;
    startTransition(async () => {
      const res = await securityCheckoutGatePassAction(
        checkoutPass.id,
        "ธนพล แก้วมณี (รปภ.)",
        checkoutPhoto || `checkout-${checkoutPass.reqNo}.jpg`,
      );
      if (!res.ok) return flash("err", res.error);
      setCheckoutPass(null);
      setCheckoutPhoto("");
      flash("ok", `รปภ. ตรวจของออกนอกพื้นที่ (${checkoutPass.reqNo}) เรียบร้อย`);
      router.refresh();
    });
  };

  const handleCheckin = () => {
    if (!checkinPass) return;
    startTransition(async () => {
      const res = await securityCheckinGatePassAction(
        checkinPass.id,
        "ธนพล แก้วมณี (รปภ.)",
        checkinCondition,
        checkinPhoto || `checkin-${checkinPass.reqNo}.jpg`,
      );
      if (!res.ok) return flash("err", res.error);
      setCheckinPass(null);
      setCheckinPhoto("");
      flash("ok", `ตรวจรับของกลับเข้าสำนักงาน (${checkinPass.reqNo}) สำเร็จ`);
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

      {/* Overdue Alert Banner */}
      {overdueList.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-300 bg-rose-50 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
              <AlertTriangle size={18} />
            </div>
            <div>
              <div className="text-xs font-bold text-rose-800">
                พบรายการนำทรัพย์สินออกภายนอกเลยกำหนดคืน (OVERDUE) จำนวน {overdueList.length} รายการ
              </div>
              <div className="text-[11px] text-rose-700">
                {overdueList.map((o) => `${o.reqNo} (${o.requesterName} · กำหนดคืน ${o.dueDate})`).join(" | ")}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div>
          <h2 className="text-sm font-bold text-slate-900">รายการเบิกของออกนอกสถานที่ (External Gate Pass · อนุมัติ 2 ขั้น)</h2>
          <p className="text-xs text-slate-500">
            อนุมัติครบ 2 ขั้น → สร้าง Digital Gate Pass QR → รปภ. สแกน Check-out / Check-in พร้อมแนบภาพถ่ายสภาพทรัพย์สิน
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-navy-800 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-900"
        >
          <Plus size={15} /> สร้างคำขอ Gate Pass ออกภายนอก
        </button>
      </div>

      {/* Gate Pass Cards */}
      <div className="space-y-3">
        {gatePasses.map((g) => {
          const effStatus = g.isOverdue ? "OVERDUE" : g.status;
          const st = OFFICE_REQ_STATUS[effStatus] ?? { label: effStatus, cls: "bg-slate-100 text-slate-700" };
          return (
            <div
              key={g.id}
              className={clsx(
                "rounded-2xl border bg-white p-5 shadow-xs",
                g.isOverdue ? "border-rose-300 ring-1 ring-rose-200" : "border-slate-200",
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-navy-800">{g.reqNo}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${st.cls}`}>
                      {st.label}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                      อนุมัติ {g.currentStep}/{g.approvalSteps} ขั้น
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700">
                    <span className="font-semibold">ผู้เบิก: {g.requesterName} ({g.departmentName})</span>
                    <span className="inline-flex items-center gap-1 text-indigo-700">
                      <MapPin size={13} /> {g.destination || "-"}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600">วัตถุประสงค์: {g.purpose}</div>
                  <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500">
                    <span>วันที่นำออก: <b className="text-slate-700">{g.outDate ?? "-"}</b></span>
                    <span>กำหนดคืน (Due Date): <b className={g.isOverdue ? "text-rose-600" : "text-slate-700"}>{g.dueDate ?? "-"}</b></span>
                    {g.approvedByStep1 && <span>อนุมัติ 1: {g.approvedByStep1}</span>}
                    {g.approvedByStep2 && <span>อนุมัติ 2: {g.approvedByStep2}</span>}
                  </div>
                  {(g.checkoutBy || g.checkinBy) && (
                    <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
                      {g.checkoutBy && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 font-medium text-sky-800">
                          <LogOut size={11} /> Check-out: {g.checkoutBy} ({g.checkedOutAt}) · ภาพ: {g.checkoutPhotoUrl || "-"}
                        </span>
                      )}
                      {g.checkinBy && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 font-medium text-emerald-800">
                          <LogIn size={11} /> Check-in: {g.checkinBy} ({g.checkedInAt}) · ภาพ: {g.checkinPhotoUrl || "-"}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Action buttons */}
                <div className="flex flex-wrap items-center gap-2">
                  {g.status === "PENDING_APPROVAL" && (
                    <>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleApprove(g)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <CheckCircle2 size={14} /> อนุมัติขั้นที่ {g.currentStep + 1}/2
                      </button>
                      <button
                        type="button"
                        onClick={() => setRejectPass(g)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <XCircle size={14} /> ไม่อนุมัติ
                      </button>
                    </>
                  )}
                  {g.gatePassQr && (
                    <button
                      type="button"
                      onClick={() => setQrPass(g)}
                      className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                    >
                      <QrCode size={14} /> Digital Gate Pass QR
                    </button>
                  )}
                  {g.status === "APPROVED" && (
                    <button
                      type="button"
                      onClick={() => setCheckoutPass(g)}
                      className="inline-flex items-center gap-1 rounded-lg bg-navy-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-navy-900"
                    >
                      <ShieldCheck size={14} /> รปภ. ตรวจของออก (Check-out)
                    </button>
                  )}
                  {(g.status === "ISSUED" || g.status === "OVERDUE") && (
                    <button
                      type="button"
                      onClick={() => {
                        setCheckinPass(g);
                        setCheckinCondition("AVAILABLE");
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <LogIn size={14} /> รปภ. รับของกลับ (Check-in)
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                {g.items.map((it) => (
                  <span
                    key={it.id}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 px-2.5 py-1 text-xs font-semibold text-indigo-900"
                  >
                    {it.label}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal: Create Gate Pass */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">สร้างคำขอเบิกทรัพย์สินออกภายนอก (External Gate Pass)</h3>
              <button type="button" onClick={() => setShowCreate(false)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">ผู้ขอเบิก</label>
                  <select
                    value={requesterId}
                    onChange={(e) => setRequesterId(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.department})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">สถานที่ปลายทาง *</label>
                  <input
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="เช่น รพ.แกลง จ.ระยอง"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">วัตถุประสงค์การนำออก *</label>
                <input
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="เช่น นำโปรเจกเตอร์และแท็บเล็ตไปอบรมหน้างานลูกค้า"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">วันที่นำออก</label>
                  <input
                    type="date"
                    value={outDate}
                    onChange={(e) => setOutDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">กำหนดวันคืน (Due Date) *</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block font-semibold text-slate-700">เลือกครุภัณฑ์ที่ต้องการนำออก (เฉพาะที่พร้อมเบิก)</label>
                {availableAssets.length === 0 ? (
                  <div className="rounded-lg bg-slate-50 p-3 text-slate-500">ไม่มีครุภัณฑ์พร้อมเบิก</div>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {availableAssets.map((a) => {
                      const checked = selectedAssetIds.includes(a.id);
                      return (
                        <label
                          key={a.id}
                          className={clsx(
                            "flex cursor-pointer items-center gap-2 rounded-lg border p-2.5",
                            checked ? "border-indigo-500 bg-indigo-50/40" : "border-slate-200",
                          )}
                        >
                          <input type="checkbox" checked={checked} onChange={() => toggleAsset(a.id)} />
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-slate-800">
                              <span className="font-mono text-indigo-700">{a.assetCode}</span> · {a.itemName}
                            </div>
                            <div className="font-mono text-[10px] text-slate-500">SN: {a.serialNumber}</div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}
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
                ส่งขออนุมัติ Gate Pass (2 ขั้น)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Digital Gate Pass QR */}
      {qrPass && qrPass.gatePassQr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-xl">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-700">DIGITAL GATE PASS (APPROVED)</span>
              <button type="button" onClick={() => setQrPass(null)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>
            <div className="flex justify-center py-2">
              <QrCodeSvg value={qrPass.gatePassQr} size={184} />
            </div>
            <div className="mt-2 font-mono text-base font-bold text-navy-800">{qrPass.reqNo}</div>
            <div className="text-xs font-semibold text-slate-700">
              {qrPass.requesterName} → {qrPass.destination}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">กำหนดคืน: {qrPass.dueDate ?? "-"}</div>
            <div className="mt-3 rounded-xl bg-slate-50 p-2.5 text-left text-[11px] text-slate-700">
              {qrPass.items.map((it) => (
                <div key={it.id}>• {it.label}</div>
              ))}
            </div>
            <div className="mt-4 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-lg bg-navy-800 px-4 py-2 text-xs font-semibold text-white"
              >
                พิมพ์ใบผ่านประตู
              </button>
              <button
                type="button"
                onClick={() => setQrPass(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
              >
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Security Check-out */}
      {checkoutPass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">รปภ. สแกน QR ตรวจของออก (Security Check-out)</h3>
              <button type="button" onClick={() => setCheckoutPass(null)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>
            <p className="mb-3 text-xs text-slate-600">
              Gate Pass <b className="font-mono text-navy-800">{checkoutPass.reqNo}</b> · แนบรูปถ่ายสภาพทรัพย์สินก่อนนำออกนอกพื้นที่
            </p>
            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 flex items-center gap-1 font-semibold text-slate-700">
                  <Camera size={13} /> แนบภาพถ่ายก่อนนำออก (ชื่อไฟล์ / อัปโหลด)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setCheckoutPhoto(e.target.files?.[0]?.name ?? "")}
                  className="w-full rounded-lg border border-slate-200 p-2 text-xs"
                />
                {checkoutPhoto && <div className="mt-1 text-[11px] text-emerald-700">ไฟล์ที่เลือก: {checkoutPhoto}</div>}
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setCheckoutPass(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600">
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleCheckout}
                className="rounded-lg bg-navy-800 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-900 disabled:opacity-50"
              >
                ยืนยันตรวจของออก (Check-out)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Security Check-in */}
      {checkinPass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">รปภ. ตรวจรับของกลับเข้าสำนักงาน (Check-in)</h3>
              <button type="button" onClick={() => setCheckinPass(null)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">สภาพทรัพย์สินตอนนำกลับ</label>
                <select
                  value={checkinCondition}
                  onChange={(e) => setCheckinCondition(e.target.value as "AVAILABLE" | "DAMAGED")}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                >
                  <option value="AVAILABLE">สภาพปกติ — คืนเข้าคลังพร้อมเบิก (AVAILABLE)</option>
                  <option value="DAMAGED">พบความชำรุด — ระบุสถานะชำรุด (DAMAGED)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 flex items-center gap-1 font-semibold text-slate-700">
                  <Camera size={13} /> แนบภาพถ่ายสภาพตอนรับคืน
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setCheckinPhoto(e.target.files?.[0]?.name ?? "")}
                  className="w-full rounded-lg border border-slate-200 p-2 text-xs"
                />
                {checkinPhoto && <div className="mt-1 text-[11px] text-emerald-700">ไฟล์ที่เลือก: {checkinPhoto}</div>}
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setCheckinPass(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600">
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleCheckin}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                ยืนยันรับของกลับ (Check-in)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Reject */}
      {rejectPass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-rose-700">ไม่อนุมัติ Gate Pass {rejectPass.reqNo}</h3>
              <button type="button" onClick={() => setRejectPass(null)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="ระบุเหตุผลที่ไม่อนุมัติ..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setRejectPass(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600">
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleReject}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                ยืนยันไม่อนุมัติ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
