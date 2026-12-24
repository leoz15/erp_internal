"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import {
  AlertTriangle,
  ArrowDownToLine,
  Boxes,
  History,
  ImagePlus,
  Laptop,
  LayoutGrid,
  Package,
  Plus,
  QrCode,
  Search,
  SlidersHorizontal,
  Table2,
  X,
} from "lucide-react";
import { OFFICE_ASSET_STATUS } from "@/lib/constants";
import { QrCodeSvg } from "@/components/QrCodeSvg";
import {
  adjustStockAction,
  createConsumableItemAction,
  registerAssetAction,
  stockInConsumableAction,
} from "@/app/office/actions";

export type ConsumableRow = {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  unitPrice: number;
  maintenanceType: string;
  imageUrl: string | null;
  qtyOnHand: number;
  qtyReserved: number;
  minStock: number;
  location: string | null;
  movements: {
    id: string;
    moveType: string;
    qty: number;
    balanceAfter: number;
    refNo: string | null;
    reason: string | null;
    actorName: string;
    createdAt: string;
  }[];
};

export type AssetCategoryRow = {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  unitPrice: number;
  maintenanceType: string;
};

export type AssetRow = {
  id: string;
  assetCode: string;
  serialNumber: string;
  qrCode: string;
  status: string;
  warrantyEndDate: string | null;
  conditionNote: string | null;
  itemName: string;
  itemCategory: string;
  unit: string;
  unitPrice: number;
  maintenanceType: string;
  imageUrl: string | null;
  holderName: string | null;
  holderDept: string | null;
};

function fmtNum(n: number) {
  return n.toLocaleString("th-TH", { maximumFractionDigits: 2 });
}

function ProductThumb({
  imageUrl,
  title,
  kind,
}: {
  imageUrl: string | null;
  title: string;
  kind: "CONSUMABLE" | "ASSET";
}) {
  if (imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={imageUrl}
        alt={title}
        className="h-28 w-44 shrink-0 rounded-xl border border-slate-200 object-cover shadow-xs"
      />
    );
  }
  return (
    <div
      className={clsx(
        "flex h-28 w-44 shrink-0 flex-col items-center justify-center rounded-xl border p-3 text-center",
        kind === "ASSET"
          ? "border-indigo-100 bg-gradient-to-br from-slate-800 via-navy-800 to-indigo-900 text-white"
          : "border-sky-100 bg-gradient-to-br from-sky-50 via-blue-50 to-indigo-50 text-sky-800",
      )}
    >
      {kind === "ASSET" ? <Laptop size={30} strokeWidth={1.6} /> : <Package size={30} strokeWidth={1.6} />}
      <span className="mt-1.5 line-clamp-1 max-w-full text-[11px] font-medium opacity-85">{title}</span>
    </div>
  );
}

