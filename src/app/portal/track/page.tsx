import { PortalTrackClient } from "@/components/PortalTrackClient";
import { TopBar } from "@/components/TopBar";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function PortalTrackPage() {
  const rows = await prisma.request.findMany({
    where: { sourceSystem: { code: { in: ["BUDGET_SITE", "BUDGET_TRIP"] } } },
    include: {
      sourceSystem: { select: { code: true, name: true } },
      items: { orderBy: { lineNo: "asc" } },
      attachments: true,
      approvals: { orderBy: { createdAt: "asc" } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <TopBar
        title="ติดตามการเบิกค่าใช้จ่าย"
        subtitle="ตรวจสอบสถานะคำร้อง อนุมัติส่งต่อบัญชี (Admin/Manager) และแนบหลักฐานเคลียร์บิลเมื่อจ่ายเงินแล้ว"
      />
      <main className="p-6">
        <PortalTrackClient rows={rows} />
      </main>
    </div>
  );
}

