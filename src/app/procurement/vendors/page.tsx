import { ProcurementVendorsClient } from "@/components/ProcurementVendorsClient";
import { TopBar } from "@/components/TopBar";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ProcurementVendorsPage() {
  const rows = await prisma.vendor.findMany({
    include: { _count: { select: { purchaseOrders: true, quotations: true } } },
    orderBy: { code: "asc" },
  });

  return (
    <div>
      <TopBar
        title="ทะเบียนผู้ขาย / คู่ค้า (Vendor Master)"
        subtitle="จัดการรายชื่อผู้ขาย เลขประจำตัวผู้เสียภาษี เครดิตเทอม และบัญชีธนาคารสำหรับรับชำระเจ้าหนี้"
      />
      <main className="p-6">
        <ProcurementVendorsClient rows={rows} />
      </main>
    </div>
  );
}
