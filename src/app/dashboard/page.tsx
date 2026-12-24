import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock, FileStack, Hourglass, Wallet } from "lucide-react";
import { DueDateCell } from "@/components/DueDateCell";
import { KpiCard } from "@/components/KpiCard";
import { RequestStatusBadge } from "@/components/StatusBadge";
import { TopBar } from "@/components/TopBar";
import { daysUntil, money, thDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const requests = await prisma.request.findMany({
    where: { status: { notIn: ["ADMIN_REVIEW", "CANCELLED"] } },
    include: { sourceSystem: true },
    orderBy: { createdAt: "desc" },
  });

  const count = (statuses: string[]) => requests.filter((r) => statuses.includes(r.status)).length;
  const totalAmount = requests.reduce((s, r) => s + r.totalAmount, 0);

  // ยอดแยกตามระบบต้นทาง
  const bySource = Object.values(
    requests.reduce<Record<string, { name: string; count: number; sum: number }>>((acc, r) => {
      const k = r.sourceSystem.code;
      acc[k] ??= { name: r.sourceSystem.name, count: 0, sum: 0 };
      acc[k].count++;
      acc[k].sum += r.totalAmount;
      return acc;
    }, {}),
  ).sort((a, b) => b.sum - a.sum);
  const maxSourceSum = Math.max(1, ...bySource.map((s) => s.sum));

  const openRequests = requests.filter((r) => !["PAID", "COMPLETED", "REJECTED"].includes(r.status));
  const overdue = openRequests.filter((r) => daysUntil(r.dueDate) < 0);
  const dueSoon = openRequests.filter((r) => {
    const d = daysUntil(r.dueDate);
    return d >= 0 && d <= 3;
  });

  return (
    <div>
      <TopBar title="ภาพรวมระบบบัญชี (Accounting Dashboard)" subtitle="ศูนย์กลางรับคำขอเบิก ตรวจสอบ อนุมัติ และจ่ายเงินจากทุกระบบ ERP" />
      <main className="space-y-5 p-6">
        {/* KPI 6 การ์ดตาม requirement */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <KpiCard label="Request ทั้งหมด" value={requests.length} sub="รายการในระบบ" href="/inbox" icon={<FileStack size={15} />} />
          <KpiCard
            label="รอตรวจสอบ"
            value={count(["PENDING_REVIEW"])}
            sub="รอบัญชีตรวจเอกสาร"
            href="/inbox?status=PENDING_REVIEW"
            tone="orange"
            icon={<Clock size={15} />}
          />
          <KpiCard
            label="รออนุมัติ"
            value={count(["PENDING_APPROVAL"])}
            sub="ผ่านการตรวจแล้ว"
            href="/review?tab=approval"
            tone="orange"
            icon={<Hourglass size={15} />}
          />
          <KpiCard
            label="รอจ่ายเงิน"
            value={count(["PENDING_PAYMENT", "PAYING"])}
            sub="อนุมัติแล้วรอโอน"
            href="/payments"
            tone="blue"
            icon={<Wallet size={15} />}
          />
          <KpiCard
            label="จ่ายเงินแล้ว"
            value={count(["PAID", "PENDING_CLEARING", "COMPLETED"])}
            sub="โอนเงินสำเร็จ"
            href="/payments/history"
            tone="green"
            icon={<CheckCircle2 size={15} />}
          />
          <KpiCard label="ยอดเงินรวม" value={`฿${money(totalAmount, 0)}`} sub="มูลค่าคำขอทั้งหมด" tone="blue" />
        </div>

        {/* กราฟแยกตามระบบต้นทาง + รายการเกินกำหนด/ใกล้ครบกำหนด */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="card p-5 lg:col-span-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-800">มูลค่าคำขอแยกตามระบบต้นทาง</h2>
                <p className="text-xs text-slate-400">รวบรวมจากทุกโมดูลที่ส่งเข้า Accounting Center</p>
              </div>
              <Link href="/reports" className="text-xs font-medium text-brand-600 hover:underline">
                ดูรายงานทั้งหมด →
              </Link>
            </div>
            <div className="space-y-3">
              {bySource.map((s) => (
                <div key={s.name} className="text-xs">
                  <div className="mb-1 flex justify-between">
                    <span className="font-medium text-slate-700">
                      {s.name} <span className="text-slate-400">({s.count} รายการ)</span>
                    </span>
                    <span className="font-bold tabular-nums text-slate-800">฿{money(s.sum, 0)}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-brand-600"
                      style={{ width: `${Math.max(6, Math.round((s.sum / maxSourceSum) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5 lg:col-span-6">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle size={16} className="text-rose-500" />
                <h2 className="text-sm font-bold text-slate-800">
                  รายการเกินกำหนด ({overdue.length}) และใกล้ครบกำหนดจ่าย ({dueSoon.length})
                </h2>
              </div>
              <Link href="/inbox" className="text-xs font-medium text-brand-600 hover:underline">
                ไปที่ Request Inbox →
              </Link>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              {[...overdue, ...dueSoon].slice(0, 6).map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div>
                    <Link href={`/requests/${r.id}`} className="font-bold text-brand-700 hover:underline">
                      {r.requestNo}
                    </Link>
                    <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
                      {r.sourceSystem.name}
                    </span>
                    <div className="text-slate-500">
                      {r.beneficiaryName} · ฿{money(r.totalAmount, 0)}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-right">
                    <RequestStatusBadge status={r.status} />
                    <DueDateCell dueDate={r.dueDate} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* รายการ Request ล่าสุด */}
        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800">รายการคำขอเบิกล่าสุดจากทุกระบบ</h2>
            <Link href="/inbox" className="text-xs font-medium text-brand-600 hover:underline">
              เปิดกล่องคำขอทั้งหมด →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th className="th">เลขที่ Request</th>
                  <th className="th">ระบบต้นทาง</th>
                  <th className="th">ประเภทการเบิก</th>
                  <th className="th">ผู้ขอเบิก / แผนก</th>
                  <th className="th">วันที่ส่งบัญชี</th>
                  <th className="th">กำหนดจ่าย</th>
                  <th className="th text-right">ยอดเงิน</th>
                  <th className="th">สถานะ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {requests.slice(0, 8).map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="td">
                      <Link href={`/requests/${r.id}`} className="font-bold text-brand-700 hover:underline">
                        {r.requestNo}
                      </Link>
                    </td>
                    <td className="td">{r.sourceSystem.name}</td>
                    <td className="td">{r.expenseType}</td>
                    <td className="td">
                      {r.requesterName} <span className="text-slate-400">({r.departmentName})</span>
                    </td>
                    <td className="td">{thDate(r.submittedAt)}</td>
                    <td className="td">
                      <DueDateCell dueDate={r.dueDate} done={["PAID", "COMPLETED"].includes(r.status)} />
                    </td>
                    <td className="td text-right font-semibold tabular-nums">฿{money(r.totalAmount, 0)}</td>
                    <td className="td">
                      <RequestStatusBadge status={r.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}

