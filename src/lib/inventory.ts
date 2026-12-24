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

async function nextDoc(
  tx: Tx,
  prefix: "GR" | "DO" | "SO" | "JOB" | "TRF" | "FA" | "RET" | "RMA" | "CNT" | "SC" | "AST",
): Promise<string> {
  const p = periodKey();
  const n = await nextSeq(tx, `INV_${prefix}-${p}`);
  return `${prefix}-${p}-${String(n).padStart(3, "0")}`;
}

async function getWhQty(tx: Tx, productId: string, warehouse: string): Promise<number> {
  const rows = await tx.invStockBalance.findMany({ where: { productId, warehouse } });
  return round2(rows.reduce((s, r) => s + r.qtyOnHand, 0));
}

async function addBalance(
  tx: Tx,
  productId: string,
  warehouse: string,
  qty: number,
  lotNo = "DEFAULT",
  expiryDate?: Date | null,
  locationBin = "Zone A / Shelf 1 / Bin 01",
) {
  const existing = await tx.invStockBalance.findUnique({
    where: { productId_warehouse_lotNo: { productId, warehouse, lotNo } },
  });
  if (existing) {
    await tx.invStockBalance.update({
      where: { id: existing.id },
      data: {
        qtyOnHand: round2(existing.qtyOnHand + qty),
        locationBin,
        ...(expiryDate ? { expiryDate } : {}),
      },
    });
  } else {
    await tx.invStockBalance.create({
      data: {
        productId,
        warehouse,
        lotNo,
        locationBin,
        qtyOnHand: round2(qty),
        expiryDate: expiryDate ?? null,
      },
    });
  }
}

/** ตัดยอดตามเกณฑ์ FEFO (ล็อตที่ใกล้หมดอายุก่อน) */
async function deductFefo(tx: Tx, productId: string, warehouse: string, qty: number): Promise<string> {
  const rows = await tx.invStockBalance.findMany({
    where: { productId, warehouse, qtyOnHand: { gt: 0 } },
    orderBy: [{ expiryDate: "asc" }, { receivedAt: "asc" }, { lotNo: "asc" }],
  });
  const total = round2(rows.reduce((s, r) => s + r.qtyOnHand, 0));
  if (total < qty) {
    throw new WorkflowError(`สต็อกในคลัง ${warehouse} คงเหลือเพียง ${total} ไม่พอตัด ${qty}`);
  }
  let remain = qty;
  const usedLots: string[] = [];
  for (const r of rows) {
    if (remain <= 0) break;
    const take = Math.min(r.qtyOnHand, remain);
    await tx.invStockBalance.update({
      where: { id: r.id },
      data: { qtyOnHand: round2(r.qtyOnHand - take) },
    });
    usedLots.push(r.lotNo);
    remain = round2(remain - take);
  }
  return usedLots.join(", ");
}

async function addTimeline(
  tx: Tx,
  serialUnitId: string,
  eventType: string,
  detail: string,
  actorName: string,
  refDocNo?: string | null,
  fromLoc?: string | null,
  toLoc?: string | null,
) {
  await tx.invSerialEvent.create({
    data: { serialUnitId, eventType, detail, actorName, refDocNo: refDocNo ?? null, fromLoc: fromLoc ?? null, toLoc: toLoc ?? null },
  });
}

// ───────────────────────── 7. Master Data: Product, Compatibility Matrix, Warehouse, Min-Max ─────────────────────────

export async function createInvProduct(input: {
  sku: string;
  name: string;
  brand?: string;
  itemClass: "HARDWARE" | "CONSUMABLE" | "PART";
  category: string;
  trackingType: "SERIALIZED" | "CONSUMABLE_FEFO";
  unit: string;
  costPrice: number;
  sellPrice: number;
  minStock: number;
  maxStock: number;
  warrantyMonths: number;
  defaultLocation?: string;
  companyBarcode?: string;
  vendorBarcode?: string;
  imageUrl?: string;
  description?: string;
}) {
  if (!input.sku.trim()) throw new WorkflowError("กรุณาระบุรหัสสินค้า (SKU)");
  if (!input.name.trim()) throw new WorkflowError("กรุณาระบุชื่อสินค้า");

  return prisma.$transaction(async (tx) => {
    const sku = input.sku.trim().toUpperCase();
    const dup = await tx.invProduct.findUnique({ where: { sku } });
    if (dup) throw new WorkflowError(`รหัสสินค้า ${sku} มีอยู่ในระบบแล้ว`);

    const seq = await nextSeq(tx, "INV_BARCODE");
    const companyBarcode = input.companyBarcode?.trim() || `CMP-${String(seq).padStart(6, "0")}`;
    const defaultLoc =
      input.defaultLocation?.trim() ||
      (input.itemClass === "HARDWARE"
        ? "Zone A (เครื่องใหม่) / Shelf 1 / Bin 01"
        : input.itemClass === "CONSUMABLE"
          ? "Zone B (คลังหมึก) / Shelf 2 / Bin 01"
          : "Zone C (คลังอะไหล่) / Shelf 3 / Bin 01");

    return tx.invProduct.create({
      data: {
        sku,
        name: input.name.trim(),
        brand: input.brand?.trim() || null,
        itemClass: input.itemClass,
        category: input.category || "เครื่องปริ้นเตอร์",
        trackingType: input.trackingType,
        unit: input.unit.trim() || "ชิ้น",
        costPrice: Number(input.costPrice) || 0,
        sellPrice: Number(input.sellPrice) || 0,
        minStock: Number(input.minStock) || 2,
        maxStock: Number(input.maxStock) || 20,
        warrantyMonths: input.itemClass === "HARDWARE" ? Number(input.warrantyMonths) || 12 : 0,
        defaultLocation: defaultLoc,
        companyBarcode,
        vendorBarcode: input.vendorBarcode?.trim() || null,
        imageUrl: input.imageUrl || null,
        description: input.description?.trim() || null,
      },
    });
  });
}

