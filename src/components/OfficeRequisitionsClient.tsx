"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import {
  ArrowLeft,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Laptop,
  Layers,
  Package,
  PenTool,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  UserCheck,
  X,
  XCircle,
} from "lucide-react";
import { OFFICE_ASSET_STATUS, OFFICE_REQ_STATUS } from "@/lib/constants";
import {
  approveRequisitionAction,
  createRequisitionAction,
  issueInternalRequisitionAction,
  rejectRequisitionAction,
  returnAssetFromHolderAction,
} from "@/app/office/actions";

export type OfficeUserOption = {
  id: string;
  empCode: string;
  name: string;
  department: string;
  role: string;
};

export type ConsumableOption = {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  unitPrice: number;
  maintenanceType: string;
  imageUrl: string | null;
  location: string | null;
  qtyAvailable: number;
};

export type AvailableAssetOption = {
  id: string;
  assetCode: string;
  serialNumber: string;
  itemName: string;
  category: string;
  unit: string;
  unitPrice: number;
  maintenanceType: string;
  imageUrl: string | null;
  conditionNote: string | null;
};

type CartLine = { kind: "CONSUMABLE" | "ASSET"; id: string; qty: number };

type CartDetail = {
  key: string;
  kind: "CONSUMABLE" | "ASSET";
  id: string;
  code: string;
  name: string;
  subText: string;
  qty: number;
  unit: string;
  unitPrice: number;
  total: number;
  condition: string;
  maintenance: string;
  note: string;
  imageUrl: string | null;
  availableQty: number;
};

function fmtNum(n: number) {
  return n.toLocaleString("th-TH", { maximumFractionDigits: 2 });
}

export type InternalReqRow = {
  id: string;
  reqNo: string;
  requesterName: string;
  departmentName: string;
  purpose: string;
  status: string;
  statusReason: string | null;
  approvedByStep1: string | null;
  signedBy: string | null;
  signedAt: string | null;
  createdAt: string;
  items: {
    id: string;
    itemType: string;
    label: string;
    qtyRequested: number;
    qtyIssued: number;
    qtyReturned: number;
    unit: string;
  }[];
};

export type HeldAssetRow = {
  id: string;
  assetCode: string;
  serialNumber: string;
  itemName: string;
  status: string;
  conditionNote: string | null;
  holderId: string;
  holderName: string;
  holderDept: string;
  holderEmpCode: string;
};

type StatusFilterKey = "ALL" | "PENDING_APPROVAL" | "APPROVED" | "COMPLETED" | "REJECTED";
type TypeFilterKey = "ALL" | "CONSUMABLE" | "RETURNABLE_ASSET";

function getStatusDotMeta(status: string): { label: string; dotCls: string; textCls: string } {
  switch (status) {
    case "PENDING_APPROVAL":
      return { label: "รออนุมัติ", dotCls: "bg-sky-500", textCls: "text-slate-800" };
    case "APPROVED":
      return { label: "อยู่ระหว่างดำเนินการ", dotCls: "bg-amber-400", textCls: "text-slate-800" };
    case "ISSUED":
    case "RETURNED":
    case "PARTIAL_RETURNED":
      return { label: "เสร็จสิ้นสมบูรณ์", dotCls: "bg-emerald-500", textCls: "text-slate-800" };
    case "REJECTED":
    case "CANCELLED":
      return { label: "ไม่อนุมัติ", dotCls: "bg-rose-500", textCls: "text-slate-800" };
    default: {
      const fallback = OFFICE_REQ_STATUS[status];
      return { label: fallback?.label ?? status, dotCls: "bg-slate-400", textCls: "text-slate-700" };
    }
  }
}

function matchesStatusFilter(status: string, filter: StatusFilterKey): boolean {
  if (filter === "ALL") return true;
  if (filter === "PENDING_APPROVAL") return status === "PENDING_APPROVAL";
  if (filter === "APPROVED") return status === "APPROVED";
  if (filter === "COMPLETED") return status === "ISSUED" || status === "RETURNED" || status === "PARTIAL_RETURNED";
  if (filter === "REJECTED") return status === "REJECTED" || status === "CANCELLED";
  return true;
}

