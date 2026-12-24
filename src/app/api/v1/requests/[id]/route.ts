import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/** GET /api/v1/requests/:id — 조회ด้วย requestNo (REQ-...) หรือ id */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await prisma.request.findFirst({
    where: { OR: [{ id }, { requestNo: id }] },
    include: {
      sourceSystem: { select: { code: true, name: true } },
      items: { orderBy: { lineNo: "asc" } },
      attachments: true,
      approvals: { orderBy: { createdAt: "asc" } },
      payments: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!r) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({
    request_id: r.requestNo,
    source_module: r.sourceSystem.code,
    source_request_id: r.sourceRequestId,
    status: r.status,
    status_reason: r.statusReason,
    total_amount: r.totalAmount,
    vat_amount: r.vatAmount,
    wht_amount: r.whtAmount,
    due_date: r.dueDate,
    beneficiary: r.beneficiaryName,
    items: r.items,
    attachments: r.attachments,
    approval_history: r.approvals,
    payments: r.payments,
  });
}

