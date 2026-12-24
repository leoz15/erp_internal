"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeftRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Plus,
  Search,
  X,
} from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { INITIAL_ITEM_MASTER_DATA } from "@/lib/inventoryItemMasterMock";
import {
  INITIAL_TRANSFER_DOCS,
  INVENTORY_WAREHOUSES,
  TransferDocStatus,
  TransferDocument,
} from "@/lib/inventoryOperationsMock";

const PAGE_SIZE = 8;

const TRF_STATUS_BADGE: Record<TransferDocStatus, { label: string; dot: string; pill: string }> = {
  PENDING_ACCOUNTING: {
    label: "รออนุมัติบัญชี (Fixed Asset)",
    dot: "bg-amber-500",
    pill: "bg-amber-50 text-amber-700 border-amber-200/80",
  },
  IN_TRANSIT: {
    label: "กำลังขนส่ง (In Transit)",
    dot: "bg-indigo-500",
    pill: "bg-indigo-50 text-indigo-700 border-indigo-200/80",
  },
  COMPLETED: {
    label: "รับโอนครบแล้ว",
    dot: "bg-emerald-500",
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  },
};

export function StockTransferClient() {
  const [docs, setDocs] = useState<TransferDocument[]>(INITIAL_TRANSFER_DOCS);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | TransferDocStatus>("ALL");
  const [page, setPage] = useState(1);

  const [detailDoc, setDetailDoc] = useState<TransferDocument | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [newSource, setNewSource] = useState("WH-NEW");
  const [newDest, setNewDest] = useState("WH-RENTAL");
  const [newItemCode, setNewItemCode] = useState("PRN-001");
  const [newQty, setNewQty] = useState(1);
  const [newSnLot, setNewSnLot] = useState("SN: HPM404-261215");
  const [newNote, setNewNote] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return docs.filter((d) => {
      if (statusFilter !== "ALL" && d.status !== statusFilter) return false;
      if (!q) return true;
      return (
        d.trfNo.toLowerCase().includes(q) ||
        d.sourceWarehouse.toLowerCase().includes(q) ||
        d.destWarehouse.toLowerCase().includes(q) ||
        d.sender.toLowerCase().includes(q)
      );
    });
  }, [docs, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const startIdx = filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(safePage * PAGE_SIZE, filtered.length);

  function handleConfirmStatus(doc: TransferDocument) {
    const isFixedAssetApproval = doc.status === "PENDING_ACCOUNTING";
    const nextStatus: TransferDocStatus = "COMPLETED";
    const updated: TransferDocument = {
      ...doc,
      status: nextStatus,
      receiver: isFixedAssetApproval ? "วิไลลักษณ์ บัญชีทรัพย์สิน" : "รับปลายทางเรียบร้อย",
      accountingRef: isFixedAssetApproval ? `FA-JV-6912-0${docs.length + 12}` : doc.accountingRef,
    };
    setDocs((prev) => prev.map((d) => (d.id === doc.id ? updated : d)));
    setDetailDoc(updated);
  }

  function handleCreateTransfer(e: React.FormEvent) {
    e.preventDefault();
    const src = INVENTORY_WAREHOUSES.find((w) => w.code === newSource) ?? INVENTORY_WAREHOUSES[0];
    const dst = INVENTORY_WAREHOUSES.find((w) => w.code === newDest) ?? INVENTORY_WAREHOUSES[3];
    const item =
      INITIAL_ITEM_MASTER_DATA.find((i) => i.itemCode === newItemCode) ??
      INITIAL_ITEM_MASTER_DATA[0];
    const isFixedAsset = dst.code === "WH-RENTAL" && src.code === "WH-NEW";
    const isVan = dst.type === "VAN";
    const nextNo = String(docs.length + 1).padStart(4, "0");

    const created: TransferDocument = {
      id: `TRF-${Date.now()}`,
      trfNo: `TRF-202612-${nextNo}`,
      transferKind: isFixedAsset ? "FIXED_ASSET" : isVan ? "VAN_STOCK" : "WAREHOUSE",
      sourceWarehouse: `${src.shortName} (${src.code})`,
      destWarehouse: `${dst.shortName} (${dst.code})`,
      itemCount: 1,
      transferDate: "15/12/2569",
      sender: "Somchai W.",
      receiver: isFixedAsset ? "ฝ่ายบัญชีทรัพย์สิน (รออนุมัติ)" : "-",
      status: isFixedAsset ? "PENDING_ACCOUNTING" : "IN_TRANSIT",
      accountingRef: null,
      note: newNote.trim() || "สร้างรายการโอนย้ายสินค้าระหว่างคลัง",
      lines: [
        {
          itemCode: item.itemCode,
          itemName: item.itemName,
          qty: Math.max(1, Number(newQty) || 1),
          unit: item.unit,
          serialOrLot: newSnLot.trim() || "AUTO-LOT",
        },
      ],
    };
    setDocs((prev) => [created, ...prev]);
    setCreateOpen(false);
    setNewNote("");
    setPage(1);
  }

  return (
    <div className="min-h-screen bg-[#F7F9FC]">
      <TopBar title="โอนย้ายสินค้าระหว่างคลัง (Stock Transfer)" />

      <main className="mx-auto max-w-[1440px] space-y-5 p-6">
        {/* Header Card */}
        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white px-6 py-5 shadow-2xs sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <ArrowLeftRight className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-[20px] font-bold tracking-tight text-slate-900">
                ระบบโอนย้ายสินค้าระหว่างคลัง (Stock Transfer)
              </h1>
              <p className="mt-0.5 text-[13px] text-slate-500">
                ติดตามสถานะ: Source Stock → In Transit (ระหว่างขนส่ง) → Destination Stock พร้อมรองรับการโอนเป็น Fixed Asset (คลังเครื่องเช่า) และคลังรถช่าง (Van Stock)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#4F46E5] px-4 py-2.5 text-[13px] font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            สร้างใบโอนย้าย (New Transfer)
          </button>
        </section>

        {/* Table Card */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
          {/* Filter Bar */}
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-6 py-4 md:flex-row md:items-center">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { key: "ALL", label: "ทั้งหมด" },
                  { key: "PENDING_ACCOUNTING", label: "รออนุมัติบัญชี (Fixed Asset)" },
                  { key: "IN_TRANSIT", label: "กำลังขนส่ง (In Transit)" },
                  { key: "COMPLETED", label: "รับโอนครบแล้ว" },
                ] as const
              ).map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => {
                    setStatusFilter(p.key);
                    setPage(1);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold transition ${
                    statusFilter === p.key
                      ? "bg-[#4F46E5] text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {p.label}
                </button>
              ))}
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
                placeholder="ค้นหาเลขที่ใบโอน, คลังต้นทาง, คลังปลายทาง..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-10 pr-4 text-[13px] text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">เลขที่ใบโอน (TRF NO.)</th>
                  <th className="px-3 py-3.5">คลังต้นทาง (SOURCE)</th>
                  <th className="px-3 py-3.5">คลังปลายทาง (DEST)</th>
                  <th className="px-3 py-3.5 text-center">จำนวนรายการ</th>
                  <th className="px-3 py-3.5">วันที่โอน</th>
                  <th className="px-3 py-3.5">ผู้จัดส่ง</th>
                  <th className="px-3 py-3.5">ผู้รับปลายทาง</th>
                  <th className="px-3 py-3.5 text-center">สถานะ</th>
                  <th className="px-5 py-3.5 text-center">การจัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {paged.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-6 py-12 text-center text-slate-400">
                      ไม่พบรายการโอนย้ายสินค้าตามเงื่อนไขที่เลือก
                    </td>
                  </tr>
                ) : (
                  paged.map((doc) => {
                    const badge = TRF_STATUS_BADGE[doc.status];
                    return (
                      <tr key={doc.id} className="transition hover:bg-slate-50/70">
                        <td className="px-5 py-4">
                          <span className="inline-block rounded-lg bg-indigo-50 px-2.5 py-1 font-mono text-[12px] font-bold text-indigo-700">
                            {doc.trfNo}
                          </span>
                        </td>
                        <td className="px-3 py-4 font-semibold text-slate-800">
                          {doc.sourceWarehouse}
                        </td>
                        <td className="px-3 py-4 font-semibold text-indigo-600">
                          {doc.destWarehouse}
                        </td>
                        <td className="px-3 py-4 text-center font-semibold text-slate-800">
                          {doc.itemCount} รายการ
                        </td>
                        <td className="px-3 py-4 text-slate-600">{doc.transferDate}</td>
                        <td className="px-3 py-4 text-slate-600">{doc.sender}</td>
                        <td className="px-3 py-4 text-slate-600">{doc.receiver}</td>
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
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-[12px] font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            ดูรายละเอียด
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
                      ? "bg-[#4F46E5] text-white"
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

      {/* Detail & Confirm Modal */}
      {detailDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-[16px] font-bold text-slate-900">
                  รายละเอียดใบโอนย้าย — {detailDoc.trfNo}
                </h2>
                <p className="text-[12px] text-slate-500">
                  {detailDoc.sourceWarehouse} → {detailDoc.destWarehouse}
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
                  <div className="text-[11px] text-slate-400">ผู้จัดส่ง / วันที่โอน</div>
                  <div className="font-semibold text-slate-800">
                    {detailDoc.sender} · {detailDoc.transferDate}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">เลขที่อ้างอิงบัญชี (Fixed Asset)</div>
                  <div className="font-mono font-semibold text-indigo-700">
                    {detailDoc.accountingRef ?? "-"}
                  </div>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-left text-[12px]">
                  <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">สินค้า</th>
                      <th className="px-3 py-2.5 text-center">จำนวน</th>
                      <th className="px-3 py-2.5">Serial / Lot</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {detailDoc.lines.map((line, i) => (
                      <tr key={i}>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">{line.itemName}</div>
                          <div className="font-mono text-[11px] text-indigo-600">
                            {line.itemCode}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-center font-bold text-slate-900">
                          {line.qty} {line.unit}
                        </td>
                        <td className="px-3 py-3 font-mono text-[11px] text-slate-600">
                          {line.serialOrLot}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="rounded-xl bg-slate-50 px-4 py-2.5 text-[12px] text-slate-600">
                หมายเหตุ: {detailDoc.note}
              </p>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setDetailDoc(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-[13px] font-semibold text-slate-700"
              >
                ปิดหน้าต่าง
              </button>
              {detailDoc.status !== "COMPLETED" && (
                <button
                  type="button"
                  onClick={() => handleConfirmStatus(detailDoc)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {detailDoc.status === "PENDING_ACCOUNTING"
                    ? "อนุมัติโอนเป็น Fixed Asset"
                    : "ยืนยันรับโอนปลายทาง"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create Transfer Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
          <form
            onSubmit={handleCreateTransfer}
            className="w-full max-w-lg rounded-2xl bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h2 className="text-[16px] font-bold text-slate-900">
                สร้างใบโอนย้ายสินค้าระหว่างคลัง
              </h2>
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
                    คลังต้นทาง (Source)
                  </label>
                  <select
                    value={newSource}
                    onChange={(e) => setNewSource(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 focus:border-indigo-500 focus:outline-none"
                  >
                    {INVENTORY_WAREHOUSES.slice(0, 6).map((w) => (
                      <option key={w.code} value={w.code}>
                        {w.code} — {w.shortName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                    คลังปลายทาง (Destination)
                  </label>
                  <select
                    value={newDest}
                    onChange={(e) => setNewDest(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 focus:border-indigo-500 focus:outline-none"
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
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 focus:border-indigo-500 focus:outline-none"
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
                    จำนวน
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={newQty}
                    onChange={(e) => setNewQty(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                  Serial Number / Lot Number
                </label>
                <input
                  value={newSnLot}
                  onChange={(e) => setNewSnLot(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                  หมายเหตุการโอนย้าย
                </label>
                <input
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="เช่น โอนเข้าคลังเช่าสำหรับสัญญา รพ.ระยอง"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 focus:border-indigo-500 focus:outline-none"
                />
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
                className="rounded-xl bg-[#4F46E5] px-4 py-2 text-[13px] font-semibold text-white hover:bg-indigo-700"
              >
                บันทึกใบโอนย้าย
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
