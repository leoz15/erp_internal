"use server";

import { revalidatePath } from "next/cache";
import {
  activateWarrantyOnInstall,
  addCompatibility,
  completePutAwayTask,
  createCustomerReturnSwap,
  createInvProduct,
  createOutboundOrder,
  createStockCount,
  createStockTransfer,
  createSupplierRma,
  createWarehouse,
  decideStockCountApproval,
  decideTransferApproval,
  evaluateQuarantineReturn,
  receiveGoodsReceipt,
  removeCompatibility,
  updateInvProduct,
  updateSupplierRmaStatus,
} from "@/lib/inventory";
import { WorkflowError } from "@/lib/workflow";

type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

function revalidateInv() {
  revalidatePath("/");
  revalidatePath("/inventory");
  revalidatePath("/inventory/inbound");
  revalidatePath("/inventory/outbound");
  revalidatePath("/inventory/transfer");
  revalidatePath("/inventory/returns");
  revalidatePath("/inventory/control");
  revalidatePath("/inventory/master");
  revalidatePath("/inventory/reports");
  revalidatePath("/procurement");
  revalidatePath("/procurement/po");
}

function errMsg(e: unknown): string {
  if (e instanceof WorkflowError) return e.message;
  if (e instanceof Error) return e.message;
  return "เกิดข้อผิดพลาดในการดำเนินการ";
}

export async function createInvProductAction(input: Parameters<typeof createInvProduct>[0]): Promise<ActionResult<{ sku: string; companyBarcode: string }>> {
  try {
    const p = await createInvProduct(input);
    revalidateInv();
    return { ok: true, data: { sku: p.sku, companyBarcode: p.companyBarcode } };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function updateInvProductAction(input: Parameters<typeof updateInvProduct>[0]): Promise<ActionResult> {
  try {
    await updateInvProduct(input);
    revalidateInv();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function addCompatibilityAction(machineId: string, supplyId: string, note?: string): Promise<ActionResult> {
  try {
    await addCompatibility(machineId, supplyId, note);
    revalidateInv();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function removeCompatibilityAction(id: string): Promise<ActionResult> {
  try {
    await removeCompatibility(id);
    revalidateInv();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function createWarehouseAction(input: Parameters<typeof createWarehouse>[0]): Promise<ActionResult> {
  try {
    await createWarehouse(input);
    revalidateInv();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function receiveGoodsReceiptAction(
  input: Parameters<typeof receiveGoodsReceipt>[0],
): Promise<ActionResult<{ grNo: string; cardNo: string; serialCount: number }>> {
  try {
    const r = await receiveGoodsReceipt(input);
    revalidateInv();
    return { ok: true, data: r };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function completePutAwayTaskAction(taskId: string, actualLocation: string, actorName: string): Promise<ActionResult> {
  try {
    await completePutAwayTask(taskId, actualLocation, actorName);
    revalidateInv();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function createStockTransferAction(
  input: Parameters<typeof createStockTransfer>[0],
): Promise<ActionResult<{ transferNo: string; pendingApproval: boolean }>> {
  try {
    const r = await createStockTransfer(input);
    revalidateInv();
    return { ok: true, data: r };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function decideTransferApprovalAction(
  transferId: string,
  decision: "APPROVED" | "REJECTED",
  approverName: string,
): Promise<ActionResult> {
  try {
    await decideTransferApproval(transferId, decision, approverName);
    revalidateInv();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function createOutboundOrderAction(
  input: Parameters<typeof createOutboundOrder>[0],
): Promise<ActionResult<{ docNo: string; compatibilityWarning: string | null }>> {
  try {
    const r = await createOutboundOrder(input);
    revalidateInv();
    return { ok: true, data: r };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function activateWarrantyOnInstallAction(input: Parameters<typeof activateWarrantyOnInstall>[0]): Promise<ActionResult> {
  try {
    await activateWarrantyOnInstall(input);
    revalidateInv();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function createCustomerReturnSwapAction(
  input: Parameters<typeof createCustomerReturnSwap>[0],
): Promise<ActionResult<{ docNo: string }>> {
  try {
    const r = await createCustomerReturnSwap(input);
    revalidateInv();
    return { ok: true, data: r };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function evaluateQuarantineReturnAction(input: Parameters<typeof evaluateQuarantineReturn>[0]): Promise<ActionResult> {
  try {
    await evaluateQuarantineReturn(input);
    revalidateInv();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function createSupplierRmaAction(input: Parameters<typeof createSupplierRma>[0]): Promise<ActionResult<{ docNo: string }>> {
  try {
    const r = await createSupplierRma(input);
    revalidateInv();
    return { ok: true, data: r };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function updateSupplierRmaStatusAction(
  rmaId: string,
  nextStatus: "SENT_VENDOR" | "RECEIVED_BACK" | "CLOSED",
): Promise<ActionResult> {
  try {
    await updateSupplierRmaStatus(rmaId, nextStatus);
    revalidateInv();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function createStockCountAction(
  input: Parameters<typeof createStockCount>[0],
): Promise<ActionResult<{ countNo: string; variance: number; approvalStatus: string }>> {
  try {
    const r = await createStockCount(input);
    revalidateInv();
    return { ok: true, data: { countNo: r.countNo, variance: r.variance, approvalStatus: r.approvalStatus } };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function decideStockCountApprovalAction(
  countId: string,
  decision: "APPROVED" | "REJECTED",
  approverName: string,
): Promise<ActionResult> {
  try {
    await decideStockCountApproval(countId, decision, approverName);
    revalidateInv();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}
