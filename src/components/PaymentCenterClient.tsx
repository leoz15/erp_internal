"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import clsx from "clsx";
import {
  Banknote,
  Building2,
  Check,
  Download,
  Eye,
  FileCheck2,
  Image as ImageIcon,
  Layers,
  RotateCcw,
  UploadCloud,
  Wallet,
  X,
} from "lucide-react";
import {
  actionConfirmBatchPaid,
  actionConfirmPaid,
  actionCreateBatch,
  actionMarkFailed,
  actionRequeuePayment,
} from "@/app/actions";
import { PAYMENT_METHOD } from "@/lib/constants";
import { isoDate, money, thDateTime } from "@/lib/format";
import { DueDateCell } from "./DueDateCell";
import { PaymentStatusBadge } from "./StatusBadge";

export type BankAccount = {
  id: string;
  bankName: string;
  accountNo: string;
  accountName: string;
};

export type PaymentRow = {
  id: string;
  paymentNo: string;
  amount: number;
  method: string;
  paymentChannel: string | null;
  status: string;
  scheduledDate: string | Date;
  paidAt: string | Date | null;
  bankRef: string | null;
  proofFileName: string | null;
  failReason: string | null;
  attempt: number;
  batch: {
    id: string;
    batchNo: string;
    createdBy: string;
    createdAt: string | Date;
    status: string;
  } | null;
  request: {
    id: string;
    requestNo: string;
    expenseType: string;
    beneficiaryName: string;
    bankName: string | null;
    bankAccountNo: string | null;
    sourceSystem: { name: string };
  };
};

type BatchGroup = {
  batchId: string;
  batchNo: string;
  createdBy: string;
  createdAt: string | Date | null;
  method: string;
  paymentChannel: string | null;
  items: PaymentRow[];
  totalAmount: number;
};

const TABS = [
  { key: "PENDING", label: "รอจ่ายเงิน", desc: "จ่ายรายใบทันที หรือติ๊กเลือกหลายใบจัดเข้ารอบ" },
  { key: "BATCH_QUEUE", label: "รอบรอจ่าย (Batch)", desc: "แสดงตามกลุ่มรอบ Batch กดยืนยันจ่ายทั้งรอบในคลิกเดียว" },
  { key: "PAID", label: "จ่ายสำเร็จ", desc: "เงินออกจากธนาคารและบันทึกบัญชีแล้ว" },
  { key: "FAILED", label: "จ่ายไม่สำเร็จ", desc: "โอนไม่สำเร็จ — ส่งกลับเข้าคิวได้โดยไม่ต้องอนุมัติใหม่" },
] as const;

const METHOD_OPTIONS = [
  { key: "BANK_TRANSFER", label: "โอนเงินธนาคาร", icon: Building2 },
  { key: "CASH", label: "เงินสด", icon: Banknote },
  { key: "CHEQUE", label: "เช็คสั่งจ่าย", icon: FileCheck2 },
] as const;

const CASH_CHANNELS = [
  "วงเงินสดย่อยสำนักงานใหญ่",
  "เงินสดหน้างาน (Site Cash)",
  "ตู้เซฟฝ่ายการเงิน",
];

function channelOptionsFor(method: string, bankAccounts: BankAccount[]): string[] {
  if (method === "CASH") return CASH_CHANNELS;
  if (method === "CHEQUE") {
    return bankAccounts.map((b) => `เช็ค ${b.bankName} · ${b.accountNo}`);
  }
  return bankAccounts.map((b) => `${b.bankName} · ${b.accountNo}`);
}

function refLabelFor(method: string): { label: string; placeholder: string; defaultPrefix: string } {
  if (method === "CASH") {
    return {
      label: "เลขที่ใบสำคัญจ่ายเงินสด / ผู้รับเงินสด *",
      placeholder: "เช่น CASH-6911-001",
      defaultPrefix: "CASH",
    };
  }
  if (method === "CHEQUE") {
    return {
      label: "เลขที่เช็คสั่งจ่าย (Cheque No.) *",
      placeholder: "เช่น CHQ-0012345",
      defaultPrefix: "CHQ",
    };
  }
  return {
    label: "เลขที่อ้างอิงธุรกรรมธนาคาร (Bank Ref) *",
    placeholder: "เช่น KB880123",
    defaultPrefix: "KB",
  };
}

