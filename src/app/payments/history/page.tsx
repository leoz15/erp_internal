import Link from "next/link";
import { Search } from "lucide-react";
import { PaymentStatusBadge } from "@/components/StatusBadge";
import { TopBar } from "@/components/TopBar";
import { PAYMENT_METHOD, SOURCE_SYSTEMS } from "@/lib/constants";
import { money, thDateTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function PaymentHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; source?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const source = sp.source ?? "";

  const rows = await prisma.payment.findMany({
    where: {
      status: "PAID",
      ...(source ? { request: { sourceSystem: { code: source } } } : {}),
      ...(q
        ? {
            OR: [
              { paymentNo: { contains: q } },
              { bankRef: { contains: q } },
              { request: { requestNo: { contains: q } } },
              { request: { beneficiaryName: { contains: q } } },
            ],
          }
        : {}),
    },
    include: {
      request: {
        include: { sourceSystem: { select: { code: true, name: true } } },
      },
    },
    orderBy: { paidAt: "desc" },
  });

  const totalPaid = rows.reduce((s, r) => s + r.amount, 0);

  return (
    <div>
      <TopBar title="ประวัติการจ่ายเงิน (Payment History)" subtitle="ค้นหาย้อนหลังรายการที่จ่ายเงินสำเร็จจากทุกระบบ" />
      <main className="space-y-4 p-6">
        <form action="/payments/history" className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-72 flex-1 max-w-md">
            <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
            <input
              name="q"
              defaultValue={q}
              placeholder="ค้นหาเลขที่ Payment, Request, ผู้รับเงิน, Bank Ref..."
              className="input pl-9"
            />
          </div>
          <div className="flex items-center gap-2">
            <select name="source" defaultValue={source} className="input w-auto">
              <option value="">ทุกระบบต้นทาง</option>
              {SOURCE_SYSTEMS.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name}
                </option>
              ))}
            </select>
            <button type="submit" className="btn-primary">
              ค้นหา
            </button>
          </div>
        </form>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className="th">เลขที่ Payment</th>
                <th className="th">เลขที่ Request ต้นทาง</th>
                <th className="th">ระบบต้นทาง</th>
                <th className="th">ผู้รับเงิน</th>
                <th className="th">ประเภทค่าใช้จ่าย</th>
                <th className="th">ช่องทางการจ่าย</th>
                <th className="th">วันที่จ่าย</th>
                <th className="th">ผู้ดำเนินการ</th>
                <th className="th">หลักฐาน / Bank Ref</th>
                <th className="th text-right">ยอดเงิน</th>
                <th className="th">สถานะ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {rows.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="td font-bold text-slate-800">{p.paymentNo}</td>
                  <td className="td">
                    <Link href={`/requests/${p.requestId}`} className="font-bold text-brand-700 hover:underline">
                      {p.request.requestNo}
                    </Link>
                  </td>
                  <td className="td">{p.request.sourceSystem.name}</td>
                  <td className="td font-medium">{p.request.beneficiaryName}</td>
                  <td className="td">{p.request.expenseType}</td>
                  <td className="td">
                    <div className="font-medium text-slate-800">{PAYMENT_METHOD[p.method] ?? p.method}</div>
                    {p.paymentChannel && <div className="text-[11px] text-slate-500">{p.paymentChannel}</div>}
                  </td>
                  <td className="td">{thDateTime(p.paidAt)}</td>
                  <td className="td">{p.processedBy || "-"}</td>
                  <td className="td font-mono text-slate-600">
                    {p.bankRef || "-"} {p.proofFileName ? `(${p.proofFileName})` : ""}
                  </td>
                  <td className="td text-right font-bold tabular-nums">฿{money(p.amount)}</td>
                  <td className="td">
                    <PaymentStatusBadge status={p.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex justify-between text-xs text-slate-600">
          <span>ทั้งหมด {rows.length} รายการ</span>
          <span>
            ยอดจ่ายสะสมรวม <b className="text-emerald-700">฿{money(totalPaid)}</b>
          </span>
        </div>
      </main>
    </div>
  );
}

