import Link from "next/link";
import { CheckCircle2, Clock, Download, FileStack, RotateCcw, Search, Wallet, X } from "lucide-react";
import { KpiCard } from "@/components/KpiCard";
import { RequestTable } from "@/components/RequestTable";
import { TopBar } from "@/components/TopBar";
import { REQUEST_STATUS, SOURCE_SYSTEMS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type SP = Promise<{ q?: string; source?: string; status?: string; dept?: string }>;

export default async function InboxPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const source = sp.source ?? "";
  const status = sp.status ?? "";
  const dept = sp.dept ?? "";

  const [all, rows] = await Promise.all([
    prisma.request.findMany({
      where: { status: { notIn: ["ADMIN_REVIEW", "CANCELLED"] } },
      select: { status: true, departmentName: true },
    }),
    prisma.request.findMany({
      where: {
        ...(source ? { sourceSystem: { code: source } } : {}),
        status: status
          ? status === "APPROVED_GROUP"
            ? { in: ["PENDING_PAYMENT", "PAYING", "PAID", "PENDING_CLEARING", "CLEARING_SUBMITTED", "COMPLETED"] }
            : status
          : { notIn: ["ADMIN_REVIEW", "CANCELLED"] },
        ...(dept ? { departmentName: dept } : {}),
        ...(q
          ? {
            OR: [
              { requestNo: { contains: q } },
              { sourceDocNo: { contains: q } },
              { sourceRequestId: { contains: q } },
              { requesterName: { contains: q } },
              { beneficiaryName: { contains: q } },
              { project: { contains: q } },
            ],
          }
          : {}),
      },
      include: {
        sourceSystem: { select: { code: true, name: true } },
        items: { orderBy: { lineNo: "asc" } },
        attachments: true,
        approvals: { orderBy: { createdAt: "asc" } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const count = (s: string[]) => all.filter((r) => s.includes(r.status)).length;
  const departments = Array.from(new Set(all.map((r) => r.departmentName))).sort();

  return (
    <div>
      <TopBar title="ติดตามการเบิกค่าใช้จ่าย (Request Inbox)" subtitle="รวบรวมคำขอเบิกจากทุกระบบ ERP มาไว้ในกล่องเดียว" />
      <main className="space-y-4 p-6">
        {/* แถว KPI ด้านบนตามภาพ CI: ทั้งหมด / รอดำเนินการ / อนุมัติ / ปฏิเสธ / แก้ไข */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <KpiCard
            label="ทั้งหมด"
            value={all.length}
            href="/inbox"
            active={!status}
            icon={<FileStack size={15} />}
          />
          <KpiCard
            label="รอดำเนินการ (รอตรวจ/รออนุมัติ)"
            value={count(["PENDING_REVIEW", "PENDING_APPROVAL"])}
            href="/inbox?status=PENDING_REVIEW"
            active={status === "PENDING_REVIEW" || status === "PENDING_APPROVAL"}
            tone="orange"
            icon={<Clock size={15} />}
          />
          <KpiCard
            label="อนุมัติ / รอจ่ายเงิน"
            value={count(["PENDING_PAYMENT", "PAYING", "PAID", "PENDING_CLEARING", "COMPLETED"])}
            href="/inbox?status=APPROVED_GROUP"
            active={status === "APPROVED_GROUP"}
            tone="green"
            icon={<CheckCircle2 size={15} />}
          />
          <KpiCard
            label="ปฏิเสธ"
            value={count(["REJECTED"])}
            href="/inbox?status=REJECTED"
            active={status === "REJECTED"}
            tone="red"
            icon={<X size={15} />}
          />
          <KpiCard
            label="ส่งกลับแก้ไข"
            value={count(["RETURNED"])}
            href="/inbox?status=RETURNED"
            active={status === "RETURNED"}
            tone="purple"
            icon={<RotateCcw size={15} />}
          />
        </div>

        {/* แถบค้นหา + ตัวกรอง ตามภาพ CI */}
        <form action="/inbox" className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-72 flex-1 max-w-md">
            <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
            <input
              name="q"
              defaultValue={q}
              placeholder="ค้นหาเลขที่เอกสาร, ผู้ขอเบิก, โครงการ..."
              className="input pl-9"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select name="source" defaultValue={source} className="input w-auto">
              <option value="">ระบบต้นทางทั้งหมด</option>
              {SOURCE_SYSTEMS.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name}
                </option>
              ))}
            </select>
            <select name="dept" defaultValue={dept} className="input w-auto">
              <option value="">ทุกแผนก</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select name="status" defaultValue={status} className="input w-auto">
              <option value="">ทุกสถานะ</option>
              {Object.entries(REQUEST_STATUS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
            <button type="submit" className="btn-primary">
              กรองข้อมูล
            </button>
            <a
              href={`/api/export/requests?source=${encodeURIComponent(source)}&status=${encodeURIComponent(status)}&q=${encodeURIComponent(q)}`}
              download
              className="btn-outline"
            >
              <Download size={14} /> ส่งออก CSV
            </a>
            {(q || source || status || dept) && (
              <Link href="/inbox" className="btn-outline">
                ล้างตัวกรอง
              </Link>
            )}
          </div>
        </form>

        {/* ตารางที่กดกางดูรายละเอียด + Line Items ได้เหมือนภาพ CI */}
        <RequestTable rows={rows} />

        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>
            แสดง {rows.length} จาก {all.length} รายการ (คลิกที่แถวเพื่อเปิด/ปิดรายละเอียดและตรวจสอบเอกสาร)
          </span>
          <Link href="/payments" className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline">
            <Wallet size={14} /> ไปยังศูนย์จ่ายเงิน →
          </Link>
        </div>
      </main>
    </div>
  );
}

