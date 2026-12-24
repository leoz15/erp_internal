import "server-only";
import { prisma } from "./prisma";
import { docNoRange } from "./format";
import { nextBatchNo, nextPaymentNo, nextRequestNo } from "./numbering";
import type { CurrentUser } from "./auth";
import type { RequestStatus } from "./constants";

/**
 * Central Accounting Workflow
 *
 *  PENDING_REVIEW ──ตรวจสอบผ่าน──▶ PENDING_APPROVAL ──อนุมัติจ่าย──▶ PENDING_PAYMENT
 *        │  └──ส่งกลับแก้ไข──▶ RETURNED (ต้นทางแก้แล้วส่งใหม่ → PENDING_REVIEW)
 *        └──ไม่อนุมัติ──▶ REJECTED
 *
 *  PENDING_PAYMENT ──จัดรอบจ่าย──▶ PAYING ──ยืนยันจ่าย──▶ PAID ──บันทึกบัญชี──▶ COMPLETED
 *                                              └─(เบิกล่วงหน้า)─▶ PENDING_CLEARING ──เคลียร์──▶ COMPLETED
 *  จ่ายไม่สำเร็จ → กลับเข้าคิว PENDING_PAYMENT โดยไม่ต้องขออนุมัติใหม่
 */

export class WorkflowError extends Error {}

function assertStatus(current: string, allowed: RequestStatus[], requestNo: string) {
  if (!allowed.includes(current as RequestStatus)) {
    throw new WorkflowError(`คำขอ ${requestNo} อยู่ในสถานะที่ไม่สามารถดำเนินการนี้ได้ (${current})`);
  }
}

async function loadRequest(id: string) {
  const r = await prisma.request.findUnique({ where: { id }, include: { sourceSystem: true } });
  if (!r) throw new WorkflowError("ไม่พบคำขอ");
  return r;
}

/** แจ้งสถานะกลับไปยังระบบต้นทาง (ถ้าตั้งค่า callbackUrl ไว้) — ไม่ block การทำงานหลัก */
async function notifySource(requestId: string) {
  try {
    const r = await prisma.request.findUnique({
      where: { id: requestId },
      include: { sourceSystem: true },
    });
    if (!r?.sourceSystem.callbackUrl) return;
    await fetch(r.sourceSystem.callbackUrl, {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": r.sourceSystem.apiKey },
      body: JSON.stringify({
        event: "request.status_changed",
        request_id: r.requestNo,
        source_request_id: r.sourceRequestId,
        status: r.status,
        reason: r.statusReason,
        updated_at: r.updatedAt,
      }),
      signal: AbortSignal.timeout(5000),
    });
  } catch (e) {
    console.warn("[notifySource] failed", e);
  }
}

// ───────────────────────── Pre-Accounting Portal (User & Admin/Manager) ─────────────────────────

export type PortalRequestInput = {
  sourceCode: string;
  expenseType: string;
  docDate: string;
  startDate?: string;
  endDate?: string;
  dueDate: string;
  priority: "NORMAL" | "URGENT";
  costCenter?: string;
  location?: string;
  departmentName: string;
  requesterName: string;
  project?: string;
  purpose?: string;
  estimatedAmount?: number;
  totalAmount: number;
  vatAmount: number;
  whtAmount: number;
  isAdvance: boolean;
  beneficiaryName: string;
  bankName?: string;
  bankAccountNo?: string;
  bankAccountName?: string;
  items: {
    docNo: string;
    vendorName?: string;
    description: string;
    expenseCode?: string;
    expenseAccountName?: string;
    vatRate: number;
    whtRate: number;
    preVatAmount: number;
    vatAmount: number;
    whtAmount: number;
    amount: number;
    note?: string;
    attachmentName?: string;
    attachmentUrl?: string;
  }[];
};

