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

async function nextDocNo(tx: Tx, prefix: "PR" | "PO" | "GR" | "REQ"): Promise<string> {
  const p = periodKey();
  const n = await nextSeq(tx, `${prefix}-${p}`);
  return `${prefix}-${p}-${String(n).padStart(3, "0")}`;
}

// ───────────────────────── Status Metadata ─────────────────────────

export const PR_STATUS: Record<string, { label: string; cls: string }> = {
  PENDING_APPROVAL: { label: "รออนุมัติขอซื้อ", cls: "border-amber-200 bg-amber-50 text-amber-800" },
  APPROVED: { label: "อนุมัติแล้ว (รอเทียบราคา)", cls: "border-sky-200 bg-sky-50 text-sky-700" },
  RFQ_OPEN: { label: "กำลังเทียบใบเสนอราคา", cls: "border-indigo-200 bg-indigo-50 text-indigo-700" },
  PO_ISSUED: { label: "ออกใบสั่งซื้อ (PO) แล้ว", cls: "border-blue-200 bg-blue-50 text-brand-700" },
  COMPLETED: { label: "รับของ / ส่งบัญชีแล้ว", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  REJECTED: { label: "ไม่อนุมัติ", cls: "border-rose-200 bg-rose-50 text-rose-700" },
};

export const PO_STATUS: Record<string, { label: string; cls: string }> = {
  PENDING_APPROVAL: { label: "รออนุมัติ PO", cls: "border-amber-200 bg-amber-50 text-amber-800" },
  APPROVED: { label: "อนุมัติแล้ว (รอส่งผู้ขาย)", cls: "border-sky-200 bg-sky-50 text-sky-700" },
  SENT: { label: "ส่งผู้ขายแล้ว (รอรับของ)", cls: "border-indigo-200 bg-indigo-50 text-indigo-700" },
  PARTIAL_RECEIVED: { label: "รับของบางส่วน", cls: "border-orange-200 bg-orange-50 text-orange-700" },
  RECEIVED: { label: "ตรวจรับครบแล้ว", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  CANCELLED: { label: "ยกเลิก", cls: "border-slate-200 bg-slate-100 text-slate-500" },
};

export const GR_STATUS: Record<string, { label: string; cls: string }> = {
  RECEIVED: { label: "ตรวจรับแล้ว (รอส่งบัญชี AP)", cls: "border-amber-200 bg-amber-50 text-amber-800" },
  SENT_TO_AP: { label: "ส่งตั้งเจ้าหนี้ AP แล้ว", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
};

// ───────────────────────── 0. Vendors ─────────────────────────

export async function createVendor(input: {
  name: string;
  taxId?: string;
  contactName?: string;
  phone?: string;
  email?: string;
  address?: string;
  creditDays?: number;
  bankName?: string;
  bankAccountNo?: string;
}) {
  if (!input.name.trim()) throw new WorkflowError("กรุณาระบุชื่อผู้ขาย / คู่ค้า");
  return prisma.$transaction(async (tx) => {
    const seq = await nextSeq(tx, "VENDOR");
    const code = `VND-${String(seq).padStart(3, "0")}`;
    return tx.vendor.create({
      data: {
        code,
        name: input.name.trim(),
        taxId: input.taxId?.trim() || null,
        contactName: input.contactName?.trim() || null,
        phone: input.phone?.trim() || null,
        email: input.email?.trim() || null,
        address: input.address?.trim() || null,
        creditDays: Number(input.creditDays) || 30,
        bankName: input.bankName?.trim() || null,
        bankAccountNo: input.bankAccountNo?.trim() || null,
      },
    });
  });
}

// ───────────────────────── 1. Purchase Request (PR) ─────────────────────────

export type CreatePrInput = {
  title: string;
  purpose?: string;
  departmentName: string;
  requesterName: string;
  costCenter?: string;
  neededDate: string;
  priority?: "NORMAL" | "URGENT";
  items: {
    description: string;
    spec?: string;
    qty: number;
    unit?: string;
    estUnitPrice: number;
    expenseCode?: string;
    expenseAccountName?: string;
  }[];
};

export async function createPurchaseRequest(input: CreatePrInput) {
  if (!input.title.trim()) throw new WorkflowError("กรุณาระบุหัวข้อการขอซื้อ");
  if (!input.items.length) throw new WorkflowError("กรุณาเพิ่มรายการสินค้า/บริการอย่างน้อย 1 รายการ");

  const items = input.items.map((it, idx) => {
    const qty = Math.max(0.01, Number(it.qty) || 1);
    const estUnitPrice = Math.max(0, Number(it.estUnitPrice) || 0);
    return {
      lineNo: idx + 1,
      description: it.description.trim() || `รายการที่ ${idx + 1}`,
      spec: it.spec?.trim() || null,
      qty,
      unit: it.unit?.trim() || "ชิ้น",
      estUnitPrice,
      estAmount: round2(qty * estUnitPrice),
      expenseCode: it.expenseCode?.trim() || "2100-01-01",
      expenseAccountName: it.expenseAccountName?.trim() || "เจ้าหนี้การค้า",
    };
  });

  const estimatedTotal = round2(items.reduce((s, x) => s + x.estAmount, 0));

  return prisma.$transaction(async (tx) => {
    const prNo = await nextDocNo(tx, "PR");
    return tx.purchaseRequest.create({
      data: {
        prNo,
        title: input.title.trim(),
        purpose: input.purpose?.trim() || null,
        departmentName: input.departmentName.trim() || "ฝ่ายจัดซื้อ",
        requesterName: input.requesterName.trim() || "กันต์ กันตพล",
        costCenter: input.costCenter?.trim() || "สำนักงานใหญ่",
        neededDate: input.neededDate ? new Date(input.neededDate) : new Date(),
        priority: input.priority === "URGENT" ? "URGENT" : "NORMAL",
        estimatedTotal,
        status: "PENDING_APPROVAL",
        items: { create: items },
      },
    });
  });
}

export async function approvePurchaseRequest(prId: string, actorName: string) {
  const pr = await prisma.purchaseRequest.findUnique({ where: { id: prId } });
  if (!pr) throw new WorkflowError("ไม่พบใบขอซื้อ (PR)");
  if (pr.status !== "PENDING_APPROVAL") throw new WorkflowError(`PR ${pr.prNo} ไม่อยู่ในสถานะรออนุมัติ`);
  return prisma.purchaseRequest.update({
    where: { id: prId },
    data: {
      status: "APPROVED",
      statusReason: null,
      approvedBy: actorName || "ผู้จัดการแผนก",
      approvedAt: new Date(),
    },
  });
}

export async function rejectPurchaseRequest(prId: string, reason: string) {
  if (!reason.trim()) throw new WorkflowError("กรุณาระบุเหตุผลที่ไม่อนุมัติ");
  const pr = await prisma.purchaseRequest.findUnique({ where: { id: prId } });
  if (!pr) throw new WorkflowError("ไม่พบใบขอซื้อ (PR)");
  return prisma.purchaseRequest.update({
    where: { id: prId },
    data: { status: "REJECTED", statusReason: reason.trim() },
  });
}

// ───────────────────────── 2. Quotation / RFQ Comparison ─────────────────────────

export type CreateQuotationInput = {
  prId: string;
  vendorId: string;
  quoteNo: string;
  deliveryDays?: number;
  creditDays?: number;
  includeVat?: boolean;
  note?: string;
  fileName?: string;
  fileUrl?: string;
  items: {
    description: string;
    qty: number;
    unit?: string;
    unitPrice: number;
  }[];
};

export async function createQuotation(input: CreateQuotationInput) {
  if (!input.quoteNo.trim()) throw new WorkflowError("กรุณาระบุเลขที่ใบเสนอราคาของผู้ขาย");
  const pr = await prisma.purchaseRequest.findUnique({ where: { id: input.prId } });
  if (!pr) throw new WorkflowError("ไม่พบใบขอซื้อ (PR)");
  if (!["APPROVED", "RFQ_OPEN"].includes(pr.status)) {
    throw new WorkflowError(`PR ${pr.prNo} ยังไม่อนุมัติหรือออกใบสั่งซื้อไปแล้ว`);
  }

  const items = input.items.map((it, idx) => {
    const qty = Math.max(0.01, Number(it.qty) || 1);
    const unitPrice = Math.max(0, Number(it.unitPrice) || 0);
    return {
      lineNo: idx + 1,
      description: it.description.trim() || `รายการที่ ${idx + 1}`,
      qty,
      unit: it.unit?.trim() || "ชิ้น",
      unitPrice,
      amount: round2(qty * unitPrice),
    };
  });

  const subTotal = round2(items.reduce((s, x) => s + x.amount, 0));
  const vatAmount = input.includeVat !== false ? round2(subTotal * 0.07) : 0;
  const totalAmount = round2(subTotal + vatAmount);

  return prisma.$transaction(async (tx) => {
    const q = await tx.quotation.create({
      data: {
        quoteNo: input.quoteNo.trim(),
        prId: input.prId,
        vendorId: input.vendorId,
        deliveryDays: Number(input.deliveryDays) || 7,
        creditDays: Number(input.creditDays) || 30,
        subTotal,
        vatAmount,
        totalAmount,
        note: input.note?.trim() || null,
        fileName: input.fileName?.trim() || null,
        fileUrl: input.fileUrl || null,
        items: { create: items },
      },
    });
    if (pr.status === "APPROVED") {
      await tx.purchaseRequest.update({ where: { id: pr.id }, data: { status: "RFQ_OPEN" } });
    }
    return q;
  });
}

// ───────────────────────── 3. Purchase Order (PO) ─────────────────────────

export async function selectQuotationAndCreatePo(
  quotationId: string,
  actorName: string,
  options?: { whtRate?: number; note?: string },
) {
  const quote = await prisma.quotation.findUnique({
    where: { id: quotationId },
    include: {
      items: { orderBy: { lineNo: "asc" } },
      pr: { include: { items: { orderBy: { lineNo: "asc" } } } },
      vendor: true,
    },
  });
  if (!quote) throw new WorkflowError("ไม่พบใบเสนอราคา");
  if (quote.pr.status === "PO_ISSUED" || quote.pr.status === "COMPLETED") {
    throw new WorkflowError(`PR ${quote.pr.prNo} ออกใบสั่งซื้อไปแล้ว`);
  }

  const whtRate = Number(options?.whtRate) || 0;
  const whtAmount = whtRate > 0 ? round2((quote.subTotal * whtRate) / 100) : 0;
  const deliveryDate = new Date();
  deliveryDate.setDate(deliveryDate.getDate() + (quote.deliveryDays || 7));

  return prisma.$transaction(async (tx) => {
    await tx.quotation.updateMany({
      where: { prId: quote.prId },
      data: { isSelected: false },
    });
    await tx.quotation.update({
      where: { id: quote.id },
      data: { isSelected: true },
    });

    const poNo = await nextDocNo(tx, "PO");
    const po = await tx.purchaseOrder.create({
      data: {
        poNo,
        prId: quote.prId,
        quotationId: quote.id,
        vendorId: quote.vendorId,
        deliveryDate,
        creditDays: quote.creditDays || quote.vendor.creditDays || 30,
        subTotal: quote.subTotal,
        vatAmount: quote.vatAmount,
        whtAmount,
        totalAmount: quote.totalAmount,
        status: "PENDING_APPROVAL",
        note: options?.note?.trim() || quote.note || null,
        createdBy: actorName || "เจ้าหน้าที่จัดซื้อ",
        items: {
          create: quote.items.map((it, idx) => {
            const prItem = quote.pr.items[idx];
            return {
              lineNo: it.lineNo,
              description: it.description,
              qty: it.qty,
              unit: it.unit,
              unitPrice: it.unitPrice,
              amount: it.amount,
              expenseCode: prItem?.expenseCode || "2100-01-01",
              expenseAccountName: prItem?.expenseAccountName || "เจ้าหนี้การค้า",
            };
          }),
        },
      },
    });

    await tx.purchaseRequest.update({
      where: { id: quote.prId },
      data: { status: "PO_ISSUED" },
    });

    return po;
  });
}

export async function approvePurchaseOrder(poId: string, actorName: string) {
  const po = await prisma.purchaseOrder.findUnique({ where: { id: poId } });
  if (!po) throw new WorkflowError("ไม่พบใบสั่งซื้อ (PO)");
  if (po.status !== "PENDING_APPROVAL") throw new WorkflowError(`PO ${po.poNo} ไม่อยู่ในสถานะรออนุมัติ`);
  return prisma.purchaseOrder.update({
    where: { id: poId },
    data: {
      status: "APPROVED",
      approvedBy: actorName || "คุณวีระ ผู้อำนวยการ",
      approvedAt: new Date(),
    },
  });
}

export async function markPoSentToVendor(poId: string) {
  const po = await prisma.purchaseOrder.findUnique({ where: { id: poId } });
  if (!po) throw new WorkflowError("ไม่พบใบสั่งซื้อ (PO)");
  if (po.status !== "APPROVED") throw new WorkflowError(`PO ${po.poNo} ต้องได้รับการอนุมัติก่อนส่งให้ผู้ขาย`);
  return prisma.purchaseOrder.update({
    where: { id: poId },
    data: { status: "SENT" },
  });
}

// ───────────────────────── 4. Goods Receipt (GR) & Send to Accounting AP ─────────────────────────

export type CreateGrInput = {
  poId: string;
  receivedBy: string;
  invoiceNo?: string;
  invoiceDate?: string;
  invoiceFileName?: string;
  invoiceFileUrl?: string;
  note?: string;
  items: {
    poItemId: string;
    receivedQty: number;
  }[];
};

export async function createGoodsReceipt(input: CreateGrInput) {
  const po = await prisma.purchaseOrder.findUnique({
    where: { id: input.poId },
    include: { items: { orderBy: { lineNo: "asc" } } },
  });
  if (!po) throw new WorkflowError("ไม่พบใบสั่งซื้อ (PO)");
  if (!["APPROVED", "SENT", "PARTIAL_RECEIVED"].includes(po.status)) {
    throw new WorkflowError(`PO ${po.poNo} ไม่อยู่ในสถานะที่ตรวจรับสินค้าได้`);
  }

  const lineInputs = input.items
    .map((entry) => {
      const poItem = po.items.find((x) => x.id === entry.poItemId);
      if (!poItem) return null;
      const remaining = Math.max(0, poItem.qty - poItem.receivedQty);
      const qty = Math.min(remaining, Math.max(0, Number(entry.receivedQty) || 0));
      if (qty <= 0) return null;
      return { poItem, qty, amount: round2(qty * poItem.unitPrice) };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  if (lineInputs.length === 0) {
    throw new WorkflowError("กรุณาระบุจำนวนสินค้าที่ตรวจรับอย่างน้อย 1 รายการ");
  }

  const subReceived = round2(lineInputs.reduce((s, x) => s + x.amount, 0));
  const vatRatio = po.subTotal > 0 ? po.vatAmount / po.subTotal : 0;
  const totalReceived = round2(subReceived * (1 + vatRatio));

  return prisma.$transaction(async (tx) => {
    const grNo = await nextDocNo(tx, "GR");
    const gr = await tx.goodsReceipt.create({
      data: {
        grNo,
        poId: po.id,
        receivedBy: input.receivedBy.trim() || "เจ้าหน้าที่ตรวจรับ",
        invoiceNo: input.invoiceNo?.trim() || null,
        invoiceDate: input.invoiceDate ? new Date(input.invoiceDate) : new Date(),
        invoiceFileName: input.invoiceFileName?.trim() || null,
        invoiceFileUrl: input.invoiceFileUrl || null,
        totalReceived,
        note: input.note?.trim() || null,
        status: "RECEIVED",
        items: {
          create: lineInputs.map((x, idx) => ({
            poItemId: x.poItem.id,
            lineNo: idx + 1,
            description: x.poItem.description,
            orderedQty: x.poItem.qty,
            receivedQty: x.qty,
            unit: x.poItem.unit,
            unitPrice: x.poItem.unitPrice,
            amount: x.amount,
          })),
        },
      },
    });

    for (const x of lineInputs) {
      await tx.purchaseOrderItem.update({
        where: { id: x.poItem.id },
        data: { receivedQty: round2(x.poItem.receivedQty + x.qty) },
      });
    }

    const updatedItems = await tx.purchaseOrderItem.findMany({ where: { poId: po.id } });
    const allReceived = updatedItems.every((it) => it.receivedQty >= it.qty);
    await tx.purchaseOrder.update({
      where: { id: po.id },
      data: { status: allReceived ? "RECEIVED" : "PARTIAL_RECEIVED" },
    });

    return gr;
  });
}

/** ส่งใบตรวจรับสินค้า (GR) + ใบแจ้งหนี้ เข้า Accounting Center (/inbox & /ap) อัตโนมัติ */
export async function sendGrToAccountingAp(grId: string, actorName: string) {
  const gr = await prisma.goodsReceipt.findUnique({
    where: { id: grId },
    include: {
      items: { orderBy: { lineNo: "asc" } },
      po: {
        include: {
          vendor: true,
          pr: true,
          items: true,
        },
      },
    },
  });
  if (!gr) throw new WorkflowError("ไม่พบใบตรวจรับสินค้า (GR)");
  if (gr.status === "SENT_TO_AP" && gr.linkedRequestNo) {
    throw new WorkflowError(`GR ${gr.grNo} ถูกส่งตั้งเจ้าหนี้ (${gr.linkedRequestNo}) ไปแล้ว`);
  }

  const procSource = await prisma.sourceSystem.findUnique({ where: { code: "PROCUREMENT" } });
  if (!procSource) throw new WorkflowError("ไม่พบระบบต้นทาง PROCUREMENT ในฐานข้อมูล");

  const subTotal = round2(gr.items.reduce((s, it) => s + it.amount, 0));
  const hasVat = gr.po.vatAmount > 0 && gr.po.subTotal > 0;
  const vatRate = hasVat ? 7 : 0;
  const vatAmount = hasVat ? round2(subTotal * 0.07) : 0;
  const totalAmount = round2(subTotal + vatAmount);
  const whtRatio = gr.po.subTotal > 0 ? gr.po.whtAmount / gr.po.subTotal : 0;
  const whtAmount = whtRatio > 0 ? round2(subTotal * whtRatio) : 0;

  const dueDate = new Date(gr.invoiceDate ?? gr.receivedDate);
  dueDate.setDate(dueDate.getDate() + (gr.po.creditDays || gr.po.vendor.creditDays || 30));

  const refSummary = `${gr.po.poNo} / ${gr.grNo}${gr.invoiceNo ? ` / ${gr.invoiceNo}` : ""}`;

  return prisma.$transaction(async (tx) => {
    const requestNo = await nextDocNo(tx, "REQ");
    const req = await tx.request.create({
      data: {
        requestNo,
        sourceSystemId: procSource.id,
        sourceRequestId: gr.grNo,
        sourceDocNo: `${gr.po.poNo} / ${gr.grNo}`,
        expenseType: "ชำระเจ้าหนี้การค้า",
        project: gr.po.pr?.title || `จัดซื้อตามใบสั่งซื้อ ${gr.po.poNo}`,
        purpose: gr.po.pr?.purpose || `ตรวจรับสินค้าตาม ${refSummary}`,
        costCenter: gr.po.pr?.costCenter || "สำนักงานใหญ่",
        location: "คลังรับสินค้าสำนักงานใหญ่",
        requesterName: gr.po.pr?.requesterName || gr.receivedBy,
        departmentName: gr.po.pr?.departmentName || "ฝ่ายจัดซื้อ",
        docDate: gr.receivedDate,
        submittedAt: new Date(),
        dueDate,
        priority: gr.po.pr?.priority || "NORMAL",
        beneficiaryName: gr.po.vendor.name,
        bankName: gr.po.vendor.bankName || "กรุงเทพ",
        bankAccountNo: gr.po.vendor.bankAccountNo || "-",
        bankAccountName: gr.po.vendor.name,
        totalAmount,
        vatAmount,
        whtAmount,
        isAdvance: false,
        status: "PENDING_REVIEW",
        items: {
          create: gr.items.map((it) => {
            const poItem = gr.po.items.find((p) => p.id === it.poItemId);
            const itemVat = hasVat ? round2(it.amount * 0.07) : 0;
            return {
              lineNo: it.lineNo,
              docNo: gr.grNo,
              dueDate,
              payerDept: gr.po.pr?.departmentName || "ฝ่ายจัดซื้อ",
              payee: gr.po.vendor.name,
              bankAccountNo: gr.po.vendor.bankAccountNo || null,
              description: `${it.description} (${it.receivedQty} ${it.unit})`,
              expenseCode: poItem?.expenseCode || "2100-01-01",
              expenseAccountName: poItem?.expenseAccountName || "เจ้าหนี้การค้า",
              vendorName: gr.po.vendor.name,
              note: refSummary,
              vatRate,
              whtRate: round2(whtRatio * 100),
              preVatAmount: it.amount,
              vatAmount: itemVat,
              amount: round2(it.amount + itemVat),
              attachmentName: gr.invoiceFileName || null,
              attachmentUrl: gr.invoiceFileUrl || null,
            };
          }),
        },
        attachments: {
          create: [
            ...(gr.invoiceFileName
              ? [{ fileName: gr.invoiceFileName, fileType: "INVOICE", url: gr.invoiceFileUrl || null }]
              : [{ fileName: `${gr.invoiceNo || gr.grNo}.pdf`, fileType: "INVOICE" }]),
          ],
        },
        approvals: {
          create: [
            {
              stage: "SOURCE",
              action: "SUBMITTED",
              actorName: actorName || gr.receivedBy,
              actorRole: "ฝ่ายจัดซื้อ (Procurement)",
              comment: `ตรวจรับครบ (3-Way Match: ${refSummary}) ส่งตั้งเจ้าหนี้ AP เข้าบัญชีกลาง`,
              toStatus: "PENDING_REVIEW",
            },
          ],
        },
      },
    });

    await tx.goodsReceipt.update({
      where: { id: gr.id },
      data: {
        status: "SENT_TO_AP",
        linkedRequestId: req.id,
        linkedRequestNo: req.requestNo,
      },
    });

    if (gr.po.prId && gr.po.status === "RECEIVED") {
      await tx.purchaseRequest.update({
        where: { id: gr.po.prId },
        data: { status: "COMPLETED" },
      });
    }

    return req;
  });
}