export function OfficeInventoryClient({
  consumables,
  assetCategories,
  assets,
}: {
  consumables: ConsumableRow[];
  assetCategories: AssetCategoryRow[];
  assets: AssetRow[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [tab, setTab] = useState<"CONSUMABLE" | "ASSET">("CONSUMABLE");
  const [viewMode, setViewMode] = useState<"TABLE" | "CARD">("TABLE");
  const [query, setQuery] = useState("");
  const [assetStatusFilter, setAssetStatusFilter] = useState<string>("ALL");
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Modals
  const [stockInItem, setStockInItem] = useState<ConsumableRow | null>(null);
  const [stockInQty, setStockInQty] = useState("10");
  const [stockInRef, setStockInRef] = useState("");
  const [stockInReason, setStockInReason] = useState("รับของเข้าคลังจากการจัดซื้อ");

  const [adjustItem, setAdjustItem] = useState<ConsumableRow | null>(null);
  const [adjustDelta, setAdjustDelta] = useState("-1");
  const [adjustReason, setAdjustReason] = useState("");

  const [stockCardItem, setStockCardItem] = useState<ConsumableRow | null>(null);
  const [qrAsset, setQrAsset] = useState<AssetRow | null>(null);

  // Unified "+ เพิ่มวัสดุใหม่" modal (supports both Consumable & Returnable Asset)
  const [showAddModal, setShowAddModal] = useState(false);
  const [addKind, setAddKind] = useState<"CONSUMABLE" | "ASSET">("CONSUMABLE");
  const [newCon, setNewCon] = useState({
    name: "",
    category: "เครื่องเขียน",
    unit: "ชิ้น",
    unitPrice: "150",
    maintenanceType: "ไม่ต้องบำรุงรักษา",
    imageUrl: "",
    initialQty: "20",
    minStock: "5",
    location: "คลังชั้น 2",
  });
  const [newAst, setNewAst] = useState({
    itemId: assetCategories[0]?.id ?? "__NEW__",
    newItemName: "",
    category: "คอมพิวเตอร์ & IT",
    unit: "เครื่อง",
    unitPrice: "1500",
    maintenanceType: "ส่งซ่อม/บำรุงรักษา",
    imageUrl: "",
    serialNumber: "",
    warrantyEndDate: "",
    conditionNote: "สภาพใหม่พร้อมใช้งาน",
  });

  const q = query.trim().toLowerCase();
  const filteredConsumables = consumables.filter(
    (c) => !q || c.name.toLowerCase().includes(q) || c.sku.toLowerCase().includes(q) || c.category.toLowerCase().includes(q),
  );
  const filteredAssets = assets.filter((a) => {
    if (assetStatusFilter !== "ALL" && a.status !== assetStatusFilter) return false;
    if (!q) return true;
    return (
      a.assetCode.toLowerCase().includes(q) ||
      a.serialNumber.toLowerCase().includes(q) ||
      a.itemName.toLowerCase().includes(q) ||
      (a.holderName ?? "").toLowerCase().includes(q)
    );
  });

  const flash = (type: "ok" | "err", text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 4000);
  };

  const handleImageFile = (file: File | undefined, target: "CON" | "AST") => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (target === "CON") setNewCon((p) => ({ ...p, imageUrl: dataUrl }));
      else setNewAst((p) => ({ ...p, imageUrl: dataUrl }));
    };
    reader.readAsDataURL(file);
  };

  const handleStockIn = () => {
    if (!stockInItem) return;
    startTransition(async () => {
      const res = await stockInConsumableAction({
        itemId: stockInItem.id,
        qty: Number(stockInQty),
        refNo: stockInRef,
        reason: stockInReason,
        actorName: "อรทัย มั่นคง",
      });
      if (!res.ok) return flash("err", res.error);
      setStockInItem(null);
      flash("ok", `รับเข้า ${stockInItem.name} +${stockInQty} ${stockInItem.unit} สำเร็จ`);
      router.refresh();
    });
  };

  const handleAdjust = () => {
    if (!adjustItem) return;
    startTransition(async () => {
      const res = await adjustStockAction({
        itemId: adjustItem.id,
        deltaQty: Number(adjustDelta),
        reason: adjustReason,
        actorName: "อรทัย มั่นคง",
      });
      if (!res.ok) return flash("err", res.error);
      setAdjustItem(null);
      setAdjustReason("");
      flash("ok", `ปรับปรุงยอดสต็อก ${adjustItem.name} สำเร็จ`);
      router.refresh();
    });
  };

  const handleSaveNewItem = () => {
    if (addKind === "CONSUMABLE") {
      startTransition(async () => {
        const res = await createConsumableItemAction({
          name: newCon.name,
          category: newCon.category,
          unit: newCon.unit,
          unitPrice: Number(newCon.unitPrice) || 0,
          maintenanceType: newCon.maintenanceType,
          imageUrl: newCon.imageUrl || undefined,
          initialQty: Number(newCon.initialQty),
          minStock: Number(newCon.minStock),
          location: newCon.location,
          actorName: "อรทัย มั่นคง",
        });
        if (!res.ok) return flash("err", res.error);
        setShowAddModal(false);
        setNewCon({
          name: "",
          category: "เครื่องเขียน",
          unit: "ชิ้น",
          unitPrice: "150",
          maintenanceType: "ไม่ต้องบำรุงรักษา",
          imageUrl: "",
          initialQty: "20",
          minStock: "5",
          location: "คลังชั้น 2",
        });
        flash("ok", `เพิ่มวัสดุใหม่ (${res.data?.sku}) สำเร็จ`);
        router.refresh();
      });
    } else {
      startTransition(async () => {
        const res = await registerAssetAction({
          itemId: newAst.itemId === "__NEW__" ? undefined : newAst.itemId || undefined,
          newItemName: newAst.itemId === "__NEW__" ? newAst.newItemName : undefined,
          category: newAst.category,
          unit: newAst.unit,
          unitPrice: Number(newAst.unitPrice) || 0,
          maintenanceType: newAst.maintenanceType,
          imageUrl: newAst.imageUrl || undefined,
          serialNumber: newAst.serialNumber,
          warrantyEndDate: newAst.warrantyEndDate || undefined,
          conditionNote: newAst.conditionNote,
          actorName: "อรทัย มั่นคง",
        });
        if (!res.ok) return flash("err", res.error);
        setShowAddModal(false);
        setNewAst((prev) => ({ ...prev, serialNumber: "", newItemName: "", imageUrl: "" }));
        flash("ok", `เพิ่มอุปกรณ์ต้องคืน ${res.data?.assetCode} (QR: ${res.data?.qrCode}) สำเร็จ`);
        router.refresh();
      });
    }
  };

  const statusCounts = {
    ALL: assets.length,
    AVAILABLE: assets.filter((a) => a.status === "AVAILABLE").length,
    IN_USE: assets.filter((a) => a.status === "IN_USE").length,
    EXTERNAL_USE: assets.filter((a) => a.status === "EXTERNAL_USE").length,
    UNDER_REPAIR: assets.filter((a) => a.status === "UNDER_REPAIR").length,
    RESERVED: assets.filter((a) => a.status === "RESERVED").length,
  };

  return (
    <div className="space-y-5">
      {banner && (
        <div
          className={clsx(
            "rounded-xl border px-4 py-3 text-[13px] font-semibold",
            banner.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800",
          )}
        >
          {banner.text}
        </div>
      )}

      {/* Tabs + Search + View Switcher + Single "+ เพิ่มวัสดุใหม่" Button */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center gap-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setTab("CONSUMABLE")}
            className={clsx(
              "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13px] font-semibold transition",
              tab === "CONSUMABLE" ? "bg-white text-navy-800 shadow-xs" : "text-slate-600 hover:text-slate-900",
            )}
          >
            <Boxes size={15} /> วัสดุสิ้นเปลือง (Consumables · {consumables.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("ASSET")}
            className={clsx(
              "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13px] font-semibold transition",
              tab === "ASSET" ? "bg-white text-navy-800 shadow-xs" : "text-slate-600 hover:text-slate-900",
            )}
          >
            <Laptop size={15} /> ครุภัณฑ์ต้องคืน (Returnable Assets · {assets.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={14} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหา SKU, ชื่อ, Serial, ผู้ถือครอง..."
              className="w-56 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-[13px] focus:border-navy-600 focus:bg-white focus:outline-none"
            />
          </div>

          {/* 2 View Modes: Table / Card */}
          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("TABLE")}
              className={clsx(
                "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] font-semibold transition",
                viewMode === "TABLE" ? "bg-white text-navy-800 shadow-xs" : "text-slate-500 hover:text-slate-800",
              )}
            >
              <Table2 size={14} /> ตาราง
            </button>
            <button
              type="button"
              onClick={() => setViewMode("CARD")}
              className={clsx(
                "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] font-semibold transition",
                viewMode === "CARD" ? "bg-white text-navy-800 shadow-xs" : "text-slate-500 hover:text-slate-800",
              )}
            >
              <LayoutGrid size={14} /> การ์ด
            </button>
          </div>

          {/* Single Add Button (+ เพิ่มวัสดุใหม่) */}
          <button
            type="button"
            onClick={() => {
              setAddKind(tab);
              setShowAddModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy-800 px-3.5 py-2 text-[13px] font-semibold text-white transition hover:bg-navy-900"
          >
            <Plus size={15} /> เพิ่มวัสดุใหม่
          </button>
        </div>
      </div>

      {/* ───────────────────────── TAB 1: CONSUMABLES ───────────────────────── */}
      {tab === "CONSUMABLE" && viewMode === "TABLE" && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1320px] text-left text-[13px]">
              <thead className="border-b border-slate-200 bg-slate-50 text-[12px] font-semibold text-slate-600">
                <tr className="whitespace-nowrap">
                  <th className="px-4 py-3">รหัสอุปกรณ์ (SKU)</th>
                  <th className="px-4 py-3">ชื่อสินค้า / หมวดหมู่</th>
                  <th className="px-4 py-3 text-right">จำนวน (On Hand)</th>
                  <th className="px-4 py-3">หน่วยนับ</th>
                  <th className="px-4 py-3 text-right">ติดจอง</th>
                  <th className="px-4 py-3 text-right">เบิกได้จริง</th>
                  <th className="px-4 py-3 text-right">ขั้นต่ำ</th>
                  <th className="px-4 py-3 text-right">ราคา/หน่วย</th>
                  <th className="px-4 py-3 text-right">มูลค่ารวม</th>
                  <th className="px-4 py-3">การบำรุงรักษา</th>
                  <th className="px-4 py-3">เงื่อนไขการเบิก/คืน</th>
                  <th className="px-4 py-3">สถานะสต็อก</th>
                  <th className="px-4 py-3 text-right">จัดการคลัง</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredConsumables.map((c) => {
                  const avail = Math.max(0, c.qtyOnHand - c.qtyReserved);
                  const isOut = avail <= 0;
                  const isLow = !isOut && c.qtyOnHand <= c.minStock;
                  const totalValue = c.qtyOnHand * c.unitPrice;
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-4 py-3 font-mono font-semibold text-navy-800">{c.sku}</td>
                      <td className="min-w-[230px] px-4 py-3">
                        <div className="font-semibold text-slate-900">{c.name}</div>
                        <div className="text-[12px] text-slate-500">
                          {c.category} · {c.location || "-"}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-slate-800">
                        {fmtNum(c.qtyOnHand)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{c.unit}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-amber-700">
                        {c.qtyReserved > 0 ? fmtNum(c.qtyReserved) : "-"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <span className={clsx("font-bold", isOut ? "text-rose-600" : isLow ? "text-amber-700" : "text-emerald-700")}>
                          {fmtNum(avail)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-slate-500">{fmtNum(c.minStock)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-slate-800">
                        ฿{fmtNum(c.unitPrice)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-bold text-navy-800">
                        ฿{fmtNum(totalValue)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{c.maintenanceType}</td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="inline-flex rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[12px] font-medium text-slate-700">
                          ใช้แล้วหมดไป (ไม่ต้องคืน)
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {isOut ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[12px] font-semibold text-rose-700">
                            <AlertTriangle size={12} /> หมดสต็อก
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[12px] font-semibold text-amber-800">
                            <AlertTriangle size={12} /> ใกล้หมด
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-[12px] font-semibold text-emerald-700">
                            พร้อมเบิก
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setStockInItem(c);
                              setStockInQty("10");
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[12px] font-semibold text-emerald-700 hover:bg-emerald-100"
                          >
                            <ArrowDownToLine size={12} /> รับเข้า
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAdjustItem(c);
                              setAdjustDelta("-1");
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[12px] font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <SlidersHorizontal size={12} /> ปรับยอด
                          </button>
                          <button
                            type="button"
                            onClick={() => setStockCardItem(c)}
                            className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[12px] font-semibold text-sky-700 hover:bg-sky-100"
                          >
                            <History size={12} /> Stock Card
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 1: CONSUMABLES — CARD VIEW (Horizontal Detail Layout matching Reference Image 1) */}
      {tab === "CONSUMABLE" && viewMode === "CARD" && (
        <div className="space-y-3.5">
          {filteredConsumables.map((c) => {
            const avail = Math.max(0, c.qtyOnHand - c.qtyReserved);
            const isOut = avail <= 0;
            const isLow = !isOut && c.qtyOnHand <= c.minStock;
            const totalValue = c.qtyOnHand * c.unitPrice;
            return (
              <div
                key={c.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-sky-200 hover:shadow-sm"
              >
                <div className="flex flex-col gap-5 md:flex-row md:items-center">
                  <ProductThumb imageUrl={c.imageUrl} title={c.name} kind="CONSUMABLE" />

                  <div className="grid flex-1 grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
                    <div>
                      <div className="text-[12px] font-semibold text-sky-700">ชื่อสินค้า</div>
                      <div className="mt-1 text-[14px] font-medium text-slate-900">{c.name}</div>
                    </div>
                    <div>
                      <div className="text-[12px] font-semibold text-sky-700">รหัสอุปกรณ์</div>
                      <div className="mt-1 font-mono text-[14px] font-medium text-slate-900">{c.sku}</div>
                    </div>
                    <div>
                      <div className="text-[12px] font-semibold text-sky-700">จำนวน</div>
                      <div className="mt-1 text-[14px] font-semibold text-slate-900">
                        {fmtNum(c.qtyOnHand)}{" "}
                        <span className="text-[12px] font-normal text-slate-500">(เบิกได้ {fmtNum(avail)})</span>
                      </div>
                    </div>
                    <div>
                      <div className="text-[12px] font-semibold text-sky-700">ราคา/หน่วย</div>
                      <div className="mt-1 text-[14px] font-semibold text-slate-900">{fmtNum(c.unitPrice)}</div>
                    </div>

                    <div>
                      <div className="text-[12px] font-semibold text-sky-700">หน่วยนับ</div>
                      <div className="mt-1 text-[14px] text-slate-900">{c.unit}</div>
                    </div>
                    <div>
                      <div className="text-[12px] font-semibold text-sky-700">การบำรุงรักษา</div>
                      <div className="mt-1 text-[14px] text-slate-900">{c.maintenanceType}</div>
                    </div>
                    <div>
                      <div className="text-[12px] font-semibold text-sky-700">เงื่อนไขการเบิก/คืน</div>
                      <div className="mt-1 text-[14px] text-slate-900">ไม่ต้องคืน (ใช้แล้วหมดไป)</div>
                    </div>
                    <div>
                      <div className="text-[12px] font-semibold text-sky-700">มูลค่ารวม</div>
                      <div className="mt-1 text-[14px] font-bold text-navy-800">{fmtNum(totalValue)}</div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <div className="flex flex-wrap items-center gap-2 text-[12px] text-slate-500">
                    {isOut ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 font-semibold text-rose-700">
                        <AlertTriangle size={12} /> หมดสต็อก
                      </span>
                    ) : isLow ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-800">
                        <AlertTriangle size={12} /> ใกล้หมด (ขั้นต่ำ {c.minStock})
                      </span>
                    ) : (
                      <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-700">
                        พร้อมเบิก
                      </span>
                    )}
                    <span>
                      {c.category} · {c.location || "-"}
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setStockInItem(c);
                        setStockInQty("10");
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[12px] font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      <ArrowDownToLine size={12} /> รับเข้า
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAdjustItem(c);
                        setAdjustDelta("-1");
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[12px] font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <SlidersHorizontal size={12} /> ปรับยอด
                    </button>
                    <button
                      type="button"
                      onClick={() => setStockCardItem(c)}
                      className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[12px] font-semibold text-sky-700 hover:bg-sky-100"
                    >
                      <History size={12} /> Stock Card
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ───────────────────────── TAB 2: RETURNABLE ASSETS ───────────────────────── */}
      {tab === "ASSET" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { key: "ALL", label: `ทั้งหมด (${statusCounts.ALL})` },
              { key: "AVAILABLE", label: `พร้อมเบิก (${statusCounts.AVAILABLE})` },
              { key: "IN_USE", label: `อยู่กับพนักงาน (${statusCounts.IN_USE})` },
              { key: "EXTERNAL_USE", label: `นำออกภายนอก (${statusCounts.EXTERNAL_USE})` },
              { key: "RESERVED", label: `ติดจอง (${statusCounts.RESERVED})` },
              { key: "UNDER_REPAIR", label: `กำลังส่งซ่อม (${statusCounts.UNDER_REPAIR})` },
            ].map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setAssetStatusFilter(f.key)}
                className={clsx(
                  "rounded-full border px-3 py-1 text-[12px] font-semibold transition",
                  assetStatusFilter === f.key
                    ? "border-navy-800 bg-navy-800 text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* ASSET — TABLE VIEW (Full Details + Horizontal Scroll) */}
          {viewMode === "TABLE" && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1380px] text-left text-[13px]">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[12px] font-semibold text-slate-600">
                    <tr className="whitespace-nowrap">
                      <th className="px-4 py-3">รหัสอุปกรณ์</th>
                      <th className="px-4 py-3">ชื่อสินค้า / รุ่น</th>
                      <th className="px-4 py-3">Serial Number</th>
                      <th className="px-4 py-3 text-right">จำนวน</th>
                      <th className="px-4 py-3">หน่วยนับ</th>
                      <th className="px-4 py-3 text-right">ราคา/หน่วย</th>
                      <th className="px-4 py-3 text-right">มูลค่ารวม</th>
                      <th className="px-4 py-3">การบำรุงรักษา</th>
                      <th className="px-4 py-3">เงื่อนไขการเบิก/คืน</th>
                      <th className="px-4 py-3">สถานะ</th>
                      <th className="px-4 py-3">ผู้ถือครองปัจจุบัน</th>
                      <th className="px-4 py-3">วันหมดประกัน</th>
                      <th className="px-4 py-3 text-right">QR Code</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAssets.map((a) => {
                      const st = OFFICE_ASSET_STATUS[a.status] ?? { label: a.status, cls: "bg-slate-100 text-slate-700" };
                      return (
                        <tr key={a.id} className="hover:bg-slate-50/70">
                          <td className="whitespace-nowrap px-4 py-3 font-mono font-bold text-navy-800">{a.assetCode}</td>
                          <td className="min-w-[220px] px-4 py-3">
                            <div className="font-semibold text-slate-900">{a.itemName}</div>
                            <div className="text-[12px] text-slate-500">{a.conditionNote || a.itemCategory}</div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 font-mono text-slate-600">{a.serialNumber}</td>
                          <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-slate-800">1</td>
                          <td className="whitespace-nowrap px-4 py-3 text-slate-600">{a.unit}</td>
                          <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-slate-800">
                            ฿{fmtNum(a.unitPrice)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right font-bold text-navy-800">
                            ฿{fmtNum(a.unitPrice)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-slate-700">{a.maintenanceType}</td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <span className="inline-flex rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[12px] font-semibold text-indigo-700">
                              ต้องคืน
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${st.cls}`}>
                              {st.label}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            {a.holderName ? (
                              <div>
                                <div className="font-semibold text-slate-800">{a.holderName}</div>
                                <div className="text-[11px] text-slate-500">{a.holderDept}</div>
                              </div>
                            ) : (
                              <span className="text-slate-400">อยู่ในคลัง</span>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-slate-600">{a.warrantyEndDate ?? "-"}</td>
                          <td className="whitespace-nowrap px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => setQrAsset(a)}
                              className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[12px] font-semibold text-indigo-700 hover:bg-indigo-100"
                            >
                              <QrCode size={12} /> ดู QR
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ASSET — CARD VIEW (Horizontal Detail Layout matching Reference Image 1) */}
          {viewMode === "CARD" && (
            <div className="space-y-3.5">
              {filteredAssets.map((a) => {
                const st = OFFICE_ASSET_STATUS[a.status] ?? { label: a.status, cls: "bg-slate-100 text-slate-700" };
                return (
                  <div
                    key={a.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-sky-200 hover:shadow-sm"
                  >
                    <div className="flex flex-col gap-5 md:flex-row md:items-center">
                      <ProductThumb imageUrl={a.imageUrl} title={a.itemName} kind="ASSET" />

                      <div className="grid flex-1 grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
                        <div>
                          <div className="text-[12px] font-semibold text-sky-700">ชื่อสินค้า</div>
                          <div className="mt-1 text-[14px] font-medium text-slate-900">{a.itemName}</div>
                        </div>
                        <div>
                          <div className="text-[12px] font-semibold text-sky-700">รหัสอุปกรณ์</div>
                          <div className="mt-1 font-mono text-[14px] font-medium text-slate-900">{a.assetCode}</div>
                        </div>
                        <div>
                          <div className="text-[12px] font-semibold text-sky-700">จำนวน</div>
                          <div className="mt-1 text-[14px] font-semibold text-slate-900">1</div>
                        </div>
                        <div>
                          <div className="text-[12px] font-semibold text-sky-700">ราคา/หน่วย</div>
                          <div className="mt-1 text-[14px] font-semibold text-slate-900">{fmtNum(a.unitPrice)}</div>
                        </div>

                        <div>
                          <div className="text-[12px] font-semibold text-sky-700">หน่วยนับ</div>
                          <div className="mt-1 text-[14px] text-slate-900">{a.unit}</div>
                        </div>
                        <div>
                          <div className="text-[12px] font-semibold text-sky-700">การบำรุงรักษา</div>
                          <div className="mt-1 text-[14px] text-slate-900">{a.maintenanceType}</div>
                        </div>
                        <div>
                          <div className="text-[12px] font-semibold text-sky-700">เงื่อนไขการเบิก/คืน</div>
                          <div className="mt-1 text-[14px] font-medium text-slate-900">ต้องคืน</div>
                        </div>
                        <div>
                          <div className="text-[12px] font-semibold text-sky-700">มูลค่ารวม</div>
                          <div className="mt-1 text-[14px] font-bold text-navy-800">{fmtNum(a.unitPrice)}</div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      <div className="flex flex-wrap items-center gap-2.5 text-[12px] text-slate-500">
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 font-semibold ${st.cls}`}>{st.label}</span>
                        <span className="font-mono">SN: {a.serialNumber}</span>
                        <span>· ผู้ถือครอง: {a.holderName ? `${a.holderName} (${a.holderDept})` : "อยู่ในคลัง"}</span>
                        {a.warrantyEndDate && <span>· ประกันถึง: {a.warrantyEndDate}</span>}
                      </div>
                      <button
                        type="button"
                        onClick={() => setQrAsset(a)}
                        className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[12px] font-semibold text-indigo-700 hover:bg-indigo-100"
                      >
                        <QrCode size={12} /> ดู QR
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Modal: Stock-In */}
      {stockInItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-[16px] font-bold text-slate-900">รับของเข้าคลัง (Stock-In)</h3>
              <button type="button" onClick={() => setStockInItem(null)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>
            <div className="mb-4 rounded-xl bg-slate-50 p-3 text-[13px]">
              <div className="font-bold text-slate-800">{stockInItem.name}</div>
              <div className="text-slate-500">
                {stockInItem.sku} · คงเหลือปัจจุบัน {stockInItem.qtyOnHand} {stockInItem.unit}
              </div>
            </div>
            <div className="space-y-3 text-[13px]">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">จำนวนที่รับเข้า ({stockInItem.unit})</label>
                <input
                  type="number"
                  min={1}
                  value={stockInQty}
                  onChange={(e) => setStockInQty(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">อ้างอิงเลขที่ PO / ใบส่งของ (ถ้ามี)</label>
                <input
                  value={stockInRef}
                  onChange={(e) => setStockInRef(e.target.value)}
                  placeholder="เช่น PO-6912-001"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">หมายเหตุ</label>
                <input
                  value={stockInReason}
                  onChange={(e) => setStockInReason(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setStockInItem(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-[13px] font-semibold text-slate-600">
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleStockIn}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                ยืนยันรับเข้าคลัง
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Stock Adjustment */}
      {adjustItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-[16px] font-bold text-slate-900">ปรับปรุงยอดสต็อก (Stock Adjustment)</h3>
              <button type="button" onClick={() => setAdjustItem(null)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>
            <div className="mb-4 rounded-xl bg-slate-50 p-3 text-[13px]">
              <div className="font-bold text-slate-800">{adjustItem.name}</div>
              <div className="text-slate-500">
                คงเหลือ {adjustItem.qtyOnHand} {adjustItem.unit} (ติดจอง {adjustItem.qtyReserved})
              </div>
            </div>
            <div className="space-y-3 text-[13px]">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">จำนวนที่ปรับ (+ เพิ่ม / - ลด)</label>
                <input
                  type="number"
                  value={adjustDelta}
                  onChange={(e) => setAdjustDelta(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">เหตุผลการปรับยอด *</label>
                <input
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="เช่น ตรวจนับสต็อกประจำเดือนพบชำรุด 1 ชิ้น"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setAdjustItem(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-[13px] font-semibold text-slate-600">
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleAdjust}
                className="rounded-lg bg-navy-800 px-4 py-2 text-[13px] font-semibold text-white hover:bg-navy-900 disabled:opacity-50"
              >
                บันทึกการปรับยอด
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Stock Card History */}
      {stockCardItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-[16px] font-bold text-slate-900">Stock Card — ประวัติความเคลื่อนไหว</h3>
                <p className="text-[13px] text-slate-500">
                  {stockCardItem.sku} · {stockCardItem.name} (คงเหลือ {stockCardItem.qtyOnHand} {stockCardItem.unit})
                </p>
              </div>
              <button type="button" onClick={() => setStockCardItem(null)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-slate-50 text-[12px] font-semibold text-slate-600">
                  <tr>
                    <th className="px-3 py-2">วันที่</th>
                    <th className="px-3 py-2">ประเภท</th>
                    <th className="px-3 py-2 text-right">จำนวน</th>
                    <th className="px-3 py-2 text-right">คงเหลือหลังทำรายการ</th>
                    <th className="px-3 py-2">เอกสารอ้างอิง / เหตุผล</th>
                    <th className="px-3 py-2">ผู้ทำรายการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stockCardItem.movements.map((m) => {
                    const isIn = m.moveType === "STOCK_IN" || m.moveType === "ADJUST_IN";
                    return (
                      <tr key={m.id}>
                        <td className="px-3 py-2 text-slate-500">{m.createdAt}</td>
                        <td className="px-3 py-2">
                          <span
                            className={clsx(
                              "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                              isIn ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700",
                            )}
                          >
                            {m.moveType}
                          </span>
                        </td>
                        <td className={clsx("px-3 py-2 text-right font-bold", isIn ? "text-emerald-700" : "text-rose-600")}>
                          {isIn ? `+${m.qty}` : `-${m.qty}`}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold text-slate-800">{m.balanceAfter}</td>
                        <td className="px-3 py-2 text-slate-700">
                          {m.refNo ? <span className="mr-1 font-mono font-semibold text-navy-700">{m.refNo}</span> : null}
                          {m.reason}
                        </td>
                        <td className="px-3 py-2 text-slate-500">{m.actorName}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Unified Modal: + เพิ่มวัสดุใหม่ (เลือกเงื่อนไข ไม่ต้องคืน / ต้องคืน ได้ในหน้าต่างเดียว) */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-[17px] font-bold text-slate-900">เพิ่มวัสดุ / อุปกรณ์ใหม่เข้าคลัง</h3>
              <button type="button" onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>

            {/* Type Selector */}
            <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setAddKind("CONSUMABLE")}
                className={clsx(
                  "rounded-lg py-2 text-[13px] font-semibold transition",
                  addKind === "CONSUMABLE" ? "bg-white text-navy-800 shadow-xs" : "text-slate-600",
                )}
              >
                วัสดุสิ้นเปลือง (ไม่ต้องคืน)
              </button>
              <button
                type="button"
                onClick={() => setAddKind("ASSET")}
                className={clsx(
                  "rounded-lg py-2 text-[13px] font-semibold transition",
                  addKind === "ASSET" ? "bg-white text-navy-800 shadow-xs" : "text-slate-600",
                )}
              >
                ครุภัณฑ์ / อุปกรณ์ (ต้องคืน + QR)
              </button>
            </div>

            {addKind === "CONSUMABLE" ? (
              <div className="space-y-3 text-[13px]">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">ชื่อสินค้า / วัสดุ *</label>
                  <input
                    value={newCon.name}
                    onChange={(e) => setNewCon({ ...newCon, name: e.target.value })}
                    placeholder="เช่น คลิปหนีบกระดาษ เบอร์ 1 (กล่อง)"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">หมวดหมู่</label>
                    <input
                      value={newCon.category}
                      onChange={(e) => setNewCon({ ...newCon, category: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">หน่วยนับ</label>
                    <input
                      value={newCon.unit}
                      onChange={(e) => setNewCon({ ...newCon, unit: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">ราคา/หน่วย (บาท)</label>
                    <input
                      type="number"
                      min={0}
                      value={newCon.unitPrice}
                      onChange={(e) => setNewCon({ ...newCon, unitPrice: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">จำนวนตั้งต้น</label>
                    <input
                      type="number"
                      min={0}
                      value={newCon.initialQty}
                      onChange={(e) => setNewCon({ ...newCon, initialQty: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">จุดสั่งซื้อขั้นต่ำ</label>
                    <input
                      type="number"
                      min={0}
                      value={newCon.minStock}
                      onChange={(e) => setNewCon({ ...newCon, minStock: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">การบำรุงรักษา</label>
                    <select
                      value={newCon.maintenanceType}
                      onChange={(e) => setNewCon({ ...newCon, maintenanceType: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2"
                    >
                      <option>ไม่ต้องบำรุงรักษา</option>
                      <option>ตรวจเช็คตามรอบ</option>
                      <option>ส่งซ่อม/บำรุงรักษา</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">ตำแหน่งจัดเก็บ</label>
                    <input
                      value={newCon.location}
                      onChange={(e) => setNewCon({ ...newCon, location: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 inline-flex items-center gap-1 font-semibold text-slate-700">
                    <ImagePlus size={14} /> รูปภาพสินค้า (แสดงในมุมมองการ์ด)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageFile(e.target.files?.[0], "CON")}
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-[12px]"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-[13px]">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">รุ่น / ชื่ออุปกรณ์</label>
                  <select
                    value={newAst.itemId}
                    onChange={(e) => {
                      const picked = assetCategories.find((x) => x.id === e.target.value);
                      setNewAst({
                        ...newAst,
                        itemId: e.target.value,
                        ...(picked
                          ? { unit: picked.unit, unitPrice: String(picked.unitPrice), maintenanceType: picked.maintenanceType }
                          : {}),
                      });
                    }}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    {assetCategories.map((ac) => (
                      <option key={ac.id} value={ac.id}>
                        {ac.name} ({ac.category})
                      </option>
                    ))}
                    <option value="__NEW__">+ เพิ่มรุ่นอุปกรณ์ใหม่...</option>
                  </select>
                </div>
                {newAst.itemId === "__NEW__" && (
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">ชื่ออุปกรณ์ใหม่ *</label>
                    <input
                      value={newAst.newItemName}
                      onChange={(e) => setNewAst({ ...newAst, newItemName: e.target.value })}
                      placeholder="เช่น จอคอมพิวเตอร์ Dell 24 นิ้ว"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2"
                    />
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Serial Number *</label>
                    <input
                      value={newAst.serialNumber}
                      onChange={(e) => setNewAst({ ...newAst, serialNumber: e.target.value })}
                      placeholder="เช่น SN-2026-00991"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">หน่วยนับ</label>
                    <input
                      value={newAst.unit}
                      onChange={(e) => setNewAst({ ...newAst, unit: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">ราคา/หน่วย (บาท)</label>
                    <input
                      type="number"
                      min={0}
                      value={newAst.unitPrice}
                      onChange={(e) => setNewAst({ ...newAst, unitPrice: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">การบำรุงรักษา</label>
                    <select
                      value={newAst.maintenanceType}
                      onChange={(e) => setNewAst({ ...newAst, maintenanceType: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2"
                    >
                      <option>ส่งซ่อม/บำรุงรักษา</option>
                      <option>ตรวจเช็คตามรอบ/ส่งซ่อม</option>
                      <option>ไม่ต้องบำรุงรักษา</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">วันหมดประกัน</label>
                    <input
                      type="date"
                      value={newAst.warrantyEndDate}
                      onChange={(e) => setNewAst({ ...newAst, warrantyEndDate: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">หมายเหตุสภาพ</label>
                    <input
                      value={newAst.conditionNote}
                      onChange={(e) => setNewAst({ ...newAst, conditionNote: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 inline-flex items-center gap-1 font-semibold text-slate-700">
                    <ImagePlus size={14} /> รูปภาพอุปกรณ์ (แสดงในมุมมองการ์ด)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageFile(e.target.files?.[0], "AST")}
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-[12px]"
                  />
                </div>
              </div>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-[13px] font-semibold text-slate-600"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleSaveNewItem}
                className="rounded-lg bg-navy-800 px-4 py-2 text-[13px] font-semibold text-white hover:bg-navy-900 disabled:opacity-50"
              >
                {addKind === "CONSUMABLE" ? "บันทึกวัสดุใหม่" : "บันทึกอุปกรณ์ & สร้าง QR"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Asset QR Code */}
      {qrAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[13px] font-bold text-slate-800">Asset QR Label</span>
              <button type="button" onClick={() => setQrAsset(null)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>
            <div className="flex justify-center py-2">
              <QrCodeSvg value={qrAsset.qrCode} size={180} />
            </div>
            <div className="mt-3 font-mono text-base font-bold text-navy-800">{qrAsset.assetCode}</div>
            <div className="text-[13px] font-semibold text-slate-700">{qrAsset.itemName}</div>
            <div className="mt-1 font-mono text-[12px] text-slate-500">
              SN: {qrAsset.serialNumber} · QR: {qrAsset.qrCode}
            </div>
            <div className="mt-4 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-lg bg-navy-800 px-4 py-2 text-[13px] font-semibold text-white hover:bg-navy-900"
              >
                พิมพ์สติ๊กเกอร์ QR
              </button>
              <button
                type="button"
                onClick={() => setQrAsset(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-[13px] font-semibold text-slate-600"
              >
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
