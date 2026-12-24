import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { WorkflowError } from "./workflow";

type Tx = Prisma.TransactionClient;

const round2 = (n: number) => Math.round(n * 100) / 100;

function periodKey(d = new Date()) {
  const thYear = String((d.getFullYear() + 543) % 100).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  return `${thYear}${month}`;
}

async function nextSeq(tx: Tx, key: string): Promise<number> {
  const c = await tx.counter.upsert({
    where: { key },
    update: { value: { increment: 1 } },
    create: { key, value: 1 },
  });
  return c.value;
}

async function nextOfficeNo(tx: Tx, prefix: "OFF" | "GP" | "REP"): Promise<string> {
  const p = periodKey();
  const n = await nextSeq(tx, `${prefix}-${p}`);
  return `${prefix}-${p}-${String(n).padStart(3, "0")}`;
}

async function writeAudit(
  tx: Tx,
  module: "INVENTORY" | "REQUISITION" | "GATE_PASS" | "REPAIR",
  action: string,
  refNo: string | null,
  actorName: string,
  actorRole: string,
  detail: string,
) {
  await tx.officeAuditLog.create({
    data: { module, action, refNo, actorName, actorRole, detail },
  });
}

async function notify(
  tx: Tx,
  type: "APPROVAL" | "REPAIR" | "LOW_STOCK" | "OVERDUE",
  title: string,
  message: string,
  targetRole: string,
  refUrl?: string,
) {
  await tx.officeNotification.create({
    data: { type, title, message, targetRole, refUrl: refUrl || null },
  });
}

// ───────────────────────── M2: Inventory & Asset Master ─────────────────────────

export async function createConsumableItem(input: {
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
}) {
  if (!input.name.trim()) throw new WorkflowError("กรุณาระบุชื่อวัสดุสิ้นเปลือง");
  const qty = Math.max(0, Number(input.initialQty) || 0);
  const minStock = Math.max(0, Number(input.minStock) || 5);
  const unitPrice = Math.max(0, Number(input.unitPrice) || 0);

  return prisma.$transaction(async (tx) => {
    const seq = await nextSeq(tx, "OFFICE_CON");
    const sku = `CON-${String(seq).padStart(3, "0")}`;
    const item = await tx.officeItem.create({
      data: {
        sku,
        name: input.name.trim(),
        category: input.category.trim() || "วัสดุสิ้นเปลือง",
        itemType: "CONSUMABLE",
        unit: input.unit.trim() || "ชิ้น",
        unitPrice,
        maintenanceType: input.maintenanceType?.trim() || "ไม่ต้องบำรุงรักษา",
        imageUrl: input.imageUrl?.trim() || null,
        qtyOnHand: qty,
        qtyReserved: 0,
        minStock,
        location: input.location?.trim() || "คลังสำนักงานชั้น 2",
      },
    });
    if (qty > 0) {
      await tx.officeStockMovement.create({
        data: {
          itemId: item.id,
          moveType: "STOCK_IN",
          qty,
          balanceAfter: qty,
          refNo: sku,
          reason: "รับยอดตั้งต้นเข้าคลัง",
          actorName: input.actorName || "Admin/Stock",
        },
      });
    }
    await writeAudit(tx, "INVENTORY", "CREATE_ITEM", sku, input.actorName || "Admin/Stock", "ADMIN_STOCK", `เพิ่มวัสดุ ${item.name} (${qty} ${item.unit})`);
    return item;
  });
}

export async function stockInConsumable(input: {
  itemId: string;
  qty: number;
  refNo?: string;
  reason?: string;
  actorName: string;
}) {
  const qty = Number(input.qty) || 0;
  if (qty <= 0) throw new WorkflowError("จำนวนที่รับเข้าต้องมากกว่า 0");

  return prisma.$transaction(async (tx) => {
    const item = await tx.officeItem.findUnique({ where: { id: input.itemId } });
    if (!item || item.itemType !== "CONSUMABLE") throw new WorkflowError("ไม่พบวัสดุสิ้นเปลือง");
    const nextQty = round2(item.qtyOnHand + qty);
    await tx.officeItem.update({ where: { id: item.id }, data: { qtyOnHand: nextQty } });
    await tx.officeStockMovement.create({
      data: {
        itemId: item.id,
        moveType: "STOCK_IN",
        qty,
        balanceAfter: nextQty,
        refNo: input.refNo?.trim() || null,
        reason: input.reason?.trim() || "รับของเข้าคลัง (Stock-In)",
        actorName: input.actorName || "Admin/Stock",
      },
    });
    await writeAudit(
      tx,
      "INVENTORY",
      "STOCK_IN",
      item.sku,
      input.actorName || "Admin/Stock",
      "ADMIN_STOCK",
      `รับเข้า ${item.name} +${qty} ${item.unit} (คงเหลือ ${nextQty})`,
    );
    return { sku: item.sku, name: item.name, balanceAfter: nextQty };
  });
}

