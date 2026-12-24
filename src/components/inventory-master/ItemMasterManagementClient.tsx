"use client";

import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import {
  Box,
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import {
  INITIAL_ITEM_MASTER_DATA,
  ITEM_MASTER_CATEGORIES,
  type InventoryMasterItem,
  type ItemMasterCategoryKey,
} from "@/lib/inventoryItemMasterMock";
import { TrackingTags } from "./TrackingTags";
import { ItemMasterViewModal } from "./ItemMasterViewModal";
import { ItemMasterFormModal } from "./ItemMasterFormModal";

const STORAGE_KEY = "erp_printer_item_master_v1";
const PAGE_SIZE = 10;

export function ItemMasterManagementClient() {
  const [items, setItems] = useState<InventoryMasterItem[]>(INITIAL_ITEM_MASTER_DATA);
  const [hydrated, setHydrated] = useState(false);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | ItemMasterCategoryKey>("ALL");
  const [page, setPage] = useState(1);

  const [viewingItem, setViewingItem] = useState<InventoryMasterItem | null>(null);
  const [editingItem, setEditingItem] = useState<InventoryMasterItem | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as InventoryMasterItem[];
        if (Array.isArray(parsed) && parsed.length >= 30) {
          setItems(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items, hydrated]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (categoryFilter !== "ALL" && it.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        it.itemCode.toLowerCase().includes(q) ||
        it.itemName.toLowerCase().includes(q) ||
        it.model.toLowerCase().includes(q) ||
        it.brand.toLowerCase().includes(q) ||
        it.subCategory.toLowerCase().includes(q)
      );
    });
  }, [items, search, categoryFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pagedItems = filteredItems.slice(startIdx, startIdx + PAGE_SIZE);

  const hasActiveFilter = search.trim() !== "" || categoryFilter !== "ALL";

  const resetFilters = () => {
    setSearch("");
    setCategoryFilter("ALL");
    setPage(1);
  };

  const handleSaveNew = (newItem: InventoryMasterItem) => {
    setItems((prev) => [newItem, ...prev]);
    setShowAddModal(false);
    setPage(1);
    notify(`เพิ่มสินค้าใหม่ "${newItem.itemCode} — ${newItem.itemName}" เรียบร้อยแล้ว`);
  };

  const handleSaveEdit = (updated: InventoryMasterItem, originalCode?: string) => {
    setItems((prev) =>
      prev.map((it) => (it.itemCode === (originalCode ?? updated.itemCode) ? updated : it)),
    );
    setEditingItem(null);
    notify(`บันทึกการแก้ไขสินค้า "${updated.itemCode}" เรียบร้อยแล้ว`);
  };

  return (
    <div className="space-y-5">
      {toast && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-semibold text-emerald-800">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="text-emerald-700 hover:text-emerald-950">
            <X size={15} />
          </button>
        </div>
      )}

      {/* Page Header Card (ตามภาพ Reference ที่ 2) */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white px-6 py-5 shadow-2xs">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
            <Box size={19} strokeWidth={2} />
          </div>
          <div>
            <h1 className="text-[20px] font-bold tracking-tight text-slate-900">
              ทะเบียนข้อมูลสินค้า (Item Master Management)
            </h1>
            <p className="mt-0.5 text-[13px] text-slate-500">
              จัดการข้อมูลรายการสินค้าและวัสดุทั่วไป • กำหนดจุดสั่งซื้อ (Min/Max/Reorder) • ควบคุม Unit Conversion และ Lot/Expiry
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-[13px] font-semibold text-white shadow-xs transition hover:bg-blue-700"
        >
          <Plus size={16} strokeWidth={2.2} /> เพิ่มสินค้าใหม่
        </button>
      </div>

      {/* Main Product Master Table Card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        {/* Card Header: Title + Search & Category Filter */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <h2 className="text-[16px] font-bold text-slate-900">รายการสินค้า</h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[12px] font-semibold text-slate-600">
              {filteredItems.length} รายการ
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-72 sm:w-80">
              <Search
                size={15}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="ค้นหารหัสสินค้า / รายการสินค้า / รุ่น / ยี่ห้อ..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pr-8 pl-9 text-[13px] text-slate-800 transition focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setPage(1);
                  }}
                  title="ล้างคำค้นหา"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value as "ALL" | ItemMasterCategoryKey);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-[13px] font-medium text-slate-700 transition focus:border-[#2563EB] focus:bg-white focus:outline-none"
            >
              <option value="ALL">ทุกกลุ่มสินค้า (All Categories)</option>
              {(Object.keys(ITEM_MASTER_CATEGORIES) as ItemMasterCategoryKey[]).map((key) => (
                <option key={key} value={key}>
                  {ITEM_MASTER_CATEGORIES[key].label}
                </option>
              ))}
            </select>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[12px] font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
              >
                <RotateCcw size={13} /> ล้างตัวกรอง
              </button>
            )}
          </div>
        </div>

        {/* Product Master Data Grid */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1180px] text-left">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[12px] font-semibold tracking-wide text-slate-500 uppercase">
                <th className="px-6 py-3.5">รหัสสินค้า</th>
                <th className="px-4 py-3.5">ชื่อสินค้า / รุ่น</th>
                <th className="px-4 py-3.5">หมวดหมู่</th>
                <th className="px-4 py-3.5 text-right">ราคา</th>
                <th className="px-4 py-3.5 text-right">MIN - MAX</th>
                <th className="px-4 py-3.5 text-center">REORDER POINT</th>
                <th className="px-4 py-3.5 text-center">LOT / EXPIRY</th>
                <th className="px-4 py-3.5 text-center">แปลงหน่วยนับ</th>
                <th className="px-6 py-3.5 text-right">การจัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {pagedItems.map((item) => {
                const catMeta = ITEM_MASTER_CATEGORIES[item.category];
                return (
                  <tr key={item.itemCode} className="transition hover:bg-slate-50/70">
                    {/* 1. Item Code (Royal Blue + Eye quick preview) */}
                    <td className="whitespace-nowrap px-6 py-4">
                      <button
                        type="button"
                        onClick={() => setViewingItem(item)}
                        className="group inline-flex items-center gap-1.5 font-mono text-[13px] font-bold text-[#2563EB] hover:text-blue-800"
                      >
                        <span>{item.itemCode}</span>
                        <Eye size={13} className="text-blue-400 transition group-hover:text-blue-700" />
                      </button>
                    </td>

                    {/* 2. Item Name / Model */}
                    <td className="max-w-[300px] px-4 py-4">
                      <div className="font-bold text-slate-900">{item.itemName}</div>
                      <div className="mt-0.5 truncate text-[12px] text-slate-500" title={item.description}>
                        {item.brand} • {item.model} — {item.description}
                      </div>
                    </td>

                    {/* 3. Category */}
                    <td className="whitespace-nowrap px-4 py-4">
                      <div className="font-medium text-slate-700">{catMeta.label}</div>
                      <div className="text-[11px] text-slate-400">{item.subCategory}</div>
                    </td>

                    {/* 4. Unit Price */}
                    <td className="whitespace-nowrap px-4 py-4 text-right">
                      <div className="font-bold text-slate-900 tabular-nums">
                        ฿{item.unitPrice.toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} /
                      </div>
                      <div className="text-[12px] text-slate-500">{item.unit}</div>
                    </td>

                    {/* 5. MIN - MAX */}
                    <td className="whitespace-nowrap px-4 py-4 text-right">
                      <div className="font-medium text-slate-700 tabular-nums">
                        {item.minStock.toLocaleString()} - {item.maxStock.toLocaleString()}
                      </div>
                      <div className="text-[12px] text-slate-400">{item.unit}</div>
                    </td>

                    {/* 6. REORDER POINT (Orange) */}
                    <td className="whitespace-nowrap px-4 py-4 text-center">
                      <span className="font-bold text-[#D97706] tabular-nums">
                        {item.reorderPoint.toLocaleString()} {item.unit}
                      </span>
                    </td>

                    {/* 7. LOT / EXPIRY */}
                    <td className="whitespace-nowrap px-4 py-4 text-center">
                      <TrackingTags type={item.trackingType} />
                    </td>

                    {/* 8. Unit Conversion */}
                    <td className="whitespace-nowrap px-4 py-4 text-center">
                      {item.unitConversion ? (
                        <span className="inline-flex rounded-lg border border-slate-200/90 bg-slate-100/80 px-3 py-1 text-[12px] font-medium text-slate-700">
                          {item.unitConversion}
                        </span>
                      ) : (
                        <span className="text-[12px] text-slate-300">—</span>
                      )}
                    </td>

                    {/* 9. Actions (ดูข้อมูล & แก้ไข) */}
                    <td className="whitespace-nowrap px-6 py-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingItem(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50/60 px-2.5 py-1.5 text-[12px] font-semibold text-[#2563EB] transition hover:bg-blue-100"
                        >
                          <Eye size={13} /> ดูข้อมูล
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingItem(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
                        >
                          <Pencil size={12} /> แก้ไข
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {pagedItems.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-6 py-14 text-center">
                    <div className="text-[14px] font-semibold text-slate-600">
                      ไม่พบรายการสินค้าที่ตรงกับเงื่อนไขการค้นหา
                    </div>
                    <p className="mt-1 text-[12px] text-slate-400">
                      ลองเปลี่ยนคำค้นหา หรือกดปุ่ม &ldquo;ล้างตัวกรอง&rdquo; เพื่อแสดงสินค้าทั้งหมด
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer (ตามภาพ Reference ที่ 2) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-6 py-4 text-[13px] text-slate-500">
          <div>
            {filteredItems.length > 0 ? (
              <>
                แสดง <span className="font-semibold text-slate-800">{startIdx + 1}</span> -{" "}
                <span className="font-semibold text-slate-800">
                  {Math.min(startIdx + PAGE_SIZE, filteredItems.length)}
                </span>{" "}
                จาก <span className="font-semibold text-slate-800">{filteredItems.length}</span> รายการ
              </>
            ) : (
              "แสดง 0 รายการ"
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="หน้าก่อนหน้า"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={15} />
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setPage(num)}
                className={clsx(
                  "inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2.5 text-[13px] font-semibold transition",
                  num === safePage
                    ? "bg-[#2563EB] text-white shadow-2xs"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
                )}
              >
                {num}
              </button>
            ))}

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="หน้าถัดไป"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* View Product Modal */}
      {viewingItem && (
        <ItemMasterViewModal
          item={viewingItem}
          onClose={() => setViewingItem(null)}
          onEdit={(target) => {
            setViewingItem(null);
            setEditingItem(target);
          }}
        />
      )}

      {/* Add Product Modal */}
      {showAddModal && (
        <ItemMasterFormModal
          mode="ADD"
          existingCodes={items.map((x) => x.itemCode)}
          onClose={() => setShowAddModal(false)}
          onSave={handleSaveNew}
        />
      )}

      {/* Edit Product Modal */}
      {editingItem && (
        <ItemMasterFormModal
          mode="EDIT"
          initialItem={editingItem}
          existingCodes={items.map((x) => x.itemCode)}
          onClose={() => setEditingItem(null)}
          onSave={handleSaveEdit}
        />
      )}
    </div>
  );
}
