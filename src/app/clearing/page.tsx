import Link from "next/link";
import clsx from "clsx";
import { RequestTable } from "@/components/RequestTable";
import { TopBar } from "@/components/TopBar";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ClearingPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab = "advance" } = await searchParams;

  const [counts, rows] = await Promise.all([
    prisma.request.groupBy({ by: ["status"], _count: true }),
    prisma.request.findMany({
      where:
        tab === "completed"
          ? { status: "COMPLETED" }
          : { status: { in: ["CLEARING_SUBMITTED", "PENDING_CLEARING"] } },
      include: {
        sourceSystem: { select: { code: true, name: true } },
        items: { orderBy: { lineNo: "asc" } },
        attachments: true,
        approvals: { orderBy: { createdAt: "asc" } },
      },
      orderBy: { updatedAt: "desc" },
    }),
  ]);
  const c = (s: string) => counts.find((x) => x.status === s)?._count ?? 0;

  return (
    <div>
      <TopBar
        title="เคลียร์เงินทดรอง (Advance Clearing)"
        subtitle="รายการเบิกล่วงหน้า (เช่น Budget Site) รอ User แนบใบเสร็จใช้จ่ายจริงและคืนเงินทอนเข้าบัญชี ส่วนรายการทั่วไปจะปิดอัตโนมัติทันทีตอนจ่ายเงิน"
      />
      <main className="space-y-4 p-6">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          {[
            {
              key: "advance",
              label: "รอเคลียร์ใบเสร็จ / เงินทอน",
              count: c("CLEARING_SUBMITTED") + c("PENDING_CLEARING"),
            },
            { key: "completed", label: "ปิดรายการแล้ว (Completed)", count: c("COMPLETED") },
          ].map((t) => (
            <Link
              key={t.key}
              href={`/clearing?tab=${t.key}`}
              className={clsx(
                "rounded-lg px-4 py-1.5 text-xs font-semibold transition",
                tab === t.key ? "bg-navy-800 text-white" : "text-slate-600 hover:bg-slate-50",
              )}
            >
              {t.label} ({t.count})
            </Link>
          ))}
        </div>

        <RequestTable rows={rows} />
      </main>
    </div>
  );
}
