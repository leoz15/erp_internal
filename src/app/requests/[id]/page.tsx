import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { RequestDetailCard } from "@/components/RequestDetailCard";
import { TopBar } from "@/components/TopBar";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function RequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await prisma.request.findFirst({
    where: { OR: [{ id }, { requestNo: id }] },
    include: {
      sourceSystem: { select: { code: true, name: true } },
      items: { orderBy: { lineNo: "asc" } },
      attachments: true,
      approvals: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!r) notFound();

  return (
    <div>
      <TopBar title={`คำขอเบิก ${r.requestNo}`} subtitle={`${r.sourceSystem.name} · ${r.expenseType}`} />
      <main className="space-y-4 p-6">
        <Link href="/inbox" className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-700 hover:underline">
          <ArrowLeft size={14} /> กลับไปที่ Request Inbox
        </Link>
        <RequestDetailCard r={r} standalone />
      </main>
    </div>
  );
}

