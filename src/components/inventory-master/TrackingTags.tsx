"use client";

import type { ItemTrackingType } from "@/lib/inventoryItemMasterMock";

export function TrackingTags({ type }: { type: ItemTrackingType }) {
  if (type === "SERIAL") {
    return (
      <span className="inline-flex items-center rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
        S/N
      </span>
    );
  }
  if (type === "LOT") {
    return (
      <span className="inline-flex items-center rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
        Lot
      </span>
    );
  }
  if (type === "LOT_EXPIRY") {
    return (
      <span className="inline-flex items-center gap-1">
        <span className="inline-flex items-center rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
          Lot
        </span>
        <span className="inline-flex items-center rounded-md border border-purple-200 bg-purple-50 px-2 py-0.5 text-[11px] font-semibold text-purple-700">
          Exp
        </span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
      None
    </span>
  );
}

export const TRACKING_LABEL_MAP: Record<ItemTrackingType, string> = {
  SERIAL: "Serial Number (S/N — ติดตามรายชิ้น)",
  LOT: "Lot Number (ควบคุม Lot การผลิต)",
  LOT_EXPIRY: "Lot + Expiry Date (ควบคุม Lot และวันหมดอายุ FEFO)",
  NONE: "None (ไม่บังคับติดตามรายชิ้น / Lot)",
};