export async function adjustStock(input: {
  itemId: string;
  deltaQty: number;
  reason: string;
  actorName: string;
}) {
  const delta = Number(input.deltaQty) || 0;
  if (delta === 0) throw new WorkflowError("กรุณาระบุจำนวนที่ต้องการปรับยอด (+ หรือ -)");
  if (!input.reason.trim()) throw new WorkflowError("กรุณาระบุเหตุผลการปรับปรุงยอดสต็อก");

  return prisma.$transaction(async (tx) => {
    const item = await tx.officeItem.findUnique({ where: { id: input.itemId } });
    if (!item || item.itemType !== "CONSUMABLE") throw new WorkflowError("ไม่พบวัสดุสิ้นเปลือง");
    const nextQty = round2(item.qtyOnHand + delta);
    if (nextQty < item.qtyReserved) {
      throw new WorkflowError(`ไม่สามารถปรับยอดต่ำกว่าจำนวนติดจอง (${item.qtyReserved} ${item.unit})`);
    }
    await tx.officeItem.update({ where: { id: item.id }, data: { qtyOnHand: nextQty } });
    await tx.officeStockMovement.create({
      data: {
        itemId: item.id,
        moveType: delta > 0 ? "ADJUST_IN" : "ADJUST_OUT",
        qty: Math.abs(delta),
        balanceAfter: nextQty,
        refNo: item.sku,
        reason: input.reason.trim(),
        actorName: input.actorName || "Admin/Stock",
      },
    });
    if (nextQty <= item.minStock) {
      await notify(
        tx,
        "LOW_STOCK",
        `สต็อกใกล้หมด: ${item.name}`,
        `คงเหลือ ${nextQty} ${item.unit} (ต่ำกว่าจุดสั่งซื้อขั้นต่ำ ${item.minStock})`,
        "ADMIN_STOCK",
        "/office/inventory",
      );
    }
    await writeAudit(
      tx,
      "INVENTORY",
      "STOCK_ADJUST",
      item.sku,
      input.actorName || "Admin/Stock",
      "ADMIN_STOCK",
      `ปรับสต็อก ${item.name} (${delta > 0 ? `+${delta}` : delta}) → คงเหลือ ${nextQty} · เหตุผล: ${input.reason.trim()}`,
    );
    return { name: item.name, balanceAfter: nextQty };
  });
}