/** 1. USER สร้างคำขอเบิกในระบบต้นทาง → ส่งเข้าคิว ADMIN_REVIEW (รออนุมัติหัวหน้า/Admin) */
export async function createPortalRequest(input: PortalRequestInput) {
  const source = await prisma.sourceSystem.findUnique({ where: { code: input.sourceCode } });
  if (!source) throw new WorkflowError(`ไม่พบระบบต้นทาง ${input.sourceCode}`);
  if (input.totalAmount <= 0) throw new WorkflowError("ยอดเงินขอเบิกต้องมากกว่า 0");
  if (!input.items.length) throw new WorkflowError("กรุณากรอกรายละเอียดค่าใช้จ่ายอย่างน้อย 1 รายการ");

  const docDate = input.docDate ? new Date(input.docDate) : new Date();
  const dueDate = input.dueDate ? new Date(input.dueDate) : new Date(Date.now() + 3 * 86_400_000);

  return prisma.$transaction(async (tx) => {
    const requestNo = await nextRequestNo(tx, docDate);
    const created = await tx.request.create({
      data: {
        requestNo,
        sourceSystemId: source.id,
        sourceRequestId: `PORTAL-${requestNo}`,
        sourceDocNo: docNoRange(
          input.items.map((it) => it.docNo),
          requestNo,
        ),
        expenseType: input.expenseType,
        project: input.project || null,
        purpose: input.purpose || null,
        costCenter: input.costCenter || null,
        location: input.location || null,
        requesterName: input.requesterName,
        departmentName: input.departmentName,
        docDate,
        startDate: input.startDate ? new Date(input.startDate) : null,
        endDate: input.endDate ? new Date(input.endDate) : null,
        dueDate,
        priority: input.priority,
        beneficiaryName: input.beneficiaryName,
        bankName: input.bankName || null,
        bankAccountNo: input.bankAccountNo || null,
        bankAccountName: input.bankAccountName || input.beneficiaryName,
        estimatedAmount: input.estimatedAmount ?? input.totalAmount,
        totalAmount: input.totalAmount,
        vatAmount: input.vatAmount,
        whtAmount: input.whtAmount,
        isAdvance: input.isAdvance,
        status: "ADMIN_REVIEW",
        items: {
          create: input.items.map((it, idx) => ({
            lineNo: idx + 1,
            docNo: it.docNo || "-",
            dueDate,
            payerDept: input.departmentName,
            payee: input.beneficiaryName,
            bankAccountNo: input.bankAccountNo || null,
            vendorName: it.vendorName || null,
            description: it.description,
            expenseCode: it.expenseCode || null,
            expenseAccountName: it.expenseAccountName || null,
            vatRate: it.vatRate,
            whtRate: it.whtRate,
            preVatAmount: it.preVatAmount,
            vatAmount: it.vatAmount,
            whtAmount: it.whtAmount,
            amount: it.amount,
            note: it.note || null,
            attachmentName: it.attachmentName || null,
            attachmentUrl: it.attachmentUrl || null,
          })),
        },
        attachments: {
          create: input.items
            .filter((it) => it.attachmentName)
            .map((it) => ({
              fileName: it.attachmentName!,
              fileType: "RECEIPT",
              url: it.attachmentUrl || null,
            })),
        },
        approvals: {
          create: [
            {
              stage: "SOURCE",
              action: "SUBMITTED",
              actorName: input.requesterName,
              actorRole: `แผนก ${input.departmentName}`,
              comment: `ยื่นคำขอเบิก ${input.expenseType}`,
              toStatus: "ADMIN_REVIEW",
            },
          ],
        },
      },
    });
    return created;
  });
}

/** 2. ADMIN/MANAGER อนุมัติคำขอ → ส่งต่อเข้า Accounting Inbox (PENDING_REVIEW) */
export async function adminApproveRequest(id: string, actorName: string, comment?: string) {
  const r = await loadRequest(id);
  assertStatus(r.status, ["ADMIN_REVIEW"], r.requestNo);
  await prisma.$transaction([
    prisma.request.update({
      where: { id },
      data: { status: "PENDING_REVIEW", statusReason: null, submittedAt: new Date() },
    }),
    prisma.approvalLog.create({
      data: {
        requestId: id,
        stage: "DEPARTMENT",
        action: "APPROVED",
        actorName: actorName || "ผู้จัดการแผนก (Admin)",
        actorRole: "Admin / Manager",
        comment: comment || "ตรวจสอบคำร้องผ่าน — ส่งต่อให้ฝ่ายบัญชี",
        fromStatus: r.status,
        toStatus: "PENDING_REVIEW",
      },
    }),
  ]);
}

