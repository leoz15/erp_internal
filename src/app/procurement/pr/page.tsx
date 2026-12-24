import { ProcurementPrClient } from "@/components/ProcurementPrClient";
import { TopBar } from "@/components/TopBar";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ProcurementPrPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const sp = await searchParams;
  const [rows, categories] = await Promise.all([
    prisma.purchaseRequest.findMany({
      include: {
        items: { orderBy: { lineNo: "asc" } },
        quotations: { select: { id: true, quoteNo: true, isSelected: true } },
        purchaseOrders: { select: { id: true, poNo: true, status: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.expenseCategory.findMany({ where: { active: true }, orderBy: { code: "asc" } }),
  ]);

  return (
    <div>
      <TopBar
        title="ใบขอซื้อ (Purchase Request — PR)"
        subtitle="ยื่นคำขอจัดซื้อสินค้า/บริการ และอนุมัติขอซื้อก่อนส่งขอใบเสนอราคาจากผู้ขาย"
      />
      <main className="p-6">
        <ProcurementPrClient rows={rows} categories={categories} openNewDefault={sp.new === "1"} />
      </main>
    </div>
  );
}