export async function registerAsset(input: {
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
}) {
  if (!input.serialNumber.trim()) throw new WorkflowError("กรุณาระบุ Serial Number ของทรัพย์สิน");

  return prisma.$transaction(async (tx) => {
    let itemId = input.itemId;
    let itemName = "";
    if (!itemId) {
      if (!input.newItemName?.trim()) throw new WorkflowError("กรุณาเลือกประเภททรัพย์สินหรือระบุชื่อรุ่นใหม่");
      const catSeq = await nextSeq(tx, "OFFICE_AST_CAT");
      const createdItem = await tx.officeItem.create({
        data: {
          sku: `AST-CAT-${String(catSeq).padStart(3, "0")}`,
          name: input.newItemName.trim(),
          category: input.category?.trim() || "อุปกรณ์สำนักงาน/IT",
          itemType: "RETURNABLE_ASSET",
          unit: input.unit?.trim() || "เครื่อง",
          unitPrice: Math.max(0, Number(input.unitPrice) || 0),
          maintenanceType: input.maintenanceType?.trim() || "ส่งซ่อม/บำรุงรักษา",
          imageUrl: input.imageUrl?.trim() || null,
          qtyOnHand: 0,
          qtyReserved: 0,
          minStock: 1,
          location: "คลังครุภัณฑ์ IT",
        },
      });
      itemId = createdItem.id;
      itemName = createdItem.name;
    } else {
      const existing = await tx.officeItem.findUnique({ where: { id: itemId } });
      if (!existing) throw new WorkflowError("ไม่พบหมวดหมู่ทรัพย์สิน");
      itemName = existing.name;
      if (input.unitPrice !== undefined || input.maintenanceType || input.imageUrl) {
        await tx.officeItem.update({
          where: { id: itemId },
          data: {
            ...(input.unitPrice !== undefined && Number(input.unitPrice) > 0 ? { unitPrice: Number(input.unitPrice) } : {}),
            ...(input.maintenanceType?.trim() ? { maintenanceType: input.maintenanceType.trim() } : {}),
            ...(input.imageUrl?.trim() ? { imageUrl: input.imageUrl.trim() } : {}),
          },
        });
      }
    }

    const seq = await nextSeq(tx, "OFFICE_AST");
    const assetCode = `AST-${String(seq).padStart(4, "0")}`;
    const qrCode = `QR-${assetCode}`;

    const asset = await tx.officeAsset.create({
      data: {
        assetCode,
        serialNumber: input.serialNumber.trim(),
        qrCode,
        itemId,
        status: "AVAILABLE",
        warrantyEndDate: input.warrantyEndDate ? new Date(input.warrantyEndDate) : null,
        conditionNote: input.conditionNote?.trim() || "สภาพใหม่พร้อมใช้งาน",
      },
    });

    await tx.officeItem.update({
      where: { id: itemId },
      data: { qtyOnHand: { increment: 1 } },
    });

    await writeAudit(
      tx,
      "INVENTORY",
      "REGISTER_ASSET",
      assetCode,
      input.actorName || "Admin/Stock",
      "ADMIN_STOCK",
      `ลงทะเบียนครุภัณฑ์ ${assetCode} (${itemName} / SN: ${asset.serialNumber}) พร้อม QR Code`,
    );

    return asset;
  });
}

// ───────────────────────── M3 & M4: Requisition & Gate Pass ─────────────────────────

export type CreateRequisitionInput = {
  reqType: "INTERNAL" | "EXTERNAL_GATE_PASS";
  requesterId: string;
  purpose: string;
  destination?: string;
  outDate?: string;
  dueDate?: string;
  consumables: { itemId: string; qty: number }[];
  assetIds: string[];
};

