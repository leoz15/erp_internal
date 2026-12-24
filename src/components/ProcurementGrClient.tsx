"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, FileText, PackageCheck, Send, UploadCloud, X } from "lucide-react";
import { actionCreateGr, actionSendGrToAp } from "@/app/procurement/actions";
import { isoDate, money, thDate } from "@/lib/format";
import { GR_STATUS } from "@/lib/constants";

export type OpenPoForGr = {
  id: string;
  poNo: string;
  deliveryDate: string | Date;
  totalAmount: number;
  status: string;
  vendor: { name: string };
  items: {
    id: string;
    lineNo: number;
    description: string;
    qty: number;
    receivedQty: number;
    unit: string;
    unitPrice: number;
  }[];
};

export type GrRow = {
  id: string;
  grNo: string;
  receivedDate: string | Date;
  receivedBy: string;
  invoiceNo: string | null;
  invoiceDate: string | Date | null;
  invoiceFileName: string | null;
  totalReceived: number;
  note: string | null;
  status: string;
  linkedRequestId: string | null;
  linkedRequestNo: string | null;
  po: {
    poNo: string;
    vendor: { name: string };
  };
  items: {
    id: string;
    lineNo: number;
    description: string;
    orderedQty: number;
    receivedQty: number;
    unit: string;
    amount: number;
  }[];
};

