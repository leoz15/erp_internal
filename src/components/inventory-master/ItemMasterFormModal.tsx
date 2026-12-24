"use client";

import { useState } from "react";
import { Save, X } from "lucide-react";
import {
  ITEM_MASTER_CATEGORIES,
  type InventoryMasterItem,
  type ItemMasterCategoryKey,
  type ItemTrackingType,
} from "@/lib/inventoryItemMasterMock";

export function ItemMasterFormModal({
  mode,
  initialItem,
  existingCodes,
  onClose,
  onSave,
}: {
  mode: "ADD" | "EDIT";
  initialItem?: InventoryMasterItem;
  existingCodes: string[];
  onClose: () => void;
  onSave: (item: InventoryMasterItem, originalCode?: string) => void;
}) {
  const [itemCode, setItemCode] = useState(initialItem?.itemCode ?? "");
  const [itemName, setItemName] = useState(initialItem?.itemName ?? "");
  const [brand, setBrand] = useState(initialItem?.brand ?? "HP");
  const [model, setModel] = useState(initialItem?.model ?? "");
  const [category, setCategory] = useState<ItemMasterCategoryKey>(initialItem?.category ?? "PRINTERS");
  const [subCategory, setSubCategory] = useState(
    initialItem?.subCategory ?? ITEM_MASTER_CATEGORIES.PRINTERS.subTypes[0],
  );
  const [unitPrice, setUnitPrice] = useState(String(initialItem?.unitPrice ?? 1500));
  const [unit, setUnit] = useState(initialItem?.unit ?? "Printer");
  const [minStock, setMinStock] = useState(String(initialItem?.minStock ?? 5));
  const [maxStock, setMaxStock] = useState(String(initialItem?.maxStock ?? 40));
  const [reorderPoint, setReorderPoint] = useState(String(initialItem?.reorderPoint ?? 10));
  const [trackingType, setTrackingType] = useState<ItemTrackingType>(
    initialItem?.trackingType ?? "SERIAL",
  );
  const [unitConversion, setUnitConversion] = useState(initialItem?.unitConversion ?? "");
  const [description, setDescription] = useState(initialItem?.description ?? "");
  const [error, setError] = useState<string | null>(null);

  const handleCategoryChange = (nextCat: ItemMasterCategoryKey) => {
    setCategory(nextCat);
    const defaultSubs = ITEM_MASTER_CATEGORIES[nextCat].subTypes;
    if (!defaultSubs.includes(subCategory)) {
      setSubCategory(defaultSubs[0]);
    }
    if (mode === "ADD") {
      if (nextCat === "PRINTERS") {
        setTrackingType("SERIAL");
        setUnit("Printer");
      } else if (nextCat === "INK_TONER") {
        setTrackingType("LOT_EXPIRY");
        setUnit("Toner");
      } else if (nextCat === "SPARE_PARTS") {
        setTrackingType("SERIAL");
        setUnit("Unit");
      } else if (nextCat === "CONSUMABLES") {
        setTrackingType("NONE");
        setUnit("Ream");
      } else {
        setTrackingType("NONE");
        setUnit("Piece");
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedCode = itemCode.trim().toUpperCase();
    if (!trimmedCode) {
      setError("กรุณาระบุรหัสสินค้า (Item Code)");
      return;
    }

    const codeExists = existingCodes.some(
      (c) =>
        c.toUpperCase() === trimmedCode &&
        (mode === "ADD" || c.toUpperCase() !== initialItem?.itemCode.toUpperCase()),
    );
    if (codeExists) {
      setError(`รหัสสินค้า "${trimmedCode}" มีอยู่ในระบบแล้ว กรุณาใช้รหัสอื่น`);
      return;
    }

    if (!itemName.trim()) {
      setError("กรุณาระบุชื่อสินค้า (Item Name)");
      return;
    }
    if (!brand.trim() || !model.trim()) {
      setError("กรุณาระบุยี่ห้อ (Brand) และรุ่นสินค้า (Model)");
      return;
    }

    const priceNum = Number(unitPrice);
    const minNum = Number(minStock);
    const maxNum = Number(maxStock);
    const ropNum = Number(reorderPoint);

    if (Number.isNaN(priceNum) || priceNum < 0) {
      setError("ราคาต่อหน่วยต้องเป็นตัวเลขตั้งแต่ 0 ขึ้นไป");
      return;
    }
    if (minNum < 0 || maxNum < minNum) {
      setError("ค่า MAX Stock ต้องมากกว่าหรือเท่ากับ MIN Stock");
      return;
    }
    if (ropNum < 0) {
      setError("จุดสั่งซื้อ (Reorder Point) ต้องเป็นค่าบวก");
      return;
    }

    onSave(
      {
        itemCode: trimmedCode,
        itemName: itemName.trim(),
        brand: brand.trim(),
        model: model.trim(),
        category,
        subCategory: subCategory.trim() || ITEM_MASTER_CATEGORIES[category].subTypes[0],
        unitPrice: priceNum,
        unit: unit.trim() || "Piece",
        minStock: minNum,
        maxStock: maxNum,
        reorderPoint: ropNum,
        trackingType,
        unitConversion: unitConversion.trim() ? unitConversion.trim() : null,
        description: description.trim(),
      },
      initialItem?.itemCode,
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
      <form
        onSubmit={handleSubmit}
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
          <div>
            <h3 className="text-[18px] font-bold text-slate-900">
              {mode === "ADD" ? "เพิ่มรายการสินค้าใหม่ (New Item Master)" : `แก้ไขข้อมูลสินค้า — ${initialItem?.itemCode}`}
            </h3>
            <p className="text-[12px] text-slate-500">
              กำหนดรหัสสินค้า หมวดหมู่ ราคา ระดับสต็อก Min/Max/Reorder การติดตาม Lot/SN และการแปลงหน่วยนับ
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-[13px] font-semibold text-rose-700">
            {error}
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-3.5 text-[13px] sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[12px] font-semibold text-slate-700">
              รหัสสินค้า (Item Code) *
            </label>
            <input
              value={itemCode}
              onChange={(e) => setItemCode(e.target.value)}
              placeholder="เช่น PRN-008, TON-008, SPT-007"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-[13px] focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-semibold text-slate-700">
              หมวดหมู่สินค้า (Category) *
            </label>
            <select
              value={category}
              onChange={(e) => handleCategoryChange(e.target.value as ItemMasterCategoryKey)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] focus:border-blue-600 focus:outline-none"
            >
              {(Object.keys(ITEM_MASTER_CATEGORIES) as ItemMasterCategoryKey[]).map((key) => (
                <option key={key} value={key}>
                  {ITEM_MASTER_CATEGORIES[key].label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-[12px] font-semibold text-slate-700">
              ชื่อสินค้า (Item Name) *
            </label>
            <input
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="เช่น HP LaserJet Pro M404dn หรือ Epson 003 Black Ink"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[13px] focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-semibold text-slate-700">ยี่ห้อ (Brand) *</label>
            <input
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="เช่น HP, Epson, Brother, Canon"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[13px] focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-semibold text-slate-700">รุ่น (Model) *</label>
            <input
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="เช่น CF276A, L3250, RM2-2585"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[13px] focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-semibold text-slate-700">ประเภทสินค้าย่อย</label>
            <select
              value={subCategory}
              onChange={(e) => setSubCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] focus:border-blue-600 focus:outline-none"
            >
              {ITEM_MASTER_CATEGORIES[category].subTypes.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-slate-700">ราคาต่อหน่วย (฿) *</label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[13px] focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-slate-700">หน่วยนับหลัก *</label>
              <input
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="Printer / Toner / Ream"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[13px] focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:col-span-2">
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-slate-700">MIN Stock *</label>
              <input
                type="number"
                min={0}
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[13px] focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-slate-700">MAX Stock *</label>
              <input
                type="number"
                min={0}
                value={maxStock}
                onChange={(e) => setMaxStock(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[13px] focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-amber-700">REORDER POINT *</label>
              <input
                type="number"
                min={0}
                value={reorderPoint}
                onChange={(e) => setReorderPoint(e.target.value)}
                className="w-full rounded-lg border border-amber-300 bg-amber-50/40 px-3 py-2 font-semibold text-amber-800 focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-semibold text-slate-700">
              การติดตามสินค้า (Tracking Type)
            </label>
            <select
              value={trackingType}
              onChange={(e) => setTrackingType(e.target.value as ItemTrackingType)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] focus:border-blue-600 focus:outline-none"
            >
              <option value="SERIAL">Serial Number (S/N — รายชิ้น)</option>
              <option value="LOT_EXPIRY">Lot + Expiry (ควบคุม Lot และวันหมดอายุ)</option>
              <option value="LOT">Lot Only (ควบคุมเฉพาะ Lot)</option>
              <option value="NONE">None (ไม่ติดตามรายชิ้น/Lot)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-semibold text-slate-700">
              การแปลงหน่วยนับ (เว้นว่างได้หากไม่มี)
            </label>
            <input
              value={unitConversion}
              onChange={(e) => setUnitConversion(e.target.value)}
              placeholder="เช่น 1 Carton = 10 Toner, 1 Pack = 5 Reams"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[13px] focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-[12px] font-semibold text-slate-700">รายละเอียดสินค้า</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="ระบุคุณสมบัติ รุ่นเครื่องที่รองรับ หรือเงื่อนไขการจัดเก็บ..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[13px] focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-[13px] font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-5 py-2 text-[13px] font-semibold text-white shadow-xs transition hover:bg-blue-700"
          >
            <Save size={15} /> {mode === "ADD" ? "บันทึกสินค้าใหม่" : "บันทึกการแก้ไข"}
          </button>
        </div>
      </form>
    </div>
  );
}