export async function createRequisition(input: CreateRequisitionInput) {
  if (!input.purpose.trim()) throw new WorkflowError("กรุณาระบุวัตถุประสงค์การเบิก");
  const validConsumables = input.consumables.filter((c) => c.itemId && Number(c.qty) > 0);
  const validAssetIds = Array.from(new Set(input.assetIds.filter(Boolean)));
  if (validConsumables.length === 0 && validAssetIds.length === 0) {
    throw new WorkflowError("กรุณาเลือกวัสดุหรือครุภัณฑ์อย่างน้อย 1 รายการ");
  }
  if (input.reqType === "EXTERNAL_GATE_PASS" && !input.dueDate) {
    throw new WorkflowError("กรุณาระบุกำหนดวันคืน (Due Date) สำหรับใบเบิกออกภายนอก");
  }

  return prisma.$transaction(async (tx) => {
    const requester = await tx.officeUser.findUnique({ where: { id: input.requesterId } });
    if (!requester) throw new WorkflowError("ไม่พบข้อมูลผู้ขอเบิก");

    // ตรวจสอบสต็อกจริง (qty_available = qty_on_hand - qty_reserved)
    for (const c of validConsumables) {
      const item = await tx.officeItem.findUnique({ where: { id: c.itemId } });
      if (!item || item.itemType !== "CONSUMABLE") throw new WorkflowError("ไม่พบวัสดุสิ้นเปลืองที่เลือก");
      const avail = round2(item.qtyOnHand - item.qtyReserved);
      if (c.qty > avail) {
        throw new WorkflowError(`สต็อก "${item.name}" เบิกได้จริงเพียง ${avail} ${item.unit} (คงเหลือ ${item.qtyOnHand} · ติดจอง ${item.qtyReserved})`);
      }
    }

    // ตรวจสอบความพร้อมของทรัพย์สินรายชิ้น
    for (const aid of validAssetIds) {
      const asset = await tx.officeAsset.findUnique({ where: { id: aid } });
      if (!asset || asset.status !== "AVAILABLE") {
        throw new WorkflowError(`ครุภัณฑ์ ${asset?.assetCode ?? aid} ไม่พร้อมเบิกในขณะนี้`);
      }
    }

    const reqNo = await nextOfficeNo(tx, input.reqType === "EXTERNAL_GATE_PASS" ? "GP" : "OFF");
    const approvalSteps = input.reqType === "EXTERNAL_GATE_PASS" ? 2 : 1;

    const req = await tx.officeRequisition.create({
      data: {
        reqNo,
        reqType: input.reqType,
        requesterId: requester.id,
        departmentName: requester.department,
        purpose: input.purpose.trim(),
        destination: input.destination?.trim() || null,
        outDate: input.outDate ? new Date(input.outDate) : new Date(),
        dueDate: input.dueDate ? new Date(input.dueDate) : null,
        approvalSteps,
        currentStep: 0,
        status: "PENDING_APPROVAL",
        items: {
          create: [
            ...validConsumables.map((c) => ({
              itemType: "CONSUMABLE",
              itemId: c.itemId,
              qtyRequested: Number(c.qty),
            })),
            ...validAssetIds.map((aid) => ({
              itemType: "RETURNABLE_ASSET",
              assetId: aid,
              qtyRequested: 1,
            })),
          ],
        },
      },
    });

    // จองยอด Consumable + เปลี่ยน Asset เป็น RESERVED
    for (const c of validConsumables) {
      await tx.officeItem.update({
        where: { id: c.itemId },
        data: { qtyReserved: { increment: Number(c.qty) } },
      });
    }
    for (const aid of validAssetIds) {
      await tx.officeAsset.update({
        where: { id: aid },
        data: { status: "RESERVED" },
      });
    }

    await notify(
      tx,
      "APPROVAL",
      `คำขอเบิกรออนุมัติ: ${reqNo}`,
      `${requester.name} (${requester.department}) ขอเบิก${input.reqType === "EXTERNAL_GATE_PASS" ? "ออกนอกสถานที่" : "ใช้ภายใน"} — ${input.purpose.trim()}`,
      "APPROVER",
      input.reqType === "EXTERNAL_GATE_PASS" ? "/office/gate-pass" : "/office/requisitions",
    );

    await writeAudit(
      tx,
      input.reqType === "EXTERNAL_GATE_PASS" ? "GATE_PASS" : "REQUISITION",
      "CREATE",
      reqNo,
      requester.name,
      requester.role,
      `สร้างใบเบิก ${reqNo} (วัสดุ ${validConsumables.length} รายการ · ครุภัณฑ์ ${validAssetIds.length} ชิ้น)`,
    );

    return req;
  });
}

export async function approveRequisition(reqId: string, actorName: string) {
  return prisma.$transaction(async (tx) => {
    const req = await tx.officeRequisition.findUnique({ where: { id: reqId } });
    if (!req) throw new WorkflowError("ไม่พบใบเบิก");
    if (req.status !== "PENDING_APPROVAL") throw new WorkflowError(`ใบเบิก ${req.reqNo} ไม่อยู่ในสถานะรออนุมัติ`);

    const nextStep = req.currentStep + 1;
    const fullyApproved = nextStep >= req.approvalSteps;
    const gatePassQr =
      fullyApproved && req.reqType === "EXTERNAL_GATE_PASS" ? `QR-${req.reqNo}` : req.gatePassQr;

    const updated = await tx.officeRequisition.update({
      where: { id: req.id },
      data: {
        currentStep: nextStep,
        ...(nextStep === 1 ? { approvedByStep1: actorName } : { approvedByStep2: actorName }),
        status: fullyApproved ? "APPROVED" : "PENDING_APPROVAL",
        gatePassQr,
      },
    });

    await writeAudit(
      tx,
      req.reqType === "EXTERNAL_GATE_PASS" ? "GATE_PASS" : "REQUISITION",
      `APPROVE_STEP_${nextStep}`,
      req.reqNo,
      actorName,
      "APPROVER",
      fullyApproved
        ? `อนุมัติครบ ${req.approvalSteps} ขั้น (${req.reqType === "EXTERNAL_GATE_PASS" ? "สร้าง QR Gate Pass แล้ว" : "พร้อมจ่ายของ"})`
        : `อนุมัติขั้นที่ ${nextStep}/${req.approvalSteps} รอผู้อนุมัติขั้นถัดไป`,
    );

    return updated;
  });
}

