import { PortalTrackClient } from "@/components/PortalTrackClient";
import { TopBar } from "@/components/TopBar";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function GeneralExpenseHistoryPage() {
  const rows = await prisma.request.findMany({
    where: {
      status: { in: ["COMPLETED", "REJECTED", "CANCELLED"] },
      sourceSystem: {
        code: { in: ["GENERAL_EXPENSE", "PETTY_CASH", "TELEPHONE", "EASY_PASS", "UTILITIES"] },
      },
    },
    include: {
      sourceSystem: { select: { code: true, name: true } },
      items: { orderBy: { lineNo: "asc" } },
      attachments: true,
      approvals: { orderBy: { createdAt: "asc" } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div>
      <TopBar
        title="ประวัติการเบิกค่าใช้จ่ายทั่วไป"
        subtitle="รายการคำขอเบิกที่ปิดบัญชีแล้ว ถูกปฏิเสธ หรือยกเลิกย้อนหลัง"
      />
      <main className="p-6">
        <PortalTrackClient rows={rows} />
      </main>
    </div>
  );
}
