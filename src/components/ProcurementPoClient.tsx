"use client";

import { Fragment, useState, useTransition } from "react";
import Link from "next/link";
import clsx from "clsx";
import { Check, ChevronDown, ChevronRight, PackageCheck, Printer, Send } from "lucide-react";
import { actionApprovePo, actionMarkPoSent } from "@/app/procurement/actions";
import { money, thDate } from "@/lib/format";
import { PO_STATUS } from "@/lib/constants";

export type PoRow = {
  id: string;
  poNo: string;
  orderDate: string | Date;
  deliveryDate: string | Date;
  creditDays: number;
  subTotal: number;
  vatAmount: number;
  whtAmount: number;
  totalAmount: number;
  status: string;
  approvedBy: string | null;
  note: string | null;
  createdBy: string;
  vendor: { code: string; name: string; phone: string | null; bankName: string | null };
  pr: { prNo: string; title: string; departmentName: string } | null;
  quotation: { quoteNo: string } | null;
  items: {
    id: string;
    lineNo: number;
    description: string;
    qty: number;
    receivedQty: number;
    unit: string;
    unitPrice: number;
    amount: number;
  }[];
  goodsReceipts: { id: string; grNo: string; status: string; linkedRequestNo: string | null }[];
};

const PILLS = [
  { key: "ALL", label: "ทั้งหมด", match: () => true },
  { key: "PENDING", label: "รออนุมัติ PO", match: (s: string) => s === "PENDING_APPROVAL" },
  { key: "APPROVED", label: "รอส่งผู้ขาย", match: (s: string) => s === "APPROVED" },
  { key: "SENT", label: "รอตรวจรับสินค้า", match: (s: string) => s === "SENT" || s === "PARTIAL_RECEIVED" },
  { key: "RECEIVED", label: "ตรวจรับครบแล้ว", match: (s: string) => s === "RECEIVED" },
];

