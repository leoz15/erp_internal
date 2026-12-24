"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Plus,
  Search,
  Upload,
  X,
} from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { INITIAL_ITEM_MASTER_DATA } from "@/lib/inventoryItemMasterMock";
import {
  INITIAL_ISSUE_DOCS,
  INVENTORY_WAREHOUSES,
  ISSUE_TYPE_LABELS,
  IssueDocStatus,
  IssueDocument,
  IssueType,
} from "@/lib/inventoryOperationsMock";

const PAGE_SIZE = 8;

const ISSUE_STATUS_BADGE: Record<IssueDocStatus, { label: string; dot: string; pill: string }> = {
  PENDING_APPROVAL: {
    label: "รออนุมัติ",
    dot: "bg-amber-500",
    pill: "bg-amber-50 text-amber-700 border-amber-200/80",
  },
  POSTED: {
    label: "บันทึกตัดสต็อกแล้ว",
    dot: "bg-emerald-500",
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  },
  REJECTED: {
    label: "ไม่อนุมัติ",
    dot: "bg-rose-500",
    pill: "bg-rose-50 text-rose-700 border-rose-200/80",
  },
};

export function StockIssueClient() {
  const [docs, setDocs] = useState<IssueDocument[]>(INITIAL_ISSUE_DOCS);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | IssueDocStatus>("ALL");
  const [page, setPage] = useState(1);

  const [detailDoc, setDetailDoc] = useState<IssueDocument | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [newType, setNewType] = useState<IssueType>("SERVICE_JOB");
  const [newRefDoc, setNewRefDoc] = useState("JOB-6912-022");
  const [newTarget, setNewTarget] = useState("รพ.แกลง จ.ระยอง");
  const [newRequester, setNewRequester] = useState("วิชัย ศรีสุข (ช่างภาคสนาม)");
  const [newWhCode, setNewWhCode] = useState("WH-INK");
  const [newItemCode, setNewItemCode] = useState("TON-001");
  const [newQty, setNewQty] = useState(2);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return docs.filter((d) => {
      if (statusFilter !== "ALL" && d.status !== statusFilter) return false;
      if (!q) return true;
      return (
        d.issueNo.toLowerCase().includes(q) ||
        d.refDoc.toLowerCase().includes(q) ||
        d.departmentOrCustomer.toLowerCase().includes(q) ||
        d.requester.toLowerCase().includes(q) ||
        d.warehouseName.toLowerCase().includes(q)
      );
    });
  }, [docs, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const startIdx = filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(safePage * PAGE_SIZE, filtered.length);

  function handleApproveIssue(docId: string) {
    setDocs((prev) => prev.map((d) => (d.id === docId ? { ...d, status: "POSTED" } : d)));
    setDetailDoc((prev) => (prev && prev.id === docId ? { ...prev, status: "POSTED" } : prev));
  }

  function handleCreateIssue(e: React.FormEvent) {
    e.preventDefault();
    const wh = INVENTORY_WAREHOUSES.find((w) => w.code === newWhCode) ?? INVENTORY_WAREHOUSES[0];
    const item =
      INITIAL_ITEM_MASTER_DATA.find((i) => i.itemCode === newItemCode) ??
      INITIAL_ITEM_MASTER_DATA[0];
    const nextNo = String(docs.length + 1).padStart(4, "0");
    const created: IssueDocument = {
      id: `ISS-${Date.now()}`,
      issueNo: `ISS-202612-${nextNo}`,
      issueType: newType,
      refDoc: newRefDoc.trim() || "REF-NEW",
      departmentOrCustomer: newTarget.trim() || "ลูกค้าทั่วไป",
      requester: newRequester.trim() || "Somchai W.",
      warehouseCode: wh.code,
      warehouseName: `${wh.shortName} (${wh.code})`,
      itemCount: 1,
      requestDate: "15/12/2569",
      status: "PENDING_APPROVAL",
      lines: [
        {
          itemCode: item.itemCode,
          itemName: item.itemName,
          qty: Math.max(1, Number(newQty) || 1),
          unit: item.unit,
          allocatedLotSn:
            item.trackingType === "SERIAL"
              ? `SN: AUTO-${item.itemCode}-01`
              : item.trackingType === "LOT_EXPIRY"
              ? "LOT-FEFO-2605 (Auto FEFO)"
              : "NONE",
          fefoNote: item.trackingType === "LOT_EXPIRY" ? "จัดสรรอัตโนมัติตามเกณฑ์ FEFO" : undefined,
        },
      ],
    };
    setDocs((prev) => [created, ...prev]);
    setCreateOpen(false);
    setPage(1);
  }

  return (
    <div className="min-h-screen bg-[#F7F9FC]">
      <TopBar title="เบิกจ่ายสินค้า (Stock Issue Management)" />

      <main className="mx-auto max-w-[1440px] space-y-5 p-6">
        {/* Header Card */}
        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white px-6 py-5 shadow-2xs sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Upload className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-[20px] font-bold tracking-tight text-slate-900">
                ระบบเบิกจ่ายสินค้า (Stock Issue Management)
              </h1>
              <p className="mt-0.5 text-[13px] text-slate-500">
                รองรับทั้งเบิกส่งมอบขาย (SO), ส่งมอบเครื่องเช่า, เบิกงานซ่อม (Job Order) และเบิกเติมคลังรถช่าง • ตรวจสอบ Available Stock และจัดสรร Lot ตาม FEFO
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-[13px] font-semibold text-white shadow-xs transition hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            สร้างใบขอเบิกใหม่
          </button>
        </section>

        {/* Table Card */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
          {/* Subheader & Filter */}
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-6 py-4 md:flex-row md:items-center">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-[15px] font-bold text-slate-900">รายการใบขอเบิกสินค้า</h2>
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { key: "ALL", label: "ทั้งหมด" },
                    { key: "PENDING_APPROVAL", label: "รออนุมัติ" },
                    { key: "POSTED", label: "ตัดสต็อกแล้ว" },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => {
                      setStatusFilter(p.key);
                      setPage(1);
                    }}
                    className={`rounded-lg px-2.5 py-1 text-[12px] font-semibold transition ${
                      statusFilter === p.key
                        ? "bg-[#2563EB] text-white"
                        : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative w-full md:w-80">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="ค้นหาเลขที่ใบเบิก, แผนก/ลูกค้า, ผู้ขอเบิก..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-10 pr-4 text-[13px] text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">เลขที่ใบเบิก (ISSUE NO.)</th>
                  <th className="px-3 py-3.5">ประเภทการเบิก</th>
                  <th className="px-3 py-3.5">แผนก / ลูกค้าผู้ขอเบิก</th>
                  <th className="px-3 py-3.5">ผู้ขอเบิก</th>
                  <th className="px-3 py-3.5">คลังจ่ายสินค้า</th>
                  <th className="px-3 py-3.5 text-center">จำนวนรายการ</th>
                  <th className="px-3 py-3.5">วันที่ขอ</th>
                  <th className="px-3 py-3.5 text-center">สถานะ</th>
                  <th className="px-5 py-3.5 text-center">การจัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {paged.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-6 py-12 text-center text-slate-400">
                      ไม่พบรายการใบขอเบิกตามเงื่อนไขที่เลือก
                    </td>
                  </tr>
                ) : (
                  paged.map((doc) => {
                    const badge = ISSUE_STATUS_BADGE[doc.status];
                    return (
                      <tr key={doc.id} className="transition hover:bg-slate-50/70">
                        <td className="px-5 py-4">
                          <div className="font-mono font-bold text-[#2563EB]">{doc.issueNo}</div>
                          <div className="text-[11px] text-slate-400">Ref: {doc.refDoc}</div>
                        </td>
                        <td className="px-3 py-4">
                          <span className="inline-block rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[12px] font-medium text-slate-700">
                            {ISSUE_TYPE_LABELS[doc.issueType]}
                          </span>
                        </td>
                        <td className="px-3 py-4 font-semibold text-slate-800">
                          {doc.departmentOrCustomer}
                        </td>
                        <td className="px-3 py-4 text-slate-600">{doc.requester}</td>
                        <td className="px-3 py-4 text-slate-600">{doc.warehouseName}</td>
                        <td className="px-3 py-4 text-center font-semibold text-slate-800">
                          {doc.itemCount} รายการ
                        </td>
                        <td className="px-3 py-4 text-slate-600">{doc.requestDate}</td>
                        <td className="px-3 py-4 text-center">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${badge.pill}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-center">
                          <button
                            type="button"
                            onClick={() => setDetailDoc(doc)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/60 px-3 py-1.5 text-[12px] font-semibold text-blue-700 transition hover:bg-blue-100/70"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            ดูข้อมูล
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-6 py-4 text-[13px] text-slate-500 sm:flex-row">
            <span>
              แสดง {startIdx} - {endIdx} จาก {filtered.length} รายการ
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPage(n)}
                  className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-[13px] font-semibold ${
                    n === safePage
                      ? "bg-[#2563EB] text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {n}
                </button>
              ))}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Detail & Approve Modal */}
      {detailDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-[16px] font-bold text-slate-900">
                  รายละเอียดใบขอเบิก — {detailDoc.issueNo}
                </h2>
                <p className="text-[12px] text-slate-500">
                  {ISSUE_TYPE_LABELS[detailDoc.issueType]} · อ้างอิง {detailDoc.refDoc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailDoc(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4 px-6 py-5 text-[13px]">
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4">
                <div>
                  <div className="text-[11px] text-slate-400">แผนก / ลูกค้าผู้รับสินค้า</div>
                  <div className="font-semibold text-slate-800">{detailDoc.departmentOrCustomer}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">คลังจ่ายสินค้า</div>
                  <div className="font-semibold text-slate-800">{detailDoc.warehouseName}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">ผู้ขอเบิก</div>
                  <div className="font-semibold text-slate-800">{detailDoc.requester}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">วันที่ขอเบิก</div>
                  <div className="font-semibold text-slate-800">{detailDoc.requestDate}</div>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-left text-[12px]">
                  <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">รายการสินค้า</th>
                      <th className="px-3 py-2.5 text-center">จำนวนเบิก</th>
                      <th className="px-3 py-2.5">Lot / S/N ที่จัดสรร (FEFO)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {detailDoc.lines.map((line, i) => (
                      <tr key={i}>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">{line.itemName}</div>
                          <div className="font-mono text-[11px] text-blue-600">{line.itemCode}</div>
                        </td>
                        <td className="px-3 py-3 text-center font-bold text-slate-900">
                          {line.qty} {line.unit}
                        </td>
                        <td className="px-3 py-3">
                          <div className="font-mono text-[11px] text-slate-700">
                            {line.allocatedLotSn}
                          </div>
                          {line.fefoNote && (
                            <div className="mt-0.5 text-[11px] text-emerald-600">{line.fefoNote}</div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setDetailDoc(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-[13px] font-semibold text-slate-700"
              >
                ปิดหน้าต่าง
              </button>
              {detailDoc.status === "PENDING_APPROVAL" && (
                <button
                  type="button"
                  onClick={() => handleApproveIssue(detailDoc.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  อนุมัติและตัดสต็อก (Post Issue)
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create Issue Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
          <form onSubmit={handleCreateIssue} className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h2 className="text-[16px] font-bold text-slate-900">สร้างใบขอเบิกสินค้าใหม่</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3.5 px-6 py-5 text-[13px]">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                    ประเภทการเบิก
                  </label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as IssueType)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 focus:border-blue-500 focus:outline-none"
                  >
                    {(Object.keys(ISSUE_TYPE_LABELS) as IssueType[]).map((k) => (
                      <option key={k} value={k}>
                        {ISSUE_TYPE_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                    เลขที่เอกสารอ้างอิง (SO / Job)
                  </label>
                  <input
                    required
                    value={newRefDoc}
                    onChange={(e) => setNewRefDoc(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                  แผนก / ลูกค้าปลายทาง
                </label>
                <input
                  required
                  value={newTarget}
                  onChange={(e) => setNewTarget(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                    ผู้ขอเบิก
                  </label>
                  <input
                    required
                    value={newRequester}
                    onChange={(e) => setNewRequester(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                    คลังจ่ายสินค้า
                  </label>
                  <select
                    value={newWhCode}
                    onChange={(e) => setNewWhCode(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 focus:border-blue-500 focus:outline-none"
                  >
                    {INVENTORY_WAREHOUSES.slice(0, 6).map((w) => (
                      <option key={w.code} value={w.code}>
                        {w.code} — {w.shortName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                    รายการสินค้า
                  </label>
                  <select
                    value={newItemCode}
                    onChange={(e) => setNewItemCode(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 focus:border-blue-500 focus:outline-none"
                  >
                    {INITIAL_ITEM_MASTER_DATA.slice(0, 15).map((item) => (
                      <option key={item.itemCode} value={item.itemCode}>
                        {item.itemCode} — {item.itemName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                    จำนวนเบิก
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={newQty}
                    onChange={(e) => setNewQty(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-[13px] font-semibold text-slate-700"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#2563EB] px-4 py-2 text-[13px] font-semibold text-white hover:bg-blue-700"
              >
                ส่งใบขอเบิก (รออนุมัติ)
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
