import { ApiSimulator } from "@/components/ApiSimulator";
import { TopBar } from "@/components/TopBar";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const [sources, categories, banks] = await Promise.all([
    prisma.sourceSystem.findMany({ orderBy: { code: "asc" } }),
    prisma.expenseCategory.findMany({ orderBy: { code: "asc" } }),
    prisma.companyBankAccount.findMany(),
  ]);

  return (
    <div>
      <TopBar title="ตั้งค่าและข้อมูลหลักบัญชี (Settings)" subtitle="ผังบัญชี ประเภทค่าใช้จ่าย บัญชีธนาคาร และการเชื่อมต่อกับระบบต้นทาง" />
      <main className="space-y-5 p-6">
        <ApiSimulator sources={sources} />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="card p-5">
            <h2 className="mb-3 text-sm font-bold text-slate-800">ผังบัญชีและรหัสค่าใช้จ่าย (Chart of Accounts / Expense Category)</h2>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th className="th">รหัสบัญชี</th>
                  <th className="th">ชื่อบัญชีค่าใช้จ่าย</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categories.map((c) => (
                  <tr key={c.id}>
                    <td className="td font-mono font-semibold">{c.code}</td>
                    <td className="td">{c.name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="card p-5">
            <h2 className="mb-3 text-sm font-bold text-slate-800">บัญชีธนาคารของบริษัท (สำหรับโอนจ่าย)</h2>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th className="th">ธนาคาร</th>
                  <th className="th">เลขที่บัญชี</th>
                  <th className="th">ชื่อบัญชี</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {banks.map((b) => (
                  <tr key={b.id}>
                    <td className="td font-medium">{b.bankName}</td>
                    <td className="td font-mono">{b.accountNo}</td>
                    <td className="td">{b.accountName}</td>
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