export async function rejectRequisition(reqId: string, actorName: string, reason: string) {
  if (!reason.trim()) throw new WorkflowError("กรุณาระบุเหตุผลที่ไม่อนุมัติ");
  return prisma.$transaction(async (tx) => {
    const req = await tx.officeRequisition.findUnique({
      where: { id: reqId },
      include: { items: true },
    });
    if (!req) throw new WorkflowError("ไม่พบใบเบิก");
    if (!["PENDING_APPROVAL", "APPROVED"].includes(req.status)) {
      throw new WorkflowError(`ไม่สามารถปฏิเสธใบเบิกในสถานะ ${req.status}`);
    }

    // คืนการจองสต็อกและสถานะ Asset
    for (const it of req.items) {
      if (it.itemType === "CONSUMABLE" && it.itemId) {
        const item = await tx.officeItem.findUnique({ where: { id: it.itemId } });
        if (item) {
          await tx.officeItem.update({
            where: { id: item.id },
            data: { qtyReserved: Math.max(0, round2(item.qtyReserved - it.qtyRequested)) },
          });
        }
      } else if (it.itemType === "RETURNABLE_ASSET" && it.assetId) {
        await tx.officeAsset.update({
          where: { id: it.assetId },
          data: { status: "AVAILABLE" },
        });
      }
    }

    await tx.officeRequisition.update({
      where: { id: req.id },
      data: { status: "REJECTED", statusReason: reason.trim() },
    });

    await writeAudit(
      tx,
      req.reqType === "EXTERNAL_GATE_PASS" ? "GATE_PASS" : "REQUISITION",
      "REJECT",
      req.reqNo,
      actorName,
      "APPROVER",
      `ไม่อนุมัติใบเบิก ${req.reqNo} · เหตุผล: ${reason.trim()}`,
    );
  });
}

/** M3: จ่ายของและลงชื่อรับของ (Digital Sign-off) — ตัดสต็อก Consumable ถาวร + ผูกผู้ถือครอง Asset */
export async function issueInternalRequisition(reqId: string, signedBy: string, actorName: string) {
  if (!signedBy.trim()) throw new WorkflowError("กรุณาระบุชื่อผู้ลงนามรับของ (Digital Sign-off)");

  return prisma.$transaction(async (tx) => {
    const req = await tx.officeRequisition.findUnique({
      where: { id: reqId },
      include: { items: true, requester: true },
    });
    if (!req) throw new WorkflowError("ไม่พบใบเบิก");
    if (req.status !== "APPROVED") throw new WorkflowError("ใบเบิกต้องผ่านการอนุมัติก่อนจ่ายของ");

    for (const it of req.items) {
      if (it.itemType === "CONSUMABLE" && it.itemId) {
        const item = await tx.officeItem.findUnique({ where: { id: it.itemId } });
        if (!item) continue;
        const nextOnHand = Math.max(0, round2(item.qtyOnHand - it.qtyRequested));
        const nextReserved = Math.max(0, round2(item.qtyReserved - it.qtyRequested));
        await tx.officeItem.update({
          where: { id: item.id },
          data: { qtyOnHand: nextOnHand, qtyReserved: nextReserved },
        });
        await tx.officeStockMovement.create({
          data: {
            itemId: item.id,
            moveType: "ISSUE",
            qty: it.qtyRequested,
            balanceAfter: nextOnHand,
            refNo: req.reqNo,
            reason: `จ่ายตามใบเบิก ${req.reqNo} (${req.requester.name})`,
            actorName: actorName || "Admin/Stock",
          },
        });
        if (nextOnHand <= item.minStock) {
          await notify(
            tx,
            "LOW_STOCK",
            `สต็อกใกล้หมด: ${item.name}`,
            `คงเหลือ ${nextOnHand} ${item.unit} (จุดสั่งซื้อขั้นต่ำ ${item.minStock})`,
            "ADMIN_STOCK",
            "/office/inventory",
          );
        }
      } else if (it.itemType === "RETURNABLE_ASSET" && it.assetId) {
        await tx.officeAsset.update({
          where: { id: it.assetId },
          data: { status: "IN_USE", currentHolderId: req.requesterId },
        });
      }
      await tx.officeRequisitionItem.update({
        where: { id: it.id },
        data: { qtyIssued: it.qtyRequested },
      });
    }

    await tx.officeRequisition.update({
      where: { id: req.id },
      data: {
        status: "ISSUED",
        signedBy: signedBy.trim(),
        signedAt: new Date(),
      },
    });

    await writeAudit(
      tx,
      "REQUISITION",
      "ISSUE_AND_SIGNOFF",
      req.reqNo,
      actorName || "Admin/Stock",
      "ADMIN_STOCK",
      `จ่ายของตามใบเบิก ${req.reqNo} · ผู้เซ็นรับ: ${signedBy.trim()}`,
    );
  });
}

