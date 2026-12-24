"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { Camera, Laptop, Plus, QrCode, Wrench, X } from "lucide-react";
import { OFFICE_PRIORITY, OFFICE_REPAIR_STATUS } from "@/lib/constants";
import { createRepairTicketAction, updateRepairTicketAction } from "@/app/office/actions";

export type RepairAssetOption = {
  id: string;
  assetCode: string;
  qrCode: string;
  serialNumber: string;
  itemName: string;
  status: string;
};

export type RepairTicketRow = {
  id: string;
  ticketNo: string;
  assetCode: string;
  assetName: string;
  serialNumber: string;
  reporterName: string;
  technicianId: string | null;
  technicianName: string | null;
  loanerAssetId: string | null;
  loanerAssetLabel: string | null;
  priority: string;
  issueDesc: string;
  photoUrl: string | null;
  partsUsed: string | null;
  repairCost: number;
  vendorName: string | null;
  resolution: string | null;
  status: string;
  createdAt: string;
  closedAt: string | null;
};

export function OfficeRepairsClient({
  users,
  technicians,
  assets,
  tickets,
}: {
  users: { id: string; name: string; department: string }[];
  technicians: { id: string; name: string }[];
  assets: RepairAssetOption[];
  tickets: RepairTicketRow[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Create Ticket modal
  const [showCreate, setShowCreate] = useState(false);
  const [qrInput, setQrInput] = useState("");
  const [assetId, setAssetId] = useState(assets.find((a) => a.status !== "UNDER_REPAIR")?.id ?? "");
  const [reporterId, setReporterId] = useState(users[0]?.id ?? "");
  const [priority, setPriority] = useState<"LOW" | "MEDIUM" | "HIGH">("MEDIUM");
  const [issueDesc, setIssueDesc] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");

  // Technician Update modal
  const [editTicket, setEditTicket] = useState<RepairTicketRow | null>(null);
  const [editStatus, setEditStatus] = useState("IN_PROGRESS");
  const [editTechId, setEditTechId] = useState(technicians[0]?.id ?? "");
  const [editLoanerId, setEditLoanerId] = useState("");
  const [editParts, setEditParts] = useState("");
  const [editCost, setEditCost] = useState("0");
  const [editVendor, setEditVendor] = useState("");
  const [editResolution, setEditResolution] = useState("");

  const availableLoaners = assets.filter((a) => a.status === "AVAILABLE");

  const flash = (type: "ok" | "err", text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 4000);
  };

  const handleQrLookup = (val: string) => {
    setQrInput(val);
    const cleaned = val.trim().toLowerCase();
    if (!cleaned) return;
    const found = assets.find(
      (a) =>
        a.qrCode.toLowerCase() === cleaned ||
        a.assetCode.toLowerCase() === cleaned ||
        a.serialNumber.toLowerCase() === cleaned,
    );
    if (found) setAssetId(found.id);
  };

  const handleCreate = () => {
    startTransition(async () => {
      const res = await createRepairTicketAction({
        assetId,
        reporterId,
        priority,
        issueDesc,
        photoUrl: photoUrl || undefined,
      });
      if (!res.ok) return flash("err", res.error);
      setShowCreate(false);
      setIssueDesc("");
      setPhotoUrl("");
      setQrInput("");
      flash("ok", `เปิดใบแจ้งซ่อม ${res.data?.ticketNo} สำเร็จ — เปลี่ยนสถานะครุภัณฑ์เป็น UNDER_REPAIR อัตโนมัติ`);
      router.refresh();
    });
  };

  const openEdit = (t: RepairTicketRow) => {
    setEditTicket(t);
    setEditStatus(t.status);
    setEditTechId(t.technicianId ?? technicians[0]?.id ?? "");
    setEditLoanerId(t.loanerAssetId ?? "");
    setEditParts(t.partsUsed ?? "");
    setEditCost(String(t.repairCost ?? 0));
    setEditVendor(t.vendorName ?? "");
    setEditResolution(t.resolution ?? "");
  };

  const handleUpdate = () => {
    if (!editTicket) return;
    startTransition(async () => {
      const res = await updateRepairTicketAction({
        ticketId: editTicket.id,
        status: editStatus,
        technicianId: editTechId || undefined,
        loanerAssetId: editLoanerId || null,
        partsUsed: editParts,
        repairCost: Number(editCost) || 0,
        vendorName: editVendor,
        resolution: editResolution,
        actorName: "วิชัย ศรีสุข (ช่าง IT)",
      });
      if (!res.ok) return flash("err", res.error);
      setEditTicket(null);
      flash(
        "ok",
        editStatus === "COMPLETED" || editStatus === "CLOSED"
          ? `ปิดงานซ่อม ${editTicket.ticketNo} และคืนสถานะครุภัณฑ์เรียบร้อย`
          : `อัปเดตสถานะใบซ่อม ${editTicket.ticketNo} สำเร็จ`,
      );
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

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div>
          <h2 className="text-sm font-bold text-slate-900">ระบบแจ้งซ่อมครุภัณฑ์ภายใน (Internal Repair Tickets)</h2>
          <p className="text-xs text-slate-500">
            เชื่อมสถานะทรัพย์สินอัตโนมัติ (UNDER_REPAIR ↔ AVAILABLE/IN_USE) รองรับจ่ายงานช่าง บันทึกอะไหล่ ส่งซ่อม Vendor และเบิกเครื่องสำรอง (Loaner)
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-navy-800 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-900"
        >
          <Plus size={15} /> เปิดใบแจ้งซ่อม (Repair Ticket)
        </button>
      </div>

      {/* Tickets List */}
      <div className="space-y-3">
        {tickets.map((t) => {
          const st = OFFICE_REPAIR_STATUS[t.status] ?? { label: t.status, cls: "bg-slate-100 text-slate-700" };
          const pr = OFFICE_PRIORITY[t.priority] ?? { label: t.priority, cls: "bg-slate-100 text-slate-700" };
          const isClosed = t.status === "COMPLETED" || t.status === "CLOSED";
          return (
            <div key={t.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-navy-800">{t.ticketNo}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${pr.cls}`}>
                      ความเร่งด่วน: {pr.label}
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${st.cls}`}>
                      {st.label}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-slate-800">
                    <span className="font-mono text-indigo-700">{t.assetCode}</span> — {t.assetName}{" "}
                    <span className="font-mono font-normal text-slate-500">(SN: {t.serialNumber})</span>
                  </div>
                  <div className="text-xs text-slate-700">อาการเสีย: {t.issueDesc}</div>
                  <div className="flex flex-wrap gap-4 text-[11px] text-slate-500">
                    <span>ผู้แจ้ง: <b className="text-slate-700">{t.reporterName}</b></span>
                    <span>ช่างผู้รับผิดชอบ: <b className="text-slate-700">{t.technicianName ?? "ยังไม่จ่ายงาน"}</b></span>
                    <span>วันที่แจ้ง: {t.createdAt}</span>
                    {t.repairCost > 0 && (
                      <span>ค่าซ่อม/อะไหล่: <b className="text-rose-700">฿{t.repairCost.toLocaleString()}</b></span>
                    )}
                    {t.vendorName && <span>ส่งซ่อมภายนอก: <b className="text-indigo-700">{t.vendorName}</b></span>}
                  </div>
                  {t.partsUsed && <div className="text-[11px] text-slate-600">อะไหล่/บันทึกช่าง: {t.partsUsed}</div>}
                  {t.loanerAssetLabel && (
                    <div className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-800">
                      <Laptop size={12} /> เครื่องสำรองระหว่างซ่อม (Loaner): {t.loanerAssetLabel}
                    </div>
                  )}
                  {t.resolution && (
                    <div className="text-[11px] font-semibold text-emerald-700">ผลการซ่อม: {t.resolution}</div>
                  )}
                </div>

                {!isClosed && (
                  <button
                    type="button"
                    onClick={() => openEdit(t)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-navy-800 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-navy-900"
                  >
                    <Wrench size={14} /> อัปเดตงานซ่อม / จ่ายช่าง
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal: Create Repair Ticket */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">เปิดใบแจ้งซ่อมครุภัณฑ์ (New Repair Ticket)</h3>
              <button type="button" onClick={() => setShowCreate(false)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3">
                <label className="mb-1 flex items-center gap-1 font-semibold text-indigo-900">
                  <QrCode size={13} /> สแกน / พิมพ์รหัส QR Code หรือ Asset Code ที่ตัวเครื่อง
                </label>
                <input
                  value={qrInput}
                  onChange={(e) => handleQrLookup(e.target.value)}
                  placeholder="เช่น QR-AST-0001 หรือ AST-0001"
                  className="w-full rounded-lg border border-indigo-200 bg-white px-3 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">เลือกครุภัณฑ์ที่ชำรุด *</label>
                <select
                  value={assetId}
                  onChange={(e) => setAssetId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                >
                  {assets
                    .filter((a) => a.status !== "UNDER_REPAIR")
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.assetCode} — {a.itemName} (SN: {a.serialNumber})
                      </option>
                    ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">ผู้แจ้งซ่อม</label>
                  <select
                    value={reporterId}
                    onChange={(e) => setReporterId(e.target.value)}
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
                  <label className="mb-1 block font-semibold text-slate-700">ระดับความเร่งด่วน</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as "LOW" | "MEDIUM" | "HIGH")}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    <option value="LOW">ต่ำ (LOW)</option>
                    <option value="MEDIUM">ปานกลาง (MEDIUM)</option>
                    <option value="HIGH">เร่งด่วน (HIGH)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">อาการเสีย / รายละเอียดปัญหา *</label>
                <textarea
                  rows={3}
                  value={issueDesc}
                  onChange={(e) => setIssueDesc(e.target.value)}
                  placeholder="ระบุอาการเสีย เช่น เปิดไม่ติด หน้าจอกระพริบ ชาร์จแบตไม่เข้า..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 flex items-center gap-1 font-semibold text-slate-700">
                  <Camera size={13} /> แนบรูปภาพอาการเสีย (ถ้ามี)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setPhotoUrl(e.target.files?.[0]?.name ?? "")}
                  className="w-full rounded-lg border border-slate-200 p-2 text-xs"
                />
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
                เปิดใบแจ้งซ่อม
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Technician Update */}
      {editTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">อัปเดตงานซ่อม {editTicket.ticketNo}</h3>
              <button type="button" onClick={() => setEditTicket(null)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">สถานะงานซ่อม</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    {Object.entries(OFFICE_REPAIR_STATUS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label} ({k})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">จ่ายงานให้ช่าง (Technician)</label>
                  <select
                    value={editTechId}
                    onChange={(e) => setEditTechId(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    {technicians.map((tech) => (
                      <option key={tech.id} value={tech.id}>
                        {tech.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">เบิกเครื่องสำรองระหว่างซ่อม (Loaner Asset)</label>
                <select
                  value={editLoanerId}
                  onChange={(e) => setEditLoanerId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                >
                  <option value="">-- ไม่ใช้เครื่องสำรอง --</option>
                  {availableLoaners.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.assetCode} — {a.itemName} (พร้อมใช้)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">ค่าซ่อม / ค่าอะไหล่ (บาท)</label>
                  <input
                    type="number"
                    min={0}
                    value={editCost}
                    onChange={(e) => setEditCost(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">ส่งซ่อมภายนอก (Vendor)</label>
                  <input
                    value={editVendor}
                    onChange={(e) => setEditVendor(e.target.value)}
                    placeholder="เช่น ศูนย์บริการ Dell"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">อะไหล่ที่ใช้ / บันทึกการซ่อม</label>
                <input
                  value={editParts}
                  onChange={(e) => setEditParts(e.target.value)}
                  placeholder="เช่น เปลี่ยนแบตเตอรี่ 54Wh + คีย์บอร์ด"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">สรุปผลการซ่อม (เมื่อปิดงานจะคืนสถานะทรัพย์สินอัตโนมัติ)</label>
                <textarea
                  rows={2}
                  value={editResolution}
                  onChange={(e) => setEditResolution(e.target.value)}
                  placeholder="เช่น ซ่อมและทดสอบระบบเรียบร้อย พร้อมส่งมอบคืน"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setEditTicket(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600">
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleUpdate}
                className="rounded-lg bg-navy-800 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-900 disabled:opacity-50"
              >
                บันทึกการอัปเดตงานซ่อม
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
