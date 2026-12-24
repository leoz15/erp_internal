"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ClipboardList, ExternalLink, FileSpreadsheet, Paperclip, Printer, UploadCloud, X } from "lucide-react";
import {
  actionCloseRequest,
  actionFinalApprove,
  actionRejectRequest,
  actionReturnRequest,
  actionReviewPass,
} from "@/app/actions";
import { ACTION_LABEL, REVIEW_CHECKLIST, STAGE_LABEL } from "@/lib/constants";
import { maskAccount, money, thDate, thDateTime } from "@/lib/format";
import { DueDateCell } from "./DueDateCell";
import { RequestStatusBadge } from "./StatusBadge";
import { Stepper } from "./Stepper";

export type RequestWithRelations = {
  id: string;
  requestNo: string;
  sourceRequestId: string;
  sourceDocNo: string | null;
  expenseType: string;
  project: string | null;
  purpose: string | null;
  costCenter: string | null;
  location: string | null;
  requesterName: string;
  departmentName: string;
  docDate: string | Date;
  submittedAt: string | Date;
  dueDate: string | Date;
  priority: string;
  beneficiaryName: string;
  bankName: string | null;
  bankAccountNo: string | null;
  bankAccountName: string | null;
  totalAmount: number;
  vatAmount: number;
  whtAmount: number;
  isAdvance: boolean;
  actualSpent?: number | null;
  refundAmount?: number | null;
  refundMethod?: string | null;
  status: string;
  statusReason: string | null;
  reviewChecklist: string | null;
  sourceSystem: { code: string; name: string };
  items: {
    id: string;
    lineNo: number;
    docNo: string;
    dueDate: string | Date | null;
    payerDept: string | null;
    payee: string | null;
    bankAccountNo: string | null;
    description: string;
    expenseCode: string | null;
    expenseAccountName: string | null;
    note: string | null;
    amount: number;
    actualAmount?: number | null;
    attachmentName?: string | null;
    attachmentUrl?: string | null;
  }[];
  attachments: { id: string; fileName: string; fileType: string; url: string | null }[];
  approvals: {
    id: string;
    stage: string;
    action: string;
    actorName: string;
    actorRole: string | null;
    comment: string | null;
    createdAt: string | Date;
  }[];
};