export async function updateInvProduct(input: {
  productId: string;
  imageUrl?: string;
  vendorBarcode?: string;
  minStock?: number;
  maxStock?: number;
  defaultLocation?: string;
}) {
  return prisma.invProduct.update({
    where: { id: input.productId },
    data: {
      ...(input.imageUrl ? { imageUrl: input.imageUrl } : {}),
      ...(input.vendorBarcode !== undefined ? { vendorBarcode: input.vendorBarcode.trim() || null } : {}),
      ...(input.minStock !== undefined ? { minStock: Number(input.minStock) } : {}),
      ...(input.maxStock !== undefined ? { maxStock: Number(input.maxStock) } : {}),
      ...(input.defaultLocation !== undefined ? { defaultLocation: input.defaultLocation.trim() } : {}),
    },
  });
}

export async function addCompatibility(machineId: string, supplyId: string, note?: string) {
  if (!machineId || !supplyId) throw new WorkflowError("กรุณาเลือกทั้งรุ่นเครื่องและหมึก/อะไหล่");
  if (machineId === supplyId) throw new WorkflowError("ไม่สามารถผูกสินค้าตัวเดียวกันได้");
  const existing = await prisma.invCompatibility.findUnique({
    where: { machineId_supplyId: { machineId, supplyId } },
  });
  if (existing) throw new WorkflowError("คู่นี้ถูกผูกไว้ใน Compatibility Matrix แล้ว");
  return prisma.invCompatibility.create({
    data: { machineId, supplyId, note: note?.trim() || null },
  });
}

export async function removeCompatibility(id: string) {
  return prisma.invCompatibility.delete({ where: { id } });
}

export async function createWarehouse(input: {
  code: string;
  name: string;
  whType: string;
  defaultZone: string;
  technicianName?: string;
}) {
  const code = input.code.trim().toUpperCase();
  if (!code || !input.name.trim()) throw new WorkflowError("กรุณาระบุรหัสและชื่อคลังย่อย");
  const dup = await prisma.invWarehouse.findUnique({ where: { code } });
  if (dup) throw new WorkflowError(`รหัสคลัง ${code} มีอยู่ในระบบแล้ว`);
  return prisma.invWarehouse.create({
    data: {
      code,
      name: input.name.trim(),
      whType: input.whType,
      defaultZone: input.defaultZone.trim() || "Zone A / Shelf 1 / Bin 01",
      technicianName: input.technicianName?.trim() || null,
    },
  });
}

// ───────────────────────── 2. Inbound: Goods Receipt (Bulk S/N + Lot/Exp) & Put-away ─────────────────────────

