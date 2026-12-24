import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Boxes,
  ClipboardList,
  Download,
  Laptop,
  QrCode,
  Wrench,
} from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { prisma } from "@/lib/prisma";
import { thDate } from "@/lib/format";
import { OFFICE_ASSET_STATUS, OFFICE_PRIORITY, OFFICE_REPAIR_STATUS, OFFICE_REQ_STATUS } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function OfficeDashboardPage() {
  const [consumables, assets, requisitions, repairs] = await Promise.all([
    prisma.officeItem.findMany({ where: { itemType: "CONSUMABLE" }, orderBy: { sku: "asc" } }),
    prisma.officeAsset.findMany({ include: { item: true, currentHolder: true }, orderBy: { assetCode: "asc" } }),
    prisma.officeRequisition.findMany({
      include: { requester: true, items: { include: { item: true, asset: { include: { item: true } } } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.officeRepairTicket.findMany({
      include: { asset: { include: { item: true } }, reporter: true, technician: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const now = new Date();
  const lowStockItems = consumables.filter((c) => c.qtyOnHand <= c.minStock);
  const availAssets = assets.filter((a) => a.status === "AVAILABLE").length;
  const pendingReqs = requisitions.filter((r) => ["PENDING_APPROVAL", "APPROVED"].includes(r.status)).length;
  const overdueGatePasses = requisitions.filter(
    (r) =>
      r.reqType === "EXTERNAL_GATE_PASS" &&
      (r.status === "OVERDUE" || (r.status === "ISSUED" && r.dueDate && r.dueDate < now)),
  );
  const openRepairs = repairs.filter((t) => !["COMPLETED", "CLOSED"].includes(t.status));

  // Pastel chart 1: ยอดเบิกรายแผนก
  const deptMap = new Map<string, number>();
  for (const r of requisitions) {
    deptMap.set(r.departmentName, (deptMap.get(r.departmentName) ?? 0) + 1);
  }
  const deptEntries = Array.from(deptMap.entries()).sort((a, b) => b[1] - a[1]);
  const maxDept = Math.max(1, ...deptEntries.map(([, v]) => v));
  const pastelBars = ["bg-sky-300", "bg-indigo-300", "bg-emerald-300", "bg-amber-300", "bg-rose-300", "bg-violet-300"];

  // Pastel chart 2: สถานะครุภัณฑ์รายชิ้น
  const assetStatusKeys = ["AVAILABLE", "IN_USE", "EXTERNAL_USE", "RESERVED", "UNDER_REPAIR", "DAMAGED"] as const;
  const assetStatusCounts = assetStatusKeys.map((k) => ({
    key: k,
    label: OFFICE_ASSET_STATUS[k]?.label ?? k,
    count: assets.filter((a) => a.status === k).length,
    barColor:
      k === "AVAILABLE"
        ? "bg-emerald-300"
        : k === "IN_USE"
          ? "bg-sky-300"
          : k === "EXTERNAL_USE"
            ? "bg-indigo-300"
            : k === "RESERVED"
              ? "bg-amber-300"
              : k === "UNDER_REPAIR"
                ? "bg-orange-300"
                : "bg-rose-300",
  }));
  const maxAssetStatus = Math.max(1, ...assetStatusCounts.map((x) => x.count));

  return (
    <div className="min-h-screen bg-slate-50">
      <TopBar title="ภาพรวมระบบเบิกสำนักงาน (Office Dashboard)" subtitle="สรุปยอดคลังวัสดุ ครุภัณฑ์ Gate Pass และงานแจ้งซ่อม" />

      <main className="mx-auto max-w-[1440px] space-y-6 p-6">
        {/* Header + Export CSV */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div>
            <h1 className="text-lg font-bold text-slate-900">ระบบเบิกสำนักงาน · คลังวัสดุ · ครุภัณฑ์ · Gate Pass & แจ้งซ่อม</h1>
            <p className="mt-0.5 text-xs text-slate-500">
              แยกการทำงานชัดเจนระหว่าง <span className="font-semibold text-sky-700">วัสดุสิ้นเปลือง (Consumable)</span> และ{" "}
              <span className="font-semibold text-indigo-700">ครุภัณฑ์ต้องคืน (Returnable Asset)</span> แบบ Real-time
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/api/export/office?type=inventory"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download size={14} /> CSV คลังวัสดุ
            </a>
            <a
              href="/api/export/office?type=assets"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download size={14} /> CSV ครุภัณฑ์
            </a>
            <a
              href="/api/export/office?type=requisitions"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download size={14} /> CSV ใบเบิก/Gate Pass
            </a>
            <a
              href="/api/export/office?type=repairs"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download size={14} /> CSV แจ้งซ่อม
            </a>
          </div>
        </div>

        {/* 6 KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <Link href="/office/inventory" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-sky-300">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>วัสดุสิ้นเปลือง</span>
              <Boxes size={16} className="text-sky-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">{consumables.length}</div>
            <div className="mt-1 text-[11px] text-slate-500">
              รวม {consumables.reduce((s, c) => s + c.qtyOnHand, 0)} หน่วยในคลัง
            </div>
          </Link>

          <Link href="/office/inventory" className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4 shadow-xs transition hover:border-amber-400">
            <div className="flex items-center justify-between text-xs font-medium text-amber-800">
              <span>สต็อกใกล้หมด</span>
              <AlertTriangle size={16} className="text-amber-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-amber-700">{lowStockItems.length}</div>
            <div className="mt-1 text-[11px] text-amber-700/80">ต่ำกว่าจุดสั่งซื้อขั้นต่ำ</div>
          </Link>

          <Link href="/office/inventory" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-emerald-300">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>ครุภัณฑ์พร้อมเบิก</span>
              <Laptop size={16} className="text-emerald-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-emerald-700">
              {availAssets} <span className="text-sm font-normal text-slate-400">/ {assets.length}</span>
            </div>
            <div className="mt-1 text-[11px] text-slate-500">Serialized Asset พร้อม QR</div>
          </Link>

          <Link href="/office/requisitions" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-indigo-300">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>ใบเบิกรอดำเนินการ</span>
              <ClipboardList size={16} className="text-indigo-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-indigo-700">{pendingReqs}</div>
            <div className="mt-1 text-[11px] text-slate-500">รออนุมัติ / รอจ่ายของ</div>
          </Link>

          <Link href="/office/gate-pass" className="rounded-2xl border border-rose-200 bg-rose-50/40 p-4 shadow-xs transition hover:border-rose-400">
            <div className="flex items-center justify-between text-xs font-medium text-rose-800">
              <span>Gate Pass ค้างคืน</span>
              <QrCode size={16} className="text-rose-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-rose-700">{overdueGatePasses.length}</div>
            <div className="mt-1 text-[11px] text-rose-700/80">เลยกำหนดคืน (Overdue)</div>
          </Link>

          <Link href="/office/repairs" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-orange-300">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>ใบแจ้งซ่อมเปิดอยู่</span>
              <Wrench size={16} className="text-orange-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-orange-700">{openRepairs.length}</div>
            <div className="mt-1 text-[11px] text-slate-500">กำลังซ่อม / รออะไหล่</div>
          </Link>
        </div>

        {/* Pastel Charts Row */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Chart 1: ยอดเบิกรายแผนก */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-800">สถิติการเบิกจ่ายรายแผนก</h2>
                <p className="text-xs text-slate-500">จำนวนใบเบิกภายในและ Gate Pass แยกตามแผนก</p>
              </div>
              <Link href="/office/requisitions" className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:underline">
                ดูใบเบิกทั้งหมด <ArrowUpRight size={13} />
              </Link>
            </div>
            <div className="space-y-3">
              {deptEntries.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">ยังไม่มีข้อมูลการเบิกจ่าย</div>
              ) : (
                deptEntries.map(([dept, count], idx) => (
                  <div key={dept} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">{dept}</span>
                      <span className="font-semibold text-slate-900">{count} ใบ</span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${pastelBars[idx % pastelBars.length]}`}
                        style={{ width: `${Math.max(12, Math.round((count / maxDept) * 100))}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Chart 2: สถานะครุภัณฑ์รายชิ้น */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-800">สถานะครุภัณฑ์รายชิ้น (Returnable Assets)</h2>
                <p className="text-xs text-slate-500">แยกตามสถานะพร้อมเบิก / ใช้งาน / ออกภายนอก / ส่งซ่อม</p>
              </div>
              <Link href="/office/inventory" className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:underline">
                จัดการคลังครุภัณฑ์ <ArrowUpRight size={13} />
              </Link>
            </div>
            <div className="space-y-3">
              {assetStatusCounts.map((s) => (
                <div key={s.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{s.label}</span>
                    <span className="font-semibold text-slate-900">{s.count} เครื่อง</span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${s.barColor}`}
                      style={{ width: s.count === 0 ? "0%" : `${Math.max(10, Math.round((s.count / maxAssetStatus) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 3 Actionable Lists */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* Low Stock */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">วัสดุใกล้หมดสต็อก (Low Stock)</h3>
              <Link href="/office/inventory" className="text-xs font-semibold text-amber-700 hover:underline">
                รับของเข้าคลัง →
              </Link>
            </div>
            {lowStockItems.length === 0 ? (
              <div className="rounded-xl bg-emerald-50 p-4 text-center text-xs text-emerald-700">สต็อกวัสดุทุกรายการอยู่ในเกณฑ์ปกติ</div>
            ) : (
              <div className="space-y-2.5">
                {lowStockItems.map((it) => {
                  const avail = Math.max(0, it.qtyOnHand - it.qtyReserved);
                  return (
                    <div key={it.id} className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/50 px-3 py-2.5">
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-slate-800">{it.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {it.sku} · ขั้นต่ำ {it.minStock} {it.unit}
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="text-xs font-bold text-rose-600">
                          เบิกได้ {avail} {it.unit}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          คงเหลือ {it.qtyOnHand} (จอง {it.qtyReserved})
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Overdue Gate Pass */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">ของนำออกภายนอกค้างคืน (Gate Pass)</h3>
              <Link href="/office/gate-pass" className="text-xs font-semibold text-rose-700 hover:underline">
                จัดการ Gate Pass →
              </Link>
            </div>
            {overdueGatePasses.length === 0 ? (
              <div className="rounded-xl bg-emerald-50 p-4 text-center text-xs text-emerald-700">ไม่มีรายการเลยกำหนดคืน</div>
            ) : (
              <div className="space-y-2.5">
                {overdueGatePasses.map((gp) => (
                  <div key={gp.id} className="rounded-xl border border-rose-200 bg-rose-50/50 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-rose-700">{gp.reqNo}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${OFFICE_REQ_STATUS.OVERDUE.cls}`}>
                        เลยกำหนดคืน
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-semibold text-slate-800">{gp.requester.name} · {gp.destination}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      กำหนดคืน: {gp.dueDate ? thDate(gp.dueDate) : "-"}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Open Repair Tickets */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">ใบแจ้งซ่อมที่เปิดอยู่ (Open Repairs)</h3>
              <Link href="/office/repairs" className="text-xs font-semibold text-navy-700 hover:underline">
                จัดการงานซ่อม →
              </Link>
            </div>
            {openRepairs.length === 0 ? (
              <div className="rounded-xl bg-emerald-50 p-4 text-center text-xs text-emerald-700">ไม่มีใบแจ้งซ่อมค้างดำเนินการ</div>
            ) : (
              <div className="space-y-2.5">
                {openRepairs.map((t) => {
                  const st = OFFICE_REPAIR_STATUS[t.status] ?? { label: t.status, cls: "bg-slate-100 text-slate-700" };
                  const pr = OFFICE_PRIORITY[t.priority] ?? { label: t.priority, cls: "bg-slate-100 text-slate-700" };
                  return (
                    <div key={t.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-slate-800">{t.ticketNo}</span>
                        <div className="flex items-center gap-1">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${pr.cls}`}>{pr.label}</span>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${st.cls}`}>{st.label}</span>
                        </div>
                      </div>
                      <div className="mt-1 text-xs font-semibold text-slate-800">
                        {t.asset.assetCode} — {t.asset.item.name}
                      </div>
                      <div className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">{t.issueDesc}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