/** M3: รับคืนทรัพย์สินรายชิ้นจากพนักงาน (Check-in / คืนเมื่อย้ายแผนกหรือลาออก) */
export async function returnAssetFromHolder(
  assetId: string,
  condition: "AVAILABLE" | "DAMAGED",
  note: string,
  actorName: string,
) {
  return prisma.$transaction(async (tx) => {
    const asset = await tx.officeAsset.findUnique({
      where: { id: assetId },
      include: { currentHolder: true },
    });
    if (!asset) throw new WorkflowError("ไม่พบข้อมูลครุภัณฑ์");
    const prevHolder = asset.currentHolder?.name ?? "-";

    await tx.officeAsset.update({
      where: { id: asset.id },
      data: {
        status: condition,
        currentHolderId: null,
        conditionNote: note.trim() || (condition === "DAMAGED" ? "รับคืนในสภาพชำรุด" : "รับคืนสภาพปกติพร้อมใช้งาน"),
      },
    });

    // อัปเดต RequisitionItem ที่เปิดค้างของ Asset นี้
    const openReqItems = await tx.officeRequisitionItem.findMany({
      where: { assetId: asset.id, qtyReturned: 0, qtyIssued: { gt: 0 } },
      include: { requisition: { include: { items: true } } },
    });
    for (const ri of openReqItems) {
      await tx.officeRequisitionItem.update({
        where: { id: ri.id },
        data: { qtyReturned: ri.qtyIssued, returnCondition: condition },
      });
      const assetItems = ri.requisition.items.filter((x) => x.itemType === "RETURNABLE_ASSET");
      const returnedCount = assetItems.filter((x) => x.id === ri.id || x.qtyReturned >= x.qtyIssued).length;
      const nextReqStatus = returnedCount >= assetItems.length ? "RETURNED" : "PARTIAL_RETURNED";
      await tx.officeRequisition.update({
        where: { id: ri.requisitionId },
        data: { status: nextReqStatus },
      });
    }

    await writeAudit(
      tx,
      "REQUISITION",
      "ASSET_RETURN",
      asset.assetCode,
      actorName || "Admin/Stock",
      "ADMIN_STOCK",
      `รับคืนครุภัณฑ์ ${asset.assetCode} จาก ${prevHolder} → สถานะ ${condition}`,
    );
  });
}

// ───────────────────────── M4: Security Gate Pass Check-out / Check-in ─────────────────────────

export async function securityCheckoutGatePass(
  reqId: string,
  securityName: string,
  photoUrl?: string,
) {
  return prisma.$transaction(async (tx) => {
    const req = await tx.officeRequisition.findUnique({
      where: { id: reqId },
      include: { items: true },
    });
    if (!req || req.reqType !== "EXTERNAL_GATE_PASS") throw new WorkflowError("ไม่พบใบเบิกออกภายนอก (Gate Pass)");
    if (req.status !== "APPROVED") throw new WorkflowError("Gate Pass ต้องผ่านการอนุมัติครบ 2 ขั้นก่อนตรวจออก");

    for (const it of req.items) {
      if (it.itemType === "CONSUMABLE" && it.itemId) {
        const item = await tx.officeItem.findUnique({ where: { id: it.itemId } });
        if (item) {
          const nextOnHand = Math.max(0, round2(item.qtyOnHand - it.qtyRequested));
          const nextReserved = Math.max(0, round2(item.qtyReserved - it.qtyRequested));
          await tx.officeItem.update({
            where: { id: item.id },
            data: { qtyOnHand: nextOnHand, qtyReserved: nextReserved },
          });
          await tx.officeStockMovement.create({
            data: {
              itemId: item.id,
              moveType: "ISSUE",
              qty: it.qtyRequested,
              balanceAfter: nextOnHand,
              refNo: req.reqNo,
              reason: `นำออกภายนอกตาม Gate Pass ${req.reqNo}`,
              actorName: securityName || "Security",
            },
          });
        }
      } else if (it.itemType === "RETURNABLE_ASSET" && it.assetId) {
        await tx.officeAsset.update({
          where: { id: it.assetId },
          data: { status: "EXTERNAL_USE", currentHolderId: req.requesterId },
        });
      }
      await tx.officeRequisitionItem.update({
        where: { id: it.id },
        data: { qtyIssued: it.qtyRequested },
      });
    }

    await tx.officeRequisition.update({
      where: { id: req.id },
      data: {
        status: "ISSUED",
        checkoutBy: securityName || "เจ้าหน้าที่ รปภ.",
        checkedOutAt: new Date(),
        checkoutPhotoUrl: photoUrl || null,
      },
    });

    await writeAudit(
      tx,
      "GATE_PASS",
      "SECURITY_CHECKOUT",
      req.reqNo,
      securityName || "Security",
      "SECURITY",
      `สแกน QR ตรวจของออกนอกพื้นที่ (${req.destination || "-"})`,
    );
  });
}

