import { PortalNewForm } from "@/components/PortalNewForm";
import { TopBar } from "@/components/TopBar";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function GeneralExpenseNewPage() {
  const categories = await prisma.expenseCategory.findMany({
    where: { active: true },
    orderBy: { code: "asc" },
  });

  return (
    <div>
      <TopBar
        title="ขึ้นทะเบียนเบิกค่าใช้จ่ายทั่วไป"
        subtitle="ฟอร์มยื่นคำขอเบิกค่าใช้จ่ายทั่วไป เงินสดย่อย ค่าน้ำ/ไฟ ค่าโทรศัพท์ เพื่อส่งอนุมัติก่อนเข้าสู่ระบบบัญชี"
      />
      <main className="p-6">
        <PortalNewForm
          categories={categories}
          mode="general"
          redirectAfterSubmit="/general-expense/track"
        />
      </main>
    </div>
  );
}