export async function receiveGoodsReceipt(input: {
  productId: string;
  qty: number;
  poNo?: string;
  poItemId?: string;
  warehouse?: string;
  vendorWarrantyStart?: string;
  lotNo?: string;
  expiryDate?: string;
  serialNumbers?: string[];
  note?: string;
  actorName: string;
}) {
  const qty = Number(input.qty) || 0;
  if (qty <= 0) throw new WorkflowError("จำนวนที่รับเข้าต้องมากกว่า 0");

  return prisma.$transaction(async (tx) => {
    const prod = await tx.invProduct.findUnique({ where: { id: input.productId } });
    if (!prod) throw new WorkflowError("ไม่พบข้อมูลสินค้า");

    const targetWh =
      input.warehouse?.trim() ||
      (prod.itemClass === "HARDWARE" ? "WH-NEW" : prod.itemClass === "CONSUMABLE" ? "WH-INK" : "WH-PART");
    const grNo = await nextDoc(tx, "GR");
    const cardNo = await nextDoc(tx, "SC");
    const lotNo = input.lotNo?.trim() || (prod.trackingType === "CONSUMABLE_FEFO" ? `LOT-${periodKey()}` : "DEFAULT");
    const expDate = input.expiryDate ? new Date(input.expiryDate) : null;
    const vendorWarStart = input.vendorWarrantyStart ? new Date(input.vendorWarrantyStart) : new Date();

    const createdSerials: string[] = [];
    if (prod.trackingType === "SERIALIZED") {
      const cleaned = (input.serialNumbers ?? []).map((s) => s.trim()).filter(Boolean);
      const uniqueSet = new Set(cleaned);
      if (uniqueSet.size !== cleaned.length) {
        throw new WorkflowError("พบ Serial Number ซ้ำกันในรายการที่สแกน กรุณาตรวจสอบก่อนบันทึก");
      }
      if (cleaned.length === 0) {
        throw new WorkflowError("สินค้าประเภทตัวเครื่อง (Hardware) บังคับระบุ Serial Number (S/N) รายเครื่อง");
      }
      const actualCount = cleaned.length;
      for (const sn of cleaned) {
        const dupSn = await tx.invSerialUnit.findUnique({ where: { serialNo: sn } });
        if (dupSn) throw new WorkflowError(`Serial Number "${sn}" มีอยู่ในระบบแล้ว (ห้ามซ้ำ)`);
        const unit = await tx.invSerialUnit.create({
          data: {
            serialNo: sn,
            productId: prod.id,
            warehouse: targetWh,
            locationBin: "รอจัดเก็บ (Receiving Dock)",
            unitStatus: "READY_TO_SELL",
            grnNo: grNo,
            poNo: input.poNo?.trim() || null,
            vendorWarrantyStart: vendorWarStart,
            warrantyStatus: "NOT_SOLD",
          },
        });
        await addTimeline(
          tx,
          unit.id,
          "GR_IN",
          `รับสินค้าเข้าคลัง ${targetWh} ตาม ${grNo}${input.poNo ? ` (PO: ${input.poNo})` : ""} · ประกันศูนย์เริ่ม ${vendorWarStart.toISOString().slice(0, 10)}`,
          input.actorName,
          grNo,
          "Supplier",
          targetWh,
        );
        createdSerials.push(sn);
      }

      await addBalance(tx, prod.id, targetWh, actualCount, "DEFAULT", null, prod.defaultLocation);
      const balAfter = await getWhQty(tx, prod.id, targetWh);

      await tx.invStockCard.create({
        data: {
          cardNo,
          productId: prod.id,
          warehouse: targetWh,
          moveType: "GRN_IN",
          qtyIn: actualCount,
          qtyOut: 0,
          balanceAfter: balAfter,
          unitCost: prod.costPrice,
          lotNo: "DEFAULT",
          serialList: createdSerials.join(", "),
          refDocNo: input.poNo?.trim() ? `${grNo} (PO: ${input.poNo.trim()})` : grNo,
          note: input.note?.trim() || "รับเครื่องเข้าคลัง (Goods Receipt)",
          actorName: input.actorName,
        },
      });

      await tx.invPutAwayTask.create({
        data: {
          grnNo: grNo,
          poNo: input.poNo?.trim() || null,
          productId: prod.id,
          warehouse: targetWh,
          qty: actualCount,
          serialList: createdSerials.join(", "),
          suggestedLocation: prod.defaultLocation,
          status: "PENDING",
        },
      });
    } else {
      if (!expDate) throw new WorkflowError("หมึกและวัสดุสิ้นเปลือง บังคับระบุวันหมดอายุ (Expiry Date) เพื่อคุม FEFO");
      await addBalance(tx, prod.id, targetWh, qty, lotNo, expDate, prod.defaultLocation);
      const balAfter = await getWhQty(tx, prod.id, targetWh);

      await tx.invStockCard.create({
        data: {
          cardNo,
          productId: prod.id,
          warehouse: targetWh,
          moveType: "GRN_IN",
          qtyIn: qty,
          qtyOut: 0,
          balanceAfter: balAfter,
          unitCost: prod.costPrice,
          lotNo,
          refDocNo: input.poNo?.trim() ? `${grNo} (PO: ${input.poNo.trim()})` : grNo,
          note: input.note?.trim() || `รับเข้า Lot ${lotNo} (หมดอายุ ${expDate.toISOString().slice(0, 10)})`,
          actorName: input.actorName,
        },
      });

      await tx.invPutAwayTask.create({
        data: {
          grnNo: grNo,
          poNo: input.poNo?.trim() || null,
          productId: prod.id,
          warehouse: targetWh,
          qty,
          lotNo,
          suggestedLocation: prod.defaultLocation,
          status: "PENDING",
        },
      });
    }

    // อัปเดตยอดรับ PO อัตโนมัติ
    if (input.poNo?.trim()) {
      const po = await tx.purchaseOrder.findUnique({
        where: { poNo: input.poNo.trim() },
        include: { items: true },
      });
      if (po) {
        const receivedCount = prod.trackingType === "SERIALIZED" ? createdSerials.length : qty;
        const targetItem =
          (input.poItemId ? po.items.find((it) => it.id === input.poItemId) : null) ??
          po.items.find((it) => it.receivedQty < it.qty) ??
          po.items[0];
        if (targetItem) {
          const nextRec = Math.min(targetItem.qty, round2(targetItem.receivedQty + receivedCount));
          await tx.purchaseOrderItem.update({ where: { id: targetItem.id }, data: { receivedQty: nextRec } });
          const allDone = po.items.every((it) =>
            it.id === targetItem.id ? nextRec >= it.qty : it.receivedQty >= it.qty,
          );
          await tx.purchaseOrder.update({
            where: { id: po.id },
            data: { status: allDone ? "RECEIVED" : "PARTIAL_RECEIVED" },
          });
        }
      }
    }

    return { grNo, cardNo, serialCount: createdSerials.length };
  });
}

export async function completePutAwayTask(taskId: string, actualLocation: string, actorName: string) {
  if (!actualLocation.trim()) throw new WorkflowError("กรุณาระบุตำแหน่งจัดเก็บจริง (Zone / Shelf / Bin)");
  return prisma.$transaction(async (tx) => {
    const task = await tx.invPutAwayTask.findUnique({ where: { id: taskId } });
    if (!task || task.status === "DONE") throw new WorkflowError("ไม่พบรายการรอจัดเก็บ");

    await tx.invPutAwayTask.update({
      where: { id: task.id },
      data: {
        actualLocation: actualLocation.trim(),
        status: "DONE",
        completedBy: actorName,
        completedAt: new Date(),
      },
    });

    if (task.serialList) {
      const sns = task.serialList.split(",").map((s) => s.trim()).filter(Boolean);
      const units = await tx.invSerialUnit.findMany({ where: { serialNo: { in: sns } } });
      for (const u of units) {
        await tx.invSerialUnit.update({ where: { id: u.id }, data: { locationBin: actualLocation.trim() } });
        await addTimeline(tx, u.id, "PUT_AWAY", `จัดเก็บเข้าชั้นวาง ${actualLocation.trim()}`, actorName, task.grnNo, "Receiving Dock", actualLocation.trim());
      }
    } else if (task.lotNo) {
      await tx.invStockBalance.updateMany({
        where: { productId: task.productId, warehouse: task.warehouse, lotNo: task.lotNo },
        data: { locationBin: actualLocation.trim() },
      });
    }
  });
}

// ───────────────────────── 4. Transfer & Van Stock (+ Fixed Asset Approval) ─────────────────────────

