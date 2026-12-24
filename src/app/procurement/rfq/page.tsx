import { ProcurementRfqClient } from "@/components/ProcurementRfqClient";
import { TopBar } from "@/components/TopBar";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ProcurementRfqPage({
  searchParams,
}: {
  searchParams: Promise<{ pr?: string }>;
}) {
  const sp = await searchParams;
  const [prs, vendors] = await Promise.all([
    prisma.purchaseRequest.findMany({
      where: { status: { in: ["APPROVED", "RFQ_OPEN", "PO_ISSUED", "COMPLETED"] } },
      include: {
        items: { orderBy: { lineNo: "asc" } },
        quotations: {
          include: {
            vendor: { select: { id: true, code: true, name: true } },
            items: { orderBy: { lineNo: "asc" } },
          },
          orderBy: { totalAmount: "asc" },
        },
        purchaseOrders: { select: { id: true, poNo: true, status: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.vendor.findMany({
      where: { active: true },
      select: { id: true, code: true, name: true, creditDays: true },
      orderBy: { code: "asc" },
    }),
  ]);

  return (
    <div>
      <TopBar
        title="เปรียบเทียบใบเสนอราคา (RFQ / Quotation Comparison)"
        subtitle="รวบรวมและเปรียบเทียบใบเสนอราคาจากผู้ขาย 1–3 เจ้า พร้อมเลือกผู้ชนะเพื่อออกใบสั่งซื้อ (PO)"
      />
      <main className="p-6">
        <ProcurementRfqClient prs={prs} vendors={vendors} focusPrId={sp.pr} />
      </main>
    </div>
  );
}
