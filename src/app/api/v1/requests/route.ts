import { NextResponse } from "next/server";
import { z } from "zod";
import { docNoRange } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { nextRequestNo } from "@/lib/numbering";

/**
 * CENTRAL REQUEST API — POST /api/v1/requests  &  GET /api/v1/requests
 *
 * ระบบต้นทาง (Petty Cash, Budget Site, Budget Trip, ...) ส่ง Request ที่ผ่านการอนุมัติจากต้นทางแล้วเข้ามาที่กล่องเดียว
 * - ใช้ `source_module` + `source_request_id` แยกจาก `request_id` กลาง เพื่อป้องกันเลขเอกสารซ้ำ
 * - ถ้ารายการเดิมเคยถูก "ส่งกลับแก้ไข" (RETURNED) การส่งซ้ำด้วย source_request_id เดิมจะอัปเดตข้อมูลและเปลี่ยนสถานะกลับเป็น PENDING_REVIEW
 */

const PayloadSchema = z.object({
  source_module: z.string().min(1),
  source_request_id: z.string().min(1),
  source_doc_no: z.string().optional(),
  requester: z.string().min(1),
  department: z.string().min(1),
  expense_type: z.string().min(1),
  project: z.string().optional(),
  purpose: z.string().optional(),
  cost_center: z.string().optional(),
  location: z.string().optional(),
  doc_date: z.string().optional(),
  payment_due_date: z.string(),
  priority: z.enum(["NORMAL", "URGENT"]).default("NORMAL"),
  is_advance: z.boolean().default(false),
  total_amount: z.number().positive(),
  vat_amount: z.number().min(0).default(0),
  wht_amount: z.number().min(0).default(0),
  beneficiary: z.string().min(1),
  bank_account: z
    .object({
      bank_name: z.string().optional(),
      account_no: z.string().optional(),
      account_name: z.string().optional(),
    })
    .optional(),
  items: z
    .array(
      z.object({
        doc_no: z.string().default("-"),
        due_date: z.string().optional(),
        payer_dept: z.string().optional(),
        payee: z.string().optional(),
        bank_account_no: z.string().optional(),
        description: z.string().min(1),
        expense_code: z.string().optional(),
        expense_account_name: z.string().optional(),
        note: z.string().optional(),
        amount: z.number().positive(),
        vat_amount: z.number().default(0),
        wht_amount: z.number().default(0),
      }),
    )
    .min(1),
  attachments: z
    .array(
      z.object({
        file_name: z.string(),
        file_type: z.string().default("RECEIPT"),
        url: z.string().optional(),
      }),
    )
    .default([]),
  approval_history: z
    .array(
      z.object({
        stage: z.string().default("DEPARTMENT"),
        actor_name: z.string(),
        actor_role: z.string().optional(),
        action: z.string().default("APPROVED"),
        comment: z.string().optional(),
        approved_at: z.string().optional(),
      }),
    )
    .default([]),
});

