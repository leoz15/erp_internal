import Link from "next/link";
import {
  ArrowRight,
  Building2,
  ClipboardList,
  PackageCheck,
  Plus,
  Scale,
  ShoppingCart,
} from "lucide-react";
import { KpiCard } from "@/components/KpiCard";
import { TopBar } from "@/components/TopBar";
import { money, thDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { PO_STATUS, PR_STATUS } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function ProcurementDashboardPage() {
  const [prs, pos, grs, vendorCount] = await Promise.all([
    prisma.purchaseRequest.findMany({
      include: { _count: { select: { quotations: true, items: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.purchaseOrder.findMany({
      include: { vendor: true, pr: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.goodsReceipt.findMany({
      include: { po: { include: { vendor: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.vendor.count({ where: { active: true } }),
  ]);

  const prPending = prs.filter((p) => p.status === "PENDING_APPROVAL").length;
  const rfqWaiting = prs.filter((p) => ["APPROVED", "RFQ_OPEN"].includes(p.status)).length;
  const poActive = pos.filter((p) => ["PENDING_APPROVAL", "APPROVED", "SENT", "PARTIAL_RECEIVED"].includes(p.status)).length;
  const grWaitingAp = grs.filter((g) => g.status === "RECEIVED").length;
  const totalPoAmount = pos.filter((p) => p.status !== "CANCELLED").reduce((s, p) => s + p.totalAmount, 0);

  return (
    <div>
      <TopBar
        title="ภาพรวมระบบจัดซื้อจัดจ้าง (Procurement Dashboard)"
        subtitle="บริหารใบขอซื้อ (PR) เปรียบเทียบใบเสนอราคา (RFQ) ใบสั่งซื้อ (PO) ตรวจรับสินค้า (GR) และส่งเจ้าหนี้ AP เข้าบัญชีกลาง"
      />
      <main className="space-y-5 p-6">
        {/* แถบปุ่มสร้างด่วน */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5">
          <div className="text-xs text-slate-600">
            ขั้นตอน Procure-to-Pay: <b>1. ใบขอซื้อ (PR)</b> → <b>2. เทียบใบเสนอราคา (RFQ)</b> →{" "}
            <b>3. ใบสั่งซื้อ (PO)</b> → <b>4. ตรวจรับ (GR)</b> → <b className="text-emerald-700">5. ส่งตั้งเจ้าหนี้ AP</b>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/procurement/pr?new=1" className="btn-primary py-1.5 text-xs">
              <Plus size={14} /> สร้างใบขอซื้อ (PR)
            </Link>
            <Link href="/procurement/rfq" className="btn-outline py-1.5 text-xs">
              <Scale size={14} /> เทียบใบเสนอราคา
            </Link>
            <Link href="/procurement/gr" className="btn-outline py-1.5 text-xs">
              <PackageCheck size={14} /> ตรวจรับสินค้า (GR)
            </Link>
          </div>
        </div>

        {/* KPI 5 การ์ด */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          <KpiCard
            label="ใบขอซื้อรออนุมัติ (PR)"
            value={prPending}
            sub={`ทั้งหมด ${prs.length} ใบ`}
            href="/procurement/pr"
            tone="orange"
            icon={<ClipboardList size={15} />}
          />
          <KpiCard
            label="รอเทียบใบเสนอราคา"
            value={rfqWaiting}
            sub="พร้อมเลือกผู้ขายออก PO"
            href="/procurement/rfq"
            tone="blue"
            icon={<Scale size={15} />}
          />
          <KpiCard
            label="ใบสั่งซื้อกำลังดำเนินการ"
            value={poActive}
            sub={`ทั้งหมด ${pos.length} ใบ`}
            href="/procurement/po"
            tone="blue"
            icon={<ShoppingCart size={15} />}
          />
          <KpiCard
            label="ตรวจรับแล้วรอส่งบัญชี AP"
            value={grWaitingAp}
            sub={`ตรวจรับแล้ว ${grs.length} ใบ`}
            href="/procurement/gr"
            tone="green"
            icon={<PackageCheck size={15} />}
          />
          <KpiCard
            label="มูลค่าสั่งซื้อรวม (PO)"
            value={`฿${money(totalPoAmount, 0)}`}
            sub={`ผู้ขายในระบบ ${vendorCount} ราย`}
            href="/procurement/vendors"
            icon={<Building2 size={15} />}
          />
        </div>

        {/* ตาราง PR ล่าสุด + PO ล่าสุด */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800">ใบขอซื้อล่าสุด (Purchase Requests)</h2>
              <Link href="/procurement/pr" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline">
                ดูทั้งหมด <ArrowRight size={12} />
              </Link>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              {prs.slice(0, 5).map((pr) => {
                const st = PR_STATUS[pr.status] ?? { label: pr.status, cls: "border-slate-200 bg-slate-50 text-slate-600" };
                return (
                  <div key={pr.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Link href="/procurement/pr" className="font-bold text-brand-700 hover:underline">
                          {pr.prNo}
                        </Link>
                        {pr.priority === "URGENT" && (
                          <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-600">ด่วน</span>
                        )}
                        <span className="text-[11px] text-slate-400">
                          {pr._count.quotations} ใบเสนอราคา
                        </span>
                      </div>
                      <div className="truncate font-medium text-slate-700">{pr.title}</div>
                      <div className="text-[11px] text-slate-400">
                        {pr.requesterName} ({pr.departmentName}) · ต้องการ {thDate(pr.neededDate)}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-bold tabular-nums text-slate-800">฿{money(pr.estimatedTotal, 0)}</div>
                      <span className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${st.cls}`}>
                        {st.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800">ใบสั่งซื้อล่าสุด (Purchase Orders)</h2>
              <Link href="/procurement/po" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline">
                ดูทั้งหมด <ArrowRight size={12} />
              </Link>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              {pos.slice(0, 5).map((po) => {
                const st = PO_STATUS[po.status] ?? { label: po.status, cls: "border-slate-200 bg-slate-50 text-slate-600" };
                return (
                  <div key={po.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Link href={`/procurement/po/${po.id}/print`} className="font-bold text-brand-700 hover:underline">
                          {po.poNo}
                        </Link>
                        {po.pr && <span className="text-[11px] text-slate-400">จาก {po.pr.prNo}</span>}
                      </div>
                      <div className="truncate font-medium text-slate-700">{po.vendor.name}</div>
                      <div className="text-[11px] text-slate-400">
                        กำหนดส่งมอบ {thDate(po.deliveryDate)} · เครดิต {po.creditDays} วัน
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-bold tabular-nums text-slate-800">฿{money(po.totalAmount)}</div>
                      <span className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${st.cls}`}>
                        {st.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