export function OfficeRequisitionsClient({
  users,
  consumables,
  availableAssets,
  requisitions,
  heldAssets,
}: {
  users: OfficeUserOption[];
  consumables: ConsumableOption[];
  availableAssets: AvailableAssetOption[];
  requisitions: InternalReqRow[];
  heldAssets: HeldAssetRow[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [tab, setTab] = useState<"REQ" | "HOLDERS">("REQ");
  const [statusFilter, setStatusFilter] = useState<StatusFilterKey>("ALL");
  const [typeFilter, setTypeFilter] = useState<TypeFilterKey>("ALL");
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Detail Modal
  const [detailReq, setDetailReq] = useState<InternalReqRow | null>(null);

  // Create Modal
  const [showCreate, setShowCreate] = useState(false);
  const [requesterId, setRequesterId] = useState(users[0]?.id ?? "");
  const [purpose, setPurpose] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [pickerTab, setPickerTab] = useState<"CONSUMABLE" | "ASSET">("CONSUMABLE");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [focusedKey, setFocusedKey] = useState<string | null>(null);
  const [showRecheck, setShowRecheck] = useState(false);

  // Issue / Digital Sign-off Modal
  const [issueReq, setIssueReq] = useState<InternalReqRow | null>(null);
  const [signedBy, setSignedBy] = useState("");

  // Reject Modal
  const [rejectReq, setRejectReq] = useState<InternalReqRow | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  // Return Asset Modal
  const [returnAsset, setReturnAsset] = useState<HeldAssetRow | null>(null);
  const [returnCondition, setReturnCondition] = useState<"AVAILABLE" | "DAMAGED">("AVAILABLE");
  const [returnNote, setReturnNote] = useState("");

  const flash = (type: "ok" | "err", text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 4000);
  };

  // Step 1: Filter by Item Type switcher
  const typeFilteredReqs = useMemo(() => {
    if (typeFilter === "ALL") return requisitions;
    return requisitions.filter((r) => r.items.some((it) => it.itemType === typeFilter));
  }, [requisitions, typeFilter]);

  // Step 2: Status counts based on active Item Type
  const statusCounts = useMemo(
    () => ({
      ALL: typeFilteredReqs.length,
      PENDING_APPROVAL: typeFilteredReqs.filter((r) => matchesStatusFilter(r.status, "PENDING_APPROVAL")).length,
      APPROVED: typeFilteredReqs.filter((r) => matchesStatusFilter(r.status, "APPROVED")).length,
      COMPLETED: typeFilteredReqs.filter((r) => matchesStatusFilter(r.status, "COMPLETED")).length,
      REJECTED: typeFilteredReqs.filter((r) => matchesStatusFilter(r.status, "REJECTED")).length,
    }),
    [typeFilteredReqs],
  );

  // Step 3: Filter by Status pill
  const visibleReqs = useMemo(
    () => typeFilteredReqs.filter((r) => matchesStatusFilter(r.status, statusFilter)),
    [typeFilteredReqs, statusFilter],
  );

  // ───────── Picker (Slide-over) helpers ─────────
  const conById = useMemo(() => new Map(consumables.map((c) => [c.id, c])), [consumables]);
  const astById = useMemo(() => new Map(availableAssets.map((a) => [a.id, a])), [availableAssets]);

  const sq = searchQuery.trim().toLowerCase();
  const pickerConsumables = consumables.filter(
    (c) => !sq || c.name.toLowerCase().includes(sq) || c.sku.toLowerCase().includes(sq) || c.category.toLowerCase().includes(sq),
  );
  const pickerAssets = availableAssets.filter(
    (a) =>
      !sq ||
      a.itemName.toLowerCase().includes(sq) ||
      a.assetCode.toLowerCase().includes(sq) ||
      a.serialNumber.toLowerCase().includes(sq) ||
      a.category.toLowerCase().includes(sq),
  );

  const cartLine = (kind: CartLine["kind"], id: string) => cart.find((l) => l.kind === kind && l.id === id);

  const addToCart = (kind: CartLine["kind"], id: string) => {
    setCart((prev) => (prev.some((l) => l.kind === kind && l.id === id) ? prev : [...prev, { kind, id, qty: 1 }]));
  };

  const toggleCart = (kind: CartLine["kind"], id: string) => {
    setCart((prev) =>
      prev.some((l) => l.kind === kind && l.id === id)
        ? prev.filter((l) => !(l.kind === kind && l.id === id))
        : [...prev, { kind, id, qty: 1 }],
    );
  };

  const removeFromCart = (kind: CartLine["kind"], id: string) => {
    setCart((prev) => prev.filter((l) => !(l.kind === kind && l.id === id)));
  };

  const setCartQty = (id: string, qty: number) => {
    setCart((prev) => prev.map((l) => (l.kind === "CONSUMABLE" && l.id === id ? { ...l, qty: Math.max(1, qty || 1) } : l)));
  };

  const toDetail = (line: CartLine): CartDetail | null => {
    if (line.kind === "CONSUMABLE") {
      const c = conById.get(line.id);
      if (!c) return null;
      return {
        key: `C:${c.id}`,
        kind: "CONSUMABLE",
        id: c.id,
        code: c.sku,
        name: c.name,
        subText: `${c.category} · ${c.location || "-"}`,
        qty: line.qty,
        unit: c.unit,
        unitPrice: c.unitPrice,
        total: line.qty * c.unitPrice,
        condition: "ไม่ต้องคืน",
        maintenance: c.maintenanceType,
        note: "-",
        imageUrl: c.imageUrl,
        availableQty: c.qtyAvailable,
      };
    }
    const a = astById.get(line.id);
    if (!a) return null;
    return {
      key: `A:${a.id}`,
      kind: "ASSET",
      id: a.id,
      code: a.assetCode,
      name: a.itemName,
      subText: `SN: ${a.serialNumber}`,
      qty: 1,
      unit: a.unit,
      unitPrice: a.unitPrice,
      total: a.unitPrice,
      condition: "ต้องคืน",
      maintenance: a.maintenanceType,
      note: a.conditionNote || "-",
      imageUrl: a.imageUrl,
      availableQty: 1,
    };
  };

  const cartDetails = cart.map(toDetail).filter((d): d is CartDetail => d !== null);
  const cartTotal = cartDetails.reduce((s, d) => s + d.total, 0);

  // การ์ดแสดงรายละเอียดสินค้าที่กำลังเลือก (Preview — แสดงรายการที่คลิก หรือรายการแรกของแท็บปัจจุบันอัตโนมัติ)
  const focusedDetail: CartDetail | null = (() => {
    if (focusedKey) {
      const [k, id] = focusedKey.split(":");
      const kind = k === "C" ? "CONSUMABLE" : "ASSET";
      const line = cartLine(kind, id) ?? { kind, id, qty: 1 };
      const detail = toDetail(line as CartLine);
      if (detail) return detail;
    }
    if (pickerTab === "CONSUMABLE" && pickerConsumables[0]) {
      const c = pickerConsumables[0];
      const line = cartLine("CONSUMABLE", c.id) ?? { kind: "CONSUMABLE", id: c.id, qty: 1 };
      return toDetail(line);
    }
    if (pickerTab === "ASSET" && pickerAssets[0]) {
      const a = pickerAssets[0];
      const line = cartLine("ASSET", a.id) ?? { kind: "ASSET", id: a.id, qty: 1 };
      return toDetail(line);
    }
    return null;
  })();

  const selectedRequester = users.find((u) => u.id === requesterId);
  const todayLabel = new Date().toLocaleDateString("th-TH", { day: "2-digit", month: "2-digit", year: "2-digit" });

  const openCreateDrawer = () => {
    setCart([]);
    setPurpose("");
    setSearchInput("");
    setSearchQuery("");
    setFocusedKey(null);
    setPickerTab("CONSUMABLE");
    setShowCreate(true);
  };

  const goToRecheck = () => {
    if (cart.length === 0) return flash("err", "กรุณาเลือกสินค้าอย่างน้อย 1 รายการ");
    if (!purpose.trim()) return flash("err", "กรุณาระบุวัตถุประสงค์การเบิก");
    setShowRecheck(true);
  };

  const handleCreate = () => {
    startTransition(async () => {
      const res = await createRequisitionAction({
        reqType: "INTERNAL",
        requesterId,
        purpose,
        consumables: cart.filter((l) => l.kind === "CONSUMABLE").map((l) => ({ itemId: l.id, qty: l.qty })),
        assetIds: cart.filter((l) => l.kind === "ASSET").map((l) => l.id),
      });
      if (!res.ok) return flash("err", res.error);
      setShowRecheck(false);
      setShowCreate(false);
      setPurpose("");
      setCart([]);
      flash("ok", `สร้างใบเบิกภายใน ${res.data?.reqNo} และจองสต็อก/ครุภัณฑ์สำเร็จ`);
      router.refresh();
    });
  };

  const handleApprove = (r: InternalReqRow) => {
    startTransition(async () => {
      const res = await approveRequisitionAction(r.id, "สมพร ใจดี");
      if (!res.ok) return flash("err", res.error);
      setDetailReq(null);
      flash("ok", `อนุมัติใบเบิก ${r.reqNo} เรียบร้อย — พร้อมจ่ายของ`);
      router.refresh();
    });
  };

  const handleReject = () => {
    if (!rejectReq) return;
    startTransition(async () => {
      const res = await rejectRequisitionAction(rejectReq.id, "สมพร ใจดี", rejectReason);
      if (!res.ok) return flash("err", res.error);
      setRejectReq(null);
      setDetailReq(null);
      setRejectReason("");
      flash("ok", `ไม่อนุมัติใบเบิก ${rejectReq.reqNo} และคืนยอดจองเรียบร้อย`);
      router.refresh();
    });
  };

  const handleIssue = () => {
    if (!issueReq) return;
    startTransition(async () => {
      const res = await issueInternalRequisitionAction(issueReq.id, signedBy, "อรทัย มั่นคง");
      if (!res.ok) return flash("err", res.error);
      setIssueReq(null);
      setDetailReq(null);
      setSignedBy("");
      flash("ok", `จ่ายของและลงนามรับของ (${issueReq.reqNo}) เรียบร้อย`);
      router.refresh();
    });
  };

  const handleReturnAsset = () => {
    if (!returnAsset) return;
    startTransition(async () => {
      const res = await returnAssetFromHolderAction(returnAsset.id, returnCondition, returnNote, "อรทัย มั่นคง");
      if (!res.ok) return flash("err", res.error);
      setReturnAsset(null);
      setReturnNote("");
      flash("ok", `รับคืนครุภัณฑ์ ${returnAsset.assetCode} เข้าคลังสำเร็จ`);
      router.refresh();
    });
  };

  // Group held assets by employee
  const byEmployee = new Map<string, { name: string; dept: string; empCode: string; assets: HeldAssetRow[] }>();
  for (const a of heldAssets) {
    const existing = byEmployee.get(a.holderId);
    if (existing) existing.assets.push(a);
    else byEmployee.set(a.holderId, { name: a.holderName, dept: a.holderDept, empCode: a.holderEmpCode, assets: [a] });
  }

  return (
    <div className="space-y-4">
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

      {/* Header Bar: Tabs + Type Switcher + Create Button */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center gap-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setTab("REQ")}
            className={clsx(
              "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13px] font-semibold transition",
              tab === "REQ" ? "bg-white text-navy-800 shadow-xs" : "text-slate-600 hover:text-slate-900",
            )}
          >
            <ClipboardList size={15} /> ใบเบิกของใช้ภายใน ({requisitions.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("HOLDERS")}
            className={clsx(
              "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13px] font-semibold transition",
              tab === "HOLDERS" ? "bg-white text-navy-800 shadow-xs" : "text-slate-600 hover:text-slate-900",
            )}
          >
            <UserCheck size={15} /> ทะเบียนผู้ถือครองทรัพย์สิน ({heldAssets.length} เครื่อง)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Type Switcher (ทั้งหมด / วัสดุสิ้นเปลือง / ครุภัณฑ์ต้องคืน) */}
          {tab === "REQ" && (
            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setTypeFilter("ALL")}
                className={clsx(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-semibold transition",
                  typeFilter === "ALL" ? "bg-white text-navy-800 shadow-xs" : "text-slate-500 hover:text-slate-800",
                )}
              >
                <Layers size={13} /> ทั้งหมด
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter("CONSUMABLE")}
                className={clsx(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-semibold transition",
                  typeFilter === "CONSUMABLE" ? "bg-white text-navy-800 shadow-xs" : "text-slate-500 hover:text-slate-800",
                )}
              >
                <Boxes size={13} /> วัสดุสิ้นเปลือง
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter("RETURNABLE_ASSET")}
                className={clsx(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-semibold transition",
                  typeFilter === "RETURNABLE_ASSET" ? "bg-white text-navy-800 shadow-xs" : "text-slate-500 hover:text-slate-800",
                )}
              >
                <Laptop size={13} /> ครุภัณฑ์ต้องคืน
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={openCreateDrawer}
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy-800 px-4 py-2 text-[13px] font-semibold text-white transition hover:bg-navy-900"
          >
            <Plus size={15} /> สร้างใบเบิกของใช้ภายใน
          </button>
        </div>
      </div>

      {/* Tab 1: Internal Requisitions — Status Bar + Table View */}
      {tab === "REQ" && (
        <div className="space-y-4">
          {/* Status Filter Pills (matching Mockup Image 2) */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { key: "ALL", label: `ทั้งหมด (${statusCounts.ALL})` },
                { key: "PENDING_APPROVAL", label: `รออนุมัติ (${statusCounts.PENDING_APPROVAL})` },
                { key: "APPROVED", label: `อยู่ระหว่างดำเนินการ (${statusCounts.APPROVED})` },
                { key: "COMPLETED", label: `เสร็จสิ้นสมบูรณ์ (${statusCounts.COMPLETED})` },
                { key: "REJECTED", label: `ไม่อนุมัติ (${statusCounts.REJECTED})` },
              ] as { key: StatusFilterKey; label: string }[]
            ).map((pill) => (
              <button
                key={pill.key}
                type="button"
                onClick={() => setStatusFilter(pill.key)}
                className={clsx(
                  "rounded-full border px-4 py-1.5 text-[13px] font-semibold transition",
                  statusFilter === pill.key
                    ? "border-navy-800 bg-navy-800 text-white shadow-xs"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                )}
              >
                {pill.label}
              </button>
            ))}
          </div>

          {/* Data Table */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1120px] text-left text-[14px]">
                <thead className="border-b border-slate-200 bg-slate-50/90 text-[13px] font-semibold text-slate-700">
                  <tr className="whitespace-nowrap">
                    <th className="w-16 px-4 py-3 text-center">ลำดับ</th>
                    <th className="px-4 py-3">เลขที่ใบเบิก</th>
                    <th className="px-4 py-3">วันที่ขอเบิก</th>
                    <th className="px-4 py-3">ชื่อผู้เบิก</th>
                    <th className="px-4 py-3 text-center">แผนก</th>
                    <th className="px-4 py-3">รายละเอียดเบิก</th>
                    <th className="px-4 py-3">สถานะ</th>
                    <th className="px-4 py-3">วัตถุประสงค์</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleReqs.map((r, index) => {
                    const st = getStatusDotMeta(r.status);
                    const hasCon = r.items.some((i) => i.itemType === "CONSUMABLE");
                    const hasAst = r.items.some((i) => i.itemType === "RETURNABLE_ASSET");
                    const firstItem = r.items[0];
                    const extraCount = Math.max(0, r.items.length - 1);

                    return (
                      <tr key={r.id} className="transition hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-4 py-3.5 text-center font-medium text-slate-500">
                          {index + 1}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <button
                            type="button"
                            onClick={() => setDetailReq(r)}
                            className="font-mono font-semibold text-sky-600 hover:text-sky-800 hover:underline"
                          >
                            {r.reqNo}
                          </button>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-[13px] text-slate-700">{r.createdAt}</td>
                        <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-900">{r.requesterName}</td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-center">
                          <span className="inline-flex rounded-md bg-sky-50 px-2.5 py-0.5 text-[12px] font-semibold text-sky-700">
                            {r.departmentName}
                          </span>
                        </td>
                        <td className="max-w-[280px] px-4 py-3.5">
                          <div className="truncate text-[13px] font-medium text-slate-800">
                            {firstItem
                              ? `${firstItem.label} (x${firstItem.qtyRequested} ${firstItem.unit})`
                              : "เบิกใช้ภายในแผนก"}
                            {extraCount > 0 && (
                              <span className="ml-1 text-[12px] font-semibold text-sky-700">+{extraCount} รายการ</span>
                            )}
                          </div>
                          <div className="mt-1 flex flex-wrap gap-1">
                            {hasCon && (
                              <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[11px] font-semibold text-sky-700">
                                วัสดุสิ้นเปลือง
                              </span>
                            )}
                            {hasAst && (
                              <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                                ครุภัณฑ์ต้องคืน
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <span className={clsx("inline-flex items-center gap-2 text-[13px] font-medium", st.textCls)}>
                            <span className={clsx("h-2 w-2 rounded-full", st.dotCls)} />
                            {st.label}
                          </span>
                        </td>
                        <td className="max-w-[220px] truncate px-4 py-3.5 text-[13px] text-slate-600" title={r.purpose}>
                          {r.purpose || "-"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {r.status === "PENDING_APPROVAL" && (
                              <>
                                <button
                                  type="button"
                                  disabled={isPending}
                                  onClick={() => handleApprove(r)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[12px] font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                                >
                                  <CheckCircle2 size={13} /> อนุมัติ
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRejectReq(r)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[12px] font-semibold text-rose-700 transition hover:bg-rose-100"
                                >
                                  <XCircle size={13} /> ไม่อนุมัติ
                                </button>
                              </>
                            )}
                            {r.status === "APPROVED" && (
                              <button
                                type="button"
                                onClick={() => {
                                  setIssueReq(r);
                                  setSignedBy(r.requesterName);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-navy-800 px-2.5 py-1 text-[12px] font-semibold text-white transition hover:bg-navy-900"
                              >
                                <PenTool size={13} /> จ่ายของ
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setDetailReq(r)}
                              title="ดูรายละเอียดใบเบิก"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700"
                            >
                              <Search size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {visibleReqs.length === 0 && (
                    <tr>
                      <td colSpan={9} className="px-4 py-12 text-center text-[13px] text-slate-400">
                        ไม่พบรายการใบเบิกตามเงื่อนไขที่เลือก
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Employee Asset Log */}
      {tab === "HOLDERS" && (
        <div className="space-y-4">
          {byEmployee.size === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-[13px] text-slate-500">
              ไม่มีครุภัณฑ์ที่อยู่ในการถือครองของพนักงานในขณะนี้
            </div>
          ) : (
            Array.from(byEmployee.entries()).map(([empId, grp]) => (
              <div key={empId} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-3">
                  <div>
                    <div className="text-[14px] font-bold text-slate-900">
                      {grp.name} <span className="font-mono text-[12px] font-normal text-slate-500">({grp.empCode})</span>
                    </div>
                    <div className="text-[12px] text-slate-500">แผนก {grp.dept} · ถือครอง {grp.assets.length} รายการ</div>
                  </div>
                  <span className="rounded-full bg-sky-100 px-2.5 py-1 text-[12px] font-semibold text-sky-800">
                    รองรับตรวจสอบคืนของเมื่อลาออก / ย้ายแผนก
                  </span>
                </div>
                <table className="w-full text-left text-[13px]">
                  <thead className="border-b border-slate-100 text-[12px] font-semibold text-slate-500">
                    <tr>
                      <th className="px-5 py-2.5">รหัสทรัพย์สิน</th>
                      <th className="px-5 py-2.5">ชื่อครุภัณฑ์</th>
                      <th className="px-5 py-2.5">Serial Number</th>
                      <th className="px-5 py-2.5">สถานะ</th>
                      <th className="px-5 py-2.5">หมายเหตุ</th>
                      <th className="px-5 py-2.5 text-right">รับคืนคลัง</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {grp.assets.map((a) => {
                      const st = OFFICE_ASSET_STATUS[a.status] ?? { label: a.status, cls: "bg-slate-100 text-slate-700" };
                      return (
                        <tr key={a.id}>
                          <td className="px-5 py-3 font-mono font-bold text-navy-800">{a.assetCode}</td>
                          <td className="px-5 py-3 font-semibold text-slate-800">{a.itemName}</td>
                          <td className="px-5 py-3 font-mono text-slate-600">{a.serialNumber}</td>
                          <td className="px-5 py-3">
                            <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${st.cls}`}>{st.label}</span>
                          </td>
                          <td className="px-5 py-3 text-slate-500">{a.conditionNote || "-"}</td>
                          <td className="px-5 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setReturnAsset(a);
                                setReturnCondition("AVAILABLE");
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[12px] font-semibold text-emerald-700 hover:bg-emerald-100"
                            >
                              <RotateCcw size={12} /> รับคืน (Check-in)
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ))
          )}
        </div>
      )}

      {/* Modal: Requisition Details (Magnifying Glass / ReqNo click) */}
      {detailReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[17px] font-bold text-navy-800">{detailReq.reqNo}</span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-[12px] font-semibold text-slate-800">
                    <span className={clsx("h-2 w-2 rounded-full", getStatusDotMeta(detailReq.status).dotCls)} />
                    {getStatusDotMeta(detailReq.status).label}
                  </span>
                </div>
                <div className="mt-1 text-[13px] text-slate-500">
                  ผู้เบิก: <span className="font-semibold text-slate-800">{detailReq.requesterName}</span> ({detailReq.departmentName}) · วันที่ {detailReq.createdAt}
                </div>
              </div>
              <button type="button" onClick={() => setDetailReq(null)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 text-[13px]">
              <div className="rounded-xl bg-slate-50 p-3.5">
                <div className="text-[12px] font-semibold text-slate-500">วัตถุประสงค์การเบิก</div>
                <div className="mt-0.5 font-medium text-slate-900">{detailReq.purpose || "-"}</div>
                {detailReq.approvedByStep1 && (
                  <div className="mt-2 text-[12px] text-slate-600">ผู้อนุมัติ: {detailReq.approvedByStep1}</div>
                )}
                {detailReq.signedBy && (
                  <div className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 text-[12px] font-semibold text-emerald-700">
                    <PenTool size={12} /> ลงนามรับของ (Digital Sign-off): {detailReq.signedBy} ({detailReq.signedAt})
                  </div>
                )}
                {detailReq.statusReason && (
                  <div className="mt-1.5 text-[12px] font-semibold text-rose-600">เหตุผลไม่อนุมัติ: {detailReq.statusReason}</div>
                )}
              </div>

              <div>
                <div className="mb-2 text-[13px] font-bold text-slate-800">รายการเบิกทั้งหมด ({detailReq.items.length} รายการ)</div>
                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <table className="w-full text-left text-[13px]">
                    <thead className="bg-slate-50 text-[12px] font-semibold text-slate-600">
                      <tr>
                        <th className="w-12 px-3 py-2 text-center">#</th>
                        <th className="px-3 py-2">ประเภท</th>
                        <th className="px-3 py-2">รายการสินค้า / ครุภัณฑ์</th>
                        <th className="px-3 py-2 text-right">จำนวนขอเบิก</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {detailReq.items.map((it, idx) => (
                        <tr key={it.id}>
                          <td className="px-3 py-2.5 text-center text-slate-500">{idx + 1}</td>
                          <td className="px-3 py-2.5">
                            <span
                              className={clsx(
                                "rounded px-2 py-0.5 text-[11px] font-semibold",
                                it.itemType === "CONSUMABLE"
                                  ? "bg-sky-50 text-sky-700"
                                  : "bg-indigo-50 text-indigo-700",
                              )}
                            >
                              {it.itemType === "CONSUMABLE" ? "วัสดุสิ้นเปลือง (ตัดสต็อก)" : "ครุภัณฑ์ (ต้องคืน)"}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 font-medium text-slate-900">{it.label}</td>
                          <td className="px-3 py-2.5 text-right font-semibold text-slate-800">
                            {it.qtyRequested} {it.unit}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
              {detailReq.status === "PENDING_APPROVAL" && (
                <>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleApprove(detailReq)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <CheckCircle2 size={14} /> อนุมัติใบเบิก
                  </button>
                  <button
                    type="button"
                    onClick={() => setRejectReq(detailReq)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-[13px] font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <XCircle size={14} /> ไม่อนุมัติ
                  </button>
                </>
              )}
              {detailReq.status === "APPROVED" && (
                <button
                  type="button"
                  onClick={() => {
                    setIssueReq(detailReq);
                    setSignedBy(detailReq.requesterName);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-navy-800 px-4 py-2 text-[13px] font-semibold text-white hover:bg-navy-900"
                >
                  <PenTool size={14} /> จ่ายของ & เซ็นรับ (Sign-off)
                </button>
              )}
              <button
                type="button"
                onClick={() => setDetailReq(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-[13px] font-semibold text-slate-600 hover:bg-slate-50"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Slide-over Drawer (ขวา): สร้างรายการเบิกสินค้า (Step 1: ค้นหา → เลือกสินค้า → กดบันทึก) */}
      {showCreate && !showRecheck && (
        <div className="drawer-overlay fixed inset-0 z-50 flex justify-end bg-slate-900/45">
          <div className="drawer-panel flex h-full w-full max-w-[960px] flex-col bg-white shadow-2xl">
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-[20px] font-bold text-slate-900">สร้างรายการเบิกสินค้า</h3>
                <p className="text-[12px] text-slate-500">
                  ค้นหาสินค้า → กดเลือกสินค้า (เลือกผสมได้ทั้งวัสดุสิ้นเปลืองและครุภัณฑ์ต้องคืน) → กดบันทึกเพื่อตรวจสอบอีกรอบ
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            {/* Drawer Scrollable Body */}
            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
              {/* ผู้ขอเบิก & วัตถุประสงค์ */}
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-slate-600">พนักงานผู้ขอเบิก</label>
                  <select
                    value={requesterId}
                    onChange={(e) => setRequesterId(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[14px]"
                  >
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.department})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-slate-600">วัตถุประสงค์การเบิก *</label>
                  <input
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    placeholder="เช่น เบิกใช้ภายในแผนก / โครงการใหม่"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[14px]"
                  />
                </div>
              </div>

              {/* Search Bar + Search Button */}
              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-slate-600">ค้นหาสินค้า</label>
                <div className="flex gap-2.5">
                  <div className="relative flex-1">
                    <input
                      value={searchInput}
                      onChange={(e) => {
                        setSearchInput(e.target.value);
                        setSearchQuery(e.target.value);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") setSearchQuery(searchInput);
                      }}
                      placeholder="พิมพ์ชื่อสินค้า, รหัสอุปกรณ์ (SKU / Asset), Serial Number..."
                      className="w-full rounded-lg border border-slate-200 px-3.5 py-2 pr-9 text-[14px] focus:border-sky-600 focus:outline-none"
                    />
                    {searchInput && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchInput("");
                          setSearchQuery("");
                        }}
                        className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                        title="ล้างคำค้นหา"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSearchQuery(searchInput)}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#0b6bcb] px-5 py-2 text-[14px] font-semibold text-white shadow-xs transition hover:bg-sky-700"
                  >
                    <Search size={16} /> ค้นหา
                  </button>
                </div>
              </div>

              {/* Type Switcher Pills */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setPickerTab("CONSUMABLE");
                      setFocusedKey(null);
                    }}
                    className={clsx(
                      "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-[13px] font-semibold transition",
                      pickerTab === "CONSUMABLE" ? "bg-white text-sky-700 shadow-xs" : "text-slate-600 hover:text-slate-900",
                    )}
                  >
                    <Boxes size={14} /> วัสดุสิ้นเปลือง (Consumables · {pickerConsumables.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPickerTab("ASSET");
                      setFocusedKey(null);
                    }}
                    className={clsx(
                      "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-[13px] font-semibold transition",
                      pickerTab === "ASSET" ? "bg-white text-sky-700 shadow-xs" : "text-slate-600 hover:text-slate-900",
                    )}
                  >
                    <Laptop size={14} /> ครุภัณฑ์ต้องคืน (Returnable Assets · {pickerAssets.length})
                  </button>
                </div>

                <span className="text-[12px] font-medium text-slate-500">
                  {sq ? `ผลการค้นหา "${searchQuery.trim()}"` : "แสดงสินค้าทั้งหมด"}
                </span>
              </div>

              {/* Product Cards Area: แสดงการ์ดผลลัพธ์เมื่อค้นหา หรือแสดงสินค้าทั้งหมดเมื่อไม่ได้ค้นหา + ปุ่มกดเลือก */}
              <div className="max-h-[300px] space-y-2.5 overflow-y-auto pr-1">
                {pickerTab === "CONSUMABLE" ? (
                  pickerConsumables.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 py-8 text-center text-[13px] text-slate-400">
                      ไม่พบวัสดุสิ้นเปลืองที่ตรงกับคำค้นหา
                    </div>
                  ) : (
                    pickerConsumables.map((c) => {
                      const picked = cartLine("CONSUMABLE", c.id);
                      const qty = picked?.qty ?? 1;
                      const outOfStock = c.qtyAvailable <= 0;
                      return (
                        <div
                          key={c.id}
                          className={clsx(
                            "rounded-2xl border bg-white p-3.5 transition",
                            picked ? "border-sky-400 bg-sky-50/30 shadow-xs" : "border-slate-200 hover:border-sky-200",
                          )}
                        >
                          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                            {c.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={c.imageUrl}
                                alt={c.name}
                                className="h-24 w-36 shrink-0 rounded-xl border border-slate-200 object-cover"
                              />
                            ) : (
                              <div className="flex h-24 w-36 shrink-0 flex-col items-center justify-center rounded-xl border border-sky-100 bg-gradient-to-br from-sky-50 via-blue-50 to-indigo-50 p-2 text-center text-sky-800">
                                <Package size={26} strokeWidth={1.6} />
                                <span className="mt-1 font-mono text-[11px] font-semibold">{c.sku}</span>
                              </div>
                            )}

                            <div className="grid flex-1 grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-4">
                              <div>
                                <div className="text-[11px] font-semibold text-sky-700">ชื่อสินค้า</div>
                                <div className="mt-0.5 text-[13px] font-semibold text-slate-900">{c.name}</div>
                              </div>
                              <div>
                                <div className="text-[11px] font-semibold text-sky-700">รหัสอุปกรณ์</div>
                                <div className="mt-0.5 font-mono text-[13px] font-medium text-slate-900">{c.sku}</div>
                              </div>
                              <div>
                                <div className="text-[11px] font-semibold text-sky-700">จำนวนคงเหลือ</div>
                                <div className="mt-0.5 text-[13px] font-semibold text-emerald-700">
                                  {fmtNum(c.qtyAvailable)}
                                </div>
                              </div>
                              <div>
                                <div className="text-[11px] font-semibold text-sky-700">ราคา/หน่วย</div>
                                <div className="mt-0.5 text-[13px] font-semibold text-slate-900">{fmtNum(c.unitPrice)}</div>
                              </div>

                              <div>
                                <div className="text-[11px] font-semibold text-sky-700">หน่วยนับ</div>
                                <div className="mt-0.5 text-[13px] text-slate-900">{c.unit}</div>
                              </div>
                              <div>
                                <div className="text-[11px] font-semibold text-sky-700">การบำรุงรักษา</div>
                                <div className="mt-0.5 text-[13px] text-slate-900">{c.maintenanceType}</div>
                              </div>
                              <div>
                                <div className="text-[11px] font-semibold text-sky-700">เงื่อนไขการเบิก/คืน</div>
                                <div className="mt-0.5 text-[13px] font-semibold text-slate-900">ไม่ต้องคืน</div>
                              </div>
                              <div>
                                <div className="text-[11px] font-semibold text-sky-700">มูลค่ารวม</div>
                                <div className="mt-0.5 text-[13px] font-bold text-navy-800">{fmtNum(qty * c.unitPrice)}</div>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center justify-end sm:flex-col sm:items-end">
                              <button
                                type="button"
                                disabled={outOfStock}
                                onClick={() => toggleCart("CONSUMABLE", c.id)}
                                className={clsx(
                                  "inline-flex items-center gap-1 rounded-lg px-3.5 py-2 text-[13px] font-semibold transition",
                                  picked
                                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                                    : outOfStock
                                      ? "cursor-not-allowed bg-slate-100 text-slate-400"
                                      : "bg-[#0b6bcb] text-white hover:bg-sky-700",
                                )}
                              >
                                {picked ? "✓ เลือกแล้ว" : outOfStock ? "หมดสต็อก" : "+ เลือก"}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )
                ) : pickerAssets.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 py-8 text-center text-[13px] text-slate-400">
                    ไม่พบครุภัณฑ์สถานะพร้อมเบิกที่ตรงกับคำค้นหา
                  </div>
                ) : (
                  pickerAssets.map((a) => {
                    const picked = Boolean(cartLine("ASSET", a.id));
                    return (
                      <div
                        key={a.id}
                        className={clsx(
                          "rounded-2xl border bg-white p-3.5 transition",
                          picked ? "border-indigo-400 bg-indigo-50/30 shadow-xs" : "border-slate-200 hover:border-sky-200",
                        )}
                      >
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                          {a.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={a.imageUrl}
                              alt={a.itemName}
                              className="h-24 w-36 shrink-0 rounded-xl border border-slate-200 object-cover"
                            />
                          ) : (
                            <div className="flex h-24 w-36 shrink-0 flex-col items-center justify-center rounded-xl border border-indigo-100 bg-gradient-to-br from-slate-800 via-navy-800 to-indigo-900 p-2 text-center text-white">
                              <Laptop size={26} strokeWidth={1.6} />
                              <span className="mt-1 font-mono text-[11px] font-semibold opacity-90">{a.assetCode}</span>
                            </div>
                          )}

                          <div className="grid flex-1 grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-4">
                            <div>
                              <div className="text-[11px] font-semibold text-sky-700">ชื่อสินค้า</div>
                              <div className="mt-0.5 text-[13px] font-semibold text-slate-900">{a.itemName}</div>
                            </div>
                            <div>
                              <div className="text-[11px] font-semibold text-sky-700">รหัสอุปกรณ์</div>
                              <div className="mt-0.5 font-mono text-[13px] font-medium text-slate-900">{a.assetCode}</div>
                            </div>
                            <div>
                              <div className="text-[11px] font-semibold text-sky-700">จำนวน</div>
                              <div className="mt-0.5 text-[13px] font-semibold text-slate-900">1</div>
                            </div>
                            <div>
                              <div className="text-[11px] font-semibold text-sky-700">ราคา/หน่วย</div>
                              <div className="mt-0.5 text-[13px] font-semibold text-slate-900">{fmtNum(a.unitPrice)}</div>
                            </div>

                            <div>
                              <div className="text-[11px] font-semibold text-sky-700">หน่วยนับ</div>
                              <div className="mt-0.5 text-[13px] text-slate-900">{a.unit}</div>
                            </div>
                            <div>
                              <div className="text-[11px] font-semibold text-sky-700">การบำรุงรักษา</div>
                              <div className="mt-0.5 text-[13px] text-slate-900">{a.maintenanceType}</div>
                            </div>
                            <div>
                              <div className="text-[11px] font-semibold text-sky-700">เงื่อนไขการเบิก/คืน</div>
                              <div className="mt-0.5 text-[13px] font-semibold text-indigo-700">ต้องคืน</div>
                            </div>
                            <div>
                              <div className="text-[11px] font-semibold text-sky-700">มูลค่ารวม</div>
                              <div className="mt-0.5 text-[13px] font-bold text-navy-800">{fmtNum(a.unitPrice)}</div>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center justify-end sm:flex-col sm:items-end">
                            <button
                              type="button"
                              onClick={() => toggleCart("ASSET", a.id)}
                              className={clsx(
                                "inline-flex items-center gap-1 rounded-lg px-3.5 py-2 text-[13px] font-semibold transition",
                                picked
                                  ? "bg-emerald-600 text-white hover:bg-emerald-700"
                                  : "bg-[#0b6bcb] text-white hover:bg-sky-700",
                              )}
                            >
                              {picked ? "✓ เลือกแล้ว" : "+ เลือก"}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Selected Items Table (ตารางด้านล่างสำหรับสินค้าที่เลือกไว้เท่านั้น) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-[14px] font-bold text-slate-900">
                    รายการสินค้าที่เลือกไว้ ({cartDetails.length} รายการ)
                  </h4>
                  {cartDetails.length > 0 && (
                    <span className="text-[13px] font-bold text-[#0b6bcb]">รวมมูลค่า ฿{fmtNum(cartTotal)}</span>
                  )}
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  {cartDetails.length === 0 ? (
                    <div className="px-4 py-8 text-center text-[13px] text-slate-400">
                      ยังไม่ได้เลือกสินค้า — ค้นหาหรือดูรายการด้านบน แล้วกดปุ่ม <span className="font-semibold text-sky-700">+ เลือก</span> เพื่อเพิ่มลงตารางนี้
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[820px] text-left text-[13px]">
                        <thead className="border-b border-slate-200 bg-slate-50 text-[12px] font-semibold text-slate-600">
                          <tr className="whitespace-nowrap">
                            <th className="w-12 px-3.5 py-2.5 text-center">ลำดับ</th>
                            <th className="px-3.5 py-2.5">รหัสอุปกรณ์</th>
                            <th className="px-3.5 py-2.5">ชื่อสินค้า / รุ่น</th>
                            <th className="px-3.5 py-2.5 text-center">จำนวน</th>
                            <th className="px-3.5 py-2.5">หน่วยนับ</th>
                            <th className="px-3.5 py-2.5 text-right">ราคา/หน่วย</th>
                            <th className="px-3.5 py-2.5 text-right">มูลค่ารวม</th>
                            <th className="px-3.5 py-2.5">การบำรุงรักษา</th>
                            <th className="px-3.5 py-2.5">เงื่อนไขการเบิก/คืน</th>
                            <th className="px-3.5 py-2.5 text-center">ลบ</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {cartDetails.map((d, idx) => (
                            <tr key={d.key} className="hover:bg-slate-50/70">
                              <td className="whitespace-nowrap px-3.5 py-2.5 text-center font-medium text-slate-500">
                                {idx + 1}
                              </td>
                              <td className="whitespace-nowrap px-3.5 py-2.5 font-mono font-bold text-navy-800">{d.code}</td>
                              <td className="min-w-[190px] px-3.5 py-2.5">
                                <div className="font-semibold text-slate-900">{d.name}</div>
                                <div className="text-[11px] text-slate-500">{d.subText}</div>
                              </td>
                              <td className="whitespace-nowrap px-3.5 py-2.5 text-center">
                                {d.kind === "CONSUMABLE" ? (
                                  <input
                                    type="number"
                                    min={1}
                                    max={Math.max(1, d.availableQty)}
                                    value={d.qty}
                                    onChange={(e) =>
                                      setCartQty(
                                        d.id,
                                        Math.min(Math.max(1, Number(e.target.value) || 1), Math.max(1, d.availableQty)),
                                      )
                                    }
                                    className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center font-semibold"
                                  />
                                ) : (
                                  <span className="font-semibold text-slate-900">1</span>
                                )}
                              </td>
                              <td className="whitespace-nowrap px-3.5 py-2.5 text-slate-600">{d.unit}</td>
                              <td className="whitespace-nowrap px-3.5 py-2.5 text-right text-slate-800">
                                ฿{fmtNum(d.unitPrice)}
                              </td>
                              <td className="whitespace-nowrap px-3.5 py-2.5 text-right font-bold text-navy-800">
                                ฿{fmtNum(d.total)}
                              </td>
                              <td className="whitespace-nowrap px-3.5 py-2.5 text-slate-600">{d.maintenance}</td>
                              <td className="whitespace-nowrap px-3.5 py-2.5">
                                <span
                                  className={clsx(
                                    "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                                    d.kind === "ASSET"
                                      ? "border border-indigo-200 bg-indigo-50 text-indigo-700"
                                      : "bg-slate-100 text-slate-700",
                                  )}
                                >
                                  {d.condition}
                                </span>
                              </td>
                              <td className="whitespace-nowrap px-3.5 py-2.5 text-center">
                                <button
                                  type="button"
                                  onClick={() => removeFromCart(d.kind, d.id)}
                                  title="ลบออกจากรายการที่เลือก"
                                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Drawer Footer (ปุ่มคู่ล่างสุดตามภาพที่ 1: ย้อนกลับ | บันทึก) */}
            <div className="grid grid-cols-2 gap-3 border-t border-slate-200 bg-white px-6 py-4">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-xl border border-slate-200 bg-white py-2.5 text-[14px] font-semibold text-sky-700 transition hover:bg-slate-50"
              >
                ย้อนกลับ
              </button>
              <button
                type="button"
                onClick={goToRecheck}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b6bcb] py-2.5 text-[14px] font-semibold text-white shadow-sm transition hover:bg-sky-700"
              >
                <ClipboardCheck size={16} /> บันทึก ({cartDetails.length} รายการ)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step 2 Recheck Confirmation Modal (หน้าภาพที่ 2: กดยืนยันอีกรอบเพื่อ Recheck) */}
      {showCreate && showRecheck && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            {/* Top Title */}
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h3 className="text-[20px] font-bold text-slate-900">
                รายการเบิก : <span className="text-[#0b6bcb]">ตรวจสอบรายการก่อนยืนยัน (Recheck)</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowRecheck(false)}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {/* Summary Strip (วันที่ขอเบิก | ชื่อผู้เบิก | แผนก | รายละเอียด — ตามภาพที่ 2) */}
              <div className="grid grid-cols-2 gap-4 rounded-xl bg-sky-50/70 px-5 py-4 sm:grid-cols-4">
                <div>
                  <div className="text-[12px] font-semibold text-sky-700">วันที่ขอเบิก</div>
                  <div className="mt-1 text-[14px] font-semibold text-slate-900">{todayLabel}</div>
                </div>
                <div>
                  <div className="text-[12px] font-semibold text-sky-700">ชื่อผู้เบิก</div>
                  <div className="mt-1 text-[14px] font-semibold text-slate-900">{selectedRequester?.name || "-"}</div>
                </div>
                <div>
                  <div className="text-[12px] font-semibold text-sky-700">แผนก</div>
                  <div className="mt-1 text-[14px] font-semibold text-slate-900">{selectedRequester?.department || "-"}</div>
                </div>
                <div>
                  <div className="text-[12px] font-semibold text-sky-700">รายละเอียด</div>
                  <div className="mt-1 text-[14px] font-semibold text-slate-900">{purpose}</div>
                </div>
              </div>

              {/* Recheck Items Table (ตามภาพที่ 2) */}
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full min-w-[920px] text-left text-[13px]">
                  <thead className="bg-slate-50 text-[12px] font-semibold text-slate-700">
                    <tr className="whitespace-nowrap">
                      <th className="px-4 py-3">ลำดับ</th>
                      <th className="px-4 py-3">รหัสอุปกรณ์</th>
                      <th className="px-4 py-3">ชื่ออุปกรณ์</th>
                      <th className="px-4 py-3 text-center">จำนวน</th>
                      <th className="px-4 py-3">หน่วย</th>
                      <th className="px-4 py-3 text-right">ราคา/หน่วย</th>
                      <th className="px-4 py-3 text-right">มูลค่าเบิก</th>
                      <th className="px-4 py-3">เงื่อนไขการเบิก/คืน</th>
                      <th className="px-4 py-3">การบำรุงรักษา</th>
                      <th className="px-4 py-3">หมายเหตุ</th>
                      <th className="px-4 py-3 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {cartDetails.map((d, idx) => (
                      <tr key={d.key} className="hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-700">
                          {String(idx + 1).padStart(2, "0")}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-mono font-bold text-slate-900">{d.code}</td>
                        <td className="min-w-[200px] px-4 py-3">
                          <div className="font-semibold text-slate-900">{d.name}</div>
                          <div className="text-[11px] text-slate-500">{d.subText}</div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-center font-semibold text-slate-900">{d.qty}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-700">{d.unit}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-slate-800">
                          {fmtNum(d.unitPrice)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-bold text-slate-900">
                          {fmtNum(d.total)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-800">{d.condition}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-700">{d.maintenance}</td>
                        <td className="max-w-[160px] truncate px-4 py-3 text-slate-500">{d.note}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-center">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              title="กลับไปดูรายละเอียดสินค้านี้"
                              onClick={() => {
                                setPickerTab(d.kind === "CONSUMABLE" ? "CONSUMABLE" : "ASSET");
                                setFocusedKey(d.key);
                                setShowRecheck(false);
                              }}
                              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-sky-700"
                            >
                              <Search size={15} />
                            </button>
                            {cartDetails.length > 1 && (
                              <button
                                type="button"
                                title="นำรายการนี้ออก"
                                onClick={() => removeFromCart(d.kind, d.id)}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-slate-50/80 font-bold text-slate-900">
                      <td colSpan={6} className="px-4 py-3 text-right">
                        รวมมูลค่าเบิกทั้งหมด ({cartDetails.length} รายการ)
                      </td>
                      <td className="px-4 py-3 text-right text-[#0b6bcb]">฿{fmtNum(cartTotal)}</td>
                      <td colSpan={4} />
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Bottom Dual Buttons (ตามภาพที่ 2: ย้อนกลับ | ยืนยัน) */}
            <div className="grid grid-cols-2 gap-4 border-t border-slate-200 bg-white px-6 py-4">
              <button
                type="button"
                onClick={() => setShowRecheck(false)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-3 text-[14px] font-semibold text-sky-700 transition hover:bg-slate-50"
              >
                <ArrowLeft size={15} /> ย้อนกลับ
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleCreate}
                className="rounded-xl bg-[#0b6bcb] py-3 text-[14px] font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-50"
              >
                {isPending ? "กำลังบันทึกใบเบิก..." : "ยืนยัน"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Digital Sign-off */}
      {issueReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-[16px] font-bold text-slate-900">ยืนยันจ่ายของ & ลงนามรับของ (Digital Sign-off)</h3>
              <button type="button" onClick={() => setIssueReq(null)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>
            <p className="mb-3 text-[13px] text-slate-600">
              ใบเบิก <span className="font-mono font-bold text-navy-800">{issueReq.reqNo}</span> — ระบบจะตัดยอดวัสดุสิ้นเปลืองออกจากคลังถาวร และผูกชื่อผู้ถือครองครุภัณฑ์ให้อัตโนมัติ
            </p>
            <div className="text-[13px]">
              <label className="mb-1 block font-semibold text-slate-700">ลงชื่อผู้รับของ (Digital Signature) *</label>
              <input
                value={signedBy}
                onChange={(e) => setSignedBy(e.target.value)}
                placeholder="พิมพ์ชื่อ-สกุลผู้รับของ"
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setIssueReq(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-[13px] font-semibold text-slate-600">
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleIssue}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                ยืนยันจ่ายของและตัดสต็อก
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Reject */}
      {rejectReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-[16px] font-bold text-rose-700">ไม่อนุมัติใบเบิก {rejectReq.reqNo}</h3>
              <button type="button" onClick={() => setRejectReq(null)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>
            <div className="text-[13px]">
              <label className="mb-1 block font-semibold text-slate-700">ระบุเหตุผลที่ไม่อนุมัติ *</label>
              <textarea
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="เช่น เกินโควต้าประจำเดือนของแผนก"
                className="w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setRejectReq(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-[13px] font-semibold text-slate-600">
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleReject}
                className="rounded-lg bg-rose-600 px-4 py-2 text-[13px] font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                ยืนยันไม่อนุมัติ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Return Asset (Check-in) */}
      {returnAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-[16px] font-bold text-slate-900">รับคืนครุภัณฑ์เข้าคลัง (Check-in)</h3>
              <button type="button" onClick={() => setReturnAsset(null)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>
            <div className="mb-3 rounded-xl bg-slate-50 p-3 text-[13px]">
              <div className="font-bold text-navy-800">
                {returnAsset.assetCode} — {returnAsset.itemName}
              </div>
              <div className="text-slate-500">ผู้คืน: {returnAsset.holderName} ({returnAsset.holderDept})</div>
            </div>
            <div className="space-y-3 text-[13px]">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">สภาพทรัพย์สินตอนรับคืน</label>
                <select
                  value={returnCondition}
                  onChange={(e) => setReturnCondition(e.target.value as "AVAILABLE" | "DAMAGED")}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                >
                  <option value="AVAILABLE">สภาพปกติ — เปลี่ยนเป็นพร้อมเบิก (AVAILABLE)</option>
                  <option value="DAMAGED">พบความชำรุด — เปลี่ยนเป็นชำรุด (DAMAGED)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">หมายเหตุการตรวจรับคืน</label>
                <input
                  value={returnNote}
                  onChange={(e) => setReturnNote(e.target.value)}
                  placeholder="เช่น อุปกรณ์และสายชาร์จครบถ้วน"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setReturnAsset(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-[13px] font-semibold text-slate-600">
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleReturnAsset}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                ยืนยันรับคืนเข้าคลัง
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