export async function POST(req: Request) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = PayloadSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten() }, { status: 422 });
  }
  const body = parsed.data;

  const source = await prisma.sourceSystem.findUnique({ where: { code: body.source_module } });
  if (!source || !source.active) {
    return NextResponse.json({ error: `Unknown or inactive source_module: ${body.source_module}` }, { status: 400 });
  }

  // ตรวจ API key (ถ้าระบบต้นทางส่ง header x-api-key มา)
  const apiKey = req.headers.get("x-api-key");
  if (apiKey && apiKey !== source.apiKey) {
    return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
  }

  const existing = await prisma.request.findUnique({
    where: { sourceSystemId_sourceRequestId: { sourceSystemId: source.id, sourceRequestId: body.source_request_id } },
  });

  if (existing && existing.status !== "RETURNED") {
    return NextResponse.json(
      {
        message: "Already exists",
        request_id: existing.requestNo,
        id: existing.id,
        status: existing.status,
      },
      { status: 200 },
    );
  }

  const dueDate = new Date(body.payment_due_date);
  const docDate = body.doc_date ? new Date(body.doc_date) : new Date();
  const itemRows = body.items.map((it, idx) => ({
    lineNo: idx + 1,
    docNo: it.doc_no,
    dueDate: it.due_date ? new Date(it.due_date) : dueDate,
    payerDept: it.payer_dept ?? body.department,
    payee: it.payee ?? body.beneficiary,
    bankAccountNo: it.bank_account_no ?? body.bank_account?.account_no ?? null,
    description: it.description,
    expenseCode: it.expense_code ?? null,
    expenseAccountName: it.expense_account_name ?? null,
    note: it.note ?? null,
    amount: it.amount,
    vatAmount: it.vat_amount,
    whtAmount: it.wht_amount,
  }));

  if (existing) {
    // ส่งกลับมาใหม่หลังจากแก้ไข (RETURNED → PENDING_REVIEW)
    const updated = await prisma.$transaction(async (tx) => {
      await tx.requestItem.deleteMany({ where: { requestId: existing.id } });
      const r = await tx.request.update({
        where: { id: existing.id },
        data: {
          sourceDocNo: body.source_doc_no ?? existing.sourceDocNo,
          expenseType: body.expense_type,
          project: body.project ?? null,
          purpose: body.purpose ?? null,
          costCenter: body.cost_center ?? null,
          location: body.location ?? null,
          requesterName: body.requester,
          departmentName: body.department,
          dueDate,
          priority: body.priority,
          beneficiaryName: body.beneficiary,
          bankName: body.bank_account?.bank_name ?? null,
          bankAccountNo: body.bank_account?.account_no ?? null,
          bankAccountName: body.bank_account?.account_name ?? body.beneficiary,
          totalAmount: body.total_amount,
          vatAmount: body.vat_amount,
          whtAmount: body.wht_amount,
          isAdvance: body.is_advance,
          status: "PENDING_REVIEW",
          statusReason: null,
          items: { create: itemRows },
          attachments: body.attachments.length
            ? { create: body.attachments.map((a) => ({ fileName: a.file_name, fileType: a.file_type, url: a.url })) }
            : undefined,
        },
      });
      await tx.approvalLog.create({
        data: {
          requestId: existing.id,
          stage: "SOURCE",
          action: "RESUBMITTED",
          actorName: body.requester,
          actorRole: source.name,
          fromStatus: "RETURNED",
          toStatus: "PENDING_REVIEW",
        },
      });
      return r;
    });
    return NextResponse.json({ request_id: updated.requestNo, id: updated.id, status: updated.status });
  }

  const created = await prisma.$transaction(async (tx) => {
    const requestNo = await nextRequestNo(tx);
    return tx.request.create({
      data: {
        requestNo,
        sourceSystemId: source.id,
        sourceRequestId: body.source_request_id,
        sourceDocNo:
          body.source_doc_no ??
          docNoRange(
            body.items.map((it) => it.doc_no),
            body.source_request_id,
          ),
        expenseType: body.expense_type,
        project: body.project ?? null,
        purpose: body.purpose ?? null,
        costCenter: body.cost_center ?? null,
        location: body.location ?? null,
        requesterName: body.requester,
        departmentName: body.department,
        docDate,
        dueDate,
        priority: body.priority,
        beneficiaryName: body.beneficiary,
        bankName: body.bank_account?.bank_name ?? null,
        bankAccountNo: body.bank_account?.account_no ?? null,
        bankAccountName: body.bank_account?.account_name ?? body.beneficiary,
        totalAmount: body.total_amount,
        vatAmount: body.vat_amount,
        whtAmount: body.wht_amount,
        isAdvance: body.is_advance,
        status: "PENDING_REVIEW",
        items: { create: itemRows },
        attachments: {
          create: body.attachments.map((a) => ({ fileName: a.file_name, fileType: a.file_type, url: a.url })),
        },
        approvals: {
          create: [
            { stage: "SOURCE", action: "SUBMITTED", actorName: body.requester, actorRole: `แผนก ${body.department}`, createdAt: docDate },
            ...body.approval_history.map((h) => ({
              stage: h.stage,
              action: h.action,
              actorName: h.actor_name,
              actorRole: h.actor_role ?? null,
              comment: h.comment ?? null,
              createdAt: h.approved_at ? new Date(h.approved_at) : new Date(),
            })),
            { stage: "SOURCE", action: "RECEIVED", actorName: "ระบบ", actorRole: source.name, toStatus: "PENDING_REVIEW" },
          ],
        },
      },
    });
  });

  return NextResponse.json({ request_id: created.requestNo, id: created.id, status: created.status }, { status: 201 });
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const sourceModule = searchParams.get("source_module");
  const sourceRequestId = searchParams.get("source_request_id");
  const status = searchParams.get("status");

  const rows = await prisma.request.findMany({
    where: {
      ...(sourceModule ? { sourceSystem: { code: sourceModule } } : {}),
      ...(sourceRequestId ? { sourceRequestId } : {}),
      ...(status ? { status } : {}),
    },
    include: { sourceSystem: { select: { code: true, name: true } }, payments: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return NextResponse.json({
    data: rows.map((r) => ({
      request_id: r.requestNo,
      source_module: r.sourceSystem.code,
      source_request_id: r.sourceRequestId,
      status: r.status,
      status_reason: r.statusReason,
      total_amount: r.totalAmount,
      payments: r.payments.map((p) => ({
        payment_no: p.paymentNo,
        status: p.status,
        amount: p.amount,
        paid_at: p.paidAt,
        bank_ref: p.bankRef,
      })),
      updated_at: r.updatedAt,
    })),
  });
}

