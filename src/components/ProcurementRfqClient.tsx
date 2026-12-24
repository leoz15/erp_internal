"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import clsx from "clsx";
import { Award, Check, FileText, Plus, ShoppingCart, UploadCloud, X } from "lucide-react";
import { actionCreateQuotation, actionSelectQuotationCreatePo } from "@/app/procurement/actions";
import { money, thDate } from "@/lib/format";
import { PR_STATUS } from "@/lib/constants";

export type RfqPrRow = {
  id: string;
  prNo: string;
  title: string;
  departmentName: string;
  requesterName: string;
  neededDate: string | Date;
  estimatedTotal: number;
  status: string;
  items: {
    id: string;
    lineNo: number;
    description: string;
    qty: number;
    unit: string;
    estUnitPrice: number;
    estAmount: number;
  }[];
  quotations: {
    id: string;
    quoteNo: string;
    deliveryDays: number;
    creditDays: number;
    subTotal: number;
    vatAmount: number;
    totalAmount: number;
    note: string | null;
    fileName: string | null;
    isSelected: boolean;
    vendor: { id: string; code: string; name: string };
    items: {
      id: string;
      lineNo: number;
      description: string;
      qty: number;
      unit: string;
      unitPrice: number;
      amount: number;
    }[];
  }[];
  purchaseOrders: { id: string; poNo: string; status: string }[];
};

type VendorOpt = { id: string; code: string; name: string; creditDays: number };