/** ADMIN/MANAGER ส่งกลับแก้ไข */
export async function adminReturnRequest(id: string, actorName: string, reason: string) {
  if (!reason.trim()) throw new WorkflowError("กรุณาระบุเหตุผลที่ส่งกลับแก้ไข");
  const r = await loadRequest(id);
  assertStatus(r.status, ["ADMIN_REVIEW"], r.requestNo);
  await prisma.$transaction([
    prisma.request.update({ where: { id }, data: { status: "RETURNED", statusReason: reason } }),
    prisma.approvalLog.create({
      data: {
        requestId: id,
        stage: "DEPARTMENT",
        action: "RETURNED",
        actorName: actorName || "ผู้จัดการแผนก (Admin)",
        actorRole: "Admin / Manager",
        comment: reason,
        fromStatus: r.status,
        toStatus: "RETURNED",
      },
    }),
  ]);
}

/** USER แก้ไขแล้วส่งคำขอใหม่ (จาก RETURNED → ADMIN_REVIEW) */
export async function userResubmitRequest(id: string, actorName: string, note?: string) {
  const r = await loadRequest(id);
  assertStatus(r.status, ["RETURNED"], r.requestNo);
  await prisma.$transaction([
    prisma.request.update({ where: { id }, data: { status: "ADMIN_REVIEW", statusReason: null } }),
    prisma.approvalLog.create({
      data: {
        requestId: id,
        stage: "SOURCE",
        action: "RESUBMITTED",
        actorName: actorName || r.requesterName,
        actorRole: `แผนก ${r.departmentName}`,
        comment: note || "แก้ไขเอกสารและส่งเข้าระบบใหม่",
        fromStatus: r.status,
        toStatus: "ADMIN_REVIEW",
      },
    }),
  ]);
}

/** USER ยกเลิกคำขอ */
export async function userCancelRequest(id: string, actorName: string, reason?: string) {
  const r = await loadRequest(id);
  assertStatus(r.status, ["ADMIN_REVIEW", "RETURNED", "PENDING_REVIEW"], r.requestNo);
  await prisma.$transaction([
    prisma.request.update({
      where: { id },
      data: { status: "CANCELLED", statusReason: reason || "ผู้ขอเบิกยกเลิกคำขอ" },
    }),
    prisma.approvalLog.create({
      data: {
        requestId: id,
        stage: "SOURCE",
        action: "CANCELLED",
        actorName: actorName || r.requesterName,
        actorRole: `แผนก ${r.departmentName}`,
        comment: reason || "ยกเลิกรายการ",
        fromStatus: r.status,
        toStatus: "CANCELLED",
      },
    }),
  ]);
}

// ───────────────────────── Accounting Review ─────────────────────────

export async function reviewPass(id: string, user: CurrentUser, checklist: string[], comment?: string) {
  const r = await loadRequest(id);
  assertStatus(r.status, ["PENDING_REVIEW"], r.requestNo);
  await prisma.$transaction([
    prisma.request.update({
      where: { id },
      data: { status: "PENDING_APPROVAL", statusReason: null, reviewChecklist: JSON.stringify(checklist) },
    }),
    prisma.approvalLog.create({
      data: {
        requestId: id,
        stage: "ACCOUNTING_REVIEW",
        action: "REVIEW_PASSED",
        actorName: user.name,
        actorRole: user.title,
        comment: comment || null,
        fromStatus: r.status,
        toStatus: "PENDING_APPROVAL",
      },
    }),
  ]);
  await notifySource(id);
}

