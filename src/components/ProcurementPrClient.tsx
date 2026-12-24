"use client";

import { Fragment, useState, useTransition } from "react";
import Link from "next/link";
import clsx from "clsx";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Plus,
  Scale,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { actionApprovePr, actionCreatePr, actionRejectPr } from "@/app/procurement/actions";
import { isoDate, money, thDate } from "@/lib/format";
import { PR_STATUS } from "@/lib/constants";

export type PrRow = {
  id: string;
  prNo: string;
  title: string;
  purpose: string | null;
  departmentName: string;
  requesterName: string;
  costCenter: string | null;
  neededDate: string | Date;
  priority: string;
  estimatedTotal: number;
  status: string;
  statusReason: string | null;
  approvedBy: string | null;
  createdAt: string | Date;
  items: {
    id: string;
    lineNo: number;
    description: string;
    spec: string | null;
    qty: number;
    unit: string;
    estUnitPrice: number;
    estAmount: number;
    expenseCode: string | null;
    expenseAccountName: string | null;
  }[];
  quotations: { id: string; quoteNo: string; isSelected: boolean }[];
  purchaseOrders: { id: string; poNo: string; status: string }[];
};

type CategoryOpt = { code: string; name: string };

type DraftItem = {
  description: string;
  spec: string;
  qty: string;
  unit: string;
  estUnitPrice: string;
  expenseCode: string;
};

const PILLS = [
  { key: "ALL", label: "ทั้งหมด", match: () => true },
  { key: "PENDING", label: "รออนุมัติ", match: (s: string) => s === "PENDING_APPROVAL" },
  { key: "RFQ", label: "รอเทียบราคา", match: (s: string) => s === "APPROVED" || s === "RFQ_OPEN" },
  { key: "PO", label: "ออก PO แล้ว", match: (s: string) => s === "PO_ISSUED" || s === "COMPLETED" },
  { key: "REJECTED", label: "ไม่อนุมัติ", match: (s: string) => s === "REJECTED" },
];