export async function createStockTransfer(input: {
  transferType: "NORMAL" | "RENTAL_FIXED_ASSET" | "VAN_REPLENISH";
  fromWarehouse: string;
  toWarehouse: string;
  productId: string;
  qty: number;
  serialUnitIds?: string[];
  note?: string;
  actorName: string;
}) {
  if (input.fromWarehouse === input.toWarehouse) throw new WorkflowError("คลังต้นทางและปลายทางต้องไม่ซ้ำกัน");
  const qty = Number(input.qty) || 0;

  return prisma.$transaction(async (tx) => {
    const prod = await tx.invProduct.findUnique({ where: { id: input.productId } });
    if (!prod) throw new WorkflowError("ไม่พบข้อมูลสินค้า");

    const transferNo = await nextDoc(tx, "TRF");
    let serialNos = "";
    let actualQty = qty;

    if (prod.trackingType === "SERIALIZED") {
      const ids = input.serialUnitIds ?? [];
      if (ids.length === 0) throw new WorkflowError("กรุณาเลือก Serial Number (S/N) ที่ต้องการโอนย้าย");
      const units = await tx.invSerialUnit.findMany({
        where: { id: { in: ids }, productId: prod.id, warehouse: input.fromWarehouse },
      });
      if (units.length !== ids.length) throw new WorkflowError("S/N บางรายการไม่ได้อยู่ในคลังต้นทางที่เลือก");
      serialNos = units.map((u) => u.serialNo).join(", ");
      actualQty = units.length;
    } else {
      if (actualQty <= 0) throw new WorkflowError("จำนวนที่โอนต้องมากกว่า 0");
      const avail = await getWhQty(tx, prod.id, input.fromWarehouse);
      if (avail < actualQty) throw new WorkflowError(`สต็อกใน ${input.fromWarehouse} มีเพียง ${avail} ${prod.unit}`);
    }

    // กรณีโอนไปคลังเครื่องเช่า (Rental Pool -> Fixed Asset) ต้องรออนุมัติบัญชีเปลี่ยนเป็นทรัพย์สินถาวร
    if (input.transferType === "RENTAL_FIXED_ASSET") {
      const order = await tx.invTransferOrder.create({
        data: {
          transferNo,
          transferType: input.transferType,
          fromWarehouse: input.fromWarehouse,
          toWarehouse: input.toWarehouse,
          productId: prod.id,
          productSku: prod.sku,
          productName: prod.name,
          qty: actualQty,
          serialNos: serialNos || null,
          fixedAssetRequested: true,
          status: "PENDING_APPROVAL",
          requestedBy: input.actorName,
          note: input.note?.trim() || "ขออนุมัติโอนเครื่องใหม่เป็น Fixed Asset (คลังเครื่องเช่า)",
        },
      });
      return { transferNo: order.transferNo, pendingApproval: true };
    }

    // โอนย้ายปกติหรือเติมของขึ้นรถช่าง (Van Stock) ดำเนินการทันที
    await executeTransferMove(tx, {
      transferNo,
      transferType: input.transferType,
      fromWarehouse: input.fromWarehouse,
      toWarehouse: input.toWarehouse,
      product: prod,
      qty: actualQty,
      serialNos,
      note: input.note || "",
      actorName: input.actorName,
    });

    await tx.invTransferOrder.create({
      data: {
        transferNo,
        transferType: input.transferType,
        fromWarehouse: input.fromWarehouse,
        toWarehouse: input.toWarehouse,
        productId: prod.id,
        productSku: prod.sku,
        productName: prod.name,
        qty: actualQty,
        serialNos: serialNos || null,
        fixedAssetRequested: false,
        status: "COMPLETED",
        requestedBy: input.actorName,
        approvedBy: input.actorName,
        note: input.note?.trim() || null,
      },
    });

    return { transferNo, pendingApproval: false };
  });
}

async function executeTransferMove(
  tx: Tx,
  p: {
    transferNo: string;
    transferType: string;
    fromWarehouse: string;
    toWarehouse: string;
    product: { id: string; sku: string; name: string; trackingType: string; costPrice: number; defaultLocation: string };
    qty: number;
    serialNos: string;
    note: string;
    actorName: string;
    accountingRef?: string;
  },
) {
  let lotUsed = "DEFAULT";
  if (p.product.trackingType === "SERIALIZED") {
    const sns = p.serialNos.split(",").map((s) => s.trim()).filter(Boolean);
    const units = await tx.invSerialUnit.findMany({ where: { serialNo: { in: sns } } });
    await deductFefo(tx, p.product.id, p.fromWarehouse, units.length);
    await addBalance(tx, p.product.id, p.toWarehouse, units.length, "DEFAULT", null, p.toWarehouse);

    for (const u of units) {
      const isRentalAsset = p.transferType === "RENTAL_FIXED_ASSET";
      const assetCode = isRentalAsset ? await nextDoc(tx, "AST") : u.assetCode;
      await tx.invSerialUnit.update({
        where: { id: u.id },
        data: {
          warehouse: p.toWarehouse,
          locationBin: p.toWarehouse,
          unitStatus: isRentalAsset ? "DEMO_SWAP" : u.unitStatus,
          isAsset: isRentalAsset ? true : u.isAsset,
          assetCode,
        },
      });
      await addTimeline(
        tx,
        u.id,
        isRentalAsset ? "FIXED_ASSET" : "TRANSFER",
        isRentalAsset
          ? `อนุมัติโอนเข้าคลังเช่า (${p.toWarehouse}) & แปลงเป็น Fixed Asset (${assetCode}) ส่งบัญชี Ref: ${p.accountingRef ?? "-"}`
          : `โอนย้ายจาก ${p.fromWarehouse} → ${p.toWarehouse}${p.note ? ` · ${p.note}` : ""}`,
        p.actorName,
        p.transferNo,
        p.fromWarehouse,
        p.toWarehouse,
      );
    }
  } else {
    lotUsed = await deductFefo(tx, p.product.id, p.fromWarehouse, p.qty);
    const firstLot = lotUsed.split(",")[0]?.trim() || "DEFAULT";
    const srcLot = await tx.invStockBalance.findUnique({
      where: { productId_warehouse_lotNo: { productId: p.product.id, warehouse: p.fromWarehouse, lotNo: firstLot } },
    });
    await addBalance(tx, p.product.id, p.toWarehouse, p.qty, firstLot, srcLot?.expiryDate ?? null, p.toWarehouse);
  }

  const fromBal = await getWhQty(tx, p.product.id, p.fromWarehouse);
  const toBal = await getWhQty(tx, p.product.id, p.toWarehouse);

  await tx.invStockCard.create({
    data: {
      cardNo: await nextDoc(tx, "SC"),
      productId: p.product.id,
      warehouse: p.fromWarehouse,
      moveType: "TRANSFER_OUT",
      qtyIn: 0,
      qtyOut: p.qty,
      balanceAfter: fromBal,
      unitCost: p.product.costPrice,
      lotNo: lotUsed,
      serialList: p.serialNos || null,
      refDocNo: p.transferNo,
      note: `โอนไป ${p.toWarehouse} · ${p.note}`,
      actorName: p.actorName,
    },
  });
  await tx.invStockCard.create({
    data: {
      cardNo: await nextDoc(tx, "SC"),
      productId: p.product.id,
      warehouse: p.toWarehouse,
      moveType: "TRANSFER_IN",
      qtyIn: p.qty,
      qtyOut: 0,
      balanceAfter: toBal,
      unitCost: p.product.costPrice,
      lotNo: lotUsed,
      serialList: p.serialNos || null,
      refDocNo: p.transferNo,
      note: `รับโอนจาก ${p.fromWarehouse} · ${p.note}`,
      actorName: p.actorName,
    },
  });
}

