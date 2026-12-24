"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  WorkflowError,
  adminApproveRequest,
  adminReturnRequest,
  closeRequest,
  confirmBatchPaid,
  confirmPaid,
  createBatch,
  createPortalRequest,
  finalApprove,
  markFailed,
  markSent,
  rejectRequest,
  requeuePayment,
  returnRequest,
  reviewPass,
  saveItemAttachment,
  userCancelRequest,
  userResubmitRequest,
  userSubmitClearing,
  type ClearingInput,
  type PortalRequestInput,
} from "@/lib/workflow";

export type ActionResult = { ok: true; message?: string; id?: string } | { ok: false; error: string };

async function run(fn: () => Promise<string | { message?: string; id?: string } | void>): Promise<ActionResult> {
  try {
    const res = await fn();
    revalidatePath("/");
    revalidatePath("/inbox");
    revalidatePath("/review");
    revalidatePath("/clearing");
    revalidatePath("/payments");
    revalidatePath("/payments/batches");
    revalidatePath("/payments/history");
    revalidatePath("/gl");
    revalidatePath("/portal");
    revalidatePath("/portal/new");
    revalidatePath("/portal/track");
    revalidatePath("/portal/history");
    revalidatePath("/general-expense/new");
    revalidatePath("/general-expense/track");
    revalidatePath("/general-expense/history");
    if (typeof res === "string") return { ok: true, message: res };
    if (res && typeof res === "object") return { ok: true, message: res.message, id: res.id };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof WorkflowError ? e.message : (e as Error).message };
  }
}

export async function actionReviewPass(requestId: string, checklist: string[], comment?: string) {
  return run(async () => {
    const user = await getCurrentUser();
    await reviewPass(requestId, user, checklist, comment);
    revalidatePath(`/requests/${requestId}`);
  });
}

export async function actionReturnRequest(requestId: string, reason: string) {
  return run(async () => {
    const user = await getCurrentUser();
    await returnRequest(requestId, user, reason);
    revalidatePath(`/requests/${requestId}`);
  });
}

export async function actionRejectRequest(requestId: string, reason: string) {
  return run(async () => {
    const user = await getCurrentUser();
    await rejectRequest(requestId, user, reason);
    revalidatePath(`/requests/${requestId}`);
  });
}

export async function actionFinalApprove(requestIds: string[], comment?: string) {
  return run(async () => {
    const user = await getCurrentUser();
    await finalApprove(requestIds, user, comment);
    for (const id of requestIds) revalidatePath(`/requests/${id}`);
  });
}

export async function actionCreateBatch(
  paymentIds: string[],
  method: string,
  note?: string,
  paymentChannel?: string,
) {
  return run(async () => {
    const user = await getCurrentUser();
    const b = await createBatch(paymentIds, user, method, note, paymentChannel);
    return `สร้างรอบจ่าย ${b.batchNo} แล้ว`;
  });
}

export async function actionMarkSent(paymentIds: string[]) {
  return run(async () => {
    const user = await getCurrentUser();
    await markSent(paymentIds, user);
  });
}

export async function actionConfirmPaid(
  paymentId: string,
  payload: {
    paidDate: string;
    bankRef: string;
    method?: string;
    paymentChannel?: string;
    proofFileName?: string;
    proofUrl?: string;
  },
) {
  return run(async () => {
    const user = await getCurrentUser();
    await confirmPaid(paymentId, user, {
      paidAt: payload.paidDate ? new Date(payload.paidDate) : new Date(),
      bankRef: payload.bankRef,
      method: payload.method,
      paymentChannel: payload.paymentChannel,
      proofFileName: payload.proofFileName,
      proofUrl: payload.proofUrl,
    });
  });
}

export async function actionConfirmBatchPaid(
  batchId: string,
  payload: {
    paidDate: string;
    bankRef: string;
    method?: string;
    paymentChannel?: string;
    proofFileName?: string;
    proofUrl?: string;
  },
) {
  return run(async () => {
    const user = await getCurrentUser();
    const count = await confirmBatchPaid(batchId, user, {
      paidAt: payload.paidDate ? new Date(payload.paidDate) : new Date(),
      bankRef: payload.bankRef,
      method: payload.method,
      paymentChannel: payload.paymentChannel,
      proofFileName: payload.proofFileName,
      proofUrl: payload.proofUrl,
    });
    return `ยืนยันการจ่ายทั้งรอบ (${count} รายการ) สำเร็จ`;
  });
}

export async function actionMarkFailed(paymentId: string, reason: string) {
  return run(async () => {
    const user = await getCurrentUser();
    await markFailed(paymentId, user, reason);
  });
}

export async function actionRequeuePayment(paymentId: string) {
  return run(async () => {
    const user = await getCurrentUser();
    await requeuePayment(paymentId, user);
  });
}

export async function actionCloseRequest(requestId: string, input?: string | ClearingInput) {
  return run(async () => {
    const user = await getCurrentUser();
    await closeRequest(requestId, user, input);
    revalidatePath(`/requests/${requestId}`);
  });
}

/** อัปเดต callbackUrl ของระบบต้นทาง (Settings) */
export async function actionUpdateSourceCallback(id: string, callbackUrl: string) {
  return run(async () => {
    await prisma.sourceSystem.update({
      where: { id },
      data: { callbackUrl: callbackUrl.trim() || null },
    });
    revalidatePath("/settings");
  });
}

// ───────────────────────── Pre-Accounting Portal Actions ─────────────────────────

export async function actionCreatePortalRequest(input: PortalRequestInput) {
  return run(async () => {
    const created = await createPortalRequest(input);
    return { message: `สร้างคำขอ ${created.requestNo} และส่งรออนุมัติหัวหน้า/Admin แล้ว`, id: created.id };
  });
}

export async function actionAdminApprove(requestId: string, actorName: string, comment?: string) {
  return run(async () => {
    await adminApproveRequest(requestId, actorName, comment);
    revalidatePath(`/requests/${requestId}`);
  });
}

export async function actionAdminReturn(requestId: string, actorName: string, reason: string) {
  return run(async () => {
    await adminReturnRequest(requestId, actorName, reason);
    revalidatePath(`/requests/${requestId}`);
  });
}

export async function actionUserResubmit(requestId: string, actorName: string, note?: string) {
  return run(async () => {
    await userResubmitRequest(requestId, actorName, note);
    revalidatePath(`/requests/${requestId}`);
  });
}

export async function actionUserCancel(requestId: string, actorName: string, reason?: string) {
  return run(async () => {
    await userCancelRequest(requestId, actorName, reason);
    revalidatePath(`/requests/${requestId}`);
  });
}

export async function actionUserSubmitClearing(requestId: string, actorName: string, input: ClearingInput) {
  return run(async () => {
    await userSubmitClearing(requestId, actorName, input);
    revalidatePath(`/requests/${requestId}`);
  });
}

export async function actionSaveItemAttachment(
  requestId: string,
  itemId: string,
  data: { actualAmount?: number; attachmentName?: string; attachmentUrl?: string },
) {
  return run(async () => {
    await saveItemAttachment(requestId, itemId, data);
    revalidatePath(`/requests/${requestId}`);
  });
}