export function ProcurementPrClient({
  rows,
  categories,
  openNewDefault = false,
}: {
  rows: PrRow[];
  categories: CategoryOpt[];
  openNewDefault?: boolean;
}) {
  const [pill, setPill] = useState("ALL");
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<string | null>(rows[0]?.id ?? null);
  const [showCreate, setShowCreate] = useState(openNewDefault);
  const [rejectPr, setRejectPr] = useState<PrRow | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Form states for creating PR
  const defaultCode = categories.find((c) => c.code === "2100-01-01")?.code ?? categories[0]?.code ?? "6200-01-03";
  const [title, setTitle] = useState("");
  const [purpose, setPurpose] = useState("");
  const [departmentName, setDepartmentName] = useState("SYSTEM");
  const [requesterName, setRequesterName] = useState("กันต์ กันตพล");
  const [costCenter, setCostCenter] = useState("สำนักงานใหญ่");
  const [neededDate, setNeededDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return isoDate(d);
  });
  const [priority, setPriority] = useState<"NORMAL" | "URGENT">("NORMAL");
  const [items, setItems] = useState<DraftItem[]>([
    { description: "", spec: "", qty: "1", unit: "ชิ้น", estUnitPrice: "0", expenseCode: defaultCode },
  ]);

  const activePill = PILLS.find((p) => p.key === pill) ?? PILLS[0];
  const filtered = rows.filter((r) => {
    if (!activePill.match(r.status)) return false;
    if (q.trim()) {
      const needle = q.trim().toLowerCase();
      const hay = `${r.prNo} ${r.title} ${r.requesterName} ${r.departmentName}`.toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });

  const draftTotal = items.reduce(
    (s, it) => s + (Number(it.qty) || 0) * (Number(it.estUnitPrice) || 0),
    0,
  );

  const onSubmitCreate = () => {
    setError(null);
    setFeedback(null);
    startTransition(async () => {
      const res = await actionCreatePr({
        title,
        purpose,
        departmentName,
        requesterName,
        costCenter,
        neededDate,
        priority,
        items: items.map((it) => {
          const cat = categories.find((c) => c.code === it.expenseCode);
          return {
            description: it.description,
            spec: it.spec,
            qty: Number(it.qty) || 1,
            unit: it.unit || "ชิ้น",
            estUnitPrice: Number(it.estUnitPrice) || 0,
            expenseCode: it.expenseCode,
            expenseAccountName: cat?.name || "เจ้าหนี้การค้า",
          };
        }),
      });
      if (!res.ok) setError(res.error);
      else {
        setShowCreate(false);
        setTitle("");
        setPurpose("");
        setItems([{ description: "", spec: "", qty: "1", unit: "ชิ้น", estUnitPrice: "0", expenseCode: defaultCode }]);
        setFeedback(res.message || "สร้างใบขอซื้อเรียบร้อย");
        if (res.id) setOpenId(res.id);
      }
    });
  };

  const onApprove = (pr: PrRow) => {
    setError(null);
    startTransition(async () => {
      const res = await actionApprovePr(pr.id);
      if (!res.ok) setError(res.error);
      else setFeedback(res.message || null);
    });
  };

  const onReject = () => {
    if (!rejectPr) return;
    setError(null);
    startTransition(async () => {
      const res = await actionRejectPr(rejectPr.id, rejectReason);
      if (!res.ok) setError(res.error);
      else {
        setRejectPr(null);
        setRejectReason("");
        setFeedback(res.message || null);
      }
    });
  };

  return (
    <div className="space-y-4">
      {/* Pills + Search + ปุ่มสร้างใบขอซื้อ */}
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

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-64">
            <Search size={14} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ค้นหาเลข PR, หัวข้อ, ผู้ขอซื้อ..."
              className="input py-1.5 pl-8 text-xs"
            />
          </div>
          <button type="button" onClick={() => setShowCreate(true)} className="btn-primary py-1.5 text-xs">
            <Plus size={14} /> สร้างใบขอซื้อ (PR)
          </button>
        </div>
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

      {/* ตาราง PR (คลิกกางแถวดูรายละเอียดได้) */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr>
              <th className="th w-10">ลำดับ</th>
              <th className="th">เลขที่ PR</th>
              <th className="th">หัวข้อการขอซื้อ</th>
              <th className="th">ผู้ขอซื้อ / แผนก</th>
              <th className="th">วันที่ต้องการใช้</th>
              <th className="th text-center">ใบเสนอราคา</th>
              <th className="th text-right">งบประมาณการ</th>
              <th className="th">สถานะ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-10 text-center text-slate-400">
                  ไม่พบใบขอซื้อในหมวดนี้
                </td>
              </tr>
            ) : (
              filtered.map((pr, i) => {
                const isOpen = openId === pr.id;
                const st = PR_STATUS[pr.status] ?? {
                  label: pr.status,
                  cls: "border-slate-200 bg-slate-50 text-slate-600",
                };
                return (
                  <Fragment key={pr.id}>
                    <tr
                      onClick={() => setOpenId(isOpen ? null : pr.id)}
                      className={clsx("cursor-pointer transition hover:bg-slate-50", isOpen && "bg-brand-50/40")}
                    >
                      <td className="td text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                          {i + 1}
                        </span>
                      </td>
                      <td className="td font-bold text-brand-700">
                        {pr.prNo}
                        {pr.priority === "URGENT" && (
                          <span className="ml-1.5 rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-600">
                            ด่วน
                          </span>
                        )}
                      </td>
                      <td className="td font-medium text-slate-800">{pr.title}</td>
                      <td className="td">
                        <div>{pr.requesterName}</div>
                        <div className="text-[11px] text-slate-400">{pr.departmentName}</div>
                      </td>
                      <td className="td">{thDate(pr.neededDate)}</td>
                      <td className="td text-center">
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                          {pr.quotations.length} เจ้า
                        </span>
                      </td>
                      <td className="td text-right font-bold tabular-nums">฿{money(pr.estimatedTotal)}</td>
                      <td className="td">
                        <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${st.cls}`}>
                          {st.label}
                        </span>
                      </td>
                    </tr>
                    {isOpen && (
                      <tr className="bg-slate-50/60">
                        <td colSpan={8} className="p-4">
                          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                              <div>
                                <div className="text-sm font-bold text-slate-800">
                                  {pr.prNo} — {pr.title}
                                </div>
                                <div className="mt-0.5 text-xs text-slate-500">
                                  วัตถุประสงค์: {pr.purpose || "-"} · หน่วยงาน: {pr.costCenter || "-"}
                                  {pr.approvedBy && ` · อนุมัติโดย ${pr.approvedBy}`}
                                </div>
                                {pr.statusReason && (
                                  <div className="mt-1 text-xs font-semibold text-rose-600">
                                    เหตุผล: {pr.statusReason}
                                  </div>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                {pr.status === "PENDING_APPROVAL" && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={pending}
                                      onClick={() => onApprove(pr)}
                                      className="btn-success py-1.5 text-xs"
                                    >
                                      <Check size={14} /> อนุมัติใบขอซื้อ
                                    </button>
                                    <button
                                      type="button"
                                      disabled={pending}
                                      onClick={() => {
                                        setRejectPr(pr);
                                        setRejectReason("");
                                      }}
                                      className="btn-danger py-1.5 text-xs"
                                    >
                                      <X size={14} /> ไม่อนุมัติ
                                    </button>
                                  </>
                                )}
                                {(pr.status === "APPROVED" || pr.status === "RFQ_OPEN") && (
                                  <Link
                                    href={`/procurement/rfq?pr=${pr.id}`}
                                    className="btn-primary py-1.5 text-xs"
                                  >
                                    <Scale size={14} /> เปรียบเทียบใบเสนอราคา ({pr.quotations.length} เจ้า) →
                                  </Link>
                                )}
                                {pr.purchaseOrders.length > 0 && (
                                  <Link href="/procurement/po" className="btn-outline py-1.5 text-xs">
                                    ดูใบสั่งซื้อ {pr.purchaseOrders[0].poNo} →
                                  </Link>
                                )}
                              </div>
                            </div>

                            <div className="overflow-x-auto rounded-lg border border-slate-200">
                              <table className="w-full text-left text-xs">
                                <thead className="border-b border-slate-200 bg-slate-50">
                                  <tr>
                                    <th className="th w-12">ลำดับ</th>
                                    <th className="th">รายการสินค้า / บริการ</th>
                                    <th className="th">รายละเอียด / สเปค</th>
                                    <th className="th">ผังบัญชี</th>
                                    <th className="th text-right">จำนวน</th>
                                    <th className="th text-right">ราคาประมาณ/หน่วย</th>
                                    <th className="th text-right">รวมประมาณการ</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {pr.items.map((it) => (
                                    <tr key={it.id}>
                                      <td className="td text-slate-500">{it.lineNo}</td>
                                      <td className="td font-medium text-slate-800">{it.description}</td>
                                      <td className="td text-slate-500">{it.spec || "-"}</td>
                                      <td className="td font-mono text-[11px] text-slate-500">
                                        {it.expenseCode || "-"} {it.expenseAccountName ? `· ${it.expenseAccountName}` : ""}
                                      </td>
                                      <td className="td text-right tabular-nums">
                                        {it.qty} {it.unit}
                                      </td>
                                      <td className="td text-right tabular-nums">฿{money(it.estUnitPrice)}</td>
                                      <td className="td text-right font-bold tabular-nums">฿{money(it.estAmount)}</td>
                                    </tr>
                                  ))}
                                </tbody>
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

      {/* Modal สร้างใบขอซื้อ (PR) */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-6 py-4">
              <h3 className="text-sm font-bold text-slate-800">สร้างใบขอซื้อใหม่ (Purchase Request — PR)</h3>
              <button type="button" onClick={() => setShowCreate(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 overflow-y-auto p-6 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-semibold text-slate-700">หัวข้อการขอซื้อ *</label>
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="เช่น จัดซื้อเครื่องคอมพิวเตอร์สำหรับฝ่ายบัญชี"
                    className="input text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">ผู้ขอซื้อ</label>
                  <input value={requesterName} onChange={(e) => setRequesterName(e.target.value)} className="input text-xs" />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">แผนก</label>
                  <input value={departmentName} onChange={(e) => setDepartmentName(e.target.value)} className="input text-xs" />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">หน่วยงาน / รหัสงาน</label>
                  <input value={costCenter} onChange={(e) => setCostCenter(e.target.value)} className="input text-xs" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">วันที่ต้องการใช้งาน</label>
                    <input type="date" value={neededDate} onChange={(e) => setNeededDate(e.target.value)} className="input text-xs" />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">ความเร่งด่วน</label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as "NORMAL" | "URGENT")}
                      className="input text-xs"
                    >
                      <option value="NORMAL">ปกติ</option>
                      <option value="URGENT">ด่วน</option>
                    </select>
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-semibold text-slate-700">วัตถุประสงค์ / เหตุผลในการขอซื้อ</label>
                  <textarea
                    rows={2}
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    placeholder="ระบุเหตุผลความจำเป็น..."
                    className="input text-xs"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">รายการสินค้า / บริการที่ขอซื้อ</span>
                  <button
                    type="button"
                    onClick={() =>
                      setItems((prev) => [
                        ...prev,
                        { description: "", spec: "", qty: "1", unit: "ชิ้น", estUnitPrice: "0", expenseCode: defaultCode },
                      ])
                    }
                    className="text-xs font-bold text-brand-700 hover:underline"
                  >
                    + เพิ่มรายการ
                  </button>
                </div>

                <div className="space-y-2">
                  {items.map((it, idx) => (
                    <div key={idx} className="grid grid-cols-12 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
                      <input
                        value={it.description}
                        onChange={(e) =>
                          setItems((prev) => prev.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x)))
                        }
                        placeholder="ชื่อสินค้า / บริการ *"
                        className="input col-span-4 py-1.5 text-xs"
                      />
                      <input
                        value={it.spec}
                        onChange={(e) =>
                          setItems((prev) => prev.map((x, i) => (i === idx ? { ...x, spec: e.target.value } : x)))
                        }
                        placeholder="สเปค / รุ่น"
                        className="input col-span-2 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        min="1"
                        value={it.qty}
                        onChange={(e) =>
                          setItems((prev) => prev.map((x, i) => (i === idx ? { ...x, qty: e.target.value } : x)))
                        }
                        placeholder="จำนวน"
                        className="input col-span-1 py-1.5 text-right text-xs"
                      />
                      <input
                        value={it.unit}
                        onChange={(e) =>
                          setItems((prev) => prev.map((x, i) => (i === idx ? { ...x, unit: e.target.value } : x)))
                        }
                        placeholder="หน่วย"
                        className="input col-span-1 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        min="0"
                        value={it.estUnitPrice}
                        onChange={(e) =>
                          setItems((prev) => prev.map((x, i) => (i === idx ? { ...x, estUnitPrice: e.target.value } : x)))
                        }
                        placeholder="ราคา/หน่วย"
                        className="input col-span-2 py-1.5 text-right text-xs"
                      />
                      <select
                        value={it.expenseCode}
                        onChange={(e) =>
                          setItems((prev) => prev.map((x, i) => (i === idx ? { ...x, expenseCode: e.target.value } : x)))
                        }
                        className="input col-span-1 py-1.5 text-[11px]"
                      >
                        {categories.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.code}
                          </option>
                        ))}
                      </select>
                      <div className="col-span-1 text-right">
                        {items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex justify-end text-xs">
                  <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-bold text-emerald-800">
                    งบประมาณการรวม: ฿{money(draftTotal)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50 px-6 py-3">
              <button type="button" onClick={() => setShowCreate(false)} className="btn-outline py-1.5 text-xs">
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={pending || !title.trim() || items.every((it) => !it.description.trim())}
                onClick={onSubmitCreate}
                className="btn-primary py-1.5 text-xs"
              >
                ยืนยันสร้างใบขอซื้อ (ส่งรออนุมัติ)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal ไม่อนุมัติ PR */}
      {rejectPr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-800">ไม่อนุมัติใบขอซื้อ ({rejectPr.prNo})</h3>
              <button type="button" onClick={() => setRejectPr(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <textarea
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="ระบุเหตุผลที่ไม่อนุมัติ..."
                className="input"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setRejectPr(null)} className="btn-outline">
                  ยกเลิก
                </button>
                <button type="button" disabled={pending || !rejectReason.trim()} onClick={onReject} className="btn-danger">
                  ยืนยันไม่อนุมัติ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