export async function securityCheckinGatePass(
  reqId: string,
  securityName: string,
  condition: "AVAILABLE" | "DAMAGED",
  photoUrl?: string,
) {
  return prisma.$transaction(async (tx) => {
    const req = await tx.officeRequisition.findUnique({
      where: { id: reqId },
      include: { items: true },
    });
    if (!req || req.reqType !== "EXTERNAL_GATE_PASS") throw new WorkflowError("ไม่พบใบ Gate Pass");
    if (!["ISSUED", "OVERDUE", "PARTIAL_RETURNED"].includes(req.status)) {
      throw new WorkflowError("ไม่อยู่ในสถานะที่รับของกลับเข้าได้");
    }

    for (const it of req.items) {
      if (it.itemType === "RETURNABLE_ASSET" && it.assetId) {
        await tx.officeAsset.update({
          where: { id: it.assetId },
          data: {
            status: condition,
            currentHolderId: null,
            conditionNote: condition === "DAMAGED" ? `พบความชำรุดตอนตรวจรับกลับ (${req.reqNo})` : "ตรวจรับกลับสภาพปกติ",
          },
        });
        await tx.officeRequisitionItem.update({
          where: { id: it.id },
          data: { qtyReturned: it.qtyIssued, returnCondition: condition },
        });
      }
    }

    await tx.officeRequisition.update({
      where: { id: req.id },
      data: {
        status: "RETURNED",
        checkinBy: securityName || "เจ้าหน้าที่ รปภ.",
        checkedInAt: new Date(),
        checkinPhotoUrl: photoUrl || null,
      },
    });

    await writeAudit(
      tx,
      "GATE_PASS",
      "SECURITY_CHECKIN",
      req.reqNo,
      securityName || "Security",
      "SECURITY",
      `สแกน QR รับของกลับเข้าสำนักงาน · สภาพ: ${condition}`,
    );
  });
}

// ───────────────────────── M5: Internal Repair Request ─────────────────────────

export async function createRepairTicket(input: {
  assetId: string;
  reporterId: string;
  priority: "LOW" | "MEDIUM" | "HIGH";
  issueDesc: string;
  photoUrl?: string;
}) {
  if (!input.issueDesc.trim()) throw new WorkflowError("กรุณาระบุอาการเสียของทรัพย์สิน");

  return prisma.$transaction(async (tx) => {
    const asset = await tx.officeAsset.findUnique({
      where: { id: input.assetId },
      include: { item: true },
    });
    if (!asset) throw new WorkflowError("ไม่พบทรัพย์สินที่ระบุ");
    if (asset.status === "UNDER_REPAIR") throw new WorkflowError(`ทรัพย์สิน ${asset.assetCode} อยู่ระหว่างส่งซ่อมแล้ว`);

    const reporter = await tx.officeUser.findUnique({ where: { id: input.reporterId } });
    if (!reporter) throw new WorkflowError("ไม่พบข้อมูลผู้แจ้งซ่อม");

    const prevStatus = asset.status === "IN_USE" || asset.status === "EXTERNAL_USE" ? "IN_USE" : "AVAILABLE";
    const ticketNo = await nextOfficeNo(tx, "REP");

    const ticket = await tx.officeRepairTicket.create({
      data: {
        ticketNo,
        assetId: asset.id,
        reporterId: reporter.id,
        priority: input.priority,
        issueDesc: input.issueDesc.trim(),
        photoUrl: input.photoUrl || null,
        previousAssetStatus: prevStatus,
        status: "OPEN",
      },
    });

    // เชื่อมสถานะอัตโนมัติ -> UNDER_REPAIR
    await tx.officeAsset.update({
      where: { id: asset.id },
      data: { status: "UNDER_REPAIR" },
    });

    await notify(
      tx,
      "REPAIR",
      `ใบแจ้งซ่อมใหม่: ${ticketNo}`,
      `${asset.assetCode} (${asset.item.name}) — ${input.issueDesc.trim()}`,
      "TECHNICIAN",
      "/office/repairs",
    );

    await writeAudit(
      tx,
      "REPAIR",
      "CREATE_TICKET",
      ticketNo,
      reporter.name,
      reporter.role,
      `เปิดใบซ่อม ${ticketNo} สำหรับ ${asset.assetCode} → เปลี่ยนสถานะเป็น UNDER_REPAIR`,
    );

    return ticket;
  });
}