export async function decideTransferApproval(transferId: string, decision: "APPROVED" | "REJECTED", approverName: string) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.invTransferOrder.findUnique({ where: { id: transferId } });
    if (!order || order.status !== "PENDING_APPROVAL") throw new WorkflowError("ไม่พบใบโอนที่รออนุมัติ");

    if (decision === "REJECTED") {
      await tx.invTransferOrder.update({
        where: { id: order.id },
        data: { status: "REJECTED", approvedBy: approverName },
      });
      return;
    }

    const prod = await tx.invProduct.findUnique({ where: { id: order.productId } });
    if (!prod) throw new WorkflowError("ไม่พบข้อมูลสินค้า");
    const accountingRef = await nextDoc(tx, "FA");

    await executeTransferMove(tx, {
      transferNo: order.transferNo,
      transferType: order.transferType,
      fromWarehouse: order.fromWarehouse,
      toWarehouse: order.toWarehouse,
      product: prod,
      qty: order.qty,
      serialNos: order.serialNos ?? "",
      note: `อนุมัติเปลี่ยนเป็น Fixed Asset (${accountingRef})`,
      actorName: approverName,
      accountingRef,
    });

    await tx.invTransferOrder.update({
      where: { id: order.id },
      data: { status: "COMPLETED", approvedBy: approverName, accountingRefNo: accountingRef },
    });
  });
}

// ───────────────────────── 3. Outbound & Service Issue (+ Compatibility Guardrail + FEFO) ─────────────────────────

