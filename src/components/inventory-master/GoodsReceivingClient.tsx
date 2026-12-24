"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  FileText,
  Plus,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { INITIAL_ITEM_MASTER_DATA } from "@/lib/inventoryItemMasterMock";
import {
  GrDocStatus,
  GrDocument,
  INITIAL_GR_DOCS,
  INVENTORY_WAREHOUSES,
} from "@/lib/inventoryOperationsMock";

const PAGE_SIZE = 8;

const GR_STATUS_BADGE: Record<GrDocStatus, { label: string; dot: string; pill: string }> = {
  PENDING: {
    label: "รอตรวจรับ (Pending)",
    dot: "bg-amber-500",
    pill: "bg-amber-50 text-amber-700 border-amber-200/80",
  },
  DRAFT: {
    label: "ฉบับร่าง (Draft)",
    dot: "bg-slate-400",
    pill: "bg-slate-100 text-slate-600 border-slate-200",
  },
  POSTED: {
    label: "บันทึกเข้าสต็อกแล้ว",
    dot: "bg-emerald-500",
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  },
};

export function GoodsReceivingClient() {
  const [docs, setDocs] = useState<GrDocument[]>(INITIAL_GR_DOCS);
  const [tab, setTab] = useState<"ALL" | GrDocStatus>("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [selectedDoc, setSelectedDoc] = useState<GrDocument | null>(null);
  const [receiveMode, setReceiveMode] = useState(false);
  const [lotSnInput, setLotSnInput] = useState("");
  const [putAwayInput, setPutAwayInput] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [newPoRef, setNewPoRef] = useState("PO-202612-0021");
  const [newSupplier, setNewSupplier] = useState("บริษัท เอชพี อิงค์ (ประเทศไทย) จำกัด");
  const [newWhCode, setNewWhCode] = useState("WH-NEW");
  const [newItemCode, setNewItemCode] = useState("PRN-001");
  const [newQty, setNewQty] = useState(10);
  const [newLotSn, setNewLotSn] = useState("SN: HPM404-261250..261259");

  const counts = useMemo(
    () => ({
      ALL: docs.length,
      PENDING: docs.filter((d) => d.status === "PENDING").length,
      DRAFT: docs.filter((d) => d.status === "DRAFT").length,
      POSTED: docs.filter((d) => d.status === "POSTED").length,
    }),
    [docs]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return docs.filter((d) => {
      if (tab !== "ALL" && d.status !== tab) return false;
      if (!q) return true;
      return (
        d.grNo.toLowerCase().includes(q) ||
        d.poRef.toLowerCase().includes(q) ||
        d.supplier.toLowerCase().includes(q) ||
        d.warehouseName.toLowerCase().includes(q)
      );
    });
  }, [docs, tab, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const startIdx = filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(safePage * PAGE_SIZE, filtered.length);

  function openReceiveModal(doc: GrDocument, editable: boolean) {
    setSelectedDoc(doc);
    setReceiveMode(editable);
    setLotSnInput(doc.lines[0]?.lotOrSn ?? "");
    setPutAwayInput(doc.lines[0]?.putAwayLocation ?? "Zone A / Shelf 1");
  }

  function handleConfirmPost() {
    if (!selectedDoc) return;
    setDocs((prev) =>
      prev.map((d) =>
        d.id === selectedDoc.id
          ? {
              ...d,
              status: "POSTED",
              lines: d.lines.map((l, idx) =>
                idx === 0
                  ? { ...l, lotOrSn: lotSnInput || l.lotOrSn, putAwayLocation: putAwayInput || l.putAwayLocation }
                  : l
              ),
            }
          : d
      )
    );
    setSelectedDoc(null);
  }

  function handleCreateGr(e: React.FormEvent) {
    e.preventDefault();
    const wh = INVENTORY_WAREHOUSES.find((w) => w.code === newWhCode) ?? INVENTORY_WAREHOUSES[0];
    const item =
      INITIAL_ITEM_MASTER_DATA.find((i) => i.itemCode === newItemCode) ??
      INITIAL_ITEM_MASTER_DATA[0];
    const nextNo = String(docs.length + 1).padStart(4, "0");
    const created: GrDocument = {
      id: `GR-${Date.now()}`,
      grNo: `GR-202612-${nextNo}`,
      poRef: newPoRef.trim() || "PO-202612-0021",
      supplier: newSupplier.trim() || "Supplier",
      warehouseCode: wh.code,
      warehouseName: `${wh.shortName} (${wh.code})`,
      acceptedTotal: Math.max(1, Number(newQty) || 1),
      quarantineTotal: 0,
      receivedDate: "15/12/2569",
      recordedBy: "Somchai W.",
      status: "DRAFT",
      note: "สร้างใบตรวจรับสินค้าใหม่ รอตรวจนับและยืนยันเข้าสต็อก",
      lines: [
        {
          itemCode: item.itemCode,
          itemName: item.itemName,
          orderedQty: Math.max(1, Number(newQty) || 1),
          acceptedQty: Math.max(1, Number(newQty) || 1),
          quarantineQty: 0,
          unit: item.unit,
          lotOrSn: newLotSn.trim() || "LOT-2612-NEW",
          expiryDate: item.trackingType === "LOT_EXPIRY" ? "31/12/2570" : null,
          putAwayLocation: wh.zones[0] ?? "Zone A / Shelf 1",
        },
      ],
    };
    setDocs((prev) => [created, ...prev]);
    setCreateOpen(false);
    setTab("ALL");
    setPage(1);
  }

  return (
    <div className="min-h-screen bg-[#F7F9FC]">
      <TopBar title="รับสินค้าเข้าคลัง (Goods Receiving - GR)" />

      <main className="mx-auto max-w-[1440px] space-y-5 p-6">
        {/* Header Card */}
        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white px-6 py-5 shadow-2xs sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Download className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-[20px] font-bold tracking-tight text-slate-900">
                ระบบรับสินค้าเข้าคลัง (Goods Receiving - GR)
              </h1>
              <p className="mt-0.5 text-[13px] text-slate-500">
                ดึงข้อมูลจาก PO ที่อนุมัติ → ตรวจรับจริง → บันทึก Lot/S/N/วันหมดอายุ → รับเข้าพร้อมใช้เฉพาะยอดที่ผ่านการตรวจรับ (Accepted)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-[13px] font-semibold text-white shadow-xs transition hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            สร้างใบรับสินค้าใหม่
          </button>
        </section>

        {/* Table Card */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
          {/* Status Tabs */}
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-6 pt-3">
            {(
              [
                { key: "ALL", label: "ทั้งหมด (All)", icon: null, count: counts.ALL },
                { key: "PENDING", label: "รอรับ / รอตรวจรับ", icon: Clock, count: counts.PENDING },
                { key: "DRAFT", label: "ฉบับร่าง (Draft)", icon: FileText, count: counts.DRAFT },
                { key: "POSTED", label: "บันทึกสำเร็จ (Posted)", icon: CheckCircle2, count: counts.POSTED },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = tab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => {
                    setTab(t.key);
                    setPage(1);
                  }}
                  className={`inline-flex items-center gap-2 border-b-2 px-3 py-3 text-[13px] font-semibold transition ${
                    active
                      ? "border-[#2563EB] text-[#2563EB]"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {Icon && <Icon className="h-3.5 w-3.5" />}
                  {t.label}
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      active ? "bg-blue-50 text-blue-700" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {t.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Subheader + Search */}
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <h2 className="text-[15px] font-bold text-slate-900">รายการใบตรวจรับสินค้าทั้งหมด</h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[12px] font-semibold text-slate-600">
                {filtered.length} รายการ
              </span>
            </div>

            <div className="relative w-full sm:w-80">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="ค้นหาเลขที่ใบรับ, เลขที่ PO, ผู้จัดจำหน่าย..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-10 pr-4 text-[13px] text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">เลขที่ใบรับ (GR NO.)</th>
                  <th className="px-3 py-3.5">อ้างอิง PO</th>
                  <th className="px-3 py-3.5">ผู้จัดจำหน่าย (SUPPLIER)</th>
                  <th className="px-3 py-3.5">คลังรับสินค้า</th>
                  <th className="px-3 py-3.5 text-right">ยอดรับผ่าน (ACCEPTED)</th>
                  <th className="px-3 py-3.5 text-right">กักกัน (QUARANTINE)</th>
                  <th className="px-3 py-3.5">วันที่รับ</th>
                  <th className="px-3 py-3.5">ผู้บันทึก</th>
                  <th className="px-3 py-3.5 text-center">สถานะ</th>
                  <th className="px-5 py-3.5 text-center">การจัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {paged.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-6 py-12 text-center text-slate-400">
                      ไม่พบรายการใบรับสินค้าตามเงื่อนไขที่เลือก
                    </td>
                  </tr>
                ) : (
                  paged.map((doc) => {
                    const badge = GR_STATUS_BADGE[doc.status];
                    return (
                      <tr key={doc.id} className="transition hover:bg-slate-50/70">
                        <td className="px-5 py-4 font-mono font-bold text-[#2563EB]">
                          {doc.grNo}
                        </td>
                        <td className="px-3 py-4">
                          <span className="inline-block rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[12px] font-semibold text-slate-700">
                            {doc.poRef}
                          </span>
                        </td>
                        <td className="px-3 py-4 font-medium text-slate-800">{doc.supplier}</td>
                        <td className="px-3 py-4 text-slate-600">{doc.warehouseName}</td>
                        <td className="px-3 py-4 text-right font-bold text-emerald-600">
                          {doc.acceptedTotal.toLocaleString("th-TH")}
                        </td>
                        <td className="px-3 py-4 text-right font-bold text-purple-600">
                          {doc.quarantineTotal > 0 ? doc.quarantineTotal : "-"}
                        </td>
                        <td className="px-3 py-4 text-slate-600">{doc.receivedDate}</td>
                        <td className="px-3 py-4 text-slate-600">{doc.recordedBy}</td>
                        <td className="px-3 py-4 text-center">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${badge.pill}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-center">
                          {doc.status === "POSTED" ? (
                            <button
                              type="button"
                              onClick={() => openReceiveModal(doc, false)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/60 px-3 py-1.5 text-[12px] font-semibold text-blue-700 transition hover:bg-blue-100/70"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              ดูข้อมูล
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openReceiveModal(doc, true)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-[12px] font-semibold text-white shadow-2xs transition hover:bg-emerald-700"
                            >
                              <ShieldCheck className="h-3.5 w-3.5" />
                              ตรวจรับ / บันทึก Lot·SN
                            </button>
                          )}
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

      {/* Receive / Detail Modal */}
      {selectedDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-[16px] font-bold text-slate-900">
                  {receiveMode ? "ตรวจรับสินค้า & บันทึก Lot / S/N" : "รายละเอียดใบรับสินค้า"} —{" "}
                  {selectedDoc.grNo}
                </h2>
                <p className="text-[12px] text-slate-500">
                  อ้างอิง {selectedDoc.poRef} · {selectedDoc.supplier}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDoc(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 px-6 py-5 text-[13px]">
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4">
                <div>
                  <div className="text-[11px] text-slate-400">คลังรับสินค้า</div>
                  <div className="font-semibold text-slate-800">{selectedDoc.warehouseName}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">วันที่รับ / ผู้บันทึก</div>
                  <div className="font-semibold text-slate-800">
                    {selectedDoc.receivedDate} · {selectedDoc.recordedBy}
                  </div>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-left text-[12px]">
                  <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">สินค้า</th>
                      <th className="px-3 py-2.5 text-center">สั่งซื้อ</th>
                      <th className="px-3 py-2.5 text-center text-emerald-700">ผ่าน QC</th>
                      <th className="px-3 py-2.5 text-center text-purple-700">กักกัน</th>
                      <th className="px-3 py-2.5">Lot / S/N</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedDoc.lines.map((line, i) => (
                      <tr key={i}>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">{line.itemName}</div>
                          <div className="font-mono text-[11px] text-blue-600">{line.itemCode}</div>
                        </td>
                        <td className="px-3 py-3 text-center">{line.orderedQty}</td>
                        <td className="px-3 py-3 text-center font-bold text-emerald-600">
                          {line.acceptedQty} {line.unit}
                        </td>
                        <td className="px-3 py-3 text-center font-bold text-purple-600">
                          {line.quarantineQty}
                        </td>
                        <td className="px-3 py-3 font-mono text-[11px] text-slate-600">
                          {line.lotOrSn}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {receiveMode && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                      บันทึกเลข Lot / Bulk Serial Number
                    </label>
                    <input
                      type="text"
                      value={lotSnInput}
                      onChange={(e) => setLotSnInput(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-[13px] focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                      ตำแหน่งจัดเก็บ (Put-away Zone / Shelf)
                    </label>
                    <input
                      type="text"
                      value={putAwayInput}
                      onChange={(e) => setPutAwayInput(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-[13px] focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <p className="rounded-xl bg-slate-50 px-4 py-2.5 text-[12px] text-slate-600">
                หมายเหตุ: {selectedDoc.note}
              </p>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setSelectedDoc(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-[13px] font-semibold text-slate-700 hover:bg-slate-50"
              >
                ปิด
              </button>
              {receiveMode && (
                <button
                  type="button"
                  onClick={handleConfirmPost}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  ยืนยันบันทึกเข้าสต็อก (Post GR)
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create GR Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
          <form onSubmit={handleCreateGr} className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h2 className="text-[16px] font-bold text-slate-900">สร้างใบรับสินค้าใหม่ (New GR)</h2>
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
                    อ้างอิงเลขที่ PO
                  </label>
                  <input
                    required
                    value={newPoRef}
                    onChange={(e) => setNewPoRef(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                    คลังรับสินค้า
                  </label>
                  <select
                    value={newWhCode}
                    onChange={(e) => setNewWhCode(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 focus:border-emerald-500 focus:outline-none"
                  >
                    {INVENTORY_WAREHOUSES.slice(0, 4).map((w) => (
                      <option key={w.code} value={w.code}>
                        {w.code} — {w.shortName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                  ผู้จัดจำหน่าย (Supplier)
                </label>
                <input
                  required
                  value={newSupplier}
                  onChange={(e) => setNewSupplier(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                    รายการสินค้า
                  </label>
                  <select
                    value={newItemCode}
                    onChange={(e) => setNewItemCode(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 focus:border-emerald-500 focus:outline-none"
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
                    จำนวนที่รับ
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={newQty}
                    onChange={(e) => setNewQty(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                  Lot / Serial Number เบื้องต้น
                </label>
                <input
                  value={newLotSn}
                  onChange={(e) => setNewLotSn(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 focus:border-emerald-500 focus:outline-none"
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
                className="rounded-xl bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white hover:bg-emerald-700"
              >
                บันทึกฉบับร่าง (Draft GR)
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