export async function returnRequest(id: string, user: CurrentUser, reason: string) {
  if (!reason.trim()) throw new WorkflowError("กรุณาระบุเหตุผลที่ส่งกลับแก้ไข");
  const r = await loadRequest(id);
  assertStatus(r.status, ["PENDING_REVIEW", "PENDING_APPROVAL"], r.requestNo);
  await prisma.$transaction([
    prisma.request.update({ where: { id }, data: { status: "RETURNED", statusReason: reason } }),
    prisma.approvalLog.create({
      data: {
        requestId: id,
        stage: r.status === "PENDING_APPROVAL" ? "FINAL_APPROVAL" : "ACCOUNTING_REVIEW",
        action: "RETURNED",
        actorName: user.name,
        actorRole: user.title,
        comment: reason,
        fromStatus: r.status,
        toStatus: "RETURNED",
      },
    }),
  ]);
  await notifySource(id);
}

export async function rejectRequest(id: string, user: CurrentUser, reason: string) {
  if (!reason.trim()) throw new WorkflowError("กรุณาระบุเหตุผลที่ไม่อนุมัติ");
  const r = await loadRequest(id);
  assertStatus(r.status, ["PENDING_REVIEW", "PENDING_APPROVAL"], r.requestNo);
  await prisma.$transaction([
    prisma.request.update({ where: { id }, data: { status: "REJECTED", statusReason: reason } }),
    prisma.approvalLog.create({
      data: {
        requestId: id,
        stage: r.status === "PENDING_APPROVAL" ? "FINAL_APPROVAL" : "ACCOUNTING_REVIEW",
        action: "REJECTED",
        actorName: user.name,
        actorRole: user.title,
        comment: reason,
        fromStatus: r.status,
        toStatus: "REJECTED",
      },
    }),
  ]);
  await notifySource(id);
}

/** อนุมัติขั้นสุดท้าย → สร้างรายการจ่ายเงินเข้าคิว Payment Center */
export async function finalApprove(ids: string[], user: CurrentUser, comment?: string) {
  for (const id of ids) {
    const r = await loadRequest(id);
    assertStatus(r.status, ["PENDING_APPROVAL"], r.requestNo);
    await prisma.$transaction(async (tx) => {
      const paymentNo = await nextPaymentNo(tx);
      await tx.payment.create({
        data: {
          paymentNo,
          requestId: id,
          amount: r.totalAmount - r.whtAmount,
          scheduledDate: r.dueDate,
          status: "PENDING",
        },
      });
      await tx.request.update({ where: { id }, data: { status: "PENDING_PAYMENT", statusReason: null } });
      await tx.approvalLog.create({
        data: {
          requestId: id,
          stage: "FINAL_APPROVAL",
          action: "FINAL_APPROVED",
          actorName: user.name,
          actorRole: user.title,
          comment: comment || null,
          fromStatus: r.status,
          toStatus: "PENDING_PAYMENT",
        },
      });
    });
    await notifySource(id);
  }
}

// ───────────────────────── Payment Center ─────────────────────────

/** จัดรายการเข้ารอบจ่าย (Payment Batch) */
export async function createBatch(
  paymentIds: string[],
  user: CurrentUser,
  method: string,
  note?: string,
  paymentChannel?: string,
) {
  if (paymentIds.length === 0) throw new WorkflowError("กรุณาเลือกรายการอย่างน้อย 1 รายการ");
  const payments = await prisma.payment.findMany({
    where: { id: { in: paymentIds } },
    include: { request: true },
  });
  const invalid = payments.filter((p) => p.status !== "PENDING");
  if (invalid.length) throw new WorkflowError(`มีรายการที่ไม่ได้อยู่ในสถานะรอจ่าย: ${invalid.map((p) => p.paymentNo).join(", ")}`);

  return prisma.$transaction(async (tx) => {
    const batchNo = await nextBatchNo(tx);
    const batch = await tx.paymentBatch.create({ data: { batchNo, createdBy: user.name, note: note || null } });
    for (const p of payments) {
      await tx.payment.update({
        where: { id: p.id },
        data: {
          status: "PREPARING",
          batch: { connect: { id: batch.id } },
          method,
          paymentChannel: paymentChannel?.trim() || p.paymentChannel || null,
          processedBy: user.name,
        },
      });
      await tx.request.update({ where: { id: p.requestId }, data: { status: "PAYING" } });
      await tx.approvalLog.create({
        data: {
          requestId: p.requestId,
          stage: "PAYMENT",
          action: "BATCHED",
          actorName: user.name,
          actorRole: user.title,
          comment: `${batchNo} (${p.paymentNo})${paymentChannel ? ` · ${paymentChannel}` : ""}`,
          fromStatus: p.request.status,
          toStatus: "PAYING",
        },
      });
    }
    return batch;
  });
}

