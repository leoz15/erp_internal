import Link from "next/link";
import { PaymentStatusBadge } from "@/components/StatusBadge";
import { TopBar } from "@/components/TopBar";
import { money, thDateTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function PaymentBatchesPage() {
  const batches = await prisma.paymentBatch.findMany({
    include: {
      payments: {
        include: { request: { select: { id: true, requestNo: true, beneficiaryName: true } } },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <TopBar title="รอบการจ่ายเงิน (Payment Batches)" subtitle="รวบรวมรายการโอนเงินหลายรายการพร้อมกัน" />
      <main className="space-y-4 p-6">
        {batches.map((b) => {
          const sum = b.payments.reduce((s, p) => s + p.amount, 0);
          return (
            <div key={b.id} className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <span className="text-sm font-bold text-slate-800">{b.batchNo}</span>
                  <span className="ml-2 text-xs text-slate-400">
                    สร้างโดย {b.createdBy} · {thDateTime(b.createdAt)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span>
                    จำนวน <b>{b.payments.length}</b> รายการ · รวม <b className="text-brand-700">฿{money(sum)}</b>
                  </span>
                  <PaymentStatusBadge status={b.status === "COMPLETED" ? "PAID" : b.status} />
                  {b.status !== "COMPLETED" && (
                    <Link href="/payments?tab=BATCH_QUEUE" className="btn-primary py-1 text-xs">
                      ไปยืนยันจ่ายรอบนี้ →
                    </Link>
                  )}
                </div>
              </div>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="th">เลขที่ Payment</th>
                      <th className="th">Request ต้นทาง</th>
                      <th className="th">ผู้รับเงิน</th>
                      <th className="th text-right">จำนวนเงิน</th>
                      <th className="th">สถานะ</th>
                      <th className="th">เลขอ้างอิงธนาคาร</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {b.payments.map((p) => (
                      <tr key={p.id}>
                        <td className="td font-semibold">{p.paymentNo}</td>
                        <td className="td">
                          <Link href={`/requests/${p.request.id}`} className="font-bold text-brand-700 hover:underline">
                            {p.request.requestNo}
                          </Link>
                        </td>
                        <td className="td">{p.request.beneficiaryName}</td>
                        <td className="td text-right font-semibold tabular-nums">฿{money(p.amount)}</td>
                        <td className="td">
                          <PaymentStatusBadge status={p.status} />
                        </td>
                        <td className="td font-mono text-slate-500">{p.bankRef || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </main>
    </div>
  );
}