export async function updateRepairTicket(input: {
  ticketId: string;
  status: string;
  technicianId?: string;
  loanerAssetId?: string | null;
  partsUsed?: string;
  repairCost?: number;
  vendorName?: string;
  resolution?: string;
  actorName: string;
}) {
  return prisma.$transaction(async (tx) => {
    const ticket = await tx.officeRepairTicket.findUnique({
      where: { id: input.ticketId },
      include: { asset: true, reporter: true },
    });
    if (!ticket) throw new WorkflowError("ไม่พบใบแจ้งซ่อม");

    // จัดการเครื่องสำรอง (Loaner Asset)
    let nextLoanerId = ticket.loanerAssetId;
    if (input.loanerAssetId && input.loanerAssetId !== ticket.loanerAssetId) {
      const loaner = await tx.officeAsset.findUnique({ where: { id: input.loanerAssetId } });
      if (!loaner || loaner.status !== "AVAILABLE") {
        throw new WorkflowError("เครื่องสำรองที่เลือกไม่พร้อมใช้งาน");
      }
      // คืนเครื่องสำรองเก่าถ้ามี
      if (ticket.loanerAssetId) {
        await tx.officeAsset.update({
          where: { id: ticket.loanerAssetId },
          data: { status: "AVAILABLE", currentHolderId: null },
        });
      }
      await tx.officeAsset.update({
        where: { id: loaner.id },
        data: { status: "IN_USE", currentHolderId: ticket.reporterId },
      });
      nextLoanerId = loaner.id;
    }

    const isDone = input.status === "COMPLETED" || input.status === "CLOSED";

    await tx.officeRepairTicket.update({
      where: { id: ticket.id },
      data: {
        status: input.status,
        technicianId: input.technicianId || ticket.technicianId,
        loanerAssetId: nextLoanerId,
        partsUsed: input.partsUsed?.trim() || ticket.partsUsed,
        repairCost: input.repairCost !== undefined ? Number(input.repairCost) || 0 : ticket.repairCost,
        vendorName: input.vendorName?.trim() || ticket.vendorName,
        resolution: input.resolution?.trim() || ticket.resolution,
        ...(isDone ? { closedAt: new Date() } : {}),
      },
    });

    // เมื่อปิดงานซ่อม -> เปลี่ยนสถานะเครื่องหลักกลับเป็น AVAILABLE หรือ IN_USE และคืนเครื่องสำรอง
    if (isDone) {
      await tx.officeAsset.update({
        where: { id: ticket.assetId },
        data: {
          status: ticket.previousAssetStatus === "IN_USE" && ticket.asset.currentHolderId ? "IN_USE" : "AVAILABLE",
          conditionNote: input.resolution?.trim() || "ซ่อมเสร็จพร้อมใช้งาน",
        },
      });
      if (nextLoanerId) {
        await tx.officeAsset.update({
          where: { id: nextLoanerId },
          data: { status: "AVAILABLE", currentHolderId: null },
        });
      }
    }

    await notify(
      tx,
      "REPAIR",
      `อัปเดตงานซ่อม ${ticket.ticketNo}`,
      `${ticket.asset.assetCode} → สถานะ ${input.status}${input.resolution ? ` (${input.resolution})` : ""}`,
      "EMPLOYEE",
      "/office/repairs",
    );

    await writeAudit(
      tx,
      "REPAIR",
      "UPDATE_TICKET",
      ticket.ticketNo,
      input.actorName || "Technician",
      "TECHNICIAN",
      `อัปเดต ${ticket.ticketNo} → ${input.status}${input.repairCost ? ` · ค่าซ่อม ฿${input.repairCost}` : ""}`,
    );
  });
}

// ───────────────────────── M6: Notifications ─────────────────────────

export async function markAllNotificationsRead() {
  await prisma.officeNotification.updateMany({ where: { isRead: false }, data: { isRead: true } });
}
