import { TopBar } from "@/components/TopBar";
import { HrRegisterClient } from "@/components/HrRegisterClient";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function HrRegisterPage() {
  const count = await prisma.hrEmployee.count();

  return (
    <div className="min-h-screen bg-slate-50">
      <TopBar
        title="ขึ้นทะเบียนพนักงาน (Employee Onboarding)"
        subtitle="บันทึกประวัติพนักงานใหม่ครบ 6 หมวด: ข้อมูลพื้นฐาน ติดต่อ บัญชีธนาคาร การศึกษา เอกสาร-สัญญาจ้าง และโครงสร้างเงินเดือน"
      />
      <main className="mx-auto max-w-[1440px] p-6">
        <HrRegisterClient nextSeqNo={count + 1} />
      </main>
    </div>
  );
}