export async function createOutboundOrder(input: {
  outboundType: "SALE" | "RENTAL" | "CLICK_CHARGE" | "SERVICE_JOB";
  customerName: string;
  contactName?: string;
  contractNo?: string;
  jobOrderNo?: string;
  targetSerialNo?: string;
  productId: string;
  warehouse: string;
  qty: number;
  serialUnitIds?: string[];
  note?: string;
  actorName: string;
}) {
  if (!input.customerName.trim()) throw new WorkflowError("กรุณาระบุชื่อลูกค้า / หน่วยงาน");
  const qty = Number(input.qty) || 0;

  return prisma.$transaction(async (tx) => {
    const prod = await tx.invProduct.findUnique({ where: { id: input.productId } });
    if (!prod) throw new WorkflowError("ไม่พบข้อมูลสินค้า");

    // ตรวจสอบ Compatibility Guardrail เมื่อเลือก S/N เครื่องลูกค้าในงาน Click Charge หรือ Service Job
    let compatibilityWarning: string | null = null;
    if (input.targetSerialNo?.trim() && prod.itemClass !== "HARDWARE") {
      const targetMachine = await tx.invSerialUnit.findUnique({
        where: { serialNo: input.targetSerialNo.trim() },
        include: { product: true },
      });
      if (targetMachine) {
        const compat = await tx.invCompatibility.findUnique({
          where: { machineId_supplyId: { machineId: targetMachine.productId, supplyId: prod.id } },
        });
        if (!compat) {
          compatibilityWarning = `แจ้งเตือน: ${prod.sku} ไม่อยู่ในรายการที่รองรับสำหรับเครื่อง ${targetMachine.product.sku} (${targetMachine.serialNo})`;
        }
      }
    }

    const prefix = input.outboundType === "SERVICE_JOB" ? "JOB" : "DO";
    const docNo = await nextDoc(tx, prefix);
    const salesDocNo = input.outboundType === "SALE" ? await nextDoc(tx, "SO") : null;

    let serialNos: string[] = [];
    let lotUsed = "DEFAULT";
    let actualQty = qty;

    if (prod.trackingType === "SERIALIZED") {
      const ids = input.serialUnitIds ?? [];
      if (ids.length === 0) throw new WorkflowError("กรุณาสแกนหรือเลือก Serial Number (S/N) ตัวเครื่องที่จะส่งมอบ");
      const units = await tx.invSerialUnit.findMany({
        where: { id: { in: ids }, productId: prod.id, warehouse: input.warehouse },
      });
      if (units.length !== ids.length) throw new WorkflowError("S/N บางรายการไม่ได้อยู่ในคลังที่เลือก");
      await deductFefo(tx, prod.id, input.warehouse, units.length);
      actualQty = units.length;

      for (const u of units) {
        const isRental = input.outboundType === "RENTAL";
        await tx.invSerialUnit.update({
          where: { id: u.id },
          data: {
            warehouse: "CUSTOMER",
            locationBin: input.customerName.trim(),
            unitStatus: isRental ? "IN_RENTAL" : "SOLD",
            outboundDocNo: docNo,
            contractNo: input.contractNo?.trim() || salesDocNo,
            customerName: input.customerName.trim(),
            isAsset: isRental ? true : u.isAsset,
            warrantyStatus: "PENDING_INSTALL", // รอติดตั้งจริงจึงเปิดรับประกัน
          },
        });
        await addTimeline(
          tx,
          u.id,
          isRental ? "RENTAL" : "SALE",
          `${isRental ? "ส่งมอบเครื่องเช่า" : "ขายขาด"} ให้ ${input.customerName.trim()}${input.contractNo ? ` · สัญญา ${input.contractNo}` : ""} (รอติดตั้งเปิดประกัน)`,
          input.actorName,
          docNo,
          input.warehouse,
          input.customerName.trim(),
        );
        serialNos.push(u.serialNo);
      }
    } else {
      if (actualQty <= 0) throw new WorkflowError("จำนวนที่เบิกต้องมากกว่า 0");
      lotUsed = await deductFefo(tx, prod.id, input.warehouse, actualQty);
      // บันทึกประวัติบน S/N เครื่องลูกค้าด้วยถ้ามี
      if (input.targetSerialNo?.trim()) {
        const targetMachine = await tx.invSerialUnit.findUnique({ where: { serialNo: input.targetSerialNo.trim() } });
        if (targetMachine) {
          await addTimeline(
            tx,
            targetMachine.id,
            "SERVICE",
            `${input.outboundType === "SERVICE_JOB" ? `ตัดจ่ายงานซ่อม ${input.jobOrderNo || docNo}` : `เบิกหมึก Click Charge`} : ${prod.sku} x${actualQty} ${prod.unit} (Lot: ${lotUsed} จาก ${input.warehouse})`,
            input.actorName,
            input.jobOrderNo || docNo,
            input.warehouse,
            input.customerName.trim(),
          );
        }
      }
    }

    const price = input.outboundType === "SALE" ? prod.sellPrice : prod.costPrice;
    const subTotal = round2(actualQty * price);
    const vatAmount = input.outboundType === "SALE" ? round2(subTotal * 0.07) : 0;
    const totalAmount = round2(subTotal + vatAmount);

    await tx.invOutboundDoc.create({
      data: {
        docNo,
        salesDocNo,
        contractNo: input.contractNo?.trim() || null,
        jobOrderNo: input.jobOrderNo?.trim() || null,
        targetSerialNo: input.targetSerialNo?.trim() || null,
        compatibilityWarning,
        outboundType: input.outboundType,
        customerName: input.customerName.trim(),
        contactName: input.contactName?.trim() || null,
        subTotal,
        vatAmount,
        totalAmount,
        status: input.outboundType === "SERVICE_JOB" || input.outboundType === "CLICK_CHARGE" ? "COMPLETED" : "ISSUED",
        note: input.note?.trim() || null,
        createdBy: input.actorName,
        items: {
          create: [
            {
              productId: prod.id,
              warehouse: input.warehouse,
              qty: actualQty,
              unitPrice: price,
              amount: subTotal,
              lotNo: lotUsed,
              serialNos: serialNos.length > 0 ? serialNos.join(", ") : null,
            },
          ],
        },
      },
    });

    const balAfter = await getWhQty(tx, prod.id, input.warehouse);
    const moveType =
      input.outboundType === "SALE"
        ? "SALE_OUT"
        : input.outboundType === "RENTAL"
          ? "RENTAL_OUT"
          : input.outboundType === "CLICK_CHARGE"
            ? "CLICK_CHARGE_OUT"
            : "SERVICE_OUT";

    await tx.invStockCard.create({
      data: {
        cardNo: await nextDoc(tx, "SC"),
        productId: prod.id,
        warehouse: input.warehouse,
        moveType,
        qtyIn: 0,
        qtyOut: actualQty,
        balanceAfter: balAfter,
        unitCost: prod.costPrice,
        lotNo: lotUsed,
        serialList: serialNos.length > 0 ? serialNos.join(", ") : null,
        refDocNo: input.jobOrderNo || docNo,
        note: `${input.customerName.trim()}${input.targetSerialNo ? ` · เครื่อง ${input.targetSerialNo}` : ""}`,
        actorName: input.actorName,
      },
    });

    return { docNo, compatibilityWarning };
  });
}

export async function activateWarrantyOnInstall(input: {
  serialUnitId: string;
  installedDate: string;
  installedBy: string;
  installLocation: string;
  installDocFile?: string;
}) {
  if (!input.installedDate) throw new WorkflowError("กรุณาระบุวันที่ติดตั้งจริง");
  return prisma.$transaction(async (tx) => {
    const unit = await tx.invSerialUnit.findUnique({ where: { id: input.serialUnitId }, include: { product: true } });
    if (!unit) throw new WorkflowError("ไม่พบ Serial Number");

    const start = new Date(input.installedDate);
    const end = new Date(start);
    end.setMonth(end.getMonth() + (unit.product.warrantyMonths || 12));
    const status = end < new Date() ? "EXPIRED" : "ACTIVE";

    await tx.invSerialUnit.update({
      where: { id: unit.id },
      data: {
        warrantyStatus: status,
        installedDate: start,
        installedBy: input.installedBy.trim(),
        installLocation: input.installLocation.trim() || unit.customerName || "-",
        installDocFile: input.installDocFile?.trim() || null,
        warrantyStartDate: start,
        warrantyEndDate: end,
      },
    });

    await addTimeline(
      tx,
      unit.id,
      "INSTALL_WARRANTY",
      `ติดตั้งเครื่องและเปิดใช้งานรับประกัน (${start.toISOString().slice(0, 10)} ถึง ${end.toISOString().slice(0, 10)}) ณ ${input.installLocation}`,
      input.installedBy.trim(),
      unit.outboundDocNo,
    );
  });
}