/** ส่งรายการโอนให้ธนาคารแล้ว → รอยืนยันผล */
export async function markSent(paymentIds: string[], user: CurrentUser) {
  const payments = await prisma.payment.findMany({ where: { id: { in: paymentIds } } });
  const invalid = payments.filter((p) => p.status !== "PREPARING");
  if (invalid.length) throw new WorkflowError(`มีรายการที่ไม่ได้อยู่ในสถานะเตรียมจ่าย: ${invalid.map((p) => p.paymentNo).join(", ")}`);
  await prisma.$transaction(async (tx) => {
    for (const p of payments) {
      await tx.payment.update({ where: { id: p.id }, data: { status: "AWAITING_CONFIRM" } });
      await tx.approvalLog.create({
        data: {
          requestId: p.requestId,
          stage: "PAYMENT",
          action: "SENT_TO_BANK",
          actorName: user.name,
          actorRole: user.title,
          comment: p.paymentNo,
        },
      });
      if (p.batchId) await tx.paymentBatch.update({ where: { id: p.batchId }, data: { status: "AWAITING_CONFIRM" } });
    }
  });
}

/** ยืนยันว่าเงินออกจากธนาคารจริง (แยกจากการอนุมัติจ่าย) */
export async function confirmPaid(
  paymentId: string,
  user: CurrentUser,
  data: {
    paidAt: Date;
    bankRef: string;
    method?: string;
    paymentChannel?: string;
    proofFileName?: string;
    proofUrl?: string;
  },
) {
  if (!data.bankRef.trim()) throw new WorkflowError("กรุณาระบุเลขที่อ้างอิงการจ่ายเงิน");
  if (data.paymentChannel !== undefined && !data.paymentChannel.trim()) {
    throw new WorkflowError("กรุณาระบุช่องทางที่จ่ายเงิน");
  }
  const p = await prisma.payment.findUnique({ where: { id: paymentId }, include: { request: true } });
  if (!p) throw new WorkflowError("ไม่พบรายการจ่ายเงิน");
  if (!["PENDING", "PREPARING", "AWAITING_CONFIRM"].includes(p.status))
    throw new WorkflowError(`รายการ ${p.paymentNo} ไม่อยู่ในสถานะที่ยืนยันการจ่ายได้`);

  const finalMethod = data.method || p.method;
  const finalChannel = data.paymentChannel?.trim() || p.paymentChannel || null;
  const methodLabel = finalMethod === "CASH" ? "เงินสด" : finalMethod === "CHEQUE" ? "เช็ค" : "โอนเงิน";
  // รายการทั่วไป (มีใบเสร็จครบแล้ว) ปิดรายการ (COMPLETED) ทันทีเมื่อจ่ายเงิน; รายการเบิกล่วงหน้าไปรอเคลียร์ใบเสร็จ
  const nextStatus: RequestStatus = p.request.isAdvance ? "PENDING_CLEARING" : "COMPLETED";
  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: p.id },
      data: {
        status: "PAID",
        method: finalMethod,
        paymentChannel: finalChannel,
        paidAt: data.paidAt,
        bankRef: data.bankRef,
        proofFileName: data.proofFileName || null,
        processedBy: user.name,
      },
    });
    if (data.proofFileName) {
      await tx.attachment.create({
        data: {
          requestId: p.requestId,
          fileName: data.proofFileName,
          fileType: "PAYMENT_PROOF",
          url: data.proofUrl || null,
        },
      });
    }
    await tx.request.update({ where: { id: p.requestId }, data: { status: nextStatus, statusReason: null } });
    await tx.approvalLog.create({
      data: {
        requestId: p.requestId,
        stage: "PAYMENT",
        action: "PAID",
        actorName: user.name,
        actorRole: user.title,
        comment: `${p.paymentNo} · ${methodLabel}${finalChannel ? ` (${finalChannel})` : ""} · Ref ${data.bankRef}${
          nextStatus === "COMPLETED" ? " · บันทึกบัญชีปิดรายการอัตโนมัติ" : " · รอเคลียร์ใบเสร็จ"
        }`,
        fromStatus: p.request.status,
        toStatus: nextStatus,
      },
    });
    if (p.batchId) {
      const open = await tx.payment.count({
        where: { batchId: p.batchId, status: { in: ["PREPARING", "AWAITING_CONFIRM"] } },
      });
      if (open === 0) await tx.paymentBatch.update({ where: { id: p.batchId }, data: { status: "COMPLETED" } });
    }
  });
  await notifySource(p.requestId);
}

