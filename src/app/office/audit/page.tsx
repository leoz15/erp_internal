import { TopBar } from "@/components/TopBar";
import { OfficeAuditClient } from "@/components/OfficeAuditClient";
import { prisma } from "@/lib/prisma";
import { thDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function OfficeAuditPage() {
  const [notifications, auditLogs, users] = await Promise.all([
    prisma.officeNotification.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.officeAuditLog.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.officeUser.findMany({ orderBy: { empCode: "asc" } }),
  ]);

  return (
    <div className="min-h-screen bg-slate-50">
      <TopBar
        title="การแจ้งเตือน, Audit Log และสิทธิ์ผู้ใช้งาน (M1, M6)"
        subtitle="ติดตาม Low Stock, Overdue, งานซ่อม ประวัติการทำรายการทั้งหมด และตารางสิทธิ์ 5 กลุ่ม"
      />
      <main className="mx-auto max-w-[1440px] p-6">
        <OfficeAuditClient
          notifications={notifications.map((n) => ({
            ...n,
            createdAt: thDateTime(n.createdAt),
          }))}
          auditLogs={auditLogs.map((l) => ({
            ...l,
            createdAt: thDateTime(l.createdAt),
          }))}
          users={users}
        />
      </main>
    </div>
  );
}