function MethodChannelPicker({
  method,
  channel,
  bankAccounts,
  onChange,
}: {
  method: string;
  channel: string;
  bankAccounts: BankAccount[];
  onChange: (nextMethod: string, nextChannel: string) => void;
}) {
  const presets = channelOptionsFor(method, bankAccounts);
  const isCustom = channel !== "" && !presets.includes(channel);

  return (
    <div className="space-y-3">
      <div>
        <label className="mb-1.5 block font-semibold text-slate-700">วิธีการจ่ายเงิน *</label>
        <div className="grid grid-cols-3 gap-2">
          {METHOD_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = method === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  const nextPresets = channelOptionsFor(opt.key, bankAccounts);
                  onChange(opt.key, nextPresets[0] ?? "");
                }}
                className={clsx(
                  "flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-semibold transition",
                  active
                    ? "border-brand-600 bg-brand-50 text-brand-700 ring-2 ring-brand-100"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
                )}
              >
                <Icon size={16} />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="mb-1 block font-semibold text-slate-700">
          จ่ายจากช่องทางไหน *
          <span className="ml-1 font-normal text-slate-400">
            ({method === "CASH" ? "แหล่งเงินสด" : method === "CHEQUE" ? "บัญชีสั่งจ่ายเช็ค" : "บัญชีธนาคารที่โอนออก"})
          </span>
        </label>
        <select
          value={isCustom ? "__CUSTOM__" : channel}
          onChange={(e) => {
            const v = e.target.value;
            onChange(method, v === "__CUSTOM__" ? "" : v);
          }}
          className="input"
        >
          {presets.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
          <option value="__CUSTOM__">ระบุช่องทางอื่นเอง...</option>
        </select>
        {(isCustom || channel === "") && (
          <input
            value={channel}
            onChange={(e) => onChange(method, e.target.value)}
            placeholder={
              method === "CASH"
                ? "ระบุแหล่งเงินสด เช่น เงินสดย่อยแผนกบัญชี"
                : method === "CHEQUE"
                  ? "ระบุธนาคาร / เลขบัญชีเช็ค"
                  : "ระบุบัญชีธนาคารที่โอนออก"
            }
            className="input mt-2"
          />
        )}
      </div>
    </div>
  );
}