export function ProcurementPoClient({ rows }: { rows: PoRow[] }) {
  const [pill, setPill] = useState("ALL");
  const [openId, setOpenId] = useState<string | null>(rows[0]?.id ?? null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const activePill = PILLS.find((p) => p.key === pill) ?? PILLS[0];
  const filtered = rows.filter((r) => activePill.match(r.status));

  const onApprove = (po: PoRow) => {
    setError(null);
    startTransition(async () => {
      const res = await actionApprovePo(po.id);
      if (!res.ok) setError(res.error);
      else setFeedback(res.message || null);
    });
  };

  const onMarkSent = (po: PoRow) => {
    setError(null);
    startTransition(async () => {
      const res = await actionMarkPoSent(po.id);
      if (!res.ok) setError(res.error);
      else setFeedback(res.message || null);
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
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

        <Link href="/procurement/rfq" className="btn-outline py-1.5 text-xs">
          + ออก PO จากหน้าเปรียบเทียบใบเสนอราคา
        </Link>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr>
              <th className="th w-10">ลำดับ</th>
              <th className="th">เลขที่ PO</th>
              <th className="th">อ้างอิง PR / ใบเสนอราคา</th>
              <th className="th">ผู้ขาย (Vendor)</th>
              <th className="th">วันที่สั่งซื้อ</th>
              <th className="th">กำหนดส่งมอบ</th>
              <th className="th text-right">ยอดรวมสุทธิ</th>
              <th className="th">สถานะ</th>
              <th className="th text-right">พิมพ์</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={9} className="p-10 text-center text-slate-400">
                  ไม่มีใบสั่งซื้อในหมวดนี้
                </td>
              </tr>
            ) : (
              filtered.map((po, i) => {
                const isOpen = openId === po.id;
                const st = PO_STATUS[po.status] ?? {
                  label: po.status,
                  cls: "border-slate-200 bg-slate-50 text-slate-600",
                };
                return (
                  <Fragment key={po.id}>
                    <tr
                      onClick={() => setOpenId(isOpen ? null : po.id)}
                      className={clsx("cursor-pointer transition hover:bg-slate-50", isOpen && "bg-brand-50/40")}
                    >
                      <td className="td text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                          {i + 1}
                        </span>
                      </td>
                      <td className="td font-bold text-brand-700">{po.poNo}</td>
                      <td className="td">
                        <div className="font-medium text-slate-700">{po.pr?.prNo || "-"}</div>
                        <div className="font-mono text-[11px] text-slate-400">{po.quotation?.quoteNo || ""}</div>
                      </td>
                      <td className="td">
                        <div className="font-medium text-slate-800">{po.vendor.name}</div>
                        <div className="text-[11px] text-slate-400">เครดิต {po.creditDays} วัน</div>
                      </td>
                      <td className="td">{thDate(po.orderDate)}</td>
                      <td className="td">{thDate(po.deliveryDate)}</td>
                      <td className="td text-right font-bold tabular-nums">฿{money(po.totalAmount)}</td>
                      <td className="td">
                        <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${st.cls}`}>
                          {st.label}
                        </span>
                      </td>
                      <td className="td text-right" onClick={(e) => e.stopPropagation()}>
                        <Link
                          href={`/procurement/po/${po.id}/print`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Printer size={12} /> พิมพ์ PO
                        </Link>
                      </td>
                    </tr>
                    {isOpen && (
                      <tr className="bg-slate-50/60">
                        <td colSpan={9} className="p-4">
                          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                              <div>
                                <div className="text-sm font-bold text-slate-800">
                                  {po.poNo} — {po.vendor.name}
                                </div>
                                <div className="mt-0.5 text-xs text-slate-500">
                                  โครงการ/เรื่อง: {po.pr?.title || "-"} · ผู้จัดทำ: {po.createdBy}
                                  {po.approvedBy && ` · อนุมัติโดย ${po.approvedBy}`}
                                </div>
                                {po.note && <div className="mt-0.5 text-xs text-slate-500">หมายเหตุ: {po.note}</div>}
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                {po.status === "PENDING_APPROVAL" && (
                                  <button
                                    type="button"
                                    disabled={pending}
                                    onClick={() => onApprove(po)}
                                    className="btn-success py-1.5 text-xs"
                                  >
                                    <Check size={14} /> อนุมัติใบสั่งซื้อ (PO)
                                  </button>
                                )}
                                {po.status === "APPROVED" && (
                                  <button
                                    type="button"
                                    disabled={pending}
                                    onClick={() => onMarkSent(po)}
                                    className="btn-primary py-1.5 text-xs"
                                  >
                                    <Send size={14} /> ยืนยันส่ง PO ให้ผู้ขาย
                                  </button>
                                )}
                                {["APPROVED", "SENT", "PARTIAL_RECEIVED"].includes(po.status) && (
                                  <Link href={`/procurement/gr?po=${po.id}`} className="btn-success py-1.5 text-xs">
                                    <PackageCheck size={14} /> บันทึกตรวจรับสินค้า (GR) →
                                  </Link>
                                )}
                                <Link href={`/procurement/po/${po.id}/print`} className="btn-outline py-1.5 text-xs">
                                  <Printer size={14} /> พิมพ์ใบสั่งซื้อ
                                </Link>
                              </div>
                            </div>

                            <div className="overflow-x-auto rounded-lg border border-slate-200">
                              <table className="w-full text-left text-xs">
                                <thead className="border-b border-slate-200 bg-slate-50">
                                  <tr>
                                    <th className="th w-12">ลำดับ</th>
                                    <th className="th">รายการสินค้า / บริการ</th>
                                    <th className="th text-right">สั่งซื้อ</th>
                                    <th className="th text-right">รับแล้ว</th>
                                    <th className="th text-right">ราคา/หน่วย</th>
                                    <th className="th text-right">จำนวนเงิน</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {po.items.map((it) => (
                                    <tr key={it.id}>
                                      <td className="td text-slate-500">{it.lineNo}</td>
                                      <td className="td font-medium text-slate-800">{it.description}</td>
                                      <td className="td text-right tabular-nums">
                                        {it.qty} {it.unit}
                                      </td>
                                      <td className="td text-right font-semibold tabular-nums text-emerald-700">
                                        {it.receivedQty} {it.unit}
                                      </td>
                                      <td className="td text-right tabular-nums">฿{money(it.unitPrice)}</td>
                                      <td className="td text-right font-bold tabular-nums">฿{money(it.amount)}</td>
                                    </tr>
                                  ))}
                                </tbody>
                                <tfoot className="border-t border-slate-200 bg-slate-50 text-xs font-semibold">
                                  <tr>
                                    <td colSpan={5} className="td text-right text-slate-600">
                                      ก่อน VAT ฿{money(po.subTotal)} · VAT ฿{money(po.vatAmount)}
                                      {po.whtAmount > 0 ? ` · หัก ณ ที่จ่าย ฿${money(po.whtAmount)}` : ""} · รวมสุทธิ:
                                    </td>
                                    <td className="td text-right font-bold tabular-nums text-brand-700">
                                      ฿{money(po.totalAmount)}
                                    </td>
                                  </tr>
                                </tfoot>
                              </table>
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
    </div>
  );
}