/** ยืนยันจ่ายทั้งรอบ (Payment Batch) ในคลิกเดียว */
export async function confirmBatchPaid(
  batchId: string,
  user: CurrentUser,
  data: {
    paidAt: Date;
    bankRef: string;
    method?: string;
    paymentChannel?: string;
    proofFileName?: string;
    proofUrl?: string;
  },
) {
  if (!data.bankRef.trim()) throw new WorkflowError("กรุณาระบุเลขที่อ้างอิงการจ่ายเงิน");
  const openPayments = await prisma.payment.findMany({
    where: { batchId, status: { in: ["PREPARING", "AWAITING_CONFIRM", "PENDING"] } },
    orderBy: { paymentNo: "asc" },
  });
  if (openPayments.length === 0) {
    throw new WorkflowError("ไม่มีรายการที่รอยืนยันการจ่ายในรอบนี้");
  }
  for (const p of openPayments) {
    await confirmPaid(p.id, user, data);
  }
  await prisma.paymentBatch.update({ where: { id: batchId }, data: { status: "COMPLETED" } });
  return openPayments.length;
}

export async function markFailed(paymentId: string, user: CurrentUser, reason: string) {
  if (!reason.trim()) throw new WorkflowError("กรุณาระบุสาเหตุที่จ่ายไม่สำเร็จ");
  const p = await prisma.payment.findUnique({ where: { id: paymentId }, include: { request: true } });
  if (!p) throw new WorkflowError("ไม่พบรายการจ่ายเงิน");
  if (!["PREPARING", "AWAITING_CONFIRM"].includes(p.status))
    throw new WorkflowError(`รายการ ${p.paymentNo} ไม่อยู่ในสถานะที่บันทึกจ่ายไม่สำเร็จได้`);
  await prisma.$transaction([
    prisma.payment.update({ where: { id: p.id }, data: { status: "FAILED", failReason: reason } }),
    prisma.request.update({ where: { id: p.requestId }, data: { status: "PENDING_PAYMENT", statusReason: `จ่ายไม่สำเร็จ: ${reason}` } }),
    prisma.approvalLog.create({
      data: {
        requestId: p.requestId,
        stage: "PAYMENT",
        action: "PAYMENT_FAILED",
        actorName: user.name,
        actorRole: user.title,
        comment: `${p.paymentNo}: ${reason}`,
        fromStatus: p.request.status,
        toStatus: "PENDING_PAYMENT",
      },
    }),
  ]);
}

/** กลับเข้าคิวจ่าย — ไม่ต้องขออนุมัติใหม่ (ยอดเงิน/ข้อมูลไม่เปลี่ยน) */
export async function requeuePayment(paymentId: string, user: CurrentUser) {
  const p = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!p) throw new WorkflowError("ไม่พบรายการจ่ายเงิน");
  if (p.status !== "FAILED") throw new WorkflowError("กลับเข้าคิวได้เฉพาะรายการที่จ่ายไม่สำเร็จ");
  await prisma.$transaction(async (tx) => {
    await tx.payment.update({ where: { id: p.id }, data: { status: "CANCELLED" } });
    const paymentNo = await nextPaymentNo(tx);
    await tx.payment.create({
      data: {
        paymentNo,
        requestId: p.requestId,
        amount: p.amount,
        method: p.method,
        scheduledDate: new Date(),
        status: "PENDING",
        attempt: p.attempt + 1,
      },
    });
    await tx.approvalLog.create({
      data: {
        requestId: p.requestId,
        stage: "PAYMENT",
        action: "REQUEUED",
        actorName: user.name,
        actorRole: user.title,
        comment: `${p.paymentNo} → ${paymentNo}`,
      },
    });
  });
}