export function ProcurementRfqClient({
  prs,
  vendors,
  focusPrId,
}: {
  prs: RfqPrRow[];
  vendors: VendorOpt[];
  focusPrId?: string;
}) {
  const [tab, setTab] = useState<"OPEN" | "DONE">("OPEN");
  const [addQuotePr, setAddQuotePr] = useState<RfqPrRow | null>(null);
  const [vendorId, setVendorId] = useState(vendors[0]?.id ?? "");
  const [quoteNo, setQuoteNo] = useState("");
  const [deliveryDays, setDeliveryDays] = useState("7");
  const [creditDays, setCreditDays] = useState("30");
  const [includeVat, setIncludeVat] = useState(true);
  const [note, setNote] = useState("");
  const [fileName, setFileName] = useState("");
  const [unitPrices, setUnitPrices] = useState<Record<string, string>>({});

  const [selectQuote, setSelectQuote] = useState<{ pr: RfqPrRow; quote: RfqPrRow["quotations"][number] } | null>(null);
  const [whtRate, setWhtRate] = useState("0");
  const [poNote, setPoNote] = useState("");

  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const openPrs = prs.filter((p) => p.status === "APPROVED" || p.status === "RFQ_OPEN");
  const donePrs = prs.filter((p) => p.status === "PO_ISSUED" || p.status === "COMPLETED");
  const visible = (tab === "OPEN" ? openPrs : donePrs).sort((a, b) =>
    a.id === focusPrId ? -1 : b.id === focusPrId ? 1 : 0,
  );

  const openAddQuote = (pr: RfqPrRow) => {
    const v = vendors[0];
    setAddQuotePr(pr);
    setVendorId(v?.id ?? "");
    setCreditDays(String(v?.creditDays ?? 30));
    setDeliveryDays("7");
    setQuoteNo(`QT-${Math.floor(1000 + Math.random() * 9000)}`);
    setIncludeVat(true);
    setNote("");
    setFileName("");
    setUnitPrices(
      Object.fromEntries(pr.items.map((it) => [it.id, String(it.estUnitPrice)])),
    );
    setError(null);
  };

  const onSaveQuote = () => {
    if (!addQuotePr) return;
    setError(null);
    startTransition(async () => {
      const res = await actionCreateQuotation({
        prId: addQuotePr.id,
        vendorId,
        quoteNo,
        deliveryDays: Number(deliveryDays) || 7,
        creditDays: Number(creditDays) || 30,
        includeVat,
        note,
        fileName: fileName || `${quoteNo}.pdf`,
        items: addQuotePr.items.map((it) => ({
          description: it.description,
          qty: it.qty,
          unit: it.unit,
          unitPrice: Number(unitPrices[it.id]) || 0,
        })),
      });
      if (!res.ok) setError(res.error);
      else {
        setAddQuotePr(null);
        setFeedback(res.message || "บันทึกใบเสนอราคาเรียบร้อย");
      }
    });
  };

  const onConfirmSelectPo = () => {
    if (!selectQuote) return;
    setError(null);
    startTransition(async () => {
      const res = await actionSelectQuotationCreatePo(
        selectQuote.quote.id,
        Number(whtRate) || 0,
        poNote,
      );
      if (!res.ok) setError(res.error);
      else {
        setSelectQuote(null);
        setPoNote("");
        setWhtRate("0");
        setFeedback(res.message || "ออกใบสั่งซื้อเรียบร้อย");
      }
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setTab("OPEN")}
            className={clsx(
              "rounded-lg px-3.5 py-1.5 text-xs font-semibold transition",
              tab === "OPEN" ? "bg-navy-800 text-white" : "text-slate-600 hover:text-slate-900",
            )}
          >
            รอเปรียบเทียบและเลือกผู้ขาย ({openPrs.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("DONE")}
            className={clsx(
              "rounded-lg px-3.5 py-1.5 text-xs font-semibold transition",
              tab === "DONE" ? "bg-navy-800 text-white" : "text-slate-600 hover:text-slate-900",
            )}
          >
            เลือกผู้ขายและออก PO แล้ว ({donePrs.length})
          </button>
        </div>

        <Link href="/procurement/po" className="btn-outline py-1.5 text-xs">
          <ShoppingCart size={14} /> ไปหน้าใบสั่งซื้อ (PO) →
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

      {visible.length === 0 ? (
        <div className="card p-10 text-center text-xs text-slate-400">
          ไม่มีรายการใบขอซื้อในแท็บนี้ — สามารถอนุมัติใบขอซื้อที่หน้า “ใบขอซื้อ (PR)” ก่อนครับ
        </div>
      ) : (
        <div className="space-y-5">
          {visible.map((pr) => {
            const st = PR_STATUS[pr.status] ?? {
              label: pr.status,
              cls: "border-slate-200 bg-slate-50 text-slate-600",
            };
            const minPrice =
              pr.quotations.length > 0
                ? Math.min(...pr.quotations.map((q) => q.totalAmount))
                : null;
            const canEdit = pr.status === "APPROVED" || pr.status === "RFQ_OPEN";

            return (
              <div key={pr.id} className="card overflow-hidden border border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-5 py-3.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-navy-800 px-2.5 py-0.5 text-xs font-bold text-white">
                        {pr.prNo}
                      </span>
                      <span className="text-sm font-bold text-slate-800">{pr.title}</span>
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${st.cls}`}>
                        {st.label}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      ผู้ขอซื้อ: {pr.requesterName} ({pr.departmentName}) · ต้องการใช้งาน {thDate(pr.neededDate)} ·
                      งบประมาณการ <b className="text-slate-700">฿{money(pr.estimatedTotal)}</b>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => openAddQuote(pr)}
                        className="btn-primary py-1.5 text-xs"
                      >
                        <Plus size={14} /> เพิ่มใบเสนอราคาผู้ขาย
                      </button>
                    )}
                    {pr.purchaseOrders.length > 0 && (
                      <Link
                        href={`/procurement/po/${pr.purchaseOrders[0].id}/print`}
                        className="btn-outline py-1.5 text-xs"
                      >
                        ดูใบสั่งซื้อ {pr.purchaseOrders[0].poNo}
                      </Link>
                    )}
                  </div>
                </div>

                <div className="p-5">
                  {pr.quotations.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center text-xs text-slate-400">
                      ยังไม่มีใบเสนอราคาจากผู้ขาย — กดปุ่ม “+ เพิ่มใบเสนอราคาผู้ขาย” เพื่อบันทึกราคาเทียบ 1–3 เจ้า
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                      {pr.quotations.map((q) => {
                        const isLowest = minPrice !== null && q.totalAmount === minPrice && pr.quotations.length > 1;
                        return (
                          <div
                            key={q.id}
                            className={clsx(
                              "flex flex-col justify-between rounded-xl border p-4 text-xs transition",
                              q.isSelected
                                ? "border-2 border-emerald-500 bg-emerald-50/30"
                                : isLowest
                                  ? "border-brand-300 bg-brand-50/20"
                                  : "border-slate-200 bg-white",
                            )}
                          >
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="font-bold text-slate-800">{q.vendor.name}</div>
                                  <div className="font-mono text-[11px] text-slate-400">
                                    {q.quoteNo} · ส่งภายใน {q.deliveryDays} วัน · เครดิต {q.creditDays} วัน
                                  </div>
                                </div>
                                {q.isSelected ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                    <Check size={11} /> ผู้ชนะ
                                  </span>
                                ) : isLowest ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                                    <Award size={11} /> ราคาต่ำสุด
                                  </span>
                                ) : null}
                              </div>

                              <div className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-1">
                                {q.items.map((it) => (
                                  <div key={it.id} className="flex items-center justify-between gap-2 py-1.5 text-[11px]">
                                    <span className="truncate text-slate-700">
                                      {it.description} ({it.qty} {it.unit})
                                    </span>
                                    <span className="shrink-0 font-semibold tabular-nums text-slate-800">
                                      ฿{money(it.amount)}
                                    </span>
                                  </div>
                                ))}
                              </div>

                              <div className="mt-3 space-y-1 text-[11px]">
                                <div className="flex justify-between text-slate-500">
                                  <span>ยอดก่อน VAT</span>
                                  <span className="tabular-nums">฿{money(q.subTotal)}</span>
                                </div>
                                <div className="flex justify-between text-slate-500">
                                  <span>VAT 7%</span>
                                  <span className="tabular-nums">฿{money(q.vatAmount)}</span>
                                </div>
                                <div className="flex justify-between border-t border-slate-100 pt-1 text-sm font-bold text-brand-700">
                                  <span>รวมสุทธิ</span>
                                  <span className="tabular-nums">฿{money(q.totalAmount)}</span>
                                </div>
                              </div>

                              {q.note && <div className="mt-2 text-[11px] text-slate-500">หมายเหตุ: {q.note}</div>}
                              {q.fileName && (
                                <div className="mt-1.5 inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                                  <FileText size={11} /> {q.fileName}
                                </div>
                              )}
                            </div>

                            {canEdit && (
                              <button
                                type="button"
                                disabled={pending}
                                onClick={() => {
                                  setSelectQuote({ pr, quote: q });
                                  setWhtRate("0");
                                  setPoNote(q.note || "");
                                }}
                                className="btn-success mt-4 w-full py-2 text-xs"
                              >
                                <Check size={14} /> เลือกผู้ขายนี้ & ออกใบสั่งซื้อ (PO)
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal เพิ่มใบเสนอราคาผู้ขาย */}
      {addQuotePr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-6 py-4">
              <h3 className="text-sm font-bold text-slate-800">
                บันทึกใบเสนอราคาผู้ขาย ({addQuotePr.prNo})
              </h3>
              <button type="button" onClick={() => setAddQuotePr(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 overflow-y-auto p-6 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">ผู้ขาย (Vendor) *</label>
                  <select
                    value={vendorId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setVendorId(id);
                      const found = vendors.find((v) => v.id === id);
                      if (found) setCreditDays(String(found.creditDays));
                    }}
                    className="input text-xs"
                  >
                    {vendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.code} · {v.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">เลขที่ใบเสนอราคา *</label>
                  <input value={quoteNo} onChange={(e) => setQuoteNo(e.target.value)} className="input text-xs" />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">ระยะเวลาส่งมอบ (วัน)</label>
                  <input type="number" min="1" value={deliveryDays} onChange={(e) => setDeliveryDays(e.target.value)} className="input text-xs" />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">เครดิตเทอม (วัน)</label>
                  <input type="number" min="0" value={creditDays} onChange={(e) => setCreditDays(e.target.value)} className="input text-xs" />
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-bold text-slate-700">กรอกราคาเสนอต่อหน่วยตามรายการขอซื้อ</div>
                {addQuotePr.items.map((it) => {
                  const price = Number(unitPrices[it.id]) || 0;
                  return (
                    <div key={it.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                      <div className="min-w-0 flex-1">
                        <div className="font-medium text-slate-800">{it.description}</div>
                        <div className="text-[11px] text-slate-400">
                          จำนวน {it.qty} {it.unit} (งบประมาณ ฿{money(it.estUnitPrice)}/{it.unit})
                        </div>
                      </div>
                      <input
                        type="number"
                        min="0"
                        value={unitPrices[it.id] ?? ""}
                        onChange={(e) => setUnitPrices((prev) => ({ ...prev, [it.id]: e.target.value }))}
                        className="input w-32 py-1 text-right text-xs font-bold"
                      />
                      <span className="w-24 text-right font-bold tabular-nums text-brand-700">
                        ฿{money(price * it.qty)}
                      </span>
                    </div>
                  );
                })}
                <label className="inline-flex items-center gap-2 pt-1 font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={includeVat}
                    onChange={(e) => setIncludeVat(e.target.checked)}
                    className="h-4 w-4 rounded accent-brand-600"
                  />
                  คำนวณภาษีมูลค่าเพิ่ม VAT 7%
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">แนบไฟล์ใบเสนอราคา (PDF/รูปภาพ)</label>
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2 hover:bg-slate-100">
                    <UploadCloud size={15} className="text-brand-600" />
                    <span className="truncate text-slate-600">{fileName || "คลิกเลือกไฟล์ใบเสนอราคา"}</span>
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      className="hidden"
                      onChange={(e) => setFileName(e.target.files?.[0]?.name || "")}
                    />
                  </label>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">หมายเหตุ / เงื่อนไขเพิ่มเติม</label>
                  <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="เช่น รับประกัน 2 ปี รวมติดตั้ง"
                    className="input text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50 px-6 py-3">
              <button type="button" onClick={() => setAddQuotePr(null)} className="btn-outline py-1.5 text-xs">
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={pending || !quoteNo.trim() || !vendorId}
                onClick={onSaveQuote}
                className="btn-primary py-1.5 text-xs"
              >
                บันทึกใบเสนอราคา
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal ยืนยันเลือกผู้ขายและออก PO */}
      {selectQuote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-800">ยืนยันเลือกผู้ขายและออกใบสั่งซื้อ (PO)</h3>
              <button type="button" onClick={() => setSelectQuote(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <div className="rounded-xl bg-slate-50 p-3 space-y-1">
                <div>ใบขอซื้อ: <b>{selectQuote.pr.prNo}</b></div>
                <div>ผู้ขายที่เลือก: <b className="text-brand-700">{selectQuote.quote.vendor.name}</b></div>
                <div>ยอดรวมสุทธิ (รวม VAT): <b className="text-emerald-700">฿{money(selectQuote.quote.totalAmount)}</b></div>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">หัก ณ ที่จ่าย (WHT) ถ้ามีบริการ</label>
                <select value={whtRate} onChange={(e) => setWhtRate(e.target.value)} className="input text-xs">
                  <option value="0">0% (ซื้อสินค้าทั่วไป ไม่มีหัก ณ ที่จ่าย)</option>
                  <option value="1">1% (ค่าขนส่ง)</option>
                  <option value="3">3% (ค่าบริการ / จ้างทำของ)</option>
                  <option value="5">5% (ค่าเช่า)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">หมายเหตุบนใบสั่งซื้อ (PO)</label>
                <textarea rows={2} value={poNote} onChange={(e) => setPoNote(e.target.value)} className="input text-xs" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setSelectQuote(null)} className="btn-outline">
                  ยกเลิก
                </button>
                <button type="button" disabled={pending} onClick={onConfirmSelectPo} className="btn-success">
                  ยืนยันออกใบสั่งซื้อ (PO)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
