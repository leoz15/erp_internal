"use client";

import { Box, Pencil, X } from "lucide-react";
import {
  ITEM_MASTER_CATEGORIES,
  type InventoryMasterItem,
} from "@/lib/inventoryItemMasterMock";
import { TRACKING_LABEL_MAP, TrackingTags } from "./TrackingTags";

export function ItemMasterViewModal({
  item,
  onClose,
  onEdit,
}: {
  item: InventoryMasterItem;
  onClose: () => void;
  onEdit: (item: InventoryMasterItem) => void;
}) {
  const catMeta = ITEM_MASTER_CATEGORIES[item.category];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Box size={20} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[13px] font-bold text-blue-600">{item.itemCode}</span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                  {catMeta.label}
                </span>
              </div>
              <h3 className="mt-1 text-[18px] font-bold text-slate-900">{item.itemName}</h3>
              <p className="text-[13px] text-slate-500">
                ยี่ห้อ: <span className="font-medium text-slate-700">{item.brand}</span> • รุ่น:{" "}
                <span className="font-medium text-slate-700">{item.model}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
            <div className="text-[12px] font-medium text-slate-500">ราคาต่อหน่วย (Unit Price)</div>
            <div className="mt-1 text-[16px] font-bold text-slate-900">
              ฿{item.unitPrice.toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-[12px] text-slate-500">หน่วยนับหลัก: {item.unit}</div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
            <div className="text-[12px] font-medium text-slate-500">ระดับสต็อก MIN - MAX</div>
            <div className="mt-1 text-[16px] font-bold text-slate-900">
              {item.minStock.toLocaleString()} - {item.maxStock.toLocaleString()}
            </div>
            <div className="text-[12px] text-slate-500">หน่วย: {item.unit}</div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5">
            <div className="text-[12px] font-medium text-amber-800">จุดสั่งซื้อซ้ำ (Reorder Point)</div>
            <div className="mt-1 text-[16px] font-bold text-amber-600">
              {item.reorderPoint.toLocaleString()} {item.unit}
            </div>
            <div className="text-[12px] text-amber-700/80">แจ้งเตือนเมื่อสต็อกแตะระดับนี้</div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 rounded-xl border border-slate-200 p-4 text-[13px] sm:grid-cols-2">
          <div>
            <div className="text-[12px] font-semibold text-slate-500">หมวดหมู่ย่อย (Sub-Category)</div>
            <div className="mt-1 font-medium text-slate-900">{item.subCategory}</div>
          </div>
          <div>
            <div className="text-[12px] font-semibold text-slate-500">การควบคุม Lot / Serial / Expiry</div>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <TrackingTags type={item.trackingType} />
              <span className="text-[12px] text-slate-600">{TRACKING_LABEL_MAP[item.trackingType]}</span>
            </div>
          </div>
          <div className="sm:col-span-2">
            <div className="text-[12px] font-semibold text-slate-500">การแปลงหน่วยนับ (Unit Conversion)</div>
            <div className="mt-1">
              {item.unitConversion ? (
                <span className="inline-flex rounded-lg border border-slate-200 bg-slate-100 px-3 py-1 text-[12px] font-semibold text-slate-700">
                  {item.unitConversion}
                </span>
              ) : (
                <span className="text-slate-400">ไม่มีการกำหนดแปลงหน่วยนับ</span>
              )}
            </div>
          </div>
          <div className="sm:col-span-2">
            <div className="text-[12px] font-semibold text-slate-500">รายละเอียดสินค้า</div>
            <p className="mt-1 leading-relaxed text-slate-700">{item.description || "-"}</p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-[13px] font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            ปิดหน้าต่าง
          </button>
          <button
            type="button"
            onClick={() => onEdit(item)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-[13px] font-semibold text-white shadow-xs transition hover:bg-blue-700"
          >
            <Pencil size={14} /> แก้ไขข้อมูลสินค้า
          </button>
        </div>
      </div>
    </div>
  );
}