// ───────────────────────── Close / Clearing ─────────────────────────

export type ItemClearingInput = {
  itemId: string;
  actualAmount?: number;
  attachmentName?: string;
  attachmentUrl?: string;
};

export type ClearingInput = {
  comment?: string;
  actualSpent?: number;
  refundMethod?: string;
  receiptFileName?: string;
  receiptUrl?: string;
  refundSlipFileName?: string;
  refundSlipUrl?: string;
  itemClearings?: ItemClearingInput[];
};

function computeClearingDiff(totalAmount: number, actualSpent: number, refundMethod?: string, comment?: string) {
  if (actualSpent < 0) throw new WorkflowError("ยอดใช้จ่ายจริงต้องไม่ติดลบ");
  const refundAmount = Math.round((totalAmount - actualSpent) * 100) / 100;
  const resolvedRefundMethod = refundAmount > 0 ? refundMethod || "BANK_TRANSFER" : null;
  const diffText =
    refundAmount > 0
      ? `คืนบัญชี ฿${refundAmount.toLocaleString("th-TH", { minimumFractionDigits: 2 })} (${resolvedRefundMethod === "BANK_TRANSFER" ? "โอนคืน" : "เงินสด"})`
      : refundAmount < 0
        ? `ใช้เกินยอดเบิก ฿${Math.abs(refundAmount).toLocaleString("th-TH", { minimumFractionDigits: 2 })}`
        : "ใช้ครบพอดีตามยอดเบิก";
  const summary = `เบิก ${totalAmount.toLocaleString("th-TH")} · ใช้จริง ${actualSpent.toLocaleString("th-TH")} · ${diffText}${comment ? ` (${comment})` : ""}`;
  return { refundAmount, refundMethod: resolvedRefundMethod, summary };
}

async function applyClearingAttachments(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  requestId: string,
  opts: ClearingInput,
  refundAmount: number,
) {
  if (opts.itemClearings?.length) {
    for (const ic of opts.itemClearings) {
      const item = await tx.requestItem.findFirst({ where: { id: ic.itemId, requestId } });
      if (!item) continue;
      await tx.requestItem.update({
        where: { id: item.id },
        data: {
          ...(ic.actualAmount !== undefined ? { actualAmount: ic.actualAmount } : {}),
          ...(ic.attachmentName ? { attachmentName: ic.attachmentName } : {}),
          ...(ic.attachmentUrl ? { attachmentUrl: ic.attachmentUrl } : {}),
        },
      });
      if (ic.attachmentName) {
        await tx.attachment.create({
          data: {
            requestId,
            fileName: `[${item.docNo}] ${ic.attachmentName}`,
            fileType: "RECEIPT",
            url: ic.attachmentUrl || null,
          },
        });
      }
    }
  }
  if (opts.receiptFileName) {
    await tx.attachment.create({
      data: {
        requestId,
        fileName: opts.receiptFileName,
        fileType: "RECEIPT",
        url: opts.receiptUrl || null,
      },
    });
  }
  if (opts.refundSlipFileName && refundAmount > 0) {
    await tx.attachment.create({
      data: {
        requestId,
        fileName: opts.refundSlipFileName,
        fileType: "REFUND_SLIP",
        url: opts.refundSlipUrl || null,
      },
    });
  }
}

