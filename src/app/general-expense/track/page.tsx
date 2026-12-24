import { PortalTrackClient } from "@/components/PortalTrackClient";
import { TopBar } from "@/components/TopBar";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function GeneralExpenseTrackPage() {
  const rows = await prisma.request.findMany({
    where: {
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
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <TopBar
        title="ติดตามการเบิกค่าใช้จ่ายทั่วไป"
        subtitle="ตรวจสอบสถานะคำร้อง อนุมัติส่งต่อบัญชี (Admin/Manager) และติดตามสถานะการโอนเงิน"
      />
      <main className="p-6">
        <PortalTrackClient rows={rows} />
      </main>
    </div>
  );
}
