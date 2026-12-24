"use server";

import { revalidatePath } from "next/cache";
import {
  approvePurchaseOrder,
  approvePurchaseRequest,
  createGoodsReceipt,
  createPurchaseRequest,
  createQuotation,
  createVendor,
  markPoSentToVendor,
  rejectPurchaseRequest,
  selectQuotationAndCreatePo,
  sendGrToAccountingAp,
  type CreateGrInput,
  type CreatePrInput,
  type CreateQuotationInput,
} from "@/lib/procurement";
import { WorkflowError } from "@/lib/workflow";

export type ProcActionResult =
  | { ok: true; message?: string; id?: string }
  | { ok: false; error: string };

async function run(
  fn: () => Promise<string | { message?: string; id?: string } | void>,
): Promise<ProcActionResult> {
  try {
    const res = await fn();
    revalidatePath("/");
    revalidatePath("/procurement");
    revalidatePath("/procurement/pr");
    revalidatePath("/procurement/rfq");
    revalidatePath("/procurement/po");
    revalidatePath("/procurement/gr");
    revalidatePath("/procurement/vendors");
    revalidatePath("/inbox");
    revalidatePath("/ap");
    revalidatePath("/dashboard");
    if (typeof res === "string") return { ok: true, message: res };
    if (res && typeof res === "object") return { ok: true, message: res.message, id: res.id };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof WorkflowError ? e.message : (e as Error).message };
  }
}

export async function actionCreateVendor(input: Parameters<typeof createVendor>[0]) {
  return run(async () => {
    const v = await createVendor(input);
    return { message: `เพิ่มผู้ขาย ${v.code} · ${v.name} เรียบร้อย`, id: v.id };
  });
}

export async function actionCreatePr(input: CreatePrInput) {
  return run(async () => {
    const pr = await createPurchaseRequest(input);
    return { message: `สร้างใบขอซื้อ ${pr.prNo} และส่งรออนุมัติแล้ว`, id: pr.id };
  });
}

export async function actionApprovePr(prId: string, actorName = "คุณสมพร ใจดี (หัวหน้าแผนก)") {
  return run(async () => {
    const pr = await approvePurchaseRequest(prId, actorName);
    return `อนุมัติใบขอซื้อ ${pr.prNo} แล้ว — พร้อมขอใบเสนอราคา`;
  });
}

export async function actionRejectPr(prId: string, reason: string) {
  return run(async () => {
    const pr = await rejectPurchaseRequest(prId, reason);
    return `ไม่อนุมัติใบขอซื้อ ${pr.prNo}`;
  });
}

export async function actionCreateQuotation(input: CreateQuotationInput) {
  return run(async () => {
    const q = await createQuotation(input);
    return { message: `บันทึกใบเสนอราคา ${q.quoteNo} เรียบร้อย`, id: q.id };
  });
}

export async function actionSelectQuotationCreatePo(
  quotationId: string,
  whtRate = 0,
  note?: string,
) {
  return run(async () => {
    const po = await selectQuotationAndCreatePo(quotationId, "Somchai W. (จัดซื้อ)", {
      whtRate,
      note,
    });
    return { message: `เลือกผู้ขายและออกใบสั่งซื้อ ${po.poNo} เรียบร้อย`, id: po.id };
  });
}

export async function actionApprovePo(poId: string, actorName = "คุณวีระ ผู้อำนวยการ") {
  return run(async () => {
    const po = await approvePurchaseOrder(poId, actorName);
    return `อนุมัติใบสั่งซื้อ ${po.poNo} แล้ว`;
  });
}

export async function actionMarkPoSent(poId: string) {
  return run(async () => {
    const po = await markPoSentToVendor(poId);
    return `ส่งใบสั่งซื้อ ${po.poNo} ให้ผู้ขายแล้ว`;
  });
}

export async function actionCreateGr(input: CreateGrInput) {
  return run(async () => {
    const gr = await createGoodsReceipt(input);
    return { message: `บันทึกใบตรวจรับ ${gr.grNo} เรียบร้อย`, id: gr.id };
  });
}

export async function actionSendGrToAp(grId: string) {
  return run(async () => {
    const req = await sendGrToAccountingAp(grId, "Somchai W. (จัดซื้อ)");
    return {
      message: `ส่งตั้งเจ้าหนี้เข้าบัญชีกลางเรียบร้อย (${req.requestNo})`,
      id: req.id,
    };
  });
}