export function PaymentCenterClient({
  rows,
  bankAccounts,
  initialTab,
}: {
  rows: PaymentRow[];
  bankAccounts: BankAccount[];
  initialTab?: string;
}) {
  const defaultChannel = channelOptionsFor("BANK_TRANSFER", bankAccounts)[0] ?? "";
  const validInitialTab =
    initialTab && TABS.some((t) => t.key === initialTab) ? initialTab : "PENDING";

  const [tab, setTab] = useState<string>(validInitialTab);
  const [selected, setSelected] = useState<string[]>([]);
  const [batchMethod, setBatchMethod] = useState("BANK_TRANSFER");
  const [batchChannel, setBatchChannel] = useState(defaultChannel);

  // ยืนยันจ่ายรายใบ
  const [confirmItem, setConfirmItem] = useState<PaymentRow | null>(null);
  // ยืนยันจ่ายทั้งรอบ Batch
  const [confirmBatch, setConfirmBatch] = useState<BatchGroup | null>(null);

  const [payMethod, setPayMethod] = useState("BANK_TRANSFER");
  const [payChannel, setPayChannel] = useState(defaultChannel);
  const [paidDate, setPaidDate] = useState(isoDate());
  const [bankRef, setBankRef] = useState("");
  const [proofFile, setProofFile] = useState("");
  const [proofUrl, setProofUrl] = useState<string | null>(null);

  const [failItem, setFailItem] = useState<PaymentRow | null>(null);
  const [failReason, setFailReason] = useState("");
  const [viewProof, setViewProof] = useState<{ title: string; file: string; url?: string | null } | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProofFile(file.name);
    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => setProofUrl(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const isBatchQueueStatus = (s: string) => s === "PREPARING" || s === "AWAITING_CONFIRM";

  const current = rows.filter((r) =>
    tab === "BATCH_QUEUE" ? isBatchQueueStatus(r.status) : r.status === tab,
  );

  // จัดกลุ่มรายการในแท็บ BATCH_QUEUE ตามเลข Batch (เรียงรอบล่าสุดขึ้นก่อน)
  const batchGroups: BatchGroup[] = Object.values(
    rows
      .filter((r) => isBatchQueueStatus(r.status))
      .reduce<Record<string, BatchGroup>>((acc, r) => {
        const key = r.batch?.id ?? `UNBATCHED_${r.id}`;
        if (!acc[key]) {
          acc[key] = {
            batchId: r.batch?.id ?? "",
            batchNo: r.batch?.batchNo ?? "รายการเตรียมจ่าย",
            createdBy: r.batch?.createdBy ?? "ฝ่ายการเงิน",
            createdAt: r.batch?.createdAt ?? null,
            method: r.method || "BANK_TRANSFER",
            paymentChannel: r.paymentChannel,
            items: [],
            totalAmount: 0,
          };
        }
        acc[key].items.push(r);
        acc[key].totalAmount += r.amount;
        return acc;
      }, {}),
  ).sort((a, b) => b.batchNo.localeCompare(a.batchNo));

  const countForTab = (key: string) => {
    if (key === "BATCH_QUEUE") return batchGroups.length;
    return rows.filter((r) => r.status === key).length;
  };

  const selectedRows = current.filter((r) => selected.includes(r.id));
  const selectedSum = selectedRows.reduce((s, r) => s + r.amount, 0);

  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const toggleAll = () =>
    setSelected(selected.length === current.length ? [] : current.map((r) => r.id));

  const openConfirmSingle = (p: PaymentRow) => {
    const m = p.method || "BANK_TRANSFER";
    const meta = refLabelFor(m);
    setConfirmBatch(null);
    setConfirmItem(p);
    setPayMethod(m);
    setPayChannel(p.paymentChannel || channelOptionsFor(m, bankAccounts)[0] || "");
    setBankRef(`${meta.defaultPrefix}${Math.floor(100000 + Math.random() * 900000)}`);
    setProofFile(m === "CASH" ? `voucher-${p.request.requestNo}.pdf` : `slip-${p.request.requestNo}.png`);
    setProofUrl(null);
  };

  const openConfirmBatchModal = (g: BatchGroup) => {
    const m = g.method || "BANK_TRANSFER";
    const meta = refLabelFor(m);
    setConfirmItem(null);
    setConfirmBatch(g);
    setPayMethod(m);
    setPayChannel(g.paymentChannel || channelOptionsFor(m, bankAccounts)[0] || "");
    setBankRef(`${meta.defaultPrefix}-${g.batchNo.replace("BATCH-", "")}`);
    setProofFile(`slip-${g.batchNo}.png`);
    setProofUrl(null);
  };

  const onCreateBatch = (ids: string[], methodVal: string, channelVal: string) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await actionCreateBatch(ids, methodVal, undefined, channelVal);
      if (!res.ok) setFeedback(res.error);
      else {
        setSelected([]);
        setTab("BATCH_QUEUE");
        setFeedback(res.message || null);
      }
    });
  };

  const onConfirmSingle = () => {
    if (!confirmItem) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await actionConfirmPaid(confirmItem.id, {
        paidDate,
        bankRef,
        method: payMethod,
        paymentChannel: payChannel,
        proofFileName: proofFile || `slip-${confirmItem.paymentNo}.png`,
        proofUrl: proofUrl || undefined,
      });
      if (!res.ok) setFeedback(res.error);
      else {
        setConfirmItem(null);
        setBankRef("");
        setProofFile("");
        setProofUrl(null);
        setFeedback(`บันทึกจ่ายเงิน ${confirmItem.paymentNo} สำเร็จ`);
      }
    });
  };

  const onConfirmWholeBatch = () => {
    if (!confirmBatch || !confirmBatch.batchId) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await actionConfirmBatchPaid(confirmBatch.batchId, {
        paidDate,
        bankRef,
        method: payMethod,
        paymentChannel: payChannel,
        proofFileName: proofFile || `slip-${confirmBatch.batchNo}.png`,
        proofUrl: proofUrl || undefined,
      });
      if (!res.ok) setFeedback(res.error);
      else {
        const batchNo = confirmBatch.batchNo;
        setConfirmBatch(null);
        setBankRef("");
        setProofFile("");
        setProofUrl(null);
        setFeedback(res.message || `ยืนยันจ่ายทั้งรอบ ${batchNo} สำเร็จ`);
      }
    });
  };

  const onFail = () => {
    if (!failItem) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await actionMarkFailed(failItem.id, failReason);
      if (!res.ok) setFeedback(res.error);
      else {
        setFailItem(null);
        setFailReason("");
        setTab("FAILED");
      }
    });
  };

  const onRequeue = (id: string) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await actionRequeuePayment(id);
      if (!res.ok) setFeedback(res.error);
      else setTab("PENDING");
    });
  };

  const batchPresets = channelOptionsFor(batchMethod, bankAccounts);
  const refMeta = refLabelFor(payMethod);

  return (
    <div className="space-y-4">
      {/* 4 Tabs ชัดเจน ไม่ซ้ำซ้อน */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {TABS.map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                setTab(t.key);
                setSelected([]);
              }}
              className={clsx(
                "rounded-xl border bg-white p-3.5 text-left transition",
                active ? "border-2 border-brand-600 shadow-xs" : "border-slate-200 hover:border-slate-300",
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">{t.label}</span>
                <span className={clsx("text-lg font-bold tabular-nums", active ? "text-brand-600" : "text-slate-800")}>
                  {countForTab(t.key)}
                </span>
              </div>
              <div className="mt-1 text-[11px] text-slate-400">{t.desc}</div>
            </button>
          );
        })}
      </div>

      {feedback && (
        <div className="rounded-xl border border-brand-100 bg-brand-50 px-4 py-2.5 text-xs font-medium text-brand-700">
          {feedback}
        </div>
      )}

      {/* Action bar ด้านบน */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs">
        <div className="text-slate-600">
          {tab === "PENDING" ? (
            <>
              เลือกแล้ว <b>{selected.length}</b> รายการ · ยอดรวมที่เลือก{" "}
              <b className="text-brand-700">฿{money(selectedSum)}</b>
              <span className="ml-2 text-slate-400">
                (ติ๊กหลายรายการเพื่อจัดเข้ารอบ Batch หรือกดปุ่ม “จ่ายเงิน” ท้ายแถวเพื่อจ่ายทีละใบ)
              </span>
            </>
          ) : tab === "BATCH_QUEUE" ? (
            <span>
              รอบรอจ่ายทั้งหมด <b>{batchGroups.length}</b> รอบ ({current.length} รายการ) — กดปุ่ม{" "}
              <b className="text-emerald-700">“ยืนยันจ่ายทั้งรอบ”</b> ในแต่ละการ์ดเพื่อปิดรอบในคลิกเดียว
            </span>
          ) : (
            <span>แสดง {current.length} รายการ</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tab === "PENDING" && current.length > 0 && (
            <>
              <select
                value={batchMethod}
                onChange={(e) => {
                  const m = e.target.value;
                  setBatchMethod(m);
                  setBatchChannel(channelOptionsFor(m, bankAccounts)[0] ?? "");
                }}
                className="input w-auto"
                aria-label="วิธีการจ่ายแบบกลุ่ม"
              >
                <option value="BANK_TRANSFER">โอนเงินธนาคาร</option>
                <option value="CASH">เงินสด</option>
                <option value="CHEQUE">เช็คสั่งจ่าย</option>
              </select>
              <select
                value={batchChannel}
                onChange={(e) => setBatchChannel(e.target.value)}
                className="input w-auto"
                aria-label="ช่องทางที่จ่ายแบบกลุ่ม"
              >
                {batchPresets.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={pending || selected.length === 0}
                onClick={() => onCreateBatch(selected, batchMethod, batchChannel)}
                className="btn-primary"
              >
                <Layers size={15} /> จัดเข้ารอบจ่าย (Payment Batch {selected.length > 0 ? `${selected.length} ใบ` : ""})
              </button>
            </>
          )}
          <a
            href={`/api/export/payments?status=${tab === "BATCH_QUEUE" ? "PREPARING" : tab}`}
            download
            className="btn-outline"
          >
            <Download size={14} /> ส่งออก CSV
          </a>
        </div>
      </div>

      {/* เนื้อหาหลัก: แยกมุมมองกลุ่ม Batch (เมื่ออยู่แท็บ BATCH_QUEUE) กับตารางปกติ */}
      {tab === "BATCH_QUEUE" ? (
        batchGroups.length === 0 ? (
          <div className="card p-10 text-center text-xs text-slate-400">
            ไม่มีรอบการจ่ายที่รอดำเนินการ — สามารถติ๊กเลือกรายการในแท็บ “รอจ่ายเงิน” แล้วกด “จัดเข้ารอบจ่าย”
          </div>
        ) : (
          <div className="space-y-4">
            {batchGroups.map((g) => (
              <div key={g.batchId || g.batchNo} className="card overflow-hidden border border-slate-200">
                {/* หัวการ์ดแต่ละรอบ Batch (เหมือนภาพที่ 3 พร้อมปุ่มกดยืนยันทั้งรอบ) */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-navy-800 px-2.5 py-1 text-xs font-bold text-white">
                        {g.batchNo}
                      </span>
                      <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
                        {PAYMENT_METHOD[g.method] ?? g.method}
                        {g.paymentChannel ? ` · ${g.paymentChannel}` : ""}
                      </span>
                      <span className="text-xs text-slate-400">
                        สร้างโดย {g.createdBy}
                        {g.createdAt ? ` · ${thDateTime(g.createdAt)}` : ""}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-xs text-slate-600">
                      จำนวน <b>{g.items.length}</b> รายการ · ยอดรวมทั้งรอบ{" "}
                      <b className="text-sm text-brand-700 tabular-nums">฿{money(g.totalAmount)}</b>
                    </div>
                    {g.batchId && (
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => openConfirmBatchModal(g)}
                        className="btn-success py-1.5 text-xs"
                      >
                        <Check size={14} /> ยืนยันจ่ายทั้งรอบ ({g.items.length} รายการ)
                      </button>
                    )}
                  </div>
                </div>

                {/* ตารางรายการย่อยภายในรอบ Batch */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-100 bg-white">
                      <tr>
                        <th className="th">เลขที่ Payment</th>
                        <th className="th">Request ต้นทาง</th>
                        <th className="th">ระบบต้นทาง</th>
                        <th className="th">ผู้รับเงิน</th>
                        <th className="th">ธนาคาร / เลขบัญชีผู้รับ</th>
                        <th className="th">กำหนดจ่าย</th>
                        <th className="th text-right">จำนวนเงิน</th>
                        <th className="th">สถานะ</th>
                        <th className="th text-right">กรณีแยกจัดการรายใบ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {g.items.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/70">
                          <td className="td font-bold text-slate-800">{p.paymentNo}</td>
                          <td className="td">
                            <Link href={`/requests/${p.request.id}`} className="font-bold text-brand-700 hover:underline">
                              {p.request.requestNo}
                            </Link>
                          </td>
                          <td className="td">{p.request.sourceSystem.name}</td>
                          <td className="td font-medium">{p.request.beneficiaryName}</td>
                          <td className="td">
                            <div>{p.request.bankName || "-"}</div>
                            <div className="font-mono text-[11px] text-slate-500">{p.request.bankAccountNo || "-"}</div>
                          </td>
                          <td className="td">
                            <DueDateCell dueDate={p.scheduledDate} done={false} />
                          </td>
                          <td className="td text-right font-bold tabular-nums">฿{money(p.amount)}</td>
                          <td className="td">
                            <PaymentStatusBadge status={p.status} />
                          </td>
                          <td className="td text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={pending}
                                onClick={() => openConfirmSingle(p)}
                                className="btn-outline py-1 text-[11px]"
                              >
                                จ่ายแยกใบ
                              </button>
                              <button
                                type="button"
                                disabled={pending}
                                onClick={() => {
                                  setFailItem(p);
                                  setFailReason("");
                                }}
                                className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-100"
                              >
                                โอนไม่ผ่าน
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        /* ตารางรายการจ่ายเงิน (แท็บ รอจ่ายเงิน / จ่ายสำเร็จ / จ่ายไม่สำเร็จ) */
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                {tab === "PENDING" && (
                  <th className="th w-10">
                    <input
                      type="checkbox"
                      checked={current.length > 0 && selected.length === current.length}
                      onChange={toggleAll}
                      className="h-4 w-4 rounded accent-brand-600"
                    />
                  </th>
                )}
                <th className="th">เลขที่ Payment</th>
                <th className="th">เลขที่ Request</th>
                <th className="th">ระบบต้นทาง</th>
                <th className="th">ชื่อผู้รับเงิน</th>
                <th className="th">ธนาคาร / เลขบัญชี</th>
                <th className="th">วิธีการจ่าย / ช่องทาง</th>
                <th className="th">กำหนดจ่าย</th>
                <th className="th text-right">ยอดเงินสุทธิ</th>
                <th className="th">สถานะ</th>
                <th className="th text-right">การดำเนินการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {current.length === 0 ? (
                <tr>
                  <td colSpan={11} className="p-10 text-center text-slate-400">
                    ไม่มีรายการในแท็บนี้
                  </td>
                </tr>
              ) : (
                current.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    {tab === "PENDING" && (
                      <td className="td">
                        <input
                          type="checkbox"
                          checked={selected.includes(p.id)}
                          onChange={() => toggle(p.id)}
                          className="h-4 w-4 rounded accent-brand-600"
                        />
                      </td>
                    )}
                    <td className="td font-bold text-slate-800">
                      {p.paymentNo}
                      {p.batch && <div className="text-[11px] font-normal text-slate-400">{p.batch.batchNo}</div>}
                    </td>
                    <td className="td">
                      <Link href={`/requests/${p.request.id}`} className="font-bold text-brand-700 hover:underline">
                        {p.request.requestNo}
                      </Link>
                    </td>
                    <td className="td">{p.request.sourceSystem.name}</td>
                    <td className="td font-medium">{p.request.beneficiaryName}</td>
                    <td className="td">
                      <div>{p.request.bankName || "-"}</div>
                      <div className="font-mono text-[11px] text-slate-500">{p.request.bankAccountNo || "-"}</div>
                    </td>
                    <td className="td">
                      <div className="font-semibold text-slate-800">{PAYMENT_METHOD[p.method] ?? p.method}</div>
                      {p.paymentChannel ? (
                        <div className="text-[11px] text-slate-500">{p.paymentChannel}</div>
                      ) : (
                        <div className="text-[11px] text-slate-400">เลือกตอนกดจ่าย/จัดรอบ</div>
                      )}
                    </td>
                    <td className="td">
                      <DueDateCell dueDate={p.scheduledDate} done={p.status === "PAID"} />
                    </td>
                    <td className="td text-right font-bold tabular-nums">฿{money(p.amount)}</td>
                    <td className="td">
                      <PaymentStatusBadge status={p.status} />
                      {p.failReason && <div className="mt-0.5 text-[11px] text-rose-600">{p.failReason}</div>}
                      {p.bankRef && <div className="mt-0.5 text-[11px] text-slate-400">Ref: {p.bankRef}</div>}
                    </td>
                    <td className="td text-right">
                      {p.status === "PENDING" && (
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => openConfirmSingle(p)}
                          className="btn-primary py-1.5 text-xs"
                        >
                          <Wallet size={14} /> จ่ายเงิน
                        </button>
                      )}
                      {p.status === "FAILED" && (
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => onRequeue(p.id)}
                          className="btn-primary py-1.5 text-xs"
                        >
                          <RotateCcw size={14} /> ส่งกลับเข้าคิวจ่าย (ไม่ต้องอนุมัติใหม่)
                        </button>
                      )}
                      {p.status === "PAID" && (
                        <div className="flex items-center justify-end gap-2 text-[11px] text-slate-500">
                          <span>{thDateTime(p.paidAt)}</span>
                          {p.proofFileName && (
                            <button
                              type="button"
                              onClick={() =>
                                setViewProof({
                                  title: `หลักฐานการจ่ายเงิน ${p.paymentNo} (${p.request.beneficiaryName})`,
                                  file: p.proofFileName!,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 font-semibold text-brand-700 hover:bg-brand-50 hover:text-brand-800"
                            >
                              <Eye size={12} /> ดูสลิป
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal ยืนยันการจ่ายเงิน (รองรับทั้ง จ่ายรายใบ และ ยืนยันจ่ายทั้งรอบ Batch) */}
      {(confirmItem || confirmBatch) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-800">
                {confirmBatch
                  ? `ยืนยันจ่ายเงินทั้งรอบ (${confirmBatch.batchNo} · ${confirmBatch.items.length} รายการ)`
                  : `บันทึกการจ่ายเงิน (${confirmItem?.paymentNo})`}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setConfirmItem(null);
                  setConfirmBatch(null);
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              {confirmBatch ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                    <span className="font-semibold text-slate-700">
                      สรุปรายการในรอบ {confirmBatch.batchNo} ({confirmBatch.items.length} รายการ)
                    </span>
                    <span className="text-sm font-bold text-emerald-700 tabular-nums">
                      รวม ฿{money(confirmBatch.totalAmount)}
                    </span>
                  </div>
                  <div className="mt-2 max-h-32 space-y-1 overflow-y-auto pr-1 text-[11px]">
                    {confirmBatch.items.map((it) => (
                      <div key={it.id} className="flex items-center justify-between text-slate-600">
                        <span>
                          <b className="text-slate-800">{it.paymentNo}</b> ({it.request.requestNo}) ·{" "}
                          {it.request.beneficiaryName}
                        </span>
                        <span className="font-semibold tabular-nums">฿{money(it.amount)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                confirmItem && (
                  <div className="rounded-lg bg-slate-50 p-3">
                    <div>
                      ผู้รับเงิน: <b>{confirmItem.request.beneficiaryName}</b>
                    </div>
                    <div>
                      บัญชีปลายทาง: {confirmItem.request.bankName || "-"} ·{" "}
                      <span className="font-mono">{confirmItem.request.bankAccountNo || "-"}</span>
                    </div>
                    <div>
                      จำนวนเงินจ่ายสุทธิ: <b className="text-emerald-700">฿{money(confirmItem.amount)}</b>
                    </div>
                  </div>
                )
              )}

              <MethodChannelPicker
                method={payMethod}
                channel={payChannel}
                bankAccounts={bankAccounts}
                onChange={(m, c) => {
                  setPayMethod(m);
                  setPayChannel(c);
                  const nextMeta = refLabelFor(m);
                  setBankRef(
                    confirmBatch
                      ? `${nextMeta.defaultPrefix}-${confirmBatch.batchNo.replace("BATCH-", "")}`
                      : `${nextMeta.defaultPrefix}${Math.floor(100000 + Math.random() * 900000)}`,
                  );
                }}
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold">วันที่จ่ายเงินจริง *</label>
                  <input type="date" value={paidDate} onChange={(e) => setPaidDate(e.target.value)} className="input" />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">{refMeta.label}</label>
                  <input
                    value={bankRef}
                    onChange={(e) => setBankRef(e.target.value)}
                    placeholder={refMeta.placeholder}
                    className="input"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  {payMethod === "CASH"
                    ? "แนบใบสำคัญรับเงินสด (ถ้ามี)"
                    : payMethod === "CHEQUE"
                      ? "แนบสำเนาเช็ค / ใบรับเช็ค (ถ้ามี)"
                      : "แนบสลิปหลักฐานการโอนเงิน (Transfer Slip)"}
                </label>
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 text-center transition hover:bg-slate-100">
                  <input
                    type="file"
                    id="slip-upload"
                    accept="image/*,.pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <label htmlFor="slip-upload" className="block cursor-pointer">
                    {proofUrl ? (
                      <div className="space-y-2">
                        <img
                          src={proofUrl}
                          alt="Slip Preview"
                          className="mx-auto max-h-44 rounded-lg border border-slate-200 object-contain shadow-xs"
                        />
                        <div className="text-[11px] font-semibold text-emerald-700">
                          ✓ แนบไฟล์แล้ว: {proofFile} (คลิกเพื่อเปลี่ยนรูป)
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1 py-2">
                        <UploadCloud size={22} className="mx-auto text-brand-600" />
                        <div className="text-xs font-semibold text-slate-700">
                          {proofFile ? `ไฟล์: ${proofFile}` : "คลิกเพื่ออัปโหลดภาพสลิป / หลักฐาน"}
                        </div>
                        <div className="text-[10px] text-slate-400">รองรับไฟล์ภาพ JPG, PNG หรือ PDF</div>
                      </div>
                    )}
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmItem(null);
                    setConfirmBatch(null);
                  }}
                  className="btn-outline"
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  disabled={pending || !bankRef.trim() || !payChannel.trim()}
                  onClick={confirmBatch ? onConfirmWholeBatch : onConfirmSingle}
                  className="btn-success"
                >
                  {confirmBatch
                    ? `ยืนยันจ่ายทั้งรอบ (${confirmBatch.items.length} รายการ)`
                    : "บันทึกการจ่ายเงิน"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal จ่ายไม่สำเร็จ */}
      {failItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-800">บันทึกการโอนไม่สำเร็จ ({failItem.paymentNo})</h3>
              <button type="button" onClick={() => setFailItem(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <p className="text-slate-500">
                รายการจะถูกย้ายไปแท็บ “จ่ายไม่สำเร็จ” และสามารถส่งกลับเข้าคิวจ่ายใหม่ได้โดยไม่ต้องขออนุมัติซ้ำ
              </p>
              <div>
                <label className="mb-1 block font-semibold">สาเหตุที่โอนเงินไม่สำเร็จ *</label>
                <textarea
                  rows={3}
                  value={failReason}
                  onChange={(e) => setFailReason(e.target.value)}
                  placeholder="เช่น เลขบัญชีผู้รับไม่ถูกต้อง / ธนาคารปลายทางขัดข้อง"
                  className="input"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setFailItem(null)} className="btn-outline">
                  ยกเลิก
                </button>
                <button type="button" disabled={pending || !failReason.trim()} onClick={onFail} className="btn-danger">
                  ยืนยันบันทึกจ่ายไม่สำเร็จ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal ดูสลิปหลักฐานการโอนเงิน */}
      {viewProof && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-xs font-bold text-slate-800">{viewProof.title}</h3>
              <button type="button" onClick={() => setViewProof(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-center">
              {viewProof.url ? (
                <img
                  src={viewProof.url}
                  alt={viewProof.file}
                  className="mx-auto max-h-96 w-auto rounded-lg border border-slate-200 shadow-sm"
                />
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-xs text-slate-500">
                  <ImageIcon size={36} className="mx-auto mb-2 text-brand-600" />
                  <div className="font-semibold text-slate-700">{viewProof.file}</div>
                  <div className="mt-1 text-[11px] text-slate-400">หลักฐานการจ่ายเงินบันทึกในระบบเรียบร้อยแล้ว</div>
                </div>
              )}
              <button type="button" onClick={() => setViewProof(null)} className="btn-primary w-full py-1.5 text-xs">
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
