"use client";

import { Fragment, useState, useTransition } from "react";
import Link from "next/link";
import clsx from "clsx";
import {
  Banknote,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  ExternalLink,
  FileSpreadsheet,
  Paperclip,
  RotateCcw,
  Search,
  Upload,
  X,
} from "lucide-react";
import {
  actionAdminApprove,
  actionAdminReturn,
  actionSaveItemAttachment,
  actionUserCancel,
  actionUserResubmit,
  actionUserSubmitClearing,
} from "@/app/actions";
import { ACTION_LABEL, STAGE_LABEL } from "@/lib/constants";
import { maskAccount, money, thDate, thDateTime } from "@/lib/format";
import { DueDateCell } from "./DueDateCell";
import type { RequestWithRelations } from "./RequestDetailCard";
import { RequestStatusBadge } from "./StatusBadge";
import { Stepper } from "./Stepper";

export type PortalRequestRow = RequestWithRelations & {
  startDate?: string | Date | null;
  endDate?: string | Date | null;
};

type PillKey = "all" | "pending" | "approved" | "paid" | "rejected";

const PILLS: { key: PillKey; label: string; match: (s: string) => boolean }[] = [
  { key: "all", label: "ทั้งหมด", match: () => true },
  {
    key: "pending",
    label: "รอดำเนินการ",
    match: (s) => ["ADMIN_REVIEW", "PENDING_REVIEW", "PENDING_APPROVAL", "RETURNED"].includes(s),
  },
  {
    key: "approved",
    label: "อนุมัติ (รอโอนเงิน)",
    match: (s) => ["PENDING_PAYMENT", "PAYING"].includes(s),
  },
  {
    key: "paid",
    label: "โอนเงินแล้ว",
    match: (s) => ["PAID", "PENDING_CLEARING", "CLEARING_SUBMITTED", "COMPLETED"].includes(s),
  },
  { key: "rejected", label: "ปฏิเสธ / ยกเลิก", match: (s) => ["REJECTED", "CANCELLED"].includes(s) },
];