export function RequestDetailCard({ r, standalone }: { r: RequestWithRelations; standalone?: boolean }) {
  const initialChecked: string[] = (() => {
    try {
      return r.reviewChecklist ? JSON.parse(r.reviewChecklist) : REVIEW_CHECKLIST.map((c) => c.key);
    } catch {
      return REVIEW_CHECKLIST.map((c) => c.key);
    }
  })();

  const [checked, setChecked] = useState<string[]>(initialChecked);
  const [taxVerified, setTaxVerified] = useState(true);
  const [modal, setModal] = useState<null | "review" | "return" | "reject" | "clearing">(null);
  const [reason, setReason] = useState("");
  const [actualSpentInput, setActualSpentInput] = useState(String(r.actualSpent ?? r.totalAmount));
  const [refundMethod, setRefundMethod] = useState(r.refundMethod ?? "BANK_TRANSFER");
  const [receiptFile, setReceiptFile] = useState("");
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);
  const [refundSlipFile, setRefundSlipFile] = useState("");
  const [refundSlipUrl, setRefundSlipUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const readAttachment = (
    e: React.ChangeEvent<HTMLInputElement>,
    setName: (v: string) => void,
    setUrl: (v: string | null) => void,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setName(file.name);
    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => setUrl(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const toggle = (k: string) =>
    setChecked((prev) => (prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k]));

  const onPass = () => {
    setError(null);
    startTransition(async () => {
      const res = await actionReviewPass(r.id, checked, reason);
      if (!res.ok) setError(res.error);
      else setModal(null);
    });
  };

  const onReturnOrReject = (kind: "return" | "reject") => {
    setError(null);
    startTransition(async () => {
      const res = kind === "return" ? await actionReturnRequest(r.id, reason) : await actionRejectRequest(r.id, reason);
      if (!res.ok) setError(res.error);
      else {
        setModal(null);
        setReason("");
      }
    });
  };

  const onFinalApprove = () => {
    setError(null);
    startTransition(async () => {
      const res = await actionFinalApprove([r.id]);
      if (!res.ok) setError(res.error);
    });
  };

  const onClose = () => {
    setError(null);
    startTransition(async () => {
      const res = await actionCloseRequest(r.id);
      if (!res.ok) setError(res.error);
    });
  };

  const onConfirmClearing = () => {
    const spent = Number(actualSpentInput);
    if (!Number.isFinite(spent) || spent < 0) {
      setError("กรุณาระบุยอดใช้จ่ายจริงให้ถูกต้อง");
      return;
    }
    setError(null);
    startTransition(async () => {
      const res = await actionCloseRequest(r.id, {
        actualSpent: spent,
        refundMethod,
        receiptFileName: receiptFile || undefined,
        receiptUrl: receiptUrl || undefined,
        refundSlipFileName: refundSlipFile || undefined,
        refundSlipUrl: refundSlipUrl || undefined,
        comment: reason || undefined,
      });
      if (!res.ok) setError(res.error);
      else {
        setModal(null);
        setReason("");
      }
    });
  };

  const parsedSpent = Number(actualSpentInput);
  const clearingDiff = Number.isFinite(parsedSpent) ? Math.round((r.totalAmount - parsedSpent) * 100) / 100 : 0;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      {/* Header + Stepper (ตาม CI เดิม) */}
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
              {r.isAdvance && (
                <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                  เบิกล่วงหน้า (ต้องเคลียร์ใบเสร็จ)
                </span>
              )}
              {!standalone && (
                <Link href={`/requests/${r.id}`} className="inline-flex items-center gap-1 text-xs text-brand-600 hover:underline">
                  เปิดหน้าเต็ม <ExternalLink size={12} />
                </Link>
              )}
              <Link
                href={`/requests/${r.id}/voucher`}
                target="_blank"
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 hover:underline"
              >
                <Printer size={12} /> ใบสำคัญจ่าย
              </Link>
            </div>
            <div className="text-xs text-brand-600">
              เลขที่อ้างอิง: {r.requestNo} · เอกสารต้นทาง: {r.sourceDocNo || r.sourceRequestId}
            </div>
          </div>
        </div>
        <Stepper status={r.status} isAdvance={r.isAdvance} />
      </div>

      {r.statusReason && (
        <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700">
          <b>หมายเหตุสถานะ:</b> {r.statusReason}
        </div>
      )}
      {r.actualSpent != null && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-800">
          <div>
            <b>สรุปการเคลียร์เงินทดรอง:</b> เบิกล่วงหน้า ฿{money(r.totalAmount)} · ใช้จริงตามบิล{" "}
            <b>฿{money(r.actualSpent)}</b>
          </div>
          <div>
            {r.refundAmount != null && r.refundAmount > 0 ? (
              <span className="font-bold">
                คืนเงินเข้าบัญชี: ฿{money(r.refundAmount)} (
                {r.refundMethod === "BANK_TRANSFER" ? "โอนคืน" : "เงินสด"})
              </span>
            ) : r.refundAmount != null && r.refundAmount < 0 ? (
              <span className="font-bold text-amber-700">ใช้เกินยอดเบิก: ฿{money(Math.abs(r.refundAmount))}</span>
            ) : (
              <span className="font-bold">ใช้ครบพอดีตามยอดเบิก</span>
            )}
          </div>
        </div>
      )}
      {error && (
        <div className="mt-3 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs text-rose-700">{error}</div>
      )}

      {/* 3-column detail block ตามภาพ CI */}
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
            <span className="font-semibold text-slate-700">รหัสและชื่องาน : </span>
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
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-slate-700">ระดับความสำคัญในการเบิก : </span>
            <span
              className={
                r.priority === "URGENT"
                  ? "inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-600"
                  : "inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-600"
              }
            >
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

        {/* กล่องประวัติและข้อมูลผู้อนุมัติ (ขวา) */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 lg:col-span-4">
          <div className="mb-2 text-xs font-bold text-slate-700">ประวัติและข้อมูลผู้อนุมัติ</div>
          <ol className="space-y-2 text-xs">
            {r.approvals.map((a) => {
              const dot =
                a.action === "REJECTED" || a.action === "RETURNED" || a.action === "PAYMENT_FAILED"
                  ? "bg-rose-500"
                  : a.stage === "SOURCE"
                    ? "bg-brand-600"
                    : "bg-emerald-500";
              return (
                <li key={a.id} className="flex items-start gap-2">
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dot}`} />
                  <div className="leading-snug">
                    <div className="font-semibold text-slate-700">
                      {a.actorName} {a.actorRole ? `(${a.actorRole})` : ""}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {STAGE_LABEL[a.stage] ?? a.stage} · {ACTION_LABEL[a.action] ?? a.action} เมื่อ {thDateTime(a.createdAt)}
                    </div>
                    {a.comment && <div className="text-[11px] text-slate-600">“{a.comment}”</div>}
                  </div>
                </li>
              );
            })}
            {["PENDING_REVIEW", "PENDING_APPROVAL", "PENDING_PAYMENT", "PAYING"].includes(r.status) && (
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-amber-400" />
                <div className="leading-snug">
                  <div className="font-semibold text-slate-700">ฝ่ายการเงินและบัญชีกลาง</div>
                  <div className="text-[11px] text-slate-500">อยู่ระหว่างการพิจารณาและตรวจสอบเอกสาร</div>
                </div>
              </li>
            )}
          </ol>
        </div>
      </div>

      {/* เอกสารแนบ & สลิปการโอนเงิน */}
      {r.attachments.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 font-semibold text-slate-600">
            <Paperclip size={13} /> เอกสารแนบ & สลิป:
          </span>
          {r.attachments.map((att) => {
            const isProof = att.fileType === "PAYMENT_PROOF" || att.fileType === "REFUND_SLIP";
            const badgeText =
              att.fileType === "PAYMENT_PROOF"
                ? "สลิปโอนเงิน"
                : att.fileType === "REFUND_SLIP"
                  ? "สลิปคืนเงิน"
                  : att.fileType;
            return (
              <span
                key={att.id}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs ${
                  isProof
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800 font-semibold shadow-2xs"
                    : "border-slate-200 bg-slate-50 text-slate-700"
                }`}
              >
                <span
                  className={`rounded px-1.5 text-[10px] font-semibold ${
                    isProof ? "bg-emerald-600 text-white" : "bg-brand-100 text-brand-700"
                  }`}
                >
                  {badgeText}
                </span>
                {att.url ? (
                  <a href={att.url} target="_blank" rel="noreferrer" className="hover:underline">
                    {att.fileName}
                  </a>
                ) : (
                  <span>{att.fileName}</span>
                )}
              </span>
            );
          })}
        </div>
      )}

      {/* ตารางรายการค่าใช้จ่าย (Line Items) + ปุ่ม ยกเลิก / ตรวจสอบเอกสาร ตาม CI */}
      <div className="mt-5 border-t border-slate-200 pt-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
            <ClipboardList size={17} className="text-brand-600" />
            <span>รายการค่าใช้จ่าย</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {r.status === "PENDING_REVIEW" && (
              <>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    setReason("");
                    setError(null);
                    setModal("return");
                  }}
                  className="btn-outline"
                >
                  ส่งกลับแก้ไข
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    setReason("");
                    setError(null);
                    setModal("reject");
                  }}
                  className="btn-danger"
                >
                  ยกเลิก / ไม่อนุมัติ
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    setReason("");
                    setError(null);
                    setModal("review");
                  }}
                  className="btn-primary"
                >
                  ตรวจสอบเอกสาร
                </button>
              </>
            )}

            {r.status === "PENDING_APPROVAL" && (
              <>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    setReason("");
                    setError(null);
                    setModal("return");
                  }}
                  className="btn-outline"
                >
                  ส่งกลับแก้ไข
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    setReason("");
                    setError(null);
                    setModal("reject");
                  }}
                  className="btn-danger"
                >
                  ไม่อนุมัติ
                </button>
                <button type="button" disabled={pending} onClick={onFinalApprove} className="btn-success">
                  อนุมัติขั้นสุดท้าย (ส่งเข้าศูนย์จ่ายเงิน)
                </button>
              </>
            )}

            {(r.status === "PENDING_PAYMENT" || r.status === "PAYING") && (
              <Link href="/payments" className="btn-primary">
                ไปที่ศูนย์จ่ายเงิน →
              </Link>
            )}

            {(r.status === "PENDING_CLEARING" || r.status === "CLEARING_SUBMITTED") && (
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  setActualSpentInput(String(r.actualSpent ?? r.totalAmount));
                  setRefundMethod(r.refundMethod ?? "BANK_TRANSFER");
                  setReason("");
                  setError(null);
                  setModal("clearing");
                }}
                className="btn-primary"
              >
                {r.status === "CLEARING_SUBMITTED"
                  ? "ตรวจหลักฐานเคลียร์บิล & ปิดรายการ"
                  : "เคลียร์ใบเสร็จ / คืนเงินและปิดรายการ"}
              </button>
            )}
            {r.status === "PAID" && (
              <button type="button" disabled={pending} onClick={onClose} className="btn-primary">
                บันทึกบัญชีและปิดรายการ
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="th">ลำดับ</th>
                <th className="th">เลขที่เอกสาร</th>
                <th className="th">สถานะ</th>
                <th className="th">กำหนดวันเสร็จ</th>
                <th className="th">แผนกผู้ใช้เงิน</th>
                <th className="th">จ่ายให้ใคร</th>
                <th className="th">เลขบัญชีผู้รับโอน</th>
                <th className="th">รายการชื่อค่าใช้จ่าย</th>
                <th className="th">รหัสค่าใช้จ่าย</th>
                <th className="th">ชื่อบัญชีค่าใช้จ่าย</th>
                <th className="th">คำอธิบาย</th>
                <th className="th text-right">จำนวนเงิน</th>
                {r.isAdvance && <th className="th text-right">ยอดใช้จริง</th>}
                <th className="th">หลักฐานแนบ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {r.items.map((it) => (
                <tr key={it.id} className="hover:bg-slate-50/70">
                  <td className="td">{it.lineNo}</td>
                  <td className="td font-semibold text-brand-700">{it.docNo}</td>
                  <td className="td">
                    <RequestStatusBadge status={r.status} />
                  </td>
                  <td className="td">
                    <DueDateCell
                      dueDate={it.dueDate || r.dueDate}
                      done={["PAID", "COMPLETED"].includes(r.status)}
                    />
                  </td>
                  <td className="td">{it.payerDept || r.departmentName}</td>
                  <td className="td">{it.payee || r.beneficiaryName}</td>
                  <td className="td font-mono text-slate-500">{maskAccount(it.bankAccountNo || r.bankAccountNo)}</td>
                  <td className="td font-medium">{it.description}</td>
                  <td className="td font-mono">{it.expenseCode || "-"}</td>
                  <td className="td">{it.expenseAccountName || "-"}</td>
                  <td className="td max-w-56 truncate text-slate-500" title={it.note || ""}>
                    {it.note || "-"}
                  </td>
                  <td className="td text-right font-semibold tabular-nums">{money(it.amount)}</td>
                  {r.isAdvance && (
                    <td className="td text-right font-semibold text-brand-700 tabular-nums">
                      {it.actualAmount != null ? money(it.actualAmount) : "-"}
                    </td>
                  )}
                  <td className="td">
                    {it.attachmentName ? (
                      it.attachmentUrl ? (
                        <a
                          href={it.attachmentUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 hover:underline"
                        >
                          ✓ {it.attachmentName}
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                          ✓ {it.attachmentName}
                        </span>
                      )
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer: ตรวจสอบข้อมูลภาษี + Grand Total ตามภาพ CI */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={taxVerified}
              onChange={(e) => setTaxVerified(e.target.checked)}
              className="h-4 w-4 rounded accent-emerald-600"
            />
            <span>ตรวจสอบข้อมูลภาษี VAT และหัก ณ ที่จ่ายเรียบร้อยแล้ว</span>
            {(r.vatAmount > 0 || r.whtAmount > 0) && (
              <span className="text-slate-400">
                (VAT {money(r.vatAmount)} · WHT {money(r.whtAmount)})
              </span>
            )}
          </label>
          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-slate-600">Grand Total:</span>
            <span className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1 text-sm font-bold text-emerald-700 tabular-nums">
              ฿ {money(r.totalAmount)}
            </span>
          </div>
        </div>
      </div>

      {/* Modal ตรวจสอบเอกสาร / ส่งกลับแก้ไข / ไม่อนุมัติ */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-800">
                {modal === "review"
                  ? `ตรวจสอบเอกสาร (${r.requestNo})`
                  : modal === "clearing"
                    ? `เคลียร์เงินทดรองและใบเสร็จ (${r.requestNo})`
                    : modal === "return"
                      ? `ส่งกลับแก้ไข (${r.requestNo})`
                      : `ไม่อนุมัติคำขอ (${r.requestNo})`}
              </h3>
              <button type="button" onClick={() => setModal(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            {modal === "clearing" ? (
              <div className="mt-4 max-h-[75vh] space-y-3 overflow-y-auto pr-1 text-xs">
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3">
                  <div>
                    <div className="text-slate-500">ยอดที่เบิกล่วงหน้าไป</div>
                    <div className="text-base font-bold text-slate-800 tabular-nums">฿{money(r.totalAmount)}</div>
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">ยอดใช้จ่ายจริงตามใบเสร็จ *</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={actualSpentInput}
                      onChange={(e) => setActualSpentInput(e.target.value)}
                      className="input font-bold tabular-nums"
                    />
                  </div>
                </div>

                {/* สรุปเงินคืน / ส่วนต่าง */}
                <div
                  className={
                    clearingDiff > 0
                      ? "rounded-xl border border-sky-200 bg-sky-50 p-3 text-sky-900"
                      : clearingDiff < 0
                        ? "rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900"
                        : "rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-900"
                  }
                >
                  {clearingDiff > 0 ? (
                    <div className="flex items-center justify-between">
                      <span>ใช้ไม่เต็มวงเงิน — ยอดที่ต้องคืนบัญชี:</span>
                      <span className="text-sm font-bold tabular-nums">฿{money(clearingDiff)}</span>
                    </div>
                  ) : clearingDiff < 0 ? (
                    <div className="flex items-center justify-between">
                      <span>ใช้เกินงบที่เบิก — ส่วนต่างที่ต้องเบิกเพิ่ม:</span>
                      <span className="text-sm font-bold tabular-nums">฿{money(Math.abs(clearingDiff))}</span>
                    </div>
                  ) : (
                    <div className="font-semibold">✓ ใช้จ่ายครบพอดีตามยอดที่เบิก (ไม่มีเงินทอนคืน)</div>
                  )}
                </div>

                {/* แนบบิล/ใบเสร็จที่ใช้จริง */}
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">แนบใบเสร็จ / บิลค่าใช้จ่ายจริง</label>
                  <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 text-center hover:bg-slate-100">
                    <input
                      id={`clear-receipt-${r.id}`}
                      type="file"
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={(e) => readAttachment(e, setReceiptFile, setReceiptUrl)}
                    />
                    <label htmlFor={`clear-receipt-${r.id}`} className="block cursor-pointer">
                      {receiptUrl ? (
                        <div className="space-y-1">
                          <img src={receiptUrl} alt="Receipt" className="mx-auto max-h-32 rounded object-contain" />
                          <div className="text-[11px] font-semibold text-emerald-700">✓ {receiptFile}</div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center gap-2 py-1 text-slate-600">
                          <UploadCloud size={18} className="text-brand-600" />
                          <span>{receiptFile || "คลิกแนบไฟล์ใบเสร็จตัวจริง (JPG / PNG / PDF)"}</span>
                        </div>
                      )}
                    </label>
                  </div>
                </div>

                {/* กรณีมีเงินทอนคืนบัญชี ให้เลือกวิธีคืนและแนบสลิปคืนเงิน */}
                {clearingDiff > 0 && (
                  <div className="space-y-2.5 rounded-xl border border-slate-200 p-3">
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">วิธีคืนเงินทอนให้บัญชี *</label>
                      <select
                        value={refundMethod}
                        onChange={(e) => setRefundMethod(e.target.value)}
                        className="input"
                      >
                        <option value="BANK_TRANSFER">โอนเงินคืนเข้าบัญชีบริษัท</option>
                        <option value="CASH">คืนเงินสดที่ฝ่ายการเงิน / บัญชี</option>
                      </select>
                    </div>
                    {refundMethod === "BANK_TRANSFER" && (
                      <div>
                        <label className="mb-1 block font-semibold text-slate-700">แนบสลิปการโอนคืนเงิน</label>
                        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-2.5 text-center hover:bg-slate-100">
                          <input
                            id={`clear-refund-${r.id}`}
                            type="file"
                            accept="image/*,.pdf"
                            className="hidden"
                            onChange={(e) => readAttachment(e, setRefundSlipFile, setRefundSlipUrl)}
                          />
                          <label htmlFor={`clear-refund-${r.id}`} className="block cursor-pointer text-slate-600">
                            {refundSlipUrl ? (
                              <div className="space-y-1">
                                <img
                                  src={refundSlipUrl}
                                  alt="Refund slip"
                                  className="mx-auto max-h-28 rounded object-contain"
                                />
                                <div className="text-[11px] font-semibold text-emerald-700">✓ {refundSlipFile}</div>
                              </div>
                            ) : (
                              <span>{refundSlipFile || "คลิกแนบสลิปโอนเงินคืนเข้าบัญชีบริษัท"}</span>
                            )}
                          </label>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label className="mb-1 block font-semibold text-slate-600">หมายเหตุการเคลียร์ยอด (ถ้ามี)</label>
                  <textarea
                    rows={2}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="เช่น ตรวจใบเสร็จครบถ้วน รับเงินทอนคืนเรียบร้อย"
                    className="input"
                  />
                </div>
                {error && <div className="text-xs text-rose-600">{error}</div>}
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setModal(null)} className="btn-outline">
                    ยกเลิก
                  </button>
                  <button type="button" disabled={pending} onClick={onConfirmClearing} className="btn-success">
                    ยืนยันเคลียร์ยอดและปิดรายการ
                  </button>
                </div>
              </div>
            ) : modal === "review" ? (
              <div className="mt-4 space-y-3 text-xs">
                <p className="text-slate-500">
                  โปรดตรวจรายการตามเกณฑ์บัญชี (หากข้อมูลผิดพลาดให้กด “ส่งกลับแก้ไข” แทนการแก้ข้อมูลต้นทางเอง)
                </p>
                <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  {REVIEW_CHECKLIST.map((c) => (
                    <label key={c.key} className="flex cursor-pointer items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked.includes(c.key)}
                        onChange={() => toggle(c.key)}
                        className="h-4 w-4 rounded accent-brand-600"
                      />
                      <span className="text-slate-700">{c.label}</span>
                    </label>
                  ))}
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">หมายเหตุถึงผู้อนุมัติ (ถ้ามี)</label>
                  <textarea
                    rows={2}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="เช่น เอกสารครบถ้วน ตรวจสอบยอดและรหัสบัญชีถูกต้อง"
                    className="input"
                  />
                </div>
                {error && <div className="text-xs text-rose-600">{error}</div>}
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setModal(null)} className="btn-outline">
                    ปิด
                  </button>
                  <button
                    type="button"
                    disabled={pending || checked.length < REVIEW_CHECKLIST.length}
                    onClick={onPass}
                    className="btn-primary"
                  >
                    ตรวจสอบผ่าน → ส่งรออนุมัติ
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-3 text-xs">
                <p className="text-slate-500">
                  {modal === "return"
                    ? "คำขอจะถูกส่งกลับไปยังผู้สร้างในระบบต้นทางเพื่อแก้ไขและส่งเข้ามาใหม่"
                    : "คำขอจะถูกปิดรายการและแจ้งผลการไม่อนุมัติกลับไปยังระบบต้นทาง"}
                </p>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">เหตุผล *</label>
                  <textarea
                    rows={3}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="ระบุสิ่งที่ต้องแก้ไขหรือเหตุผลที่ไม่อนุมัติ..."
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
                    disabled={pending || !reason.trim()}
                    onClick={() => onReturnOrReject(modal)}
                    className={modal === "return" ? "btn-primary" : "btn-danger"}
                  >
                    {modal === "return" ? "ยืนยันส่งกลับแก้ไข" : "ยืนยันไม่อนุมัติ"}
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

