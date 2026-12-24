import { ProcurementGrClient } from "@/components/ProcurementGrClient";
import { TopBar } from "@/components/TopBar";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ProcurementGrPage({
  searchParams,
}: {
  searchParams: Promise<{ po?: string }>;
}) {
  const sp = await searchParams;
  const [openPos, grs] = await Promise.all([
    prisma.purchaseOrder.findMany({
      where: { status: { in: ["APPROVED", "SENT", "PARTIAL_RECEIVED"] } },
      include: {
        vendor: { select: { name: true } },
        items: { orderBy: { lineNo: "asc" } },
      },
      orderBy: { deliveryDate: "asc" },
    }),
    prisma.goodsReceipt.findMany({
      include: {
        po: {
          select: {
            poNo: true,
            vendor: { select: { name: true } },
          },
        },
        items: { orderBy: { lineNo: "asc" } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div>
      <TopBar
        title="ตรวจรับสินค้า (Goods Receipt — GR) & ส่งบัญชี AP"
        subtitle="บันทึกตรวจรับสินค้า แนบใบแจ้งหนี้ (3-Way Matching) และส่งตั้งเจ้าหนี้เข้าสู่ศูนย์กลางบัญชี"
      />
      <main className="p-6">
        <ProcurementGrClient openPos={openPos} grs={grs} focusPoId={sp.po} />
      </main>
    </div>
  );
}