// ───────────────────────── 5. Return, Swap (Quarantine) & Supplier RMA ─────────────────────────

export async function createCustomerReturnSwap(input: {
  returnSerialUnitId: string;
  swapSerialUnitId?: string;
  reason: string;
  actorName: string;
}) {
  if (!input.reason.trim()) throw new WorkflowError("กรุณาระบุสาเหตุการรับคืน / เครื่องเสีย");

  return prisma.$transaction(async (tx) => {
    const retUnit = await tx.invSerialUnit.findUnique({
      where: { id: input.returnSerialUnitId },
      include: { product: true },
    });
    if (!retUnit) throw new WorkflowError("ไม่พบเครื่องที่ต้องการรับคืน");

    const docNo = await nextDoc(tx, "RET");
    const customerName = retUnit.customerName || "ลูกค้า";

    // นำเครื่องคืนเข้าคลัง Quarantine เพื่อรอตรวจสภาพ (ไม่ให้ปนกับของดี)
    await tx.invSerialUnit.update({
      where: { id: retUnit.id },
      data: {
        warehouse: "WH-QUARANTINE",
        locationBin: "Zone Q (Quarantine)",
        unitStatus: "QUARANTINE",
        note: `รับคืนจาก ${customerName}: ${input.reason.trim()}`,
      },
    });
    await addBalance(tx, retUnit.productId, "WH-QUARANTINE", 1, "DEFAULT", null, "Zone Q (Quarantine)");
    const qBal = await getWhQty(tx, retUnit.productId, "WH-QUARANTINE");

    await tx.invStockCard.create({
      data: {
        cardNo: await nextDoc(tx, "SC"),
        productId: retUnit.productId,
        warehouse: "WH-QUARANTINE",
        moveType: "RETURN_IN",
        qtyIn: 1,
        qtyOut: 0,
        balanceAfter: qBal,
        unitCost: retUnit.product.costPrice,
        serialList: retUnit.serialNo,
        refDocNo: docNo,
        note: `รับคืนเข้า Quarantine จาก ${customerName} · ${input.reason.trim()}`,
        actorName: input.actorName,
      },
    });
    await addTimeline(tx, retUnit.id, "RETURN", `รับคืนเข้าคลัง Quarantine (${input.reason.trim()})`, input.actorName, docNo, customerName, "WH-QUARANTINE");

    // หากมีการสลับเครื่องสำรอง (Swap S/N) ให้ลูกค้า
    let swapSerialNo: string | null = null;
    if (input.swapSerialUnitId) {
      const swapUnit = await tx.invSerialUnit.findUnique({
        where: { id: input.swapSerialUnitId },
        include: { product: true },
      });
      if (!swapUnit) throw new WorkflowError("ไม่พบเครื่องสำรองที่เลือก");
      swapSerialNo = swapUnit.serialNo;
      const prevWh = swapUnit.warehouse;

      await deductFefo(tx, swapUnit.productId, prevWh, 1);
      await tx.invSerialUnit.update({
        where: { id: swapUnit.id },
        data: {
          warehouse: "CUSTOMER",
          locationBin: customerName,
          unitStatus: "IN_RENTAL",
          customerName,
          contractNo: retUnit.contractNo,
          outboundDocNo: docNo,
          note: `สลับเครื่องทดแทน ${retUnit.serialNo}`,
        },
      });
      await addTimeline(tx, swapUnit.id, "SWAP", `ส่งสลับเครื่องให้ ${customerName} ทดแทนเครื่อง ${retUnit.serialNo}`, input.actorName, docNo, prevWh, customerName);
    }

    await tx.invReturnRma.create({
      data: {
        docNo,
        recordType: "CUSTOMER_RETURN_SWAP",
        serialNo: retUnit.serialNo,
        swapSerialNo,
        productSku: retUnit.product.sku,
        productName: retUnit.product.name,
        qty: 1,
        partyName: customerName,
        reason: input.reason.trim(),
        disposition: "QUARANTINE",
        status: "OPEN",
        actorName: input.actorName,
      },
    });

    return { docNo };
  });
}

export async function evaluateQuarantineReturn(input: {
  returnId: string;
  disposition: "REFURBISHED_DEMO" | "UNDER_REPAIR" | "DEFECTIVE" | "DISPOSED";
  note?: string;
  actorName: string;
}) {
  return prisma.$transaction(async (tx) => {
    const rec = await tx.invReturnRma.findUnique({ where: { id: input.returnId } });
    if (!rec || !rec.serialNo) throw new WorkflowError("ไม่พบรายการรอตรวจสภาพ");
    const unit = await tx.invSerialUnit.findUnique({ where: { serialNo: rec.serialNo }, include: { product: true } });
    if (!unit) throw new WorkflowError("ไม่พบเครื่อง S/N");

    if (unit.warehouse === "WH-QUARANTINE") {
      await deductFefo(tx, unit.productId, "WH-QUARANTINE", 1);
    }

    const nextWh =
      input.disposition === "REFURBISHED_DEMO"
        ? "WH-RENTAL"
        : input.disposition === "DEFECTIVE"
          ? "WH-DEFECTIVE"
          : input.disposition === "UNDER_REPAIR"
            ? "WH-QUARANTINE"
            : "DISPOSED";
    const nextUnitStatus =
      input.disposition === "REFURBISHED_DEMO"
        ? "DEMO_SWAP"
        : input.disposition === "DEFECTIVE"
          ? "DEFECTIVE"
          : input.disposition === "UNDER_REPAIR"
            ? "UNDER_REPAIR"
            : "DISPOSED";

    if (nextWh !== "DISPOSED") {
      await addBalance(tx, unit.productId, nextWh, 1, "DEFAULT", null, nextWh);
    }

    await tx.invSerialUnit.update({
      where: { id: unit.id },
      data: { warehouse: nextWh, unitStatus: nextUnitStatus, note: input.note?.trim() || `ประเมินผล: ${input.disposition}` },
    });
    await addTimeline(tx, unit.id, "TRANSFER", `ผลประเมิน Quarantine → ${nextUnitStatus} (${nextWh})`, input.actorName, rec.docNo, "WH-QUARANTINE", nextWh);

    await tx.invReturnRma.update({
      where: { id: rec.id },
      data: { disposition: input.disposition, status: "EVALUATED" },
    });
  });
}

