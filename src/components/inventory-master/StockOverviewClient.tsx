"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  History,
  Layers,
  Plus,
  Search,
  X,
} from "lucide-react";
import { TopBar } from "@/components/TopBar";
import {
  ITEM_MASTER_CATEGORIES,
  ItemMasterCategoryKey,
} from "@/lib/inventoryItemMasterMock";
import {
  computeAvailableQty,
  computeStockStatus,
  INITIAL_STOCK_CARDS,
  INITIAL_STOCK_OVERVIEW_ROWS,
  INVENTORY_WAREHOUSES,
  StockHealthStatus,
  StockOverviewRow,
} from "@/lib/inventoryOperationsMock";

const PAGE_SIZE = 10;

const STATUS_BADGE_MAP: Record<
  StockHealthStatus,
  { label: string; dot: string; pill: string }
> = {
  NORMAL: {
    label: "ปกติ",
    dot: "bg-emerald-500",
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  },
  LOW: {
    label: "สินค้าใกล้หมด (Low)",
    dot: "bg-amber-500",
    pill: "bg-amber-50 text-amber-700 border-amber-200/80",
  },
  OUT: {
    label: "หมดคลัง (Out)",
    dot: "bg-rose-500",
    pill: "bg-rose-50 text-rose-700 border-rose-200/80",
  },
  OVER: {
    label: "เกินเกณฑ์ (Over)",
    dot: "bg-sky-500",
    pill: "bg-sky-50 text-sky-700 border-sky-200/80",
  },
};

