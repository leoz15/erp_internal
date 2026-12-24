import { GeneralLedgerClient } from "@/components/GeneralLedgerClient";
import { TopBar } from "@/components/TopBar";
import { buildGeneralLedger } from "@/lib/ledger";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function GeneralLedgerPage() {
  const [requests, categories] = await Promise.all([
    prisma.request.findMany({
      include: {
        sourceSystem: { select: { code: true, name: true } },
        items: { orderBy: { lineNo: "asc" } },
        attachments: { orderBy: { uploadedAt: "desc" } },
        payments: { orderBy: { createdAt: "desc" } },
      },
      orderBy: { submittedAt: "asc" },
    }),
    prisma.expenseCategory.findMany({
      where: { active: true },
      orderBy: { code: "asc" },
    }),
  ]);

  const { lines, vouchers, drilldowns } = buildGeneralLedger(requests, categories);

  return (
    <div>
      <TopBar
        title="บัญชีแยกประเภท (General Ledger — GL)"
        subtitle="สมุดบัญชีแยกประเภท สมุดรายวันทั่วไป (PV/JV) และงบทดลอง (Trial Balance) เชื่อมโยงอัตโนมัติจากการจ่ายเงินและเคลียร์ยอด"
      />
      <main className="p-6">
        <GeneralLedgerClient lines={lines} vouchers={vouchers} drilldowns={drilldowns} />
      </main>
    </div>
  );
}
