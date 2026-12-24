import { TopBar } from "@/components/TopBar";
import { money } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const [requests, payments] = await Promise.all([
    prisma.request.findMany({ include: { sourceSystem: true } }),
    prisma.payment.findMany({ where: { status: "PAID" } }),
  ]);

  const byType = Object.values(
    requests.reduce<Record<string, { label: string; count: number; total: number; wht: number }>>((acc, r) => {
      acc[r.expenseType] ??= { label: r.expenseType, count: 0, total: 0, wht: 0 };
      acc[r.expenseType].count++;
      acc[r.expenseType].total += r.totalAmount;
      acc[r.expenseType].wht += r.whtAmount;
      return acc;
    }, {}),
  ).sort((a, b) => b.total - a.total);

  const byDept = Object.values(
    requests.reduce<Record<string, { dept: string; count: number; total: number }>>((acc, r) => {
      acc[r.departmentName] ??= { dept: r.departmentName, count: 0, total: 0 };
      acc[r.departmentName].count++;
      acc[r.departmentName].total += r.totalAmount;
      return acc;
    }, {}),
  ).sort((a, b) => b.total - a.total);

  const totalRequested = requests.reduce((s, r) => s + r.totalAmount, 0);
  const totalPaid = payments.reduce((s, p) => s + p.amount, 0);
  const totalWht = requests.reduce((s, r) => s + r.whtAmount, 0);

  return (
    <div>
      <TopBar title="รายงานทางบัญชีและการเงิน (Accounting Reports)" subtitle="สรุปยอดเบิกจ่าย แยกตามประเภท แผนก และภาษี" />
      <main className="space-y-5 p-6">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="card p-4">
            <div className="text-xs text-slate-500">ยอดขอเบิกรวมทั้งหมด</div>
            <div className="mt-1 text-2xl font-bold text-slate-800">฿{money(totalRequested)}</div>
          </div>
          <div className="card p-4">
            <div className="text-xs text-slate-500">ยอดจ่ายเงินจริงสะสม</div>
            <div className="mt-1 text-2xl font-bold text-emerald-700">฿{money(totalPaid)}</div>
          </div>
          <div className="card p-4">
            <div className="text-xs text-slate-500">ภาษีหัก ณ ที่จ่าย (WHT) สะสม</div>
            <div className="mt-1 text-2xl font-bold text-brand-700">฿{money(totalWht)}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="card p-5">
            <h2 className="mb-3 text-sm font-bold text-slate-800">รายงานแยกตามประเภทค่าใช้จ่าย</h2>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th className="th">ประเภทค่าใช้จ่าย</th>
                  <th className="th text-right">จำนวนคำขอ</th>
                  <th className="th text-right">ยอดเบิกรวม</th>
                  <th className="th text-right">ภาษีหัก ณ ที่จ่าย</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {byType.map((t) => (
                  <tr key={t.label}>
                    <td className="td font-medium">{t.label}</td>
                    <td className="td text-right tabular-nums">{t.count}</td>
                    <td className="td text-right font-semibold tabular-nums">฿{money(t.total)}</td>
                    <td className="td text-right tabular-nums text-slate-500">฿{money(t.wht)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="card p-5">
            <h2 className="mb-3 text-sm font-bold text-slate-800">รายงานเปรียบเทียบตามแผนก</h2>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th className="th">แผนก / หน่วยงาน</th>
                  <th className="th text-right">จำนวนคำขอ</th>
                  <th className="th text-right">ยอดเบิกรวม</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {byDept.map((d) => (
                  <tr key={d.dept}>
                    <td className="td font-medium">{d.dept}</td>
                    <td className="td text-right tabular-nums">{d.count}</td>
                    <td className="td text-right font-semibold tabular-nums">฿{money(d.total)}</td>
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