export function StockOverviewClient() {
  const [search, setSearch] = useState("");
  const [warehouseFilter, setWarehouseFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | ItemMasterCategoryKey>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | StockHealthStatus>("ALL");
  const [page, setPage] = useState(1);

  const [detailRow, setDetailRow] = useState<StockOverviewRow | null>(null);
  const [historyRow, setHistoryRow] = useState<StockOverviewRow | null>(null);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return INITIAL_STOCK_OVERVIEW_ROWS.filter((row) => {
      if (warehouseFilter !== "ALL" && row.warehouseCode !== warehouseFilter) return false;
      if (categoryFilter !== "ALL" && row.category !== categoryFilter) return false;
      const st = computeStockStatus(row);
      if (statusFilter !== "ALL" && st !== statusFilter) return false;
      if (!q) return true;
      return (
        row.itemCode.toLowerCase().includes(q) ||
        row.itemName.toLowerCase().includes(q) ||
        row.model.toLowerCase().includes(q) ||
        row.warehouseName.toLowerCase().includes(q)
      );
    });
  }, [search, warehouseFilter, categoryFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredRows.slice(start, start + PAGE_SIZE);
  }, [filteredRows, safePage]);

  const startIdx = filteredRows.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(safePage * PAGE_SIZE, filteredRows.length);

  function handleExportCsv() {
    const headers = [
      "รหัสสินค้า",
      "ชื่อสินค้า",
      "รุ่น",
      "หมวดหมู่",
      "คลังสินค้า",
      "On Hand",
      "Reserved",
      "Available",
      "In Transit",
      "Quarantine",
      "Damaged/Expired",
      "หน่วย",
      "มูลค่ารวม(บาท)",
      "สถานะ",
    ];
    const lines = [
      headers.join(","),
      ...filteredRows.map((r) => {
        const avail = computeAvailableQty(r);
        const st = STATUS_BADGE_MAP[computeStockStatus(r)].label;
        const val = r.onHand * r.unitPrice;
        return [
          r.itemCode,
          `"${r.itemName.replace(/"/g, '""')}"`,
          `"${r.model.replace(/"/g, '""')}"`,
          `"${ITEM_MASTER_CATEGORIES[r.category].label}"`,
          `"${r.warehouseCode} - ${r.warehouseName}"`,
          r.onHand,
          r.reserved,
          avail,
          r.inTransit,
          r.quarantine,
          r.damagedExpired,
          r.unit,
          val.toFixed(2),
          `"${st}"`,
        ].join(",");
      }),
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "stock-overview-printer-erp.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen bg-[#F7F9FC]">
      <TopBar title="สต็อกคงคลัง (Stock Overview)" />

      <main className="mx-auto max-w-[1440px] space-y-5 p-6">
        {/* Header Card */}
        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white px-6 py-5 shadow-2xs sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-[20px] font-bold tracking-tight text-slate-900">
                ตรวจสอบสินค้าคงคลังรวม (Stock Overview)
              </h1>
              <p className="mt-0.5 text-[13px] text-slate-500">
                สูตรคำนวณ: พร้อมจ่าย (Available) = คงเหลือ (On Hand) - จอง (Reserved) - กักกัน/ชำรุด/หมดอายุ
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[13px] font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Download className="h-4 w-4 text-slate-500" />
              ส่งออก CSV
            </button>
            <Link
              href="/inventory/master"
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-[13px] font-semibold text-white shadow-xs transition hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              เพิ่มสินค้าใหม่
            </Link>
          </div>
        </section>

        {/* Main Table Card */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
          {/* Filter Bar Row 1 */}
          <div className="flex flex-col gap-3 border-b border-slate-100 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="ค้นหารหัสสินค้า, ชื่อสินค้า, รุ่น หรือคลังสินค้า..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-10 pr-4 text-[13px] text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={warehouseFilter}
                onChange={(e) => {
                  setWarehouseFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-[13px] text-slate-700 focus:border-blue-500 focus:outline-none"
              >
                <option value="ALL">ทุกคลังสินค้า</option>
                {INVENTORY_WAREHOUSES.map((wh) => (
                  <option key={wh.code} value={wh.code}>
                    {wh.code} — {wh.shortName}
                  </option>
                ))}
              </select>

              <select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value as "ALL" | ItemMasterCategoryKey);
                  setPage(1);
                }}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-[13px] text-slate-700 focus:border-blue-500 focus:outline-none"
              >
                <option value="ALL">ทุกหมวดหมู่</option>
                {(Object.keys(ITEM_MASTER_CATEGORIES) as ItemMasterCategoryKey[]).map((key) => (
                  <option key={key} value={key}>
                    {ITEM_MASTER_CATEGORIES[key].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Filter Bar Row 2 — Status Pills */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/40 px-6 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12px] font-medium text-slate-500">สถานะสต็อก:</span>
              {(
                [
                  { key: "ALL", label: "ทั้งหมด" },
                  { key: "NORMAL", label: "ปกติ" },
                  { key: "LOW", label: "ใกล้หมด (Low Stock)" },
                  { key: "OUT", label: "หมดคลัง (Out of Stock)" },
                  { key: "OVER", label: "เกินเกณฑ์ (Over Stock)" },
                ] as const
              ).map((pill) => {
                const active = statusFilter === pill.key;
                return (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => {
                      setStatusFilter(pill.key);
                      setPage(1);
                    }}
                    className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold transition ${
                      active
                        ? "bg-[#2563EB] text-white shadow-2xs"
                        : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>

            <span className="text-[12px] font-medium text-slate-500">
              พบ {filteredRows.length} รายการ
            </span>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1160px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">รหัส / ชื่อสินค้า</th>
                  <th className="px-3 py-3.5">หมวดหมู่</th>
                  <th className="px-3 py-3.5">คลังสินค้า</th>
                  <th className="px-3 py-3.5 text-center">ON HAND</th>
                  <th className="px-3 py-3.5 text-center">จอง (RESERVED)</th>
                  <th className="bg-blue-50/70 px-3 py-3.5 text-center text-blue-700">
                    พร้อมจ่าย (AVAILABLE)
                  </th>
                  <th className="px-3 py-3.5 text-center">IN TRANSIT</th>
                  <th className="px-3 py-3.5 text-center text-purple-700">กักกัน</th>
                  <th className="px-3 py-3.5 text-center text-rose-600">ชำรุด/หมดอายุ</th>
                  <th className="px-3 py-3.5 text-right">มูลค่ารวม</th>
                  <th className="px-3 py-3.5 text-center">สถานะ</th>
                  <th className="px-4 py-3.5 text-center">การจัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {pagedRows.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="px-6 py-12 text-center text-slate-400">
                      ไม่พบรายการสินค้าคงคลังตามเงื่อนไขที่เลือก
                    </td>
                  </tr>
                ) : (
                  pagedRows.map((row) => {
                    const avail = computeAvailableQty(row);
                    const status = computeStockStatus(row);
                    const badge = STATUS_BADGE_MAP[status];
                    const totalVal = row.onHand * row.unitPrice;
                    return (
                      <tr key={row.id} className="transition hover:bg-slate-50/70">
                        <td className="px-5 py-3.5">
                          <div className="font-semibold text-slate-900">{row.itemName}</div>
                          <div className="mt-0.5 text-[12px] text-slate-400">
                            <span className="font-mono font-semibold text-blue-600">
                              {row.itemCode}
                            </span>{" "}
                            · {row.model}
                          </div>
                        </td>
                        <td className="px-3 py-3.5 text-[12px] text-slate-600">
                          {ITEM_MASTER_CATEGORIES[row.category].label}
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="font-semibold text-slate-800">{row.warehouseCode}</div>
                          <div className="text-[11px] text-slate-400">{row.warehouseName}</div>
                        </td>
                        <td className="px-3 py-3.5 text-center">
                          <div className="font-semibold text-slate-900">{row.onHand}</div>
                          <div className="text-[11px] text-slate-400">{row.unit}</div>
                        </td>
                        <td className="px-3 py-3.5 text-center text-slate-600">
                          {row.reserved > 0 ? row.reserved : "-"}
                        </td>
                        <td className="bg-blue-50/40 px-3 py-3.5 text-center">
                          <span className="font-bold text-blue-700">
                            {avail} {row.unit}
                          </span>
                        </td>
                        <td className="px-3 py-3.5 text-center text-slate-600">
                          {row.inTransit > 0 ? row.inTransit : "-"}
                        </td>
                        <td className="px-3 py-3.5 text-center font-medium text-purple-700">
                          {row.quarantine > 0 ? row.quarantine : "-"}
                        </td>
                        <td className="px-3 py-3.5 text-center font-medium text-rose-600">
                          {row.damagedExpired > 0 ? row.damagedExpired : "-"}
                        </td>
                        <td className="px-3 py-3.5 text-right font-semibold text-slate-900">
                          ฿{totalVal.toLocaleString("th-TH", { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-3 py-3.5 text-center">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${badge.pill}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setDetailRow(row)}
                              title="ดูรายละเอียดสต็อก"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setHistoryRow(row)}
                              title="ดูบัตรสต็อกเคลื่อนไหว (Stock Card)"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-blue-600 transition hover:border-blue-200 hover:bg-blue-50"
                            >
                              <History className="h-4 w-4" />
                            </button>
                          </div>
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
              แสดง {startIdx} - {endIdx} จาก {filteredRows.length} รายการ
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
                  className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-[13px] font-semibold transition ${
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

      {/* Detail Modal */}
      {detailRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-[16px] font-bold text-slate-900">
                  รายละเอียดยอดคงคลัง — {detailRow.itemCode}
                </h2>
                <p className="text-[12px] text-slate-500">{detailRow.itemName}</p>
              </div>
              <button
                type="button"
                onClick={() => setDetailRow(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4 px-6 py-5 text-[13px]">
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4">
                <div>
                  <div className="text-[11px] text-slate-400">คลังจัดเก็บ</div>
                  <div className="font-semibold text-slate-800">
                    {detailRow.warehouseCode} · {detailRow.warehouseName}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">อัปเดตล่าสุด</div>
                  <div className="font-semibold text-slate-800">{detailRow.lastUpdated}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">ราคาทุนต่อหน่วย</div>
                  <div className="font-semibold text-slate-800">
                    ฿{detailRow.unitPrice.toLocaleString("th-TH")} / {detailRow.unit}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Min / Reorder / Max</div>
                  <div className="font-semibold text-slate-800">
                    {detailRow.minStock} /{" "}
                    <span className="text-orange-600">{detailRow.reorderPoint}</span> /{" "}
                    {detailRow.maxStock}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl border border-slate-200 p-3">
                  <div className="text-[11px] text-slate-400">ON HAND</div>
                  <div className="mt-1 text-[18px] font-bold text-slate-900">
                    {detailRow.onHand}
                  </div>
                </div>
                <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3">
                  <div className="text-[11px] text-blue-600">AVAILABLE</div>
                  <div className="mt-1 text-[18px] font-bold text-blue-700">
                    {computeAvailableQty(detailRow)}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 p-3">
                  <div className="text-[11px] text-slate-400">RESERVED / Q</div>
                  <div className="mt-1 text-[18px] font-bold text-slate-700">
                    {detailRow.reserved} / {detailRow.quarantine}
                  </div>
                </div>
              </div>
            </div>
            <div className="flex justify-end border-t border-slate-100 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setDetailRow(null)}
                className="rounded-xl bg-slate-900 px-4 py-2 text-[13px] font-semibold text-white hover:bg-slate-800"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stock Card History Modal */}
      {historyRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-[16px] font-bold text-slate-900">
                  ประวัติความเคลื่อนไหว (Stock Card) — {historyRow.itemCode}
                </h2>
                <p className="text-[12px] text-slate-500">{historyRow.itemName}</p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryRow(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="max-h-[420px] overflow-y-auto px-6 py-4">
              <table className="w-full text-left text-[12px]">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-400">
                    <th className="py-2">วันที่</th>
                    <th className="py-2">เอกสาร</th>
                    <th className="py-2">Lot / S/N</th>
                    <th className="py-2 text-right">รับเข้า</th>
                    <th className="py-2 text-right">จ่ายออก</th>
                    <th className="py-2 text-right">คงเหลือ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {INITIAL_STOCK_CARDS.filter((c) => c.itemCode === historyRow.itemCode).length ===
                  0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        ยังไม่มีรายการเคลื่อนไหวล่าสุดในรอบเดือนนี้
                      </td>
                    </tr>
                  ) : (
                    INITIAL_STOCK_CARDS.filter((c) => c.itemCode === historyRow.itemCode).map(
                      (c) => (
                        <tr key={c.id}>
                          <td className="py-2.5 text-slate-600">{c.date}</td>
                          <td className="py-2.5 font-mono font-semibold text-blue-600">
                            {c.docNo}
                          </td>
                          <td className="py-2.5 text-slate-500">{c.lotOrSn}</td>
                          <td className="py-2.5 text-right font-semibold text-emerald-600">
                            {c.qtyIn > 0 ? `+${c.qtyIn}` : "-"}
                          </td>
                          <td className="py-2.5 text-right font-semibold text-rose-600">
                            {c.qtyOut > 0 ? `-${c.qtyOut}` : "-"}
                          </td>
                          <td className="py-2.5 text-right font-bold text-slate-900">
                            {c.balanceAfter}
                          </td>
                        </tr>
                      )
                    )
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end border-t border-slate-100 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setHistoryRow(null)}
                className="rounded-xl bg-slate-900 px-4 py-2 text-[13px] font-semibold text-white hover:bg-slate-800"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