export async function createSupplierRma(input: {
  productId: string;
  serialNo?: string;
  qty: number;
  vendorName: string;
  defectDesc: string;
  actorName: string;
}) {
  if (!input.vendorName.trim() || !input.defectDesc.trim()) throw new WorkflowError("กรุณาระบุชื่อศูนย์/Supplier และอาการเสีย");

  return prisma.$transaction(async (tx) => {
    const prod = await tx.invProduct.findUnique({ where: { id: input.productId } });
    if (!prod) throw new WorkflowError("ไม่พบข้อมูลสินค้า");
    const docNo = await nextDoc(tx, "RMA");

    await tx.invReturnRma.create({
      data: {
        docNo,
        recordType: "SUPPLIER_RMA",
        serialNo: input.serialNo?.trim() || null,
        productSku: prod.sku,
        productName: prod.name,
        qty: Math.max(1, Number(input.qty) || 1),
        partyName: input.vendorName.trim(),
        reason: input.defectDesc.trim(),
        disposition: "DEFECTIVE",
        status: "WAITING_SEND",
        actorName: input.actorName,
      },
    });
    return { docNo };
  });
}

export async function updateSupplierRmaStatus(rmaId: string, nextStatus: "SENT_VENDOR" | "RECEIVED_BACK" | "CLOSED") {
  return prisma.invReturnRma.update({ where: { id: rmaId }, data: { status: nextStatus } });
}

// ───────────────────────── 6. Stock Count & Adjustment (with Approval Flow) ─────────────────────────

export async function createStockCount(input: {
  countType: "CYCLE" | "FULL";
  barcode: string;
  warehouse: string;
  countedQty: number;
  note?: string;
  countedBy: string;
}) {
  const code = input.barcode.trim();
  if (!code) throw new WorkflowError("กรุณาสแกนหรือพิมพ์บาร์โค้ด / SKU สินค้า");

  return prisma.$transaction(async (tx) => {
    const prod = await tx.invProduct.findFirst({
      where: { OR: [{ companyBarcode: code }, { vendorBarcode: code }, { sku: code.toUpperCase() }] },
    });
    if (!prod) throw new WorkflowError(`ไม่พบสินค้าที่ผูกกับรหัส "${code}"`);

    const systemQty = await getWhQty(tx, prod.id, input.warehouse);
    const countedQty = Math.max(0, Number(input.countedQty) || 0);
    const variance = round2(countedQty - systemQty);
    const costImpact = round2(variance * prod.costPrice);
    const countNo = await nextDoc(tx, "CNT");

    return tx.invStockCount.create({
      data: {
        countNo,
        countType: input.countType,
        warehouse: input.warehouse,
        productId: prod.id,
        productSku: prod.sku,
        productName: prod.name,
        barcodeUsed: code,
        systemQty,
        countedQty,
        variance,
        costImpact,
        approvalStatus: variance === 0 ? "NO_VARIANCE" : "PENDING_APPROVAL",
        adjusted: false,
        note: input.note?.trim() || null,
        countedBy: input.countedBy,
      },
    });
  });
}

export async function decideStockCountApproval(countId: string, decision: "APPROVED" | "REJECTED", approverName: string) {
  return prisma.$transaction(async (tx) => {
    const cnt = await tx.invStockCount.findUnique({ where: { id: countId } });
    if (!cnt || cnt.approvalStatus !== "PENDING_APPROVAL") throw new WorkflowError("ไม่พบใบตรวจนับที่รออนุมัติ");

    if (decision === "REJECTED") {
      await tx.invStockCount.update({
        where: { id: cnt.id },
        data: { approvalStatus: "REJECTED", approvedBy: approverName },
      });
      return;
    }

    const prod = cnt.productId
      ? await tx.invProduct.findUnique({ where: { id: cnt.productId } })
      : await tx.invProduct.findUnique({ where: { sku: cnt.productSku } });
    if (!prod) throw new WorkflowError("ไม่พบสินค้า");

    if (cnt.variance > 0) {
      await addBalance(tx, prod.id, cnt.warehouse, cnt.variance, "DEFAULT", null, prod.defaultLocation);
    } else if (cnt.variance < 0) {
      await deductFefo(tx, prod.id, cnt.warehouse, Math.abs(cnt.variance));
    }
    const balAfter = await getWhQty(tx, prod.id, cnt.warehouse);

    await tx.invStockCard.create({
      data: {
        cardNo: await nextDoc(tx, "SC"),
        productId: prod.id,
        warehouse: cnt.warehouse,
        moveType: "COUNT_ADJUST",
        qtyIn: cnt.variance > 0 ? cnt.variance : 0,
        qtyOut: cnt.variance < 0 ? Math.abs(cnt.variance) : 0,
        balanceAfter: balAfter,
        unitCost: prod.costPrice,
        refDocNo: cnt.countNo,
        note: `อนุมัติปรับยอดตรวจนับ (${cnt.variance > 0 ? `+${cnt.variance}` : cnt.variance}) · ส่งต้นทุนบัญชี ฿${cnt.costImpact}`,
        actorName: approverName,
      },
    });

    await tx.invStockCount.update({
      where: { id: cnt.id },
      data: { approvalStatus: "APPROVED", adjusted: true, approvedBy: approverName },
    });
  });
}
