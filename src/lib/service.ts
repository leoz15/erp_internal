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

function billingMonthKey(d = new Date()) {
  const thYear = String(d.getFullYear() + 543);
  const month = String(d.getMonth() + 1).padStart(2, "0");
  return `${thYear}-${month}`;
}

async function nextSeq(tx: Tx, key: string): Promise<number> {
  const c = await tx.counter.upsert({
    where: { key },
    update: { value: { increment: 1 } },
    create: { key, value: 1 },
  });
  return c.value;
}

async function nextCsDoc(tx: Tx, prefix: "CS" | "WKS" | "CLM" | "SC"): Promise<string> {
  const p = periodKey();
  const n = await nextSeq(tx, `${prefix === "SC" ? "INV_SC" : `CS_${prefix}`}-${p}`);
  return `${prefix}-${p}-${String(n).padStart(3, "0")}`;
}

async function getWhQty(tx: Tx, productId: string, warehouse: string): Promise<number> {
  const rows = await tx.invStockBalance.findMany({ where: { productId, warehouse } });
  return round2(rows.reduce((s, r) => s + r.qtyOnHand, 0));
}

async function deductFefo(tx: Tx, productId: string, warehouse: string, qty: number): Promise<string> {
  const rows = await tx.invStockBalance.findMany({
    where: { productId, warehouse, qtyOnHand: { gt: 0 } },
    orderBy: [{ expiryDate: "asc" }, { receivedAt: "asc" }, { lotNo: "asc" }],
  });
  const total = round2(rows.reduce((s, r) => s + r.qtyOnHand, 0));
  if (total < qty) {
    throw new WorkflowError(`สต็อกในคลัง ${warehouse} คงเหลือเพียง ${total} ไม่พอตัดจ่าย ${qty}`);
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

// ───────────────────────── M1: Set Up Master Data ─────────────────────────

export async function createCsCustomer(input: {
  companyName: string;
  branchName?: string;
  address: string;
  gpsLatLng?: string;
  zone: string;
  contactName: string;
  phone: string;
  lineId?: string;
}) {
  if (!input.companyName.trim()) throw new WorkflowError("กรุณาระบุชื่อบริษัทลูกค้า");
  if (!input.contactName.trim() || !input.phone.trim()) {
    throw new WorkflowError("กรุณาระบุชื่อผู้ติดต่อและเบอร์โทรศัพท์");
  }
  return prisma.$transaction(async (tx) => {
    const seq = await nextSeq(tx, "CS_CUST");
    const code = `CUST-${String(seq).padStart(3, "0")}`;
    return tx.csCustomer.create({
      data: {
        code,
        companyName: input.companyName.trim(),
        branchName: input.branchName?.trim() || "สำนักงานใหญ่",
        address: input.address.trim() || "-",
        gpsLatLng: input.gpsLatLng?.trim() || null,
        zone: input.zone.trim() || "กรุงเทพฯ และปริมณฑล",
        contactName: input.contactName.trim(),
        phone: input.phone.trim(),
        lineId: input.lineId?.trim() || null,
      },
    });
  });
}

export async function createCsMachineContract(input: {
  customerId: string;
  serialNo: string;
  productSku: string;
  modelName: string;
  contractNo?: string;
  contractType: "RENTAL" | "SOLD" | "PMA";
  warrantyStart?: string;
  warrantyEnd?: string;
  pmCycleMonths: number;
  countpageDay: number;
  lastBwMeter: number;
  lastColorMeter: number;
  bwRate: number;
  colorRate: number;
}) {
  const sn = input.serialNo.trim().toUpperCase();
  if (!sn) throw new WorkflowError("กรุณาระบุ Serial Number ของเครื่อง");
  const dup = await prisma.csMachineContract.findUnique({ where: { serialNo: sn } });
  if (dup) throw new WorkflowError(`Serial Number "${sn}" มีอยู่ในทะเบียนเครื่องแล้ว`);

  return prisma.$transaction(async (tx) => {
    const seq = await nextSeq(tx, "CS_MC");
    const machineCode = `MC-${String(seq).padStart(3, "0")}`;
    const now = new Date();
    const nextPm = new Date(now);
    nextPm.setMonth(nextPm.getMonth() + Math.max(1, input.pmCycleMonths || 3));

    return tx.csMachineContract.create({
      data: {
        machineCode,
        serialNo: sn,
        productSku: input.productSku.trim() || "PRT-GEN",
        modelName: input.modelName.trim() || sn,
        customerId: input.customerId,
        contractNo: input.contractNo?.trim() || null,
        contractType: input.contractType,
        warrantyStart: input.warrantyStart ? new Date(input.warrantyStart) : null,
        warrantyEnd: input.warrantyEnd ? new Date(input.warrantyEnd) : null,
        pmCycleMonths: Math.max(1, Number(input.pmCycleMonths) || 3),
        nextPmDate: nextPm,
        countpageDay: Math.min(28, Math.max(1, Number(input.countpageDay) || 25)),
        lastBwMeter: Math.max(0, Number(input.lastBwMeter) || 0),
        lastColorMeter: Math.max(0, Number(input.lastColorMeter) || 0),
        bwRate: Math.max(0, Number(input.bwRate) || 0.35),
        colorRate: Math.max(0, Number(input.colorRate) || 2.5),
        qrCode: `QR-CS-${sn}`,
        status: "ACTIVE",
      },
    });
  });
}

export async function createCsTechnician(input: {
  name: string;
  phone: string;
  skills: string;
  zone: string;
  vanWarehouse?: string;
}) {
  if (!input.name.trim()) throw new WorkflowError("กรุณาระบุชื่อช่าง");
  return prisma.$transaction(async (tx) => {
    const seq = await nextSeq(tx, "CS_TECH");
    const techCode = `TECH-${String(seq).padStart(2, "0")}`;
    return tx.csTechnician.create({
      data: {
        techCode,
        name: input.name.trim(),
        phone: input.phone.trim() || "-",
        skills: input.skills.trim() || "ซ่อม, ติดตั้ง, PMA",
        zone: input.zone.trim() || "กรุงเทพฯ และปริมณฑล",
        vanWarehouse: input.vanWarehouse?.trim() || null,
      },
    });
  });
}

// ───────────────────────── M2: Ticket Intake & Helpdesk Triage ─────────────────────────

export async function createCsTicket(input: {
  channel: "CALL" | "LINE_QR" | "AUTO_PLAN";
  jobType: "TESTING" | "INSTALL" | "REPAIR" | "COUNTPAGE" | "PMA" | "HELPDESK";
  priority: "LOW" | "NORMAL" | "HIGH" | "URGENT";
  customerId: string;
  machineId?: string;
  serialNo?: string;
  issueSummary: string;
  createdBy?: string;
}) {
  if (!input.customerId) throw new WorkflowError("กรุณาเลือกลูกค้า");
  if (!input.issueSummary.trim()) throw new WorkflowError("กรุณาระบุรายละเอียดอาการหรือชื่องาน");

  const slaMap: Record<string, number> = { LOW: 24, NORMAL: 8, HIGH: 4, URGENT: 2 };

  return prisma.$transaction(async (tx) => {
    let resolvedSerial = input.serialNo?.trim() || null;
    if (input.machineId && !resolvedSerial) {
      const m = await tx.csMachineContract.findUnique({ where: { id: input.machineId } });
      if (m) resolvedSerial = m.serialNo;
    }
    const ticketNo = await nextCsDoc(tx, "CS");
    return tx.csTicket.create({
      data: {
        ticketNo,
        channel: input.channel,
        jobType: input.jobType,
        priority: input.priority,
        customerId: input.customerId,
        machineId: input.machineId || null,
        serialNo: resolvedSerial,
        issueSummary: input.issueSummary.trim(),
        status: "OPEN",
        slaTargetHours: slaMap[input.priority] ?? 8,
        createdBy: input.createdBy?.trim() || (input.channel === "LINE_QR" ? "ลูกค้า (LINE OA / QR)" : "เจ้าหน้าที่ CS"),
      },
    });
  });
}

/** M2 Helpdesk Triage: ปิดจบงานทางไกลทันทีด้วย E-Form 1.6 (Helpdesk) */
export async function closeTicketViaHelpdesk(input: {
  ticketId: string;
  remoteSteps: string;
  durationMinutes: number;
  resolvedBy: string;
}) {
  if (!input.remoteSteps.trim()) throw new WorkflowError("กรุณาระบุวิธีแนะนำแก้ไขทางไกล");
  const ticket = await prisma.csTicket.findUnique({ where: { id: input.ticketId } });
  if (!ticket) throw new WorkflowError("ไม่พบใบแจ้งซ่อมนี้");

  const eform = {
    formCode: "1.6",
    reportedSymptom: ticket.issueSummary,
    remoteSteps: input.remoteSteps.trim(),
    durationMinutes: Math.max(1, Number(input.durationMinutes) || 15),
    resolvedBy: input.resolvedBy.trim() || "เจ้าหน้าที่ Helpdesk",
  };

  return prisma.csTicket.update({
    where: { id: ticket.id },
    data: {
      jobType: "HELPDESK",
      status: "CLOSED",
      eformData: JSON.stringify(eform),
      completedAt: new Date(),
      checkedOutAt: new Date(),
    },
  });
}

// ───────────────────────── M3: Job Planning & Dispatch Calendar ─────────────────────────

export async function dispatchCsTicket(input: {
  ticketId: string;
  technicianId: string;
  scheduledDate: string;
  scheduledSlot: string;
}) {
  if (!input.technicianId) throw new WorkflowError("กรุณาเลือกช่างที่จะรับผิดชอบ");
  if (!input.scheduledDate) throw new WorkflowError("กรุณาระบุวันที่นัดหมาย");

  const ticket = await prisma.csTicket.findUnique({ where: { id: input.ticketId } });
  if (!ticket) throw new WorkflowError("ไม่พบใบงานนี้");

  const schedDate = new Date(input.scheduledDate);

  // ตรวจคิวชนของช่างในวันและช่วงเวลาเดียวกัน
  const startOfDay = new Date(schedDate);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(schedDate);
  endOfDay.setHours(23, 59, 59, 999);

  const conflict = await prisma.csTicket.findFirst({
    where: {
      id: { not: ticket.id },
      technicianId: input.technicianId,
      scheduledDate: { gte: startOfDay, lte: endOfDay },
      scheduledSlot: input.scheduledSlot,
      status: { in: ["DISPATCHED", "EN_ROUTE", "ON_SITE"] },
    },
  });
  if (conflict) {
    throw new WorkflowError(`ช่างมีคิวงาน ${conflict.ticketNo} ในช่วงเวลา ${input.scheduledSlot} แล้ว กรุณาเลือกช่วงเวลาอื่นหรือช่างคนอื่น`);
  }

  return prisma.csTicket.update({
    where: { id: ticket.id },
    data: {
      technicianId: input.technicianId,
      scheduledDate: schedDate,
      scheduledSlot: input.scheduledSlot || "09:00 - 12:00",
      status: ticket.status === "OPEN" ? "DISPATCHED" : ticket.status,
    },
  });
}

/** M3 Auto-Plan: สร้างใบงาน PMA และ Countpage อัตโนมัติจากสัญญาที่ใช้งานอยู่ */
export async function autoPlanPeriodicJobs(planType: "PMA" | "COUNTPAGE" | "BOTH") {
  return prisma.$transaction(async (tx) => {
    const contracts = await tx.csMachineContract.findMany({
      where: { status: "ACTIVE" },
      include: { customer: true },
    });
    const techs = await tx.csTechnician.findMany({ where: { active: true }, orderBy: { techCode: "asc" } });
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    let createdCount = 0;

    for (const mc of contracts) {
      // เลือกช่างที่อยู่โซนเดียวกับลูกค้าก่อน
      const matchedTech = techs.find((t) => t.zone === mc.customer.zone) ?? techs[0] ?? null;

      if ((planType === "COUNTPAGE" || planType === "BOTH") && (mc.contractType === "RENTAL" || mc.contractType === "PMA")) {
        const exists = await tx.csTicket.findFirst({
          where: {
            machineId: mc.id,
            jobType: "COUNTPAGE",
            createdAt: { gte: monthStart, lte: monthEnd },
          },
        });
        if (!exists) {
          const ticketNo = await nextCsDoc(tx, "CS");
          const sched = new Date(now.getFullYear(), now.getMonth(), Math.min(28, mc.countpageDay || 25));
          await tx.csTicket.create({
            data: {
              ticketNo,
              channel: "AUTO_PLAN",
              jobType: "COUNTPAGE",
              priority: "NORMAL",
              customerId: mc.customerId,
              machineId: mc.id,
              serialNo: mc.serialNo,
              technicianId: matchedTech?.id ?? null,
              scheduledDate: sched,
              scheduledSlot: "13:00 - 16:00",
              issueSummary: `จดมิเตอร์ Countpage ประจำเดือน (${billingMonthKey(now)}) — ${mc.modelName} (${mc.serialNo})`,
              status: matchedTech ? "DISPATCHED" : "OPEN",
              slaTargetHours: 24,
              createdBy: "ระบบ Auto-Plan",
            },
          });
          createdCount++;
        }
      }

      if ((planType === "PMA" || planType === "BOTH") && (mc.contractType === "PMA" || mc.contractType === "RENTAL")) {
        const exists = await tx.csTicket.findFirst({
          where: {
            machineId: mc.id,
            jobType: "PMA",
            createdAt: { gte: monthStart, lte: monthEnd },
          },
        });
        if (!exists) {
          const ticketNo = await nextCsDoc(tx, "CS");
          const sched = new Date(now.getFullYear(), now.getMonth(), Math.min(27, (mc.countpageDay || 20) - 2 > 0 ? mc.countpageDay - 2 : 15));
          await tx.csTicket.create({
            data: {
              ticketNo,
              channel: "AUTO_PLAN",
              jobType: "PMA",
              priority: "NORMAL",
              customerId: mc.customerId,
              machineId: mc.id,
              serialNo: mc.serialNo,
              technicianId: matchedTech?.id ?? null,
              scheduledDate: sched,
              scheduledSlot: "09:00 - 12:00",
              issueSummary: `บำรุงรักษาตามรอบ PMA (ทุก ${mc.pmCycleMonths} เดือน) — ${mc.modelName} (${mc.serialNo})`,
              status: matchedTech ? "DISPATCHED" : "OPEN",
              slaTargetHours: 24,
              createdBy: "ระบบ Auto-Plan",
            },
          });
          createdCount++;
        }
      }
    }

    return { createdCount };
  });
}

// ───────────────────────── M4: Field Service & 6 Dynamic E-Forms ─────────────────────────

export async function updateFieldProgress(input: {
  ticketId: string;
  action: "START_TRAVEL" | "CHECK_IN" | "WAITING_PARTS";
  gpsLatLng?: string;
}) {
  const ticket = await prisma.csTicket.findUnique({ where: { id: input.ticketId }, include: { customer: true } });
  if (!ticket) throw new WorkflowError("ไม่พบใบงานนี้");

  const now = new Date();
  if (input.action === "START_TRAVEL") {
    return prisma.csTicket.update({
      where: { id: ticket.id },
      data: { status: "EN_ROUTE", travelStartedAt: now },
    });
  }
  if (input.action === "CHECK_IN") {
    return prisma.csTicket.update({
      where: { id: ticket.id },
      data: {
        status: "ON_SITE",
        checkedInAt: now,
        checkedInGps: input.gpsLatLng?.trim() || ticket.customer.gpsLatLng || "13.7563, 100.5018",
      },
    });
  }
  return prisma.csTicket.update({
    where: { id: ticket.id },
    data: { status: "WAITING_PARTS" },
  });
}

/**
 * บันทึก E-Form 1.1 - 1.6 พร้อมลายเซ็นลูกค้า + เชื่อมคลังสินค้า (Inventory) อัตโนมัติ:
 * - INSTALL (1.2): เบิก/ตัด S/N จากคลังสินค้า -> ผูกลูกค้า -> เปิดรับประกัน (ACTIVE) + บันทึก S/N Timeline + ขึ้นทะเบียนเครื่องใน CS
 * - REPAIR (1.3): ตัดอะไหล่/หมึกจาก Van Stock รถช่าง (FEFO) + ออกใบฟ้า (InvStockCard) + บันทึก S/N Timeline
 * - COUNTPAGE (1.4): คำนวณยอดใช้จริง (มิเตอร์ปัจจุบัน - เดือนก่อน) + สร้าง CsCountpageLog ส่งบัญชีออกบิล
 */
export async function submitFieldEformAndSign(input: {
  ticketId: string;
  eformData: Record<string, unknown>;
  installSerialNo?: string; // สำหรับ E-Form 1.2 เลือก S/N จากคลังสินค้าไปติดตั้ง
  installContractType?: "RENTAL" | "SOLD" | "PMA";
  installLocation?: string;
  usedPartProductId?: string; // สำหรับ E-Form 1.3 เบิกตัดอะไหล่/หมึกจาก Van Stock
  usedPartQty?: number;
  currBwMeter?: number; // สำหรับ E-Form 1.4 Countpage
  currColorMeter?: number;
  meterPhotoFile?: string;
  photoBefore?: string;
  photoAfter?: string;
  customerSignedBy: string;
  customerSignature?: string;
}) {
  if (!input.customerSignedBy.trim()) {
    throw new WorkflowError("กรุณาระบุชื่อลูกค้าผู้เซ็นรับรองงาน");
  }

  return prisma.$transaction(async (tx) => {
    const ticket = await tx.csTicket.findUnique({
      where: { id: input.ticketId },
      include: { customer: true, machine: true, technician: true },
    });
    if (!ticket) throw new WorkflowError("ไม่พบใบงานนี้");

    const now = new Date();
    const techName = ticket.technician?.name || "ช่างหน้างาน";
    let finalSerialNo = ticket.serialNo;
    let finalMachineId = ticket.machineId;
    let usedPartSku: string | null = null;
    let usedPartQty = 0;

    // 1.2 INSTALL -> เชื่อมคลังสินค้า (ตัดสต็อก S/N + เปิดรับประกัน ACTIVE + Timeline + ทะเบียนเครื่อง)
    if (ticket.jobType === "INSTALL" && input.installSerialNo?.trim()) {
      const sn = input.installSerialNo.trim().toUpperCase();
      finalSerialNo = sn;

      const invUnit = await tx.invSerialUnit.findUnique({
        where: { serialNo: sn },
        include: { product: true },
      });

      if (invUnit) {
        const fromWh = invUnit.warehouse;
        // ถ้าเครื่องยังอยู่ในคลัง (WH-NEW / WH-RENTAL) ให้ตัดยอดออกจาก InvStockBalance ด้วย
        if (fromWh !== "CUSTOMER") {
          const bal = await tx.invStockBalance.findFirst({
            where: { productId: invUnit.productId, warehouse: fromWh, qtyOnHand: { gte: 1 } },
          });
          if (bal) {
            await tx.invStockBalance.update({
              where: { id: bal.id },
              data: { qtyOnHand: round2(bal.qtyOnHand - 1) },
            });
          }
          const balAfter = await getWhQty(tx, invUnit.productId, fromWh);
          const scNo = await nextCsDoc(tx, "SC");
          await tx.invStockCard.create({
            data: {
              cardNo: scNo,
              productId: invUnit.productId,
              warehouse: fromWh,
              moveType: input.installContractType === "RENTAL" ? "RENTAL_OUT" : "SALE_OUT",
              qtyIn: 0,
              qtyOut: 1,
              balanceAfter: balAfter,
              unitCost: invUnit.product.costPrice,
              serialList: sn,
              refDocNo: ticket.ticketNo,
              note: `เบิกติดตั้งหน้างาน ${ticket.customer.companyName} (E-Form 1.2)`,
              actorName: techName,
            },
          });
        }

        const warrantyMonths = invUnit.product.warrantyMonths || 24;
        const warrantyEnd = new Date(now);
        warrantyEnd.setMonth(warrantyEnd.getMonth() + warrantyMonths);

        await tx.invSerialUnit.update({
          where: { id: invUnit.id },
          data: {
            warehouse: "CUSTOMER",
            locationBin: input.installLocation?.trim() || `${ticket.customer.companyName} (${ticket.customer.branchName})`,
            unitStatus: input.installContractType === "RENTAL" ? "IN_RENTAL" : "SOLD",
            customerName: ticket.customer.companyName,
            warrantyStatus: "ACTIVE",
            installedDate: now,
            installedBy: techName,
            installLocation: input.installLocation?.trim() || ticket.customer.address,
            warrantyStartDate: now,
            warrantyEndDate: warrantyEnd,
          },
        });

        await tx.invSerialEvent.create({
          data: {
            serialUnitId: invUnit.id,
            eventType: "INSTALL_WARRANTY",
            refDocNo: ticket.ticketNo,
            fromLoc: fromWh,
            toLoc: ticket.customer.companyName,
            detail: `ติดตั้งเครื่องสำเร็จ (E-Form 1.2) และเปิดรับประกัน ${warrantyMonths} เดือน ณ ${input.installLocation?.trim() || ticket.customer.branchName}`,
            actorName: techName,
          },
        });

        // ขึ้นทะเบียนหรืออัปเดตในทะเบียนเครื่องของ CS อัตโนมัติ
        const existingMc = await tx.csMachineContract.findUnique({ where: { serialNo: sn } });
        if (!existingMc) {
          const seq = await nextSeq(tx, "CS_MC");
          const nextPm = new Date(now);
          nextPm.setMonth(nextPm.getMonth() + 3);
          const createdMc = await tx.csMachineContract.create({
            data: {
              machineCode: `MC-${String(seq).padStart(3, "0")}`,
              serialNo: sn,
              productSku: invUnit.product.sku,
              modelName: invUnit.product.name,
              customerId: ticket.customerId,
              contractNo: ticket.ticketNo,
              contractType: input.installContractType || "RENTAL",
              warrantyStart: now,
              warrantyEnd,
              pmCycleMonths: 3,
              nextPmDate: nextPm,
              countpageDay: 25,
              qrCode: `QR-CS-${sn}`,
              status: "ACTIVE",
            },
          });
          finalMachineId = createdMc.id;
        } else {
          finalMachineId = existingMc.id;
          await tx.csMachineContract.update({
            where: { id: existingMc.id },
            data: { warrantyStart: now, warrantyEnd, status: "ACTIVE" },
          });
        }
      }
    }

    // 1.3 REPAIR -> ตัดอะไหล่/หมึกจาก Van Stock รถช่าง (FEFO) + ออกใบฟ้า + S/N Timeline
    if (ticket.jobType === "REPAIR" && input.usedPartProductId && Number(input.usedPartQty) > 0) {
      const qty = Number(input.usedPartQty);
      const part = await tx.invProduct.findUnique({ where: { id: input.usedPartProductId } });
      if (!part) throw new WorkflowError("ไม่พบข้อมูลอะไหล่/หมึกในคลังสินค้า");

      const vanWh = ticket.technician?.vanWarehouse || "VAN-01";
      // ลองตัดจากคลังรถช่างก่อน ถ้าไม่มีให้ตัดจาก WH-INK หรือ WH-PART
      const vanQty = await getWhQty(tx, part.id, vanWh);
      const targetWh = vanQty >= qty ? vanWh : part.itemClass === "PART" ? "WH-PART" : "WH-INK";
      const usedLots = await deductFefo(tx, part.id, targetWh, qty);
      const balAfter = await getWhQty(tx, part.id, targetWh);

      const scNo = await nextCsDoc(tx, "SC");
      await tx.invStockCard.create({
        data: {
          cardNo: scNo,
          productId: part.id,
          warehouse: targetWh,
          moveType: "SERVICE_OUT",
          qtyIn: 0,
          qtyOut: qty,
          balanceAfter: balAfter,
          unitCost: part.costPrice,
          lotNo: usedLots,
          refDocNo: ticket.ticketNo,
          note: `ตัดจ่ายซ่อมหน้างาน ${ticket.customer.companyName} (S/N: ${ticket.serialNo || "-"})`,
          actorName: techName,
        },
      });

      usedPartSku = part.sku;
      usedPartQty = qty;

      if (ticket.serialNo) {
        const invUnit = await tx.invSerialUnit.findUnique({ where: { serialNo: ticket.serialNo } });
        if (invUnit) {
          await tx.invSerialEvent.create({
            data: {
              serialUnitId: invUnit.id,
              eventType: "SERVICE_REPAIR",
              refDocNo: ticket.ticketNo,
              fromLoc: targetWh,
              toLoc: ticket.customer.companyName,
              detail: `เปลี่ยนอะไหล่/หมึก ${part.name} (${qty} ${part.unit}) จากคลัง ${targetWh} — E-Form 1.3`,
              actorName: techName,
            },
          });
        }
      }
    }

    // 1.4 COUNTPAGE -> คำนวณยอดใช้จริง + บันทึก CsCountpageLog ส่งบัญชีออกบิล
    let enrichedEform = { ...input.eformData };
    if (ticket.jobType === "COUNTPAGE" && ticket.machineId && ticket.machine) {
      const currBw = Math.max(ticket.machine.lastBwMeter, Number(input.currBwMeter) || ticket.machine.lastBwMeter);
      const currColor = Math.max(ticket.machine.lastColorMeter, Number(input.currColorMeter) || ticket.machine.lastColorMeter);
      const usedBw = Math.max(0, currBw - ticket.machine.lastBwMeter);
      const usedColor = Math.max(0, currColor - ticket.machine.lastColorMeter);
      const estimatedAmount = round2(usedBw * ticket.machine.bwRate + usedColor * ticket.machine.colorRate);

      await tx.csCountpageLog.create({
        data: {
          billingMonth: billingMonthKey(now),
          machineId: ticket.machineId,
          ticketNo: ticket.ticketNo,
          prevBw: ticket.machine.lastBwMeter,
          currBw,
          usedBw,
          prevColor: ticket.machine.lastColorMeter,
          currColor,
          usedColor,
          estimatedAmount,
          meterPhotoFile: input.meterPhotoFile?.trim() || "meter-snapshot.jpg",
          recordedBy: techName,
        },
      });

      await tx.csMachineContract.update({
        where: { id: ticket.machineId },
        data: { lastBwMeter: currBw, lastColorMeter: currColor },
      });

      enrichedEform = {
        ...enrichedEform,
        prevBw: ticket.machine.lastBwMeter,
        currBw,
        usedBw,
        prevColor: ticket.machine.lastColorMeter,
        currColor,
        usedColor,
        estimatedAmount,
      };
    }

    // 1.5 PMA -> อัปเดตวันเข้า PM รอบถัดไป + บันทึก Timeline
    if (ticket.jobType === "PMA" && ticket.machineId && ticket.machine) {
      const nextPm = new Date(now);
      nextPm.setMonth(nextPm.getMonth() + (ticket.machine.pmCycleMonths || 3));
      await tx.csMachineContract.update({
        where: { id: ticket.machineId },
        data: { nextPmDate: nextPm },
      });
    }

    return tx.csTicket.update({
      where: { id: ticket.id },
      data: {
        serialNo: finalSerialNo,
        machineId: finalMachineId,
        eformData: JSON.stringify(enrichedEform),
        usedPartSku,
        usedPartQty,
        photoBefore: input.photoBefore?.trim() || ticket.photoBefore,
        photoAfter: input.photoAfter?.trim() || ticket.photoAfter,
        customerSignedBy: input.customerSignedBy.trim(),
        customerSignature: input.customerSignature || null,
        signedAt: now,
        checkedOutAt: now,
        completedAt: now,
        status: "COMPLETED",
      },
    });
  });
}

// ───────────────────────── M5: Internal Workshop & Partner RMA Claim ─────────────────────────

export async function createWorkshopPickup(input: {
  ticketNo?: string;
  customerName: string;
  serialNo: string;
  modelName: string;
  loanerSerialNo?: string;
  pickupCondition: string;
  assignedTech?: string;
  dueDate?: string;
  note?: string;
  createdBy?: string;
}) {
  const sn = input.serialNo.trim().toUpperCase();
  if (!sn || !input.customerName.trim()) {
    throw new WorkflowError("กรุณาระบุชื่อลูกค้าและ Serial Number ของเครื่องที่รับกลับ");
  }

  return prisma.$transaction(async (tx) => {
    const docNo = await nextCsDoc(tx, "WKS");
    const loanerSn = input.loanerSerialNo?.trim().toUpperCase() || null;

    // เชื่อมคลังสินค้า: ย้ายเครื่องเสียเข้า WH-QUARANTINE และเปลี่ยนสถานะเครื่องสำรองถ้ามีในคลัง
    const invUnit = await tx.invSerialUnit.findUnique({ where: { serialNo: sn } });
    if (invUnit) {
      await tx.invSerialUnit.update({
        where: { id: invUnit.id },
        data: { warehouse: "WH-QUARANTINE", unitStatus: "UNDER_REPAIR", locationBin: "Workshop ซ่อมภายใน" },
      });
      await tx.invSerialEvent.create({
        data: {
          serialUnitId: invUnit.id,
          eventType: "WORKSHOP_IN",
          refDocNo: docNo,
          fromLoc: input.customerName.trim(),
          toLoc: "WH-QUARANTINE (Workshop)",
          detail: `ออกใบรับเครื่องกลับซ่อมภายใน (${input.pickupCondition})${loanerSn ? ` · ทิ้งเครื่องสำรอง ${loanerSn}` : ""}`,
          actorName: input.createdBy?.trim() || "ช่างหน้างาน",
        },
      });
    }

    if (loanerSn) {
      const loanerUnit = await tx.invSerialUnit.findUnique({ where: { serialNo: loanerSn } });
      if (loanerUnit) {
        await tx.invSerialUnit.update({
          where: { id: loanerUnit.id },
          data: {
            warehouse: "CUSTOMER",
            unitStatus: "DEMO_SWAP",
            customerName: input.customerName.trim(),
            locationBin: `${input.customerName.trim()} (เครื่องสำรอง Loaner)`,
          },
        });
        await tx.invSerialEvent.create({
          data: {
            serialUnitId: loanerUnit.id,
            eventType: "LOANER_SWAP",
            refDocNo: docNo,
            fromLoc: loanerUnit.warehouse,
            toLoc: input.customerName.trim(),
            detail: `ส่งมอบเครื่องสำรอง (Loaner) แทนเครื่อง ${sn}`,
            actorName: input.createdBy?.trim() || "ช่างหน้างาน",
          },
        });
      }
    }

    // อัปเดตสถานะเครื่องใน CS เป็น IN_WORKSHOP ถ้ามี
    await tx.csMachineContract.updateMany({
      where: { serialNo: sn },
      data: { status: "IN_WORKSHOP" },
    });

    return tx.csWorkshopClaim.create({
      data: {
        docNo,
        claimType: "INTERNAL_WORKSHOP",
        ticketNo: input.ticketNo?.trim() || null,
        customerName: input.customerName.trim(),
        serialNo: sn,
        modelName: input.modelName.trim() || sn,
        loanerSerialNo: loanerSn,
        pickupCondition: input.pickupCondition.trim() || "ตรวจรับเครื่องครบชุด",
        status: "RECEIVED",
        assignedTech: input.assignedTech?.trim() || "วิชัย ศรีสุข",
        dueDate: input.dueDate ? new Date(input.dueDate) : new Date(Date.now() + 5 * 86400000),
        note: input.note?.trim() || null,
        createdBy: input.createdBy?.trim() || "เจ้าหน้าที่ CS",
      },
    });
  });
}

export async function updateWorkshopStatus(input: {
  id: string;
  status: "REPAIRING" | "QC_TESTING" | "READY_DELIVERY" | "DELIVERED";
  partsUsed?: string;
  qcResult?: "PASS" | "FAIL";
  note?: string;
}) {
  return prisma.$transaction(async (tx) => {
    const rec = await tx.csWorkshopClaim.findUnique({ where: { id: input.id } });
    if (!rec) throw new WorkflowError("ไม่พบใบงานซ่อมภายใน");

    const updated = await tx.csWorkshopClaim.update({
      where: { id: rec.id },
      data: {
        status: input.status,
        ...(input.partsUsed !== undefined ? { partsUsed: input.partsUsed.trim() } : {}),
        ...(input.qcResult ? { qcResult: input.qcResult } : {}),
        ...(input.note !== undefined ? { note: input.note.trim() } : {}),
      },
    });

    // เมื่อส่งมอบคืนลูกค้าแล้ว ปลดสถานะเครื่องกลับเป็น ACTIVE และคืนเครื่องสำรองเข้า WH-RENTAL
    if (input.status === "DELIVERED") {
      await tx.csMachineContract.updateMany({
        where: { serialNo: rec.serialNo },
        data: { status: "ACTIVE" },
      });
      const invUnit = await tx.invSerialUnit.findUnique({ where: { serialNo: rec.serialNo } });
      if (invUnit) {
        await tx.invSerialUnit.update({
          where: { id: invUnit.id },
          data: { warehouse: "CUSTOMER", unitStatus: "IN_RENTAL", locationBin: rec.customerName },
        });
        await tx.invSerialEvent.create({
          data: {
            serialUnitId: invUnit.id,
            eventType: "WORKSHOP_DELIVERED",
            refDocNo: rec.docNo,
            fromLoc: "Workshop",
            toLoc: rec.customerName,
            detail: `ซ่อมภายใน + ทดสอบ QC ผ่าน และส่งมอบติดตั้งคืนลูกค้าเรียบร้อย`,
            actorName: rec.assignedTech || "ช่าง Workshop",
          },
        });
      }
      if (rec.loanerSerialNo) {
        const loaner = await tx.invSerialUnit.findUnique({ where: { serialNo: rec.loanerSerialNo } });
        if (loaner) {
          await tx.invSerialUnit.update({
            where: { id: loaner.id },
            data: { warehouse: "WH-RENTAL", unitStatus: "DEMO_SWAP", customerName: null, locationBin: "Zone R / Swap Pool" },
          });
        }
      }
    }

    return updated;
  });
}

export async function createPartnerClaim(input: {
  ticketNo?: string;
  customerName: string;
  serialNo: string;
  modelName: string;
  partnerName: string;
  dueDate?: string;
  note?: string;
  createdBy?: string;
}) {
  if (!input.serialNo.trim() || !input.partnerName.trim()) {
    throw new WorkflowError("กรุณาระบุ Serial เครื่อง/อะไหล่ และชื่อ Partner");
  }

  return prisma.$transaction(async (tx) => {
    const docNo = await nextCsDoc(tx, "CLM");
    const sn = input.serialNo.trim().toUpperCase();

    const invUnit = await tx.invSerialUnit.findUnique({ where: { serialNo: sn } });
    if (invUnit) {
      await tx.invSerialEvent.create({
        data: {
          serialUnitId: invUnit.id,
          eventType: "PARTNER_CLAIM",
          refDocNo: docNo,
          fromLoc: "Workshop",
          toLoc: input.partnerName.trim(),
          detail: `เปิดใบส่งเคลม Partner (${input.partnerName.trim()}) — ${input.note?.trim() || "ส่งเคลมตามเงื่อนไขประกัน"}`,
          actorName: input.createdBy?.trim() || "เจ้าหน้าที่ CS",
        },
      });
    }

    return tx.csWorkshopClaim.create({
      data: {
        docNo,
        claimType: "PARTNER_CLAIM",
        ticketNo: input.ticketNo?.trim() || null,
        customerName: input.customerName.trim() || "คลังบริษัทฯ",
        serialNo: sn,
        modelName: input.modelName.trim() || sn,
        partnerName: input.partnerName.trim(),
        status: "WAITING_SEND",
        dueDate: input.dueDate ? new Date(input.dueDate) : new Date(Date.now() + 14 * 86400000),
        note: input.note?.trim() || null,
        createdBy: input.createdBy?.trim() || "เจ้าหน้าที่ CS",
      },
    });
  });
}

export async function updatePartnerClaimStatus(input: {
  id: string;
  status: "SENT_PARTNER" | "PARTNER_PROCESSING" | "RECEIVED_BACK";
  note?: string;
}) {
  const rec = await prisma.csWorkshopClaim.findUnique({ where: { id: input.id } });
  if (!rec) throw new WorkflowError("ไม่พบใบส่งเคลม Partner");

  return prisma.csWorkshopClaim.update({
    where: { id: rec.id },
    data: {
      status: input.status,
      ...(input.note !== undefined ? { note: input.note.trim() } : {}),
    },
  });
}
