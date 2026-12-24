import Link from "next/link";
import { DueDateCell } from "@/components/DueDateCell";
import { RequestStatusBadge } from "@/components/StatusBadge";
import { TopBar } from "@/components/TopBar";
import { money } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ApPage() {
  const rows = await prisma.request.findMany({
    where: { sourceSystem: { code: "PROCUREMENT" } },
    include: { sourceSystem: true, items: true },
    orderBy: { dueDate: "asc" },
  });

  const unpaid = rows.filter((r) => !["PAID", "COMPLETED", "REJECTED"].includes(r.status));
  const unpaidSum = unpaid.reduce((s, r) => s + r.totalAmount, 0);

  return (
    <div>
      <TopBar
        title="เจ้าหนี้การค้า (Accounts Payable — AP)"
        subtitle="บริหารภาระผูกพันและใบแจ้งหนี้จากระบบจัดซื้อ (PO / GR / Invoice)"
      />
      <main className="space-y-4 p-6">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="card p-4">
            <div className="text-xs text-slate-500">รายการจากระบบจัดซื้อทั้งหมด</div>
            <div className="mt-1 text-2xl font-bold">{rows.length}</div>
          </div>
          <div className="card p-4">
            <div className="text-xs text-slate-500">รายการรอชำระเจ้าหนี้</div>
            <div className="mt-1 text-2xl font-bold text-amber-600">{unpaid.length}</div>
          </div>
          <div className="card p-4">
            <div className="text-xs text-slate-500">ยอดเจ้าหนี้คงค้างรวม</div>
            <div className="mt-1 text-2xl font-bold text-brand-700">฿{money(unpaidSum)}</div>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className="th">เลขที่ Request</th>
                <th className="th">ผู้ขาย / เจ้าหนี้</th>
                <th className="th">อ้างอิง PO / GR / Invoice</th>
                <th className="th">กำหนดชำระ</th>
                <th className="th text-right">ยอดก่อนหักภาษี</th>
                <th className="th text-right">หัก ณ ที่จ่าย (WHT)</th>
                <th className="th text-right">ยอดชำระสุทธิ</th>
                <th className="th">สถานะ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="td">
                    <Link href={`/requests/${r.id}`} className="font-bold text-brand-700 hover:underline">
                      {r.requestNo}
                    </Link>
                  </td>
                  <td className="td font-medium">{r.beneficiaryName}</td>
                  <td className="td text-slate-600">{r.items[0]?.note || r.sourceDocNo}</td>
                  <td className="td">
                    <DueDateCell dueDate={r.dueDate} done={["PAID", "COMPLETED"].includes(r.status)} />
                  </td>
                  <td className="td text-right tabular-nums">฿{money(r.totalAmount)}</td>
                  <td className="td text-right tabular-nums text-rose-600">฿{money(r.whtAmount)}</td>
                  <td className="td text-right font-bold tabular-nums">฿{money(r.totalAmount - r.whtAmount)}</td>
                  <td className="td">
                    <RequestStatusBadge status={r.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}