/** บันทึกไฟล์แนบ / ยอดใช้จริงรายรายการได้ทันที */
export async function saveItemAttachment(
  requestId: string,
  itemId: string,
  data: { actualAmount?: number; attachmentName?: string; attachmentUrl?: string },
) {
  const item = await prisma.requestItem.findFirst({ where: { id: itemId, requestId } });
  if (!item) throw new WorkflowError("ไม่พบรายการค่าใช้จ่าย");
  await prisma.$transaction(async (tx) => {
    await tx.requestItem.update({
      where: { id: item.id },
      data: {
        ...(data.actualAmount !== undefined ? { actualAmount: data.actualAmount } : {}),
        ...(data.attachmentName !== undefined ? { attachmentName: data.attachmentName } : {}),
        ...(data.attachmentUrl !== undefined ? { attachmentUrl: data.attachmentUrl } : {}),
      },
    });
    if (data.attachmentName) {
      await tx.attachment.create({
        data: {
          requestId,
          fileName: `[${item.docNo}] ${data.attachmentName}`,
          fileType: "RECEIPT",
          url: data.attachmentUrl || null,
        },
      });
    }
  });
}

/** USER แนบหลักฐานเคลียร์บิล + ยอดใช้จริง + สลิปคืนเงิน → ส่งให้บัญชีตรวจปิดรายการ (CLEARING_SUBMITTED) */
export async function userSubmitClearing(id: string, actorName: string, opts: ClearingInput) {
  const r = await loadRequest(id);
  assertStatus(r.status, ["PENDING_CLEARING"], r.requestNo);
  const sumFromItems = opts.itemClearings?.length
    ? opts.itemClearings.reduce((s, ic) => s + (ic.actualAmount ?? 0), 0)
    : undefined;
  const actualSpent = opts.actualSpent ?? sumFromItems ?? r.totalAmount;
  const { refundAmount, refundMethod, summary } = computeClearingDiff(
    r.totalAmount,
    actualSpent,
    opts.refundMethod,
    opts.comment,
  );

  await prisma.$transaction(async (tx) => {
    await tx.request.update({
      where: { id },
      data: { status: "CLEARING_SUBMITTED", actualSpent, refundAmount, refundMethod },
    });
    await applyClearingAttachments(tx, id, opts, refundAmount);
    await tx.approvalLog.create({
      data: {
        requestId: id,
        stage: "CLEARING",
        action: "CLEARING_SUBMITTED",
        actorName: actorName || r.requesterName,
        actorRole: `แผนก ${r.departmentName}`,
        comment: summary,
        fromStatus: r.status,
        toStatus: "CLEARING_SUBMITTED",
      },
    });
  });
}

/** เคลียร์เงินทดรอง / บันทึกบัญชีปิดรายการ (บัญชีตรวจรับ → COMPLETED) */
export async function closeRequest(id: string, user: CurrentUser, input?: string | ClearingInput) {
  const r = await loadRequest(id);
  assertStatus(r.status, ["PAID", "PENDING_CLEARING", "CLEARING_SUBMITTED"], r.requestNo);
  const isClearing = r.status === "PENDING_CLEARING" || r.status === "CLEARING_SUBMITTED";
  const opts: ClearingInput = typeof input === "string" ? { comment: input } : (input ?? {});

  const actualSpent = opts.actualSpent ?? r.actualSpent ?? r.totalAmount;
  const { refundAmount, refundMethod, summary } = computeClearingDiff(
    r.totalAmount,
    actualSpent,
    opts.refundMethod ?? r.refundMethod ?? undefined,
    opts.comment,
  );

  await prisma.$transaction(async (tx) => {
    await tx.request.update({
      where: { id },
      data: {
        status: "COMPLETED",
        ...(isClearing ? { actualSpent, refundAmount, refundMethod } : {}),
      },
    });
    await applyClearingAttachments(tx, id, opts, refundAmount);
    await tx.approvalLog.create({
      data: {
        requestId: id,
        stage: isClearing ? "CLEARING" : "PAYMENT",
        action: "CLEARED",
        actorName: user.name,
        actorRole: user.title,
        comment: isClearing ? summary : opts.comment || "บันทึกบัญชีและปิดรายการ",
        fromStatus: r.status,
        toStatus: "COMPLETED",
      },
    });
  });
  await notifySource(id);
}