export function ProcurementGrClient({
  openPos,
  grs,
  focusPoId,
}: {
  openPos: OpenPoForGr[];
  grs: GrRow[];
  focusPoId?: string;
}) {
  const initialPo = focusPoId ? openPos.find((p) => p.id === focusPoId) ?? null : null;
  const [receivePo, setReceivePo] = useState<OpenPoForGr | null>(initialPo);
  const [receivedBy, setReceivedBy] = useState("ธนพล แก้วมณี");
  const [invoiceNo, setInvoiceNo] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(isoDate());
  const [invoiceFileName, setInvoiceFileName] = useState("");
  const [note, setNote] = useState("");
  const [qtys, setQtys] = useState<Record<string, string>>(() =>
    initialPo
      ? Object.fromEntries(initialPo.items.map((it) => [it.id, String(Math.max(0, it.qty - it.receivedQty))]))
      : {},
  );

  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const openReceiveModal = (po: OpenPoForGr) => {
    setReceivePo(po);
    setInvoiceNo(`INV-${po.poNo.replace("PO-", "")}`);
    setInvoiceDate(isoDate());
    setInvoiceFileName("");
    setNote("");
    setQtys(
      Object.fromEntries(po.items.map((it) => [it.id, String(Math.max(0, it.qty - it.receivedQty))])),
    );
    setError(null);
  };

  const onSubmitGr = () => {
    if (!receivePo) return;
    setError(null);
    startTransition(async () => {
      const res = await actionCreateGr({
        poId: receivePo.id,
        receivedBy,
        invoiceNo,
        invoiceDate,
        invoiceFileName: invoiceFileName || (invoiceNo ? `${invoiceNo}.pdf` : undefined),
        note,
        items: receivePo.items.map((it) => ({
          poItemId: it.id,
          receivedQty: Number(qtys[it.id]) || 0,
        })),
      });
      if (!res.ok) setError(res.error);
      else {
        setReceivePo(null);
        setFeedback(res.message || "บันทึกใบตรวจรับสินค้าเรียบร้อย");
      }
    });
  };

  const onSendToAp = (gr: GrRow) => {
    setError(null);
    startTransition(async () => {
      const res = await actionSendGrToAp(gr.id);
      if (!res.ok) setError(res.error);
      else setFeedback(res.message || "ส่งตั้งเจ้าหนี้เข้าบัญชีกลางเรียบร้อย");
    });
  };

  return (
    <div className="space-y-5">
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

      {/* ส่วนที่ 1: PO ที่รอตรวจรับสินค้า */}
      <div className="card p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-800">
              1. ใบสั่งซื้อ (PO) ที่รอตรวจรับสินค้า ({openPos.length} ใบ)
            </h2>
            <p className="text-xs text-slate-500">เลือกใบสั่งซื้อเพื่อบันทึกตรวจรับสินค้าและแนบใบแจ้งหนี้ (Invoice)</p>
          </div>
        </div>

        {openPos.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
            ไม่มีใบสั่งซื้อค้างตรวจรับในขณะนี้
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {openPos.map((po) => (
              <div
                key={po.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-bold text-brand-700">{po.poNo}</div>
                  <div className="truncate font-medium text-slate-800">{po.vendor.name}</div>
                  <div className="text-[11px] text-slate-500">
                    กำหนดส่ง {thDate(po.deliveryDate)} · ยอดสั่งซื้อ <b>฿{money(po.totalAmount)}</b>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openReceiveModal(po)}
                  className="btn-primary shrink-0 py-1.5 text-xs"
                >
                  <PackageCheck size={14} /> ตรวจรับสินค้า
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ส่วนที่ 2: รายการใบตรวจรับ (GR) และส่งตั้งเจ้าหนี้ AP เข้าบัญชีกลาง */}
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-5 py-3.5">
          <div>
            <h2 className="text-sm font-bold text-slate-800">
              2. ใบตรวจรับสินค้า (Goods Receipt — GR) & ส่งตั้งเจ้าหนี้บัญชีกลาง (AP)
            </h2>
            <p className="text-xs text-slate-500">
              เมื่อกด “ส่งตั้งเจ้าหนี้ (AP)” ระบบจะส่งรายการเข้า /inbox และ /ap ของฝ่ายบัญชีอัตโนมัติ (3-Way Matching: PO = GR = Invoice)
            </p>
          </div>
          <Link href="/ap" className="btn-outline py-1.5 text-xs">
            ไปหน้าเจ้าหนี้บัญชีกลาง (AP) <ArrowRight size={13} />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className="th">เลขที่ GR</th>
                <th className="th">อ้างอิง PO / ผู้ขาย</th>
                <th className="th">ใบแจ้งหนี้ (Invoice)</th>
                <th className="th">วันที่ตรวจรับ / ผู้รับ</th>
                <th className="th text-right">ยอดตรวจรับรวม VAT</th>
                <th className="th">สถานะ</th>
                <th className="th text-right">ส่งเข้าบัญชีกลาง (AP)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {grs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-slate-400">
                    ยังไม่มีรายการตรวจรับสินค้า
                  </td>
                </tr>
              ) : (
                grs.map((gr) => {
                  const st = GR_STATUS[gr.status] ?? {
                    label: gr.status,
                    cls: "border-slate-200 bg-slate-50 text-slate-600",
                  };
                  return (
                    <tr key={gr.id} className="hover:bg-slate-50">
                      <td className="td font-bold text-brand-700">{gr.grNo}</td>
                      <td className="td">
                        <div className="font-semibold text-slate-800">{gr.po.poNo}</div>
                        <div className="text-[11px] text-slate-500">{gr.po.vendor.name}</div>
                      </td>
                      <td className="td">
                        <div className="font-mono font-medium text-slate-700">{gr.invoiceNo || "-"}</div>
                        {gr.invoiceFileName && (
                          <div className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                            <FileText size={11} /> {gr.invoiceFileName}
                          </div>
                        )}
                      </td>
                      <td className="td">
                        <div>{thDate(gr.receivedDate)}</div>
                        <div className="text-[11px] text-slate-400">{gr.receivedBy}</div>
                      </td>
                      <td className="td text-right font-bold tabular-nums">฿{money(gr.totalReceived)}</td>
                      <td className="td">
                        <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${st.cls}`}>
                          {st.label}
                        </span>
                      </td>
                      <td className="td text-right">
                        {gr.status === "RECEIVED" ? (
                          <button
                            type="button"
                            disabled={pending}
                            onClick={() => onSendToAp(gr)}
                            className="btn-success py-1.5 text-xs"
                          >
                            <Send size={13} /> ส่งตั้งเจ้าหนี้ (AP) เข้าบัญชี
                          </button>
                        ) : (
                          <Link
                            href={gr.linkedRequestId ? `/requests/${gr.linkedRequestId}` : "/ap"}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                          >
                            <CheckCircle2 size={12} /> {gr.linkedRequestNo || "ดูในหน้า AP"} →
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal บันทึกตรวจรับสินค้า (GR) */}
      {receivePo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-6 py-4">
              <h3 className="text-sm font-bold text-slate-800">
                บันทึกตรวจรับสินค้า — {receivePo.poNo} ({receivePo.vendor.name})
              </h3>
              <button type="button" onClick={() => setReceivePo(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 overflow-y-auto p-6 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">ผู้ตรวจรับสินค้า *</label>
                  <input value={receivedBy} onChange={(e) => setReceivedBy(e.target.value)} className="input text-xs" />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">เลขที่ใบแจ้งหนี้/ใบกำกับภาษี</label>
                  <input value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} className="input text-xs" />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">วันที่ใบแจ้งหนี้</label>
                  <input type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} className="input text-xs" />
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-bold text-slate-700">จำนวนสินค้าที่รับมอบจริงในครั้งนี้</div>
                {receivePo.items.map((it) => {
                  const remaining = Math.max(0, it.qty - it.receivedQty);
                  return (
                    <div key={it.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                      <div className="min-w-0 flex-1">
                        <div className="font-medium text-slate-800">{it.description}</div>
                        <div className="text-[11px] text-slate-400">
                          สั่งซื้อ {it.qty} · รับแล้ว {it.receivedQty} · คงเหลือรับได้ <b>{remaining} {it.unit}</b>
                        </div>
                      </div>
                      <input
                        type="number"
                        min="0"
                        max={remaining}
                        value={qtys[it.id] ?? "0"}
                        onChange={(e) => setQtys((prev) => ({ ...prev, [it.id]: e.target.value }))}
                        className="input w-24 py-1 text-right text-xs font-bold"
                      />
                      <span className="w-12 text-slate-500">{it.unit}</span>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">แนบไฟล์ใบแจ้งหนี้ / ใบส่งของ</label>
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2 hover:bg-slate-100">
                    <UploadCloud size={15} className="text-brand-600" />
                    <span className="truncate text-slate-600">{invoiceFileName || "คลิกแนบไฟล์ Invoice / DO"}</span>
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      className="hidden"
                      onChange={(e) => setInvoiceFileName(e.target.files?.[0]?.name || "")}
                    />
                  </label>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">หมายเหตุการตรวจรับ</label>
                  <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="เช่น สินค้าครบถ้วนสภาพสมบูรณ์" className="input text-xs" />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50 px-6 py-3">
              <button type="button" onClick={() => setReceivePo(null)} className="btn-outline py-1.5 text-xs">
                ยกเลิก
              </button>
              <button type="button" disabled={pending} onClick={onSubmitGr} className="btn-success py-1.5 text-xs">
                ยืนยันบันทึกใบตรวจรับ (GR)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
