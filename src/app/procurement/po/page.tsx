import { ProcurementPoClient } from "@/components/ProcurementPoClient";
import { TopBar } from "@/components/TopBar";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ProcurementPoPage() {
  const rows = await prisma.purchaseOrder.findMany({
    include: {
      vendor: { select: { code: true, name: true, phone: true, bankName: true } },
      pr: { select: { prNo: true, title: true, departmentName: true } },
      quotation: { select: { quoteNo: true } },
      items: { orderBy: { lineNo: "asc" } },
      goodsReceipts: { select: { id: true, grNo: true, status: true, linkedRequestNo: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <TopBar
        title="ใบสั่งซื้อ (Purchase Order — PO)"
        subtitle="อนุมัติใบสั่งซื้อ ส่งเอกสารให้ผู้ขาย สั่งพิมพ์ PO และติดตามสถานะการตรวจรับสินค้า"
      />
      <main className="p-6">
        <ProcurementPoClient rows={rows} />
      </main>
    </div>
  );
}
