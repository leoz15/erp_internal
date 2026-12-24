"use server";

import { revalidatePath } from "next/cache";
import {
  adjustStock,
  approveRequisition,
  createConsumableItem,
  createRepairTicket,
  createRequisition,
  issueInternalRequisition,
  markAllNotificationsRead,
  registerAsset,
  rejectRequisition,
  returnAssetFromHolder,
  securityCheckinGatePass,
  securityCheckoutGatePass,
  stockInConsumable,
  updateRepairTicket,
  type CreateRequisitionInput,
} from "@/lib/office";
import { WorkflowError } from "@/lib/workflow";

type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

function revalidateOffice() {
  revalidatePath("/");
  revalidatePath("/office");
  revalidatePath("/office/inventory");
  revalidatePath("/office/requisitions");
  revalidatePath("/office/gate-pass");
  revalidatePath("/office/repairs");
  revalidatePath("/office/audit");
}

function errMsg(e: unknown): string {
  if (e instanceof WorkflowError) return e.message;
  if (e instanceof Error) return e.message;
  return "เกิดข้อผิดพลาดในการดำเนินการ";
}

export async function createConsumableItemAction(input: {
  name: string;
  category: string;
  unit: string;
  unitPrice?: number;
  maintenanceType?: string;
  imageUrl?: string;
  initialQty: number;
  minStock: number;
  location?: string;
  actorName: string;
}): Promise<ActionResult<{ sku: string }>> {
  try {
    const item = await createConsumableItem(input);
    revalidateOffice();
    return { ok: true, data: { sku: item.sku } };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function stockInConsumableAction(input: {
  itemId: string;
  qty: number;
  refNo?: string;
  reason?: string;
  actorName: string;
}): Promise<ActionResult> {
  try {
    await stockInConsumable(input);
    revalidateOffice();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function adjustStockAction(input: {
  itemId: string;
  deltaQty: number;
  reason: string;
  actorName: string;
}): Promise<ActionResult> {
  try {
    await adjustStock(input);
    revalidateOffice();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function registerAssetAction(input: {
  itemId?: string;
  newItemName?: string;
  category?: string;
  unit?: string;
  unitPrice?: number;
  maintenanceType?: string;
  imageUrl?: string;
  serialNumber: string;
  warrantyEndDate?: string;
  conditionNote?: string;
  actorName: string;
}): Promise<ActionResult<{ assetCode: string; qrCode: string }>> {
  try {
    const asset = await registerAsset(input);
    revalidateOffice();
    return { ok: true, data: { assetCode: asset.assetCode, qrCode: asset.qrCode } };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function createRequisitionAction(
  input: CreateRequisitionInput,
): Promise<ActionResult<{ reqNo: string }>> {
  try {
    const req = await createRequisition(input);
    revalidateOffice();
    return { ok: true, data: { reqNo: req.reqNo } };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function approveRequisitionAction(reqId: string, actorName: string): Promise<ActionResult> {
  try {
    await approveRequisition(reqId, actorName);
    revalidateOffice();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function rejectRequisitionAction(
  reqId: string,
  actorName: string,
  reason: string,
): Promise<ActionResult> {
  try {
    await rejectRequisition(reqId, actorName, reason);
    revalidateOffice();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function issueInternalRequisitionAction(
  reqId: string,
  signedBy: string,
  actorName: string,
): Promise<ActionResult> {
  try {
    await issueInternalRequisition(reqId, signedBy, actorName);
    revalidateOffice();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function returnAssetFromHolderAction(
  assetId: string,
  condition: "AVAILABLE" | "DAMAGED",
  note: string,
  actorName: string,
): Promise<ActionResult> {
  try {
    await returnAssetFromHolder(assetId, condition, note, actorName);
    revalidateOffice();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function securityCheckoutGatePassAction(
  reqId: string,
  securityName: string,
  photoUrl?: string,
): Promise<ActionResult> {
  try {
    await securityCheckoutGatePass(reqId, securityName, photoUrl);
    revalidateOffice();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function securityCheckinGatePassAction(
  reqId: string,
  securityName: string,
  condition: "AVAILABLE" | "DAMAGED",
  photoUrl?: string,
): Promise<ActionResult> {
  try {
    await securityCheckinGatePass(reqId, securityName, condition, photoUrl);
    revalidateOffice();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function createRepairTicketAction(input: {
  assetId: string;
  reporterId: string;
  priority: "LOW" | "MEDIUM" | "HIGH";
  issueDesc: string;
  photoUrl?: string;
}): Promise<ActionResult<{ ticketNo: string }>> {
  try {
    const ticket = await createRepairTicket(input);
    revalidateOffice();
    return { ok: true, data: { ticketNo: ticket.ticketNo } };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function updateRepairTicketAction(input: {
  ticketId: string;
  status: string;
  technicianId?: string;
  loanerAssetId?: string | null;
  partsUsed?: string;
  repairCost?: number;
  vendorName?: string;
  resolution?: string;
  actorName: string;
}): Promise<ActionResult> {
  try {
    await updateRepairTicket(input);
    revalidateOffice();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function markAllNotificationsReadAction(): Promise<ActionResult> {
  try {
    await markAllNotificationsRead();
    revalidateOffice();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}
