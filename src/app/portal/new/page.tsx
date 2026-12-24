import { PortalNewForm } from "@/components/PortalNewForm";
import { TopBar } from "@/components/TopBar";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function PortalNewPage() {
  const categories = await prisma.expenseCategory.findMany({
    where: { active: true },
    orderBy: { code: "asc" },
  });

  return (
    <div>
      <TopBar
        title="ขึ้นทะเบียนเบิกค่าใช้จ่าย"
        subtitle="ฟอร์มยื่นคำขอเบิกล่วงหน้า (Budget Site) และค่าใช้จ่ายอื่นๆ เพื่อส่งให้หัวหน้า/Admin อนุมัติก่อนเข้าสู่ระบบบัญชี"
      />
      <main className="p-6">
        <PortalNewForm categories={categories} />
      </main>
    </div>
  );
}

