import Link from "next/link";
import clsx from "clsx";
import { RequestTable } from "@/components/RequestTable";
import { TopBar } from "@/components/TopBar";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ReviewPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab = "review" } = await searchParams;
  const activeStatus = tab === "approval" ? "PENDING_APPROVAL" : tab === "returned" ? "RETURNED" : "PENDING_REVIEW";

  const [counts, rows] = await Promise.all([
    prisma.request.groupBy({ by: ["status"], _count: true }),
    prisma.request.findMany({
      where: { status: activeStatus },
      include: {
        sourceSystem: { select: { code: true, name: true } },
        items: { orderBy: { lineNo: "asc" } },
        attachments: true,
        approvals: { orderBy: { createdAt: "asc" } },
      },
      orderBy: { dueDate: "asc" },
    }),
  ]);

  const c = (s: string) => counts.find((x) => x.status === s)?._count ?? 0;
  const tabs = [
    { key: "review", label: "รอตรวจสอบเอกสาร", count: c("PENDING_REVIEW") },
    { key: "approval", label: "รออนุมัติขั้นสุดท้าย", count: c("PENDING_APPROVAL") },
    { key: "returned", label: "ส่งกลับแก้ไข", count: c("RETURNED") },
  ];

  return (
    <div>
      <TopBar
        title="ตรวจสอบและอนุมัติคำขอ (Accounting Review)"
        subtitle="บัญชีตรวจสอบความถูกต้องของเอกสาร รหัสค่าใช้จ่าย ภาษี และอนุมัติขั้นสุดท้ายก่อนส่งเข้าศูนย์จ่ายเงิน"
      />
      <main className="space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            {tabs.map((t) => (
              <Link
                key={t.key}
                href={`/review?tab=${t.key}`}
                className={clsx(
                  "rounded-lg px-4 py-1.5 text-xs font-semibold transition",
                  tab === t.key ? "bg-navy-800 text-white" : "text-slate-600 hover:bg-slate-50",
                )}
              >
                {t.label} ({t.count})
              </Link>
            ))}
          </div>
          <div className="text-xs text-slate-500">
            หลักการ: บัญชีไม่แก้ไขข้อมูลต้นทางเอง — หากข้อมูลไม่ถูกต้องให้กด <b>“ส่งกลับแก้ไข”</b> พร้อมระบุเหตุผล
          </div>
        </div>

        <RequestTable rows={rows} />
      </main>
    </div>
  );
}

