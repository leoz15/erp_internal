import { PaymentCenterClient } from "@/components/PaymentCenterClient";
import { TopBar } from "@/components/TopBar";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function PaymentCenterPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const [rows, bankAccounts] = await Promise.all([
    prisma.payment.findMany({
      where: { status: { not: "CANCELLED" } },
      include: {
        batch: {
          select: {
            id: true,
            batchNo: true,
            createdBy: true,
            createdAt: true,
            status: true,
          },
        },
        request: {
          select: {
            id: true,
            requestNo: true,
            expenseType: true,
            beneficiaryName: true,
            bankName: true,
            bankAccountNo: true,
            sourceSystem: { select: { name: true } },
          },
        },
      },
      orderBy: { scheduledDate: "asc" },
    }),
    prisma.companyBankAccount.findMany({
      where: { active: true },
      orderBy: { bankName: "asc" },
    }),
  ]);

  return (
    <div>
      <TopBar
        title="ศูนย์กลางจ่ายเงิน (Payment Center)"
        subtitle="เลือกจ่ายรายใบได้ทันที หรือรวมหลายใบเป็นรอบการจ่าย (Batch) เพื่อกดยืนยันจ่ายทั้งรอบในครั้งเดียว"
      />
      <main className="p-6">
        <PaymentCenterClient rows={rows} bankAccounts={bankAccounts} initialTab={tab} />
      </main>
    </div>
  );
}