export function PortalTrackClient({ rows }: { rows: PortalRequestRow[] }) {
  const [pill, setPill] = useState<PillKey>("all");
  const [q, setQ] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [openId, setOpenId] = useState<string | null>(rows[0]?.id ?? null);

  const [modal, setModal] = useState<null | { kind: "admin_return" | "refund" | "resubmit"; req: PortalRequestRow }>(null);
  const [reason, setReason] = useState("");
  const [refundMethod, setRefundMethod] = useState("BANK_TRANSFER");
  const [refundSlipFile, setRefundSlipFile] = useState("");
  const [refundSlipUrl, setRefundSlipUrl] = useState<string | null>(null);
  const [itemSpent, setItemSpent] = useState<Record<string, string>>({});
  const [itemFiles, setItemFiles] = useState<Record<string, { name: string; url: string | null }>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const readFile = (
    e: React.ChangeEvent<HTMLInputElement>,
    setName: (v: string) => void,
    setUrl: (v: string | null) => void,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setName(file.name);
    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => setUrl(String(reader.result));
      reader.readAsDataURL(file);
    }
  };

  const onUploadItemFile = (
    reqId: string,
    itemId: string,
    currentAmount: number,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const persist = (url: string | null) => {
      setItemFiles((prev) => ({ ...prev, [itemId]: { name: file.name, url } }));
      startTransition(async () => {
        const res = await actionSaveItemAttachment(reqId, itemId, {
          actualAmount: currentAmount,
          attachmentName: file.name,
          attachmentUrl: url || undefined,
        });
        if (!res.ok) setError(res.error);
      });
    };
    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => persist(String(reader.result));
      reader.readAsDataURL(file);
    } else {
      persist(null);
    }
  };

  const getRowActual = (it: PortalRequestRow["items"][number]) =>
    Number(itemSpent[it.id] ?? it.actualAmount ?? it.amount) || 0;

  const getTotalActualFromRows = (r: PortalRequestRow) =>
    r.items.reduce((s, it) => s + getRowActual(it), 0);

  const openRefundModal = (r: PortalRequestRow) => {
    setRefundMethod("BANK_TRANSFER");
    setRefundSlipFile("");
    setRefundSlipUrl(null);
    setReason("");
    setError(null);
    setModal({ kind: "refund", req: r });
  };

  const expenseTypes = Array.from(new Set(rows.map((r) => r.expenseType))).sort();
  const activePill = PILLS.find((p) => p.key === pill) ?? PILLS[0];

  const filtered = rows.filter((r) => {
    if (!activePill.match(r.status)) return false;
    if (typeFilter && r.expenseType !== typeFilter) return false;
    if (q.trim()) {
      const needle = q.trim().toLowerCase();
      const hay = `${r.requestNo} ${r.sourceDocNo || ""} ${r.requesterName} ${r.project || ""} ${r.beneficiaryName}`.toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });

  const onAdminApprove = (r: PortalRequestRow) => {
    setError(null);
    startTransition(async () => {
      const res = await actionAdminApprove(r.id, "คุณสมพร ใจดี (Admin/Manager)");
      if (!res.ok) setError(res.error);
    });
  };

  const onAdminReturn = () => {
    if (!modal || modal.kind !== "admin_return") return;
    setError(null);
    startTransition(async () => {
      const res = await actionAdminReturn(modal.req.id, "คุณสมพร ใจดี (Admin/Manager)", reason);
      if (!res.ok) setError(res.error);
      else {
        setModal(null);
        setReason("");
      }
    });
  };

  const onResubmit = () => {
    if (!modal || modal.kind !== "resubmit") return;
    setError(null);
    startTransition(async () => {
      const res = await actionUserResubmit(modal.req.id, modal.req.requesterName, reason);
      if (!res.ok) setError(res.error);
      else {
        setModal(null);
        setReason("");
      }
    });
  };

  const onCancel = (r: PortalRequestRow) => {
    setError(null);
    startTransition(async () => {
      const res = await actionUserCancel(r.id, r.requesterName, "ยกเลิกโดยผู้ขอเบิก");
      if (!res.ok) setError(res.error);
    });
  };

  const modalTotalActual =
    modal?.kind === "refund"
      ? Math.round(getTotalActualFromRows(modal.req) * 100) / 100
      : 0;

  const refundDiff =
    modal?.kind === "refund"
      ? Math.round((modal.req.totalAmount - modalTotalActual) * 100) / 100
      : 0;

  const onSubmitRefund = () => {
    if (!modal || modal.kind !== "refund") return;
    if (!Number.isFinite(modalTotalActual) || modalTotalActual < 0) {
      setError("ยอดใช้จ่ายจริงรวมจากรายการไม่ถูกต้อง");
      return;
    }
    setError(null);
    const itemClearings = modal.req.items.map((it) => {
      const file = itemFiles[it.id];
      return {
        itemId: it.id,
        actualAmount: getRowActual(it),
        attachmentName: file?.name ?? it.attachmentName ?? undefined,
        attachmentUrl: file?.url ?? it.attachmentUrl ?? undefined,
      };
    });

    startTransition(async () => {
      const res = await actionUserSubmitClearing(modal.req.id, modal.req.requesterName, {
        actualSpent: modalTotalActual,
        refundMethod,
        refundSlipFileName: refundSlipFile || undefined,
        refundSlipUrl: refundSlipUrl || undefined,
        comment: reason || undefined,
        itemClearings,
      });
      if (!res.ok) setError(res.error);
      else {
        setModal(null);
        setReason("");
      }
    });
  };

  return (
    <div className="space-y-4">
      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {PILLS.map((p) => {
          const count = rows.filter((r) => p.match(r.status)).length;
          const active = pill === p.key;
          return (
            <button
              key={p.key}
              type="button"
              onClick={() => setPill(p.key)}
              className={clsx(
                "rounded-full border px-3.5 py-1 text-xs font-semibold transition",
                active
                  ? "border-navy-800 bg-navy-800 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
              )}
            >
              {p.label} ({count})
            </button>
          );
        })}
      </div>

      {/* แถบค้นหา + ตัวกรอง */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-72 flex-1 max-w-md">
          <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ค้นหาเลขที่เอกสาร, ผู้ขอเบิก, โครงการ..."
            className="input pl-9"
          />
        </div>
        <div className="flex items-center gap-2">
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="input w-auto">
            <option value="">ประเภทค่าใช้จ่ายทั้งหมด</option>
            {expenseTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <Link href="/portal/new" className="btn-primary">
            + ขึ้นทะเบียนเบิกใหม่
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">{error}</div>
      )}

      {/* ตารางคำขอเบิก */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left">
          <thead className="border-b border-slate-200 bg-slate-50/80">
            <tr>
              <th className="th w-14">ลำดับ</th>
              <th className="th">เลขที่อ้างอิงเอกสาร</th>
              <th className="th">เลขที่เอกสาร</th>
              <th className="th">สถานะอนุมัติ</th>
              <th className="th">ผู้จัดทำเอกสาร</th>
              <th className="th">วันที่จัดทำเอกสาร</th>
              <th className="th">กำหนดวันเสร็จ</th>
              <th className="th">จ่ายให้ใคร</th>
              <th className="th text-right">มูลค่าเงินรวมประมาณการ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={9} className="p-10 text-center text-sm text-slate-400">
                  ไม่พบรายการในกลุ่มนี้
                </td>
              </tr>
            ) : (
              filtered.map((r, idx) => {
                const isOpen = openId === r.id;
                return (
                  <Fragment key={r.id}>
                    <tr
                      onClick={() => setOpenId(isOpen ? null : r.id)}
                      className={clsx(
                        "cursor-pointer transition",
                        isOpen ? "bg-brand-50/50" : "hover:bg-slate-50",
                      )}
                    >
                      <td className="td font-medium text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          {isOpen ? (
                            <ChevronDown size={15} className="text-brand-600" />
                          ) : (
                            <ChevronRight size={15} className="text-slate-400" />
                          )}
                          {idx + 1}
                        </span>
                      </td>
                      <td className="td font-bold text-slate-800">{r.requestNo}</td>
                      <td className="td font-semibold text-brand-700">{r.sourceDocNo || r.sourceRequestId}</td>
                      <td className="td">
                        <RequestStatusBadge status={r.status} />
                        {r.status === "PENDING_CLEARING" && (
                          <div className="mt-0.5 text-[10px] font-semibold text-amber-700">
                            ได้รับเงินแล้ว · รอแนบบิลหลังกลับ Site
                          </div>
                        )}
                      </td>
                      <td className="td">
                        <div className="font-medium text-slate-800">{r.requesterName}</div>
                        <div className="text-[11px] text-slate-400">{r.departmentName}</div>
                      </td>
                      <td className="td text-slate-600">{thDate(r.docDate)}</td>
                      <td className="td">
                        <DueDateCell dueDate={r.dueDate} done={["COMPLETED", "CANCELLED", "REJECTED"].includes(r.status)} />
                      </td>
                      <td className="td text-slate-700">{r.beneficiaryName}</td>
                      <td className="td text-right font-bold tabular-nums text-slate-800">{money(r.totalAmount, 0)}</td>
                    </tr>

                    {isOpen && (
                      <tr className="bg-slate-50/70">
                        <td colSpan={9} className="p-4">
                          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                            {/* Header + Stepper */}
                            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                              <div className="flex items-center gap-2.5">
                                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                                  <FileSpreadsheet size={18} />
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm font-bold text-slate-800">รายละเอียดค่าใช้จ่าย</span>
                                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                                      {r.sourceSystem.name}
                                    </span>
                                    <Link
                                      href={`/requests/${r.id}`}
                                      className="inline-flex items-center gap-1 text-xs text-brand-600 hover:underline"
                                    >
                                      เปิดหน้าเต็ม <ExternalLink size={12} />
                                    </Link>
                                  </div>
                                  <div className="text-xs text-brand-600">เลขที่อ้างอิง: {r.requestNo}</div>
                                </div>
                              </div>
                              <Stepper status={r.status} isAdvance={r.isAdvance} />
                            </div>

                            {r.statusReason && (
                              <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700">
                                <b>เหตุผล / หมายเหตุ:</b> {r.statusReason}
                              </div>
                            )}

                            {/* Action banner — ปุ่มคืนเงินอย่างเดียว (การแนบหลักฐานทำตามรายการในตารางด้านล่าง) */}
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs">
                              <div className="text-slate-600">
                                {r.status === "ADMIN_REVIEW" && (
                                  <span>
                                    ขั้นตอนปัจจุบัน: <b>รอ Admin/Manager ตรวจสอบและอนุมัติส่งต่อบัญชี</b>
                                  </span>
                                )}
                                {r.status === "RETURNED" && (
                                  <span className="font-semibold text-violet-700">
                                    เอกสารนี้ถูกส่งกลับแก้ไข — User สามารถแก้ไขและส่งเข้าระบบใหม่ได้
                                  </span>
                                )}
                                {r.status === "PENDING_CLEARING" && (
                                  <span className="font-semibold text-amber-700">
                                    บัญชีโอนเงินให้แล้ว — กรุณาแนบหลักฐานและกรอกยอดใช้จริงตามแต่ละรายการด้านล่าง จากนั้นกดปุ่ม “คืนเงิน / ส่งเคลียร์ยอด” ท้ายตาราง
                                  </span>
                                )}
                                {r.status === "CLEARING_SUBMITTED" && (
                                  <span className="font-semibold text-brand-700">
                                    ส่งเคลียร์ยอดและคืนเงินแล้ว — รอฝ่ายบัญชีตรวจปิดรายการ (ที่เมนู เคลียร์เงินทดรอง)
                                  </span>
                                )}
                                {["PENDING_REVIEW", "PENDING_APPROVAL", "PENDING_PAYMENT", "PAYING"].includes(r.status) && (
                                  <span>
                                    ส่งต่อเข้าสู่ระบบบัญชีแล้ว — กำลังดำเนินการใน <b>Accounting Center</b>
                                  </span>
                                )}
                                {r.status === "COMPLETED" && (
                                  <span className="font-semibold text-emerald-700">✓ ดำเนินการเสร็จสิ้นและปิดรายการเรียบร้อยแล้ว</span>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                {r.status === "ADMIN_REVIEW" && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={pending}
                                      onClick={() => onCancel(r)}
                                      className="btn-outline py-1.5 text-xs"
                                    >
                                      ยกเลิกคำขอ (User)
                                    </button>
                                    <button
                                      type="button"
                                      disabled={pending}
                                      onClick={() => {
                                        setReason("");
                                        setModal({ kind: "admin_return", req: r });
                                      }}
                                      className="btn-danger py-1.5 text-xs"
                                    >
                                      ส่งกลับแก้ไข (Admin)
                                    </button>
                                    <button
                                      type="button"
                                      disabled={pending}
                                      onClick={() => onAdminApprove(r)}
                                      className="btn-primary py-1.5 text-xs"
                                    >
                                      <CheckCircle2 size={14} /> อนุมัติส่งต่อบัญชี (Admin)
                                    </button>
                                  </>
                                )}
                                {r.status === "RETURNED" && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={pending}
                                      onClick={() => onCancel(r)}
                                      className="btn-outline py-1.5 text-xs"
                                    >
                                      ยกเลิกคำขอ
                                    </button>
                                    <button
                                      type="button"
                                      disabled={pending}
                                      onClick={() => {
                                        setReason("");
                                        setModal({ kind: "resubmit", req: r });
                                      }}
                                      className="btn-primary py-1.5 text-xs"
                                    >
                                      <RotateCcw size={14} /> แก้ไขและส่งคำขอใหม่ (User)
                                    </button>
                                  </>
                                )}

                              </div>
                            </div>

                            {/* 3-column detail block */}
                            <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-12">
                              <div className="space-y-1.5 text-xs lg:col-span-5">
                                <div>
                                  <span className="font-semibold text-slate-700">ประเภทการเบิกจ่าย : </span>
                                  <span className="font-semibold text-brand-600">{r.expenseType}</span>
                                </div>
                                <div>
                                  <span className="font-semibold text-slate-700">โครงการ/หัวข้อ : </span>
                                  <span className="text-slate-600">{r.project || "-"}</span>
                                </div>
                                <div>
                                  <div className="font-semibold text-slate-700">วัตถุประสงค์ :</div>
                                  <div className="text-slate-600">{r.purpose || "-"}</div>
                                </div>
                                <div>
                                  <span className="font-semibold text-slate-700">รหัสและชื่อ รพ. : </span>
                                  <span className="text-slate-600">{r.costCenter || "-"}</span>
                                </div>
                                <div>
                                  <span className="font-semibold text-slate-700">แผนกใน-นอก : </span>
                                  <span className="text-slate-600">{r.location || r.departmentName}</span>
                                </div>
                              </div>

                              <div className="space-y-1.5 text-xs lg:col-span-3">
                                <div>
                                  <span className="font-semibold text-slate-700">วันที่จัดทำเอกสาร : </span>
                                  <span className="text-slate-600">{thDate(r.docDate)}</span>
                                </div>
                                {(r.startDate || r.endDate) && (
                                  <div>
                                    <span className="font-semibold text-slate-700">วันที่ไป-กลับ : </span>
                                    <span className="text-slate-600">
                                      {thDate(r.startDate)} - {thDate(r.endDate)}
                                    </span>
                                  </div>
                                )}
                                <div>
                                  <span className="font-semibold text-slate-700">ระดับความสำคัญ : </span>
                                  <span className={r.priority === "URGENT" ? "font-semibold text-rose-600" : "text-emerald-600"}>
                                    ● {r.priority === "URGENT" ? "ด่วน" : "ปกติ"}
                                  </span>
                                </div>
                                <div>
                                  <span className="font-semibold text-slate-700">ธนาคาร : </span>
                                  <span className="text-slate-600">{r.bankName || "-"}</span>
                                </div>
                                <div>
                                  <span className="font-semibold text-slate-700">เลขบัญชี : </span>
                                  <span className="font-mono text-slate-600">{r.bankAccountNo || "-"}</span>
                                </div>
                                <div>
                                  <span className="font-semibold text-slate-700">ชื่อบัญชี : </span>
                                  <span className="text-slate-600">{r.bankAccountName || r.beneficiaryName}</span>
                                </div>
                              </div>

                              {/* ประวัติและข้อมูลผู้อนุมัติ */}
                              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 lg:col-span-4">
                                <div className="mb-2 text-xs font-bold text-slate-700">ประวัติและข้อมูลผู้อนุมัติ</div>
                                <ol className="space-y-2 text-xs">
                                  {r.approvals.map((a) => (
                                    <li key={a.id} className="flex items-start gap-2">
                                      <span
                                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                                          a.action === "RETURNED" || a.action === "REJECTED" || a.action === "CANCELLED"
                                            ? "bg-rose-500"
                                            : a.stage === "SOURCE"
                                              ? "bg-brand-600"
                                              : "bg-emerald-500"
                                        }`}
                                      />
                                      <div className="leading-snug">
                                        <div className="font-semibold text-slate-700">
                                          {a.actorName} {a.actorRole ? `(${a.actorRole})` : ""}
                                        </div>
                                        <div className="text-[11px] text-slate-500">
                                          {STAGE_LABEL[a.stage] ?? a.stage} · {ACTION_LABEL[a.action] ?? a.action} เมื่อ{" "}
                                          {thDateTime(a.createdAt)}
                                        </div>
                                        {a.comment && <div className="text-[11px] text-slate-600">“{a.comment}”</div>}
                                      </div>
                                    </li>
                                  ))}
                                </ol>
                              </div>
                            </div>

                            {/* เอกสารแนบ & สลิปที่บัญชีโอนให้ */}
                            {r.attachments.length > 0 && (
                              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                                <span className="inline-flex items-center gap-1 font-semibold text-slate-600">
                                  <Paperclip size={13} /> เอกสารแนบ & สลิป:
                                </span>
                                {r.attachments.map((att) => (
                                  <span
                                    key={att.id}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1"
                                  >
                                    <span className="rounded bg-brand-100 px-1.5 text-[10px] font-semibold text-brand-700">
                                      {att.fileType === "PAYMENT_PROOF"
                                        ? "สลิปโอนเงิน"
                                        : att.fileType === "REFUND_SLIP"
                                          ? "สลิปคืนเงิน"
                                          : att.fileType}
                                    </span>
                                    {att.url ? (
                                      <a href={att.url} target="_blank" rel="noreferrer" className="hover:underline">
                                        {att.fileName}
                                      </a>
                                    ) : (
                                      att.fileName
                                    )}
                                  </span>
                                ))}
                              </div>
                            )}

                            {/* ตารางรายการค่าใช้จ่าย — จัดคอลัมน์ให้เห็นปุ่ม "แนบบิล" ครบทุกแถวโดยไม่ต้องเลื่อนจอ */}
                            <div className="mt-4 border-t border-slate-200 pt-4">
                              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                                  <ClipboardList size={16} className="text-brand-600" />
                                  <span>รายการค่าใช้จ่าย</span>
                                </div>
                                {r.status === "PENDING_CLEARING" && (
                                  <span className="text-[11px] font-medium text-brand-700">
                                    แนบบิลและกรอกยอดใช้จริงตามแต่ละรายการด้านล่าง หากมีเงินเหลือให้กด “คืนเงิน / ส่งเคลียร์ยอด”
                                  </span>
                                )}
                              </div>

                              <div className="overflow-x-auto rounded-lg border border-slate-200">
                                <table className="w-full text-left">
                                  <thead className="border-b border-slate-200 bg-slate-50">
                                    <tr>
                                      <th className="th w-12">ลำดับ</th>
                                      <th className="th">เลขที่เอกสาร</th>
                                      <th className="th">แผนก / ผู้รับโอน</th>
                                      <th className="th">รายการค่าใช้จ่าย / ผังบัญชี</th>
                                      <th className="th text-right">ยอดขอเบิก</th>
                                      {(r.status === "PENDING_CLEARING" || r.isAdvance) && (
                                        <th className="th text-right">ใช้จริง (บาท)</th>
                                      )}
                                      <th className="th">แนบหลักฐานตามรายการ</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100 text-xs">
                                    {r.items.map((it) => {
                                      const canAttach = ["PENDING_CLEARING", "ADMIN_REVIEW", "RETURNED"].includes(
                                        r.status,
                                      );
                                      const rowActualVal = itemSpent[it.id] ?? String(it.actualAmount ?? it.amount);
                                      const rowFile = itemFiles[it.id] ?? (
                                        it.attachmentName
                                          ? { name: it.attachmentName, url: it.attachmentUrl ?? null }
                                          : null
                                      );
                                      return (
                                        <tr key={it.id} className="hover:bg-slate-50/70">
                                          <td className="td text-slate-500">{it.lineNo}</td>
                                          <td className="td font-semibold text-brand-700">{it.docNo}</td>
                                          <td className="td">
                                            <div className="font-medium text-slate-700">
                                              {it.payee || r.beneficiaryName}
                                            </div>
                                            <div className="text-[11px] text-slate-400">
                                              {it.payerDept || r.departmentName} ·{" "}
                                              <span className="font-mono">
                                                {maskAccount(it.bankAccountNo || r.bankAccountNo)}
                                              </span>
                                            </div>
                                          </td>
                                          <td className="td">
                                            <div className="font-medium text-slate-800">{it.description}</div>
                                            <div className="text-[11px] text-slate-500">
                                              <span className="font-mono">{it.expenseCode || "-"}</span>{" "}
                                              {it.expenseAccountName ? `· ${it.expenseAccountName}` : ""}
                                            </div>
                                          </td>
                                          <td className="td text-right font-semibold tabular-nums">{money(it.amount)}</td>
                                          {(r.status === "PENDING_CLEARING" || r.isAdvance) && (
                                            <td className="td text-right">
                                              {r.status === "PENDING_CLEARING" ? (
                                                <input
                                                  type="number"
                                                  min="0"
                                                  step="0.01"
                                                  value={rowActualVal}
                                                  onChange={(e) =>
                                                    setItemSpent((prev) => ({ ...prev, [it.id]: e.target.value }))
                                                  }
                                                  className="input w-28 py-1 text-right text-xs font-bold text-brand-700 tabular-nums"
                                                />
                                              ) : (
                                                <span className="font-semibold text-brand-700 tabular-nums">
                                                  {it.actualAmount != null ? money(it.actualAmount) : "-"}
                                                </span>
                                              )}
                                            </td>
                                          )}
                                          <td className="td">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                              {rowFile &&
                                                (rowFile.url ? (
                                                  <a
                                                    href={rowFile.url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 hover:underline"
                                                  >
                                                    ✓ {rowFile.name}
                                                  </a>
                                                ) : (
                                                  <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                                                    ✓ {rowFile.name}
                                                  </span>
                                                ))}
                                              {canAttach && (
                                                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-brand-300 bg-brand-50/50 px-2.5 py-1 text-[11px] font-semibold text-brand-700 hover:bg-brand-100/70">
                                                  <Upload size={12} />
                                                  <span>{rowFile ? "เปลี่ยนบิล" : "แนบบิล"}</span>
                                                  <input
                                                    type="file"
                                                    accept="image/*,.pdf"
                                                    className="hidden"
                                                    onChange={(e) =>
                                                      onUploadItemFile(
                                                        r.id,
                                                        it.id,
                                                        getRowActual(it),
                                                        e,
                                                      )
                                                    }
                                                  />
                                                </label>
                                              )}
                                              {!rowFile && !canAttach && <span className="text-slate-400">-</span>}
                                            </div>
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>

                              {/* Footer สรุปยอด + ปุ่มคืนเงิน */}
                              {r.status === "PENDING_CLEARING" ? (
                                (() => {
                                  const sumActual = getTotalActualFromRows(r);
                                  const diff = Math.round((r.totalAmount - sumActual) * 100) / 100;
                                  return (
                                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs">
                                      <div className="flex flex-wrap items-center gap-4">
                                        <span>
                                          เบิกล่วงหน้า: <b className="tabular-nums">฿{money(r.totalAmount)}</b>
                                        </span>
                                        <span>
                                          ใช้จริงรวม: <b className="text-brand-700 tabular-nums">฿{money(sumActual)}</b>
                                        </span>
                                        {diff > 0 ? (
                                          <span className="rounded bg-sky-100 px-2 py-0.5 font-bold text-sky-900 tabular-nums">
                                            เงินเหลือต้องคืน: ฿{money(diff)}
                                          </span>
                                        ) : diff < 0 ? (
                                          <span className="rounded bg-amber-100 px-2 py-0.5 font-bold text-amber-900 tabular-nums">
                                            ใช้เกินยอดเบิก: ฿{money(Math.abs(diff))}
                                          </span>
                                        ) : (
                                          <span className="rounded bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800">
                                            ✓ ใช้ครบพอดี (ไม่มีเงินเหลือ)
                                          </span>
                                        )}
                                      </div>
                                      <button
                                        type="button"
                                        disabled={pending}
                                        onClick={() => openRefundModal(r)}
                                        className="btn-primary py-1.5 text-xs"
                                      >
                                        <Banknote size={14} /> {diff > 0 ? `คืนเงิน ฿${money(diff)}` : "ส่งเคลียร์ยอด"}
                                      </button>
                                    </div>
                                  );
                                })()
                              ) : (
                                <div className="mt-3 flex flex-wrap items-center justify-end gap-3 text-xs">
                                  {r.actualSpent != null && (
                                    <span className="text-slate-600">
                                      ใช้จริงรวม: <b className="text-brand-700">฿{money(r.actualSpent)}</b>
                                      {r.refundAmount != null && r.refundAmount > 0 && (
                                        <> · คืนบัญชี <b className="text-emerald-700">฿{money(r.refundAmount)}</b></>
                                      )}
                                    </span>
                                  )}
                                  <span className="font-semibold text-slate-600">Grand Total:</span>
                                  <span className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1 text-sm font-bold text-emerald-700 tabular-nums">
                                    ฿ {money(r.totalAmount)}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal: คืนเงินอย่างเดียว / Admin ส่งกลับ / User ส่งใหม่ */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-800">
                {modal.kind === "refund"
                  ? `คืนเงิน / ส่งเคลียร์ยอด (${modal.req.requestNo})`
                  : modal.kind === "admin_return"
                    ? `ส่งกลับแก้ไข — Admin (${modal.req.requestNo})`
                    : `แก้ไขและส่งคำขอใหม่ (${modal.req.requestNo})`}
              </h3>
              <button type="button" onClick={() => setModal(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            {modal.kind === "refund" ? (
              <div className="mt-4 max-h-[75vh] space-y-3 overflow-y-auto pr-1 text-xs">
                <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3">
                  <div>
                    <div className="text-slate-500">ยอดที่รับเงินมาแล้ว</div>
                    <div className="mt-0.5 text-base font-bold text-slate-800 tabular-nums">
                      ฿{money(modal.req.totalAmount)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-slate-500">ยอดใช้จ่ายจริงรวม (คำนวณจากรายการ)</div>
                    <div className="mt-0.5 text-base font-bold text-brand-700 tabular-nums">
                      ฿{money(modalTotalActual)}
                    </div>
                  </div>
                </div>

                {/* สรุปยอดใช้จริงรายรายการ (อ่านอย่างเดียว) */}
                <div className="rounded-xl border border-slate-200 bg-white">
                  <div className="border-b border-slate-100 bg-slate-50/70 px-3 py-1.5 text-[11px] font-semibold text-slate-600">
                    สรุปยอดใช้จริงจากรายการ ({modal.req.items.length} รายการ)
                  </div>
                  <div className="max-h-36 divide-y divide-slate-100 overflow-y-auto px-3">
                    {modal.req.items.map((it) => {
                      const rowActual = getRowActual(it);
                      const hasFile = !!(itemFiles[it.id] || it.attachmentName);
                      return (
                        <div key={it.id} className="flex items-center justify-between gap-2 py-1.5 text-[11px]">
                          <div className="min-w-0 truncate">
                            <span className="font-semibold text-brand-700">{it.docNo}</span>{" "}
                            <span className="text-slate-700">{it.description}</span>
                            {hasFile && <span className="ml-1.5 text-emerald-600">✓ แนบบิล</span>}
                          </div>
                          <span className="shrink-0 font-semibold text-slate-800 tabular-nums">
                            ฿{money(rowActual)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div
                  className={
                    refundDiff > 0
                      ? "rounded-xl border border-sky-200 bg-sky-50 p-3 text-sky-900"
                      : refundDiff < 0
                        ? "rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900"
                        : "rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-900"
                  }
                >
                  {refundDiff > 0 ? (
                    <div className="flex items-center justify-between">
                      <span>เงินเหลือ — ยอดที่ต้องคืนเข้าบัญชีบริษัท:</span>
                      <span className="text-sm font-bold tabular-nums">฿{money(refundDiff)}</span>
                    </div>
                  ) : refundDiff < 0 ? (
                    <div className="flex items-center justify-between">
                      <span>ใช้เกินยอดเบิก:</span>
                      <span className="text-sm font-bold tabular-nums">฿{money(Math.abs(refundDiff))}</span>
                    </div>
                  ) : (
                    <div className="font-semibold">✓ ใช้จ่ายครบพอดีตามยอดที่เบิก (ไม่มีเงินเหลือคืน)</div>
                  )}
                </div>

                {refundDiff > 0 && (
                  <div className="space-y-2 rounded-xl border border-slate-200 p-3">
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">วิธีคืนเงินให้บัญชี *</label>
                      <select
                        value={refundMethod}
                        onChange={(e) => setRefundMethod(e.target.value)}
                        className="input"
                      >
                        <option value="BANK_TRANSFER">โอนคืนเข้าบัญชีบริษัท</option>
                        <option value="CASH">คืนเงินสดที่ฝ่ายการเงิน</option>
                      </select>
                    </div>
                    {refundMethod === "BANK_TRANSFER" && (
                      <div>
                        <label className="mb-1 block font-semibold text-slate-700">แนบสลิปการโอนคืนเงิน</label>
                        <label className="block cursor-pointer rounded-lg border border-dashed border-slate-300 bg-slate-50 p-2.5 text-center hover:bg-slate-100">
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            className="hidden"
                            onChange={(e) => readFile(e, setRefundSlipFile, setRefundSlipUrl)}
                          />
                          {refundSlipUrl ? (
                            <img src={refundSlipUrl} alt="Refund slip" className="mx-auto max-h-28 rounded object-contain" />
                          ) : (
                            <span className="text-slate-600">{refundSlipFile || "คลิกแนบสลิปโอนเงินคืน"}</span>
                          )}
                        </label>
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label className="mb-1 block font-semibold text-slate-600">หมายเหตุ (ถ้ามี)</label>
                  <textarea
                    rows={2}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="เช่น โอนเงินส่วนที่เหลือคืนเข้าบัญชีบริษัทเรียบร้อย"
                    className="input"
                  />
                </div>
                {error && <div className="text-xs text-rose-600">{error}</div>}
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setModal(null)} className="btn-outline">
                    ยกเลิก
                  </button>
                  <button type="button" disabled={pending} onClick={onSubmitRefund} className="btn-primary">
                    {refundDiff > 0 ? "ยืนยันคืนเงินและส่งให้บัญชี" : "ยืนยันส่งเคลียร์ยอดให้บัญชี"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    {modal.kind === "admin_return" ? "ระบุเหตุผลที่ส่งกลับแก้ไข *" : "รายละเอียดการแก้ไข / หมายเหตุ"}
                  </label>
                  <textarea
                    rows={3}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder={
                      modal.kind === "admin_return"
                        ? "เช่น กรุณาแนบใบเสนอราคาหรือระบุวัตถุประสงค์เพิ่มเติม"
                        : "เช่น แก้ไขเอกสารและแนบหลักฐานเพิ่มเติมเรียบร้อยแล้ว"
                    }
                    className="input"
                  />
                </div>
                {error && <div className="text-xs text-rose-600">{error}</div>}
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setModal(null)} className="btn-outline">
                    ยกเลิก
                  </button>
                  <button
                    type="button"
                    disabled={pending || (modal.kind === "admin_return" && !reason.trim())}
                    onClick={modal.kind === "admin_return" ? onAdminReturn : onResubmit}
                    className={modal.kind === "admin_return" ? "btn-danger" : "btn-primary"}
                  >
                    {modal.kind === "admin_return" ? "ยืนยันส่งกลับแก้ไข" : "ยืนยันส่งคำขอใหม่"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
