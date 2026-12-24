/**
 * Seed ข้อมูลตัวอย่าง — รันด้วย `npm run db:seed`
 * (Node 24 รัน .ts ได้โดยตรงด้วย type stripping)
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const SOURCES = [
  { code: "PETTY_CASH", name: "เงินสดย่อย" },
  { code: "BUDGET_SITE", name: "Budget Site" },
  { code: "BUDGET_TRIP", name: "Budget Trip" },
  { code: "GENERAL_EXPENSE", name: "ค่าใช้จ่ายทั่วไป" },
  { code: "TELEPHONE", name: "ค่าโทรศัพท์" },
  { code: "EASY_PASS", name: "Easy Pass" },
  { code: "UTILITIES", name: "ค่าน้ำ / ค่าไฟ" },
  { code: "PROCUREMENT", name: "จัดซื้อ (AP)" },
];

const EXPENSE_TYPE: Record<string, string> = {
  PETTY_CASH: "ค่าใช้จ่ายเงินสดย่อย",
  BUDGET_SITE: "เงินทดรองหน้างาน (Budget Site)",
  BUDGET_TRIP: "ค่าเดินทางและที่พัก",
  GENERAL_EXPENSE: "ค่าใช้จ่ายทั่วไป",
  TELEPHONE: "ค่าโทรศัพท์",
  EASY_PASS: "ค่าทางด่วน Easy Pass",
  UTILITIES: "ค่าน้ำ / ค่าไฟ",
  PROCUREMENT: "ชำระเจ้าหนี้การค้า",
};

const PEOPLE = [
  { name: "กันต์ กันตพล", dept: "SYSTEM" },
  { name: "สมพร ใจดี", dept: "ฝ่ายขาย" },
  { name: "วิชัย ศรีสุข", dept: "ฝ่ายวิศวกรรม" },
  { name: "อรทัย มั่นคง", dept: "ฝ่ายบุคคล" },
  { name: "ธนพล แก้วมณี", dept: "ฝ่ายปฏิบัติการ" },
];

const PAYEES = [
  { name: "นาย กฤษดา ท่านองค์ (ตั้ม)", bank: "กสิกรไทย", acc: "123-4-56789-0" },
  { name: "บริษัท ทรู คอร์ปอเรชั่น จำกัด", bank: "ไทยพาณิชย์", acc: "234-5-67890-1" },
  { name: "การทางพิเศษแห่งประเทศไทย", bank: "กรุงไทย", acc: "345-6-78901-2" },
  { name: "บริษัท สยามวัสดุ จำกัด", bank: "กรุงเทพ", acc: "456-7-89012-3" },
  { name: "การไฟฟ้าส่วนภูมิภาค", bank: "กรุงไทย", acc: "567-8-90123-4" },
];

const LINE_TEMPLATES: Record<string, { desc: string; code: string; acc: string; note: string }[]> = {
  PETTY_CASH: [
    { desc: "ค่าน้ำมัน - ค่าแก๊ส", code: "6200-01-09", acc: "ค่าใช้จ่ายเบ็ดเตล็ดอื่น", note: "ค่าน้ำมัน กะเบิก 80.199 โรงพยาบาล" },
    { desc: "ค่าเครื่องเขียน", code: "6200-01-03", acc: "วัสดุสำนักงาน", note: "ซื้ออุปกรณ์สำนักงาน" },
  ],
  BUDGET_SITE: [
    { desc: "ค่าแรงงานหน้างาน", code: "5100-02-01", acc: "ค่าแรงทางตรง", note: "ค่าแรงช่าง 5 คน" },
    { desc: "ค่าวัสดุสิ้นเปลือง", code: "5100-03-02", acc: "วัสดุสิ้นเปลือง", note: "สายไฟ / อุปกรณ์ติดตั้ง" },
    { desc: "ค่าขนส่ง / เดินทางหน้างาน", code: "6200-04-01", acc: "ค่าเดินทางและที่พัก", note: "เดินทางไป-กลับหน้างาน" },
  ],
  BUDGET_TRIP: [
    { desc: "ค่าที่พัก", code: "6200-04-01", acc: "ค่าเดินทางและที่พัก", note: "2 คืน" },
    { desc: "ค่าเบี้ยเลี้ยง", code: "6200-04-02", acc: "ค่าเบี้ยเลี้ยง", note: "3 วัน" },
  ],
  GENERAL_EXPENSE: [{ desc: "ค่ารับรองลูกค้า", code: "6200-05-01", acc: "ค่ารับรอง", note: "ประชุมลูกค้า" }],
  TELEPHONE: [{ desc: "ค่าโทรศัพท์มือถือรายเดือน", code: "6200-06-01", acc: "ค่าโทรศัพท์", note: "รอบบิลเดือนนี้" }],
  EASY_PASS: [{ desc: "เติมเงิน Easy Pass", code: "6200-04-05", acc: "ค่าทางด่วน", note: "รถบริษัท กข-1234" }],
  UTILITIES: [{ desc: "ค่าไฟฟ้าสาขา", code: "6200-07-01", acc: "ค่าสาธารณูปโภค", note: "สาขาระยอง" }],
  PROCUREMENT: [{ desc: "ซื้อวัสดุก่อสร้าง ตาม PO-6909-022", code: "2100-01-01", acc: "เจ้าหนี้การค้า", note: "GR-6909-031 / INV-88721" }],
};

const STATUSES = [
  "PENDING_REVIEW", "ADMIN_REVIEW", "PENDING_REVIEW", "PENDING_REVIEW", "PENDING_REVIEW", "PENDING_REVIEW", "PENDING_REVIEW",
  "PENDING_APPROVAL", "PENDING_APPROVAL", "PENDING_APPROVAL", "PENDING_APPROVAL",
  "RETURNED", "REJECTED",
  "PENDING_PAYMENT", "PENDING_PAYMENT", "PENDING_PAYMENT", "PENDING_PAYMENT", "PENDING_PAYMENT",
  "PENDING_PAYMENT", "PENDING_PAYMENT", "PENDING_PAYMENT", "PENDING_PAYMENT", "PENDING_PAYMENT",
  "PAYING_PREP", "PAYING_PREP", "PENDING_CLEARING",
  "PAYING_SENT", "PAYING_SENT",
  "PAID", "PAID", "PAID", "PAID",
  "COMPLETED", "PENDING_CLEARING", "COMPLETED", "COMPLETED",
  "FAILED", "FAILED", "ADMIN_REVIEW",
];

function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

function periodKey(d: Date) {
  return `${String((d.getFullYear() + 543) % 100).padStart(2, "0")}${String(d.getMonth() + 1).padStart(2, "0")}`;
}

async function main() {
  await prisma.csWorkshopClaim.deleteMany();
  await prisma.csCountpageLog.deleteMany();
  await prisma.csTicket.deleteMany();
  await prisma.csTechnician.deleteMany();
  await prisma.csMachineContract.deleteMany();
  await prisma.csCustomer.deleteMany();

  await prisma.invStockCount.deleteMany();
  await prisma.invReturnRma.deleteMany();
  await prisma.invOutboundItem.deleteMany();
  await prisma.invOutboundDoc.deleteMany();
  await prisma.invStockCard.deleteMany();
  await prisma.invTransferOrder.deleteMany();
  await prisma.invPutAwayTask.deleteMany();
  await prisma.invSerialEvent.deleteMany();
  await prisma.invSerialUnit.deleteMany();
  await prisma.invStockBalance.deleteMany();
  await prisma.invCompatibility.deleteMany();
  await prisma.invProduct.deleteMany();
  await prisma.invWarehouse.deleteMany();

  await prisma.hrHoliday.deleteMany();
  await prisma.hrOtAllowance.deleteMany();
  await prisma.hrLeaveRequest.deleteMany();
  await prisma.hrAttendance.deleteMany();
  await prisma.hrEmployee.deleteMany();

  await prisma.officeAuditLog.deleteMany();
  await prisma.officeNotification.deleteMany();
  await prisma.officeRepairTicket.deleteMany();
  await prisma.officeRequisitionItem.deleteMany();
  await prisma.officeRequisition.deleteMany();
  await prisma.officeStockMovement.deleteMany();
  await prisma.officeAsset.deleteMany();
  await prisma.officeItem.deleteMany();
  await prisma.officeUser.deleteMany();

  await prisma.goodsReceiptItem.deleteMany();
  await prisma.goodsReceipt.deleteMany();
  await prisma.purchaseOrderItem.deleteMany();
  await prisma.purchaseOrder.deleteMany();
  await prisma.quotationItem.deleteMany();
  await prisma.quotation.deleteMany();
  await prisma.purchaseRequestItem.deleteMany();
  await prisma.purchaseRequest.deleteMany();
  await prisma.vendor.deleteMany();

  await prisma.approvalLog.deleteMany();
  await prisma.attachment.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.paymentBatch.deleteMany();
  await prisma.requestItem.deleteMany();
  await prisma.request.deleteMany();
  await prisma.sourceSystem.deleteMany();
  await prisma.counter.deleteMany();
  await prisma.expenseCategory.deleteMany();
  await prisma.companyBankAccount.deleteMany();

  const sources: Record<string, string> = {};
  for (const s of SOURCES) {
    const row = await prisma.sourceSystem.create({
      data: { code: s.code, name: s.name, apiKey: `dev-${s.code.toLowerCase().replace(/_/g, "-")}-key` },
    });
    sources[s.code] = row.id;
  }

  const categories = [
    ["6200-01-03", "วัสดุสำนักงาน"], ["6200-01-09", "ค่าใช้จ่ายเบ็ดเตล็ดอื่น"], ["6200-04-01", "ค่าเดินทางและที่พัก"],
    ["6200-04-02", "ค่าเบี้ยเลี้ยง"], ["6200-04-05", "ค่าทางด่วน"], ["6200-05-01", "ค่ารับรอง"],
    ["6200-06-01", "ค่าโทรศัพท์"], ["6200-07-01", "ค่าสาธารณูปโภค"], ["5100-02-01", "ค่าแรงทางตรง"],
    ["5100-03-02", "วัสดุสิ้นเปลือง"], ["2100-01-01", "เจ้าหนี้การค้า"],
  ];
  for (const [code, name] of categories) {
    await prisma.expenseCategory.create({ data: { code, name, accountCode: code } });
  }
  await prisma.companyBankAccount.createMany({
    data: [
      { bankName: "กสิกรไทย", accountNo: "111-2-33333-4", accountName: "บริษัท ตัวอย่าง จำกัด (บัญชีจ่าย)" },
      { bankName: "กรุงเทพ", accountNo: "222-3-44444-5", accountName: "บริษัท ตัวอย่าง จำกัด (บัญชีเงินเดือน)" },
    ],
  });

  const now = new Date();
  const period = periodKey(now);
  let reqSeq = 0;
  let paySeq = 0;
  let batchSeq = 0;
  const docSeqByPrefix: Record<string, number> = {};
  const PREFIX: Record<string, string> = {
    PETTY_CASH: "PC",
    BUDGET_SITE: "BG",
    BUDGET_TRIP: "BT",
    GENERAL_EXPENSE: "GN",
    TELEPHONE: "TL",
    EASY_PASS: "EP",
    UTILITIES: "UT",
    PROCUREMENT: "AP",
  };
  const srcCodes = SOURCES.map((s) => s.code);

  const EMPLOYEE_BANKS: Record<string, { bank: string; acc: string }> = {
    "กันต์ กันตพล": { bank: "กสิกรไทย", acc: "123-4-56781-0" },
    "สมพร ใจดี": { bank: "ไทยพาณิชย์", acc: "234-5-67892-1" },
    "วิชัย ศรีสุข": { bank: "กสิกรไทย", acc: "123-4-56783-2" },
    "อรทัย มั่นคง": { bank: "กรุงเทพ", acc: "456-7-89014-3" },
    "ธนพล แก้วมณี": { bank: "กรุงไทย", acc: "567-8-90125-4" },
  };

  function payeeForSource(src: string, person: { name: string }, i: number) {
    if (src === "UTILITIES") return { name: "การไฟฟ้าส่วนภูมิภาค", bank: "กรุงไทย", acc: "567-8-90123-4" };
    if (src === "TELEPHONE") return { name: "บริษัท ทรู คอร์ปอเรชั่น จำกัด", bank: "ไทยพาณิชย์", acc: "234-5-67890-1" };
    if (src === "EASY_PASS") return { name: "การทางพิเศษแห่งประเทศไทย", bank: "กรุงไทย", acc: "345-6-78901-2" };
    if (src === "PROCUREMENT") return { name: "บริษัท สยามวัสดุ จำกัด", bank: "กรุงเทพ", acc: "456-7-89012-3" };
    if (src === "BUDGET_TRIP" && i % 2 === 1) {
      return { name: "โรงแรมเดอะ พาลาสโซ่ กรุงเทพ", bank: "ไทยพาณิชย์", acc: "234-5-67811-9" };
    }
    const eb = EMPLOYEE_BANKS[person.name] ?? { bank: "กสิกรไทย", acc: "123-4-56789-0" };
    return { name: person.name, bank: eb.bank, acc: eb.acc };
  }

  let currentBatch: string | null = null;

  for (let i = 0; i < STATUSES.length; i++) {
    const flow = STATUSES[i];
    const src = i === 0 ? "PETTY_CASH" : srcCodes[i % srcCodes.length];
    const person = PEOPLE[i % PEOPLE.length];
    const payee = payeeForSource(src, person, i);
    const docDate = addDays(now, -((i % 12) + 3));
    const dueDate = addDays(now, (i % 9) - 3);
    const templates = LINE_TEMPLATES[src];
    const prefix = PREFIX[src] ?? "DOC";
    const hasBillsAttached = src !== "BUDGET_SITE" || flow === "COMPLETED";
    const hasVat = src === "PROCUREMENT" || src === "TELEPHONE" || src === "UTILITIES";
    const items = templates.map((t, idx) => {
      docSeqByPrefix[prefix] = (docSeqByPrefix[prefix] ?? 0) + 1;
      const docNo = `${prefix}${period}${String(docSeqByPrefix[prefix]).padStart(2, "0")}`;
      const amount = Math.round((400 + ((i * 1373 + idx * 911) % 24000)) / 10) * 10;
      const vatAmount = hasVat ? Math.round((amount * 7) / 107 * 100) / 100 : 0;
      const preVatAmount = Math.round((amount - vatAmount) * 100) / 100;
      return {
        lineNo: idx + 1,
        docNo,
        dueDate,
        payerDept: person.dept,
        payee: payee.name,
        bankAccountNo: payee.acc,
        description: t.desc,
        expenseCode: t.code,
        expenseAccountName: t.acc,
        note: t.note,
        vatRate: hasVat ? 7 : 0,
        preVatAmount,
        amount,
        vatAmount,
        whtAmount: 0,
        attachmentName: hasBillsAttached ? `บิล-${docNo}.pdf` : null,
      };
    });
    if (i === 0) {
      items[0].amount = 400;
      items[0].preVatAmount = 400;
      items[1].amount = 400;
      items[1].preVatAmount = 400;
      items[1].description = "ค่าน้ำมัน - ค่าแก๊ส";
      items[1].expenseCode = "6200-01-09";
      items[1].expenseAccountName = "ค่าใช้จ่ายเบ็ดเตล็ดอื่น";
    }
    if (i === 1 || i === 25) {
      items[0].amount = 2000;
      items[0].preVatAmount = 2000;
      items[1].amount = 2000;
      items[1].preVatAmount = 2000;
      if (items[2]) {
        items[2].amount = 1000;
        items[2].preVatAmount = 1000;
      }
    }
    const total = items.reduce((s, x) => s + x.amount, 0);
    const totalVat = Math.round(items.reduce((s, x) => s + x.vatAmount, 0) * 100) / 100;
    const wht = src === "PROCUREMENT" ? Math.round(total * 0.03 * 100) / 100 : 0;
    const sourceDocRange =
      items.length > 1 ? `${items[0].docNo}-${items[items.length - 1].docNo}` : items[0].docNo;

    const requestStatus =
      flow === "PAYING_PREP" || flow === "PAYING_SENT"
        ? "PAYING"
        : flow === "FAILED"
          ? "PENDING_PAYMENT"
          : flow === "PAID"
            ? "COMPLETED"
            : flow;

    reqSeq++;
    const req = await prisma.request.create({
      data: {
        requestNo: `REQ-${period}-${String(reqSeq).padStart(3, "0")}`,
        sourceSystemId: sources[src],
        sourceRequestId: `${src}-${1000 + i}`,
        sourceDocNo: sourceDocRange,
        expenseType: EXPENSE_TYPE[src],
        project: i % 2 === 0 ? "ดำเนินการศึกษาดูงาน ณ รพ.แกลง จ.ระยอง" : "ปรับปรุงระบบไฟฟ้าอาคาร B",
        purpose: "ต้องเข้าประชุมกับฝ่ายบริหารเพื่อพูดคุยความต้องการของระบบ ตั้งแต่วันที่ 11 มกราคม 69 - 15 มกราคม 69",
        costCenter: i % 2 === 0 ? "รพ.แกลง" : "สำนักงานใหญ่",
        location: "ขนย้ายเซิฟเวอร์",
        requesterName: person.name,
        departmentName: person.dept,
        docDate,
        submittedAt: addDays(docDate, 1),
        dueDate,
        priority: i % 5 === 0 ? "URGENT" : "NORMAL",
        beneficiaryName: payee.name,
        bankName: payee.bank,
        bankAccountNo: payee.acc,
        bankAccountName: payee.name,
        totalAmount: total,
        vatAmount: totalVat,
        whtAmount: wht,
        isAdvance: src === "BUDGET_SITE",
        actualSpent: src === "BUDGET_SITE" && requestStatus === "COMPLETED" ? Math.round(total * 0.85 * 100) / 100 : null,
        refundAmount: src === "BUDGET_SITE" && requestStatus === "COMPLETED" ? Math.round(total * 0.15 * 100) / 100 : null,
        refundMethod: src === "BUDGET_SITE" && requestStatus === "COMPLETED" ? "BANK_TRANSFER" : null,
        status: requestStatus,
        statusReason:
          flow === "RETURNED" ? "ใบเสร็จไม่ครบตามรายการ กรุณาแนบใบเสร็จค่าน้ำมันเพิ่มเติม"
          : flow === "REJECTED" ? "ค่าใช้จ่ายไม่อยู่ในระเบียบการเบิก"
          : flow === "FAILED" ? "จ่ายไม่สำเร็จ: เลขบัญชีผู้รับไม่ถูกต้อง"
          : null,
        items: { create: items },
        attachments: {
          create: [
            ...(hasBillsAttached ? [{ fileName: `ใบเสร็จ-${reqSeq}.pdf`, fileType: "RECEIPT" }] : []),
            ...(src === "PROCUREMENT" ? [{ fileName: `INV-${88700 + i}.pdf`, fileType: "INVOICE" }] : []),
          ],
        },
      },
    });

    // ประวัติการอนุมัติจากต้นทาง
    const logs: { stage: string; action: string; actorName: string; actorRole: string; comment?: string; toStatus?: string; createdAt: Date }[] = [
      { stage: "SOURCE", action: "SUBMITTED", actorName: person.name, actorRole: `แผนก ${person.dept}`, createdAt: docDate },
    ];
    if (flow !== "ADMIN_REVIEW") {
      logs.push(
        { stage: "DEPARTMENT", action: "APPROVED", actorName: "คุณสมพร ใจดี", actorRole: "ผู้จัดการแผนก", createdAt: addDays(docDate, 0.3) },
        { stage: "MANAGEMENT", action: "APPROVED", actorName: "คุณวีระ ผู้บริหาร", actorRole: "ผู้อำนวยการ", createdAt: addDays(docDate, 0.6) },
        { stage: "SOURCE", action: "RECEIVED", actorName: "ระบบ", actorRole: SOURCES.find((s) => s.code === src)!.name, toStatus: "PENDING_REVIEW", createdAt: addDays(docDate, 1) },
      );
    }
    const reviewer = { actorName: "Somchai W.", actorRole: "เจ้าหน้าที่บัญชี" };
    const after = (n: number) => addDays(docDate, 1 + n);
    if (flow === "RETURNED") logs.push({ stage: "ACCOUNTING_REVIEW", action: "RETURNED", ...reviewer, comment: "ใบเสร็จไม่ครบตามรายการ กรุณาแนบใบเสร็จค่าน้ำมันเพิ่มเติม", toStatus: "RETURNED", createdAt: after(0.5) });
    if (flow === "REJECTED") logs.push({ stage: "ACCOUNTING_REVIEW", action: "REJECTED", ...reviewer, comment: "ค่าใช้จ่ายไม่อยู่ในระเบียบการเบิก", toStatus: "REJECTED", createdAt: after(0.5) });
    const passed = !["ADMIN_REVIEW", "PENDING_REVIEW", "RETURNED", "REJECTED"].includes(flow);
    if (passed) logs.push({ stage: "ACCOUNTING_REVIEW", action: "REVIEW_PASSED", ...reviewer, toStatus: "PENDING_APPROVAL", createdAt: after(0.5) });
    const approved = passed && flow !== "PENDING_APPROVAL";
    if (approved) logs.push({ stage: "FINAL_APPROVAL", action: "FINAL_APPROVED", actorName: "คุณมาลี หัวหน้าบัญชี", actorRole: "ผู้จัดการฝ่ายบัญชี", toStatus: "PENDING_PAYMENT", createdAt: after(1) });

    for (const l of logs) await prisma.approvalLog.create({ data: { requestId: req.id, ...l } });

    if (approved) {
      const paymentStatus =
        flow === "PENDING_PAYMENT" ? "PENDING"
        : flow === "PAYING_PREP" ? "PREPARING"
        : flow === "PAYING_SENT" ? "AWAITING_CONFIRM"
        : flow === "FAILED" ? "FAILED"
        : "PAID";
      let batchId: string | null = null;
      if (paymentStatus !== "PENDING") {
        if (!currentBatch || paymentStatus === "PAID") {
          batchSeq++;
          const b = await prisma.paymentBatch.create({
            data: {
              batchNo: `BATCH-${period}-${String(batchSeq).padStart(2, "0")}`,
              createdBy: "Somchai W.",
              status: paymentStatus === "PAID" ? "COMPLETED" : paymentStatus === "PREPARING" ? "PREPARING" : "AWAITING_CONFIRM",
            },
          });
          if (paymentStatus !== "PAID") currentBatch = b.id;
          batchId = b.id;
        } else batchId = currentBatch;
      }
      paySeq++;
      const paidAt = paymentStatus === "PAID" ? after(2) : null;
      const seededMethod =
        paymentStatus === "PENDING" ? "BANK_TRANSFER"
        : i % 5 === 0 ? "CASH"
        : i % 4 === 0 ? "CHEQUE"
        : "BANK_TRANSFER";
      const seededChannel =
        paymentStatus === "PENDING" ? null
        : seededMethod === "CASH" ? "วงเงินสดย่อยสำนักงานใหญ่"
        : seededMethod === "CHEQUE" ? "เช็ค กรุงเทพ · 222-3-44444-5"
        : i % 2 === 0 ? "กสิกรไทย · 111-2-33333-4" : "กรุงเทพ · 222-3-44444-5";
      const bankRefVal = paidAt ? `KB${String(880000 + i * 37)}` : null;
      const slipFile = bankRefVal ? `Slip-${bankRefVal}.pdf` : null;
      await prisma.payment.create({
        data: {
          paymentNo: `PAY-${period}-${String(paySeq).padStart(4, "0")}`,
          requestId: req.id,
          batchId,
          amount: total - wht,
          method: seededMethod,
          paymentChannel: seededChannel,
          status: paymentStatus,
          scheduledDate: dueDate,
          paidAt,
          bankRef: bankRefVal,
          proofFileName: slipFile,
          failReason: paymentStatus === "FAILED" ? "เลขบัญชีผู้รับไม่ถูกต้อง" : null,
          processedBy: paymentStatus === "PENDING" ? null : "Somchai W.",
        },
      });
      if (paidAt && slipFile) {
        await prisma.attachment.create({
          data: {
            requestId: req.id,
            fileName: slipFile,
            fileType: "PAYMENT_PROOF",
          },
        });
        await prisma.approvalLog.create({
          data: {
            requestId: req.id,
            stage: "PAYMENT",
            action: "PAID",
            ...reviewer,
            comment: `Ref ${bankRefVal}${flow === "PENDING_CLEARING" ? " · รอเคลียร์ใบเสร็จ" : " · บันทึกบัญชีปิดรายการอัตโนมัติ"}`,
            toStatus: flow === "PENDING_CLEARING" ? "PENDING_CLEARING" : "COMPLETED",
            createdAt: paidAt,
          },
        });
      }
    }
  }

  // ───────────────────────── Procurement Seed Data ─────────────────────────
  const vendorsData = [
    {
      code: "VND-001",
      name: "บริษัท สยามวัสดุ จำกัด",
      taxId: "0105558012345",
      contactName: "คุณเอกชัย ฝ่ายขาย",
      phone: "02-555-0101",
      email: "sales@siamwatsadu.co.th",
      address: "123 ถ.บางนา-ตราด แขวงบางนา เขตบางนา กรุงเทพฯ 10260",
      creditDays: 30,
      bankName: "กรุงเทพ",
      bankAccountNo: "456-7-89012-3",
    },
    {
      code: "VND-002",
      name: "บริษัท ไอที โซลูชั่น โปร จำกัด",
      taxId: "0105561098765",
      contactName: "คุณนภา ฝ่ายขายองค์กร",
      phone: "02-555-0202",
      email: "b2b@itsolutionpro.co.th",
      address: "88 อาคารซอฟต์แวร์ปาร์ค ถ.แจ้งวัฒนะ นนทบุรี 11120",
      creditDays: 30,
      bankName: "กสิกรไทย",
      bankAccountNo: "711-2-34567-8",
    },
    {
      code: "VND-003",
      name: "บริษัท เมดิคอล ซัพพลาย ไทย จำกัด",
      taxId: "0105559054321",
      contactName: "คุณธิดา ผู้จัดการฝ่ายขาย",
      phone: "02-555-0303",
      email: "order@medsupply.co.th",
      address: "45 ถ.พระราม 9 แขวงห้วยขวาง กรุงเทพฯ 10310",
      creditDays: 45,
      bankName: "ไทยพาณิชย์",
      bankAccountNo: "234-5-67812-0",
    },
    {
      code: "VND-004",
      name: "บริษัท ไทย ออฟฟิศ เฟอร์นิเจอร์ จำกัด",
      taxId: "0105562077788",
      contactName: "คุณสมชาย ฝ่ายประสานงาน",
      phone: "02-555-0404",
      email: "contact@thaioffice.co.th",
      address: "99 ถ.รัชดาภิเษก แขวงดินแดง กรุงเทพฯ 10400",
      creditDays: 30,
      bankName: "กรุงไทย",
      bankAccountNo: "345-6-78921-5",
    },
  ];

  const vendors: Record<string, string> = {};
  for (const v of vendorsData) {
    const created = await prisma.vendor.create({ data: v });
    vendors[v.code] = created.id;
  }

  // PR-001: รออนุมัติขอซื้อ (PENDING_APPROVAL)
  await prisma.purchaseRequest.create({
    data: {
      prNo: `PR-${period}-001`,
      title: "จัดซื้อเก้าอี้สำนักงานและโต๊ะประชุมชั้น 3",
      purpose: "ทดแทนเฟอร์นิเจอร์ชำรุดสำหรับห้องประชุมฝ่ายบัญชีและจัดซื้อ",
      departmentName: "ฝ่ายบุคคล",
      requesterName: "อรทัย มั่นคง",
      costCenter: "สำนักงานใหญ่",
      neededDate: addDays(now, 10),
      priority: "NORMAL",
      estimatedTotal: 38500,
      status: "PENDING_APPROVAL",
      items: {
        create: [
          { lineNo: 1, description: "เก้าอี้สำนักงาน Ergonomic", spec: "สีดำ พนักพิงตาข่าย", qty: 5, unit: "ตัว", estUnitPrice: 4500, estAmount: 22500, expenseCode: "6200-01-03", expenseAccountName: "วัสดุสำนักงาน" },
          { lineNo: 2, description: "โต๊ะประชุมขนาด 8 ที่นั่ง", spec: "ไม้เมลามีน 240x120 ซม.", qty: 1, unit: "ชุด", estUnitPrice: 16000, estAmount: 16000, expenseCode: "6200-01-03", expenseAccountName: "วัสดุสำนักงาน" },
        ],
      },
    },
  });

  // PR-002: กำลังเทียบใบเสนอราคา 3 เจ้า (RFQ_OPEN) — ให้ผู้ใช้กดเปรียบเทียบและเลือกออก PO ได้ทันที!
  const pr2 = await prisma.purchaseRequest.create({
    data: {
      prNo: `PR-${period}-002`,
      title: "จัดซื้อเครื่องสำรองไฟ UPS และสวิตช์เครือข่าย (ห้องเซิร์ฟเวอร์)",
      purpose: "รองรับการย้ายและอัปเกรดตู้ Rack ห้องเซิร์ฟเวอร์อาคาร B",
      departmentName: "SYSTEM",
      requesterName: "กันต์ กันตพล",
      costCenter: "รพ.แกลง",
      neededDate: addDays(now, 7),
      priority: "URGENT",
      estimatedTotal: 64000,
      status: "RFQ_OPEN",
      approvedBy: "คุณสมพร ใจดี (ผู้จัดการแผนก)",
      approvedAt: addDays(now, -2),
      items: {
        create: [
          { lineNo: 1, description: "UPS Online 3000VA Rackmount", spec: "Pure Sine Wave + การ์ด SNMP", qty: 2, unit: "เครื่อง", estUnitPrice: 22000, estAmount: 44000, expenseCode: "5100-03-02", expenseAccountName: "วัสดุสิ้นเปลือง" },
          { lineNo: 2, description: "Managed Switch 24-Port PoE+", spec: "Gigabit + 4 SFP+", qty: 1, unit: "เครื่อง", estUnitPrice: 20000, estAmount: 20000, expenseCode: "5100-03-02", expenseAccountName: "วัสดุสิ้นเปลือง" },
        ],
      },
    },
  });

  await prisma.quotation.create({
    data: {
      quoteNo: "QT-IT-6912-01",
      prId: pr2.id,
      vendorId: vendors["VND-002"],
      deliveryDays: 5,
      creditDays: 30,
      subTotal: 59500,
      vatAmount: 4165,
      totalAmount: 63665,
      note: "รับประกัน Onsite 3 ปี พร้อมติดตั้งฟรี",
      fileName: "QT-IT-6912-01.pdf",
      items: {
        create: [
          { lineNo: 1, description: "UPS Online 3000VA Rackmount", qty: 2, unit: "เครื่อง", unitPrice: 20500, amount: 41000 },
          { lineNo: 2, description: "Managed Switch 24-Port PoE+", qty: 1, unit: "เครื่อง", unitPrice: 18500, amount: 18500 },
        ],
      },
    },
  });

  await prisma.quotation.create({
    data: {
      quoteNo: "QT-SM-6912-08",
      prId: pr2.id,
      vendorId: vendors["VND-001"],
      deliveryDays: 7,
      creditDays: 30,
      subTotal: 63000,
      vatAmount: 4410,
      totalAmount: 67410,
      note: "ส่งสินค้าภายใน 7 วันทำการ ไม่รวมค่าติดตั้ง",
      fileName: "QT-SM-6912-08.pdf",
      items: {
        create: [
          { lineNo: 1, description: "UPS Online 3000VA Rackmount", qty: 2, unit: "เครื่อง", unitPrice: 21500, amount: 43000 },
          { lineNo: 2, description: "Managed Switch 24-Port PoE+", qty: 1, unit: "เครื่อง", unitPrice: 20000, amount: 20000 },
        ],
      },
    },
  });

  await prisma.quotation.create({
    data: {
      quoteNo: "QT-MS-6912-14",
      prId: pr2.id,
      vendorId: vendors["VND-003"],
      deliveryDays: 10,
      creditDays: 45,
      subTotal: 61800,
      vatAmount: 4326,
      totalAmount: 66126,
      note: "เครดิต 45 วัน รับประกันศูนย์ 2 ปี",
      fileName: "QT-MS-6912-14.pdf",
      items: {
        create: [
          { lineNo: 1, description: "UPS Online 3000VA Rackmount", qty: 2, unit: "เครื่อง", unitPrice: 21200, amount: 42400 },
          { lineNo: 2, description: "Managed Switch 24-Port PoE+", qty: 1, unit: "เครื่อง", unitPrice: 19400, amount: 19400 },
        ],
      },
    },
  });

  // PR-003 -> PO-001 (SENT รอตรวจรับของที่หน้า GR)
  const pr3 = await prisma.purchaseRequest.create({
    data: {
      prNo: `PR-${period}-003`,
      title: "จัดซื้อสายไฟและตู้ MDB สำหรับปรับปรุงระบบไฟฟ้าอาคาร B",
      purpose: "งานปรับปรุงระบบไฟฟ้าประจำปี",
      departmentName: "ฝ่ายวิศวกรรม",
      requesterName: "วิชัย ศรีสุข",
      costCenter: "สำนักงานใหญ่",
      neededDate: addDays(now, 3),
      priority: "URGENT",
      estimatedTotal: 45000,
      status: "PO_ISSUED",
      approvedBy: "คุณสมพร ใจดี (ผู้จัดการแผนก)",
      approvedAt: addDays(now, -5),
      items: {
        create: [
          { lineNo: 1, description: "สายไฟ THW 1x16 sq.mm. (ม้วน 100 ม.)", qty: 6, unit: "ม้วน", estUnitPrice: 4500, estAmount: 27000, expenseCode: "5100-03-02", expenseAccountName: "วัสดุสิ้นเปลือง" },
          { lineNo: 2, description: "ตู้ควบคุมไฟ MDB พร้อมเบรกเกอร์หลัก", qty: 1, unit: "ตู้", estUnitPrice: 18000, estAmount: 18000, expenseCode: "5100-03-02", expenseAccountName: "วัสดุสิ้นเปลือง" },
        ],
      },
    },
  });

  const q3 = await prisma.quotation.create({
    data: {
      quoteNo: "QT-SW-6912-99",
      prId: pr3.id,
      vendorId: vendors["VND-001"],
      deliveryDays: 5,
      creditDays: 30,
      subTotal: 43200,
      vatAmount: 3024,
      totalAmount: 46224,
      isSelected: true,
      fileName: "QT-SW-6912-99.pdf",
      items: {
        create: [
          { lineNo: 1, description: "สายไฟ THW 1x16 sq.mm. (ม้วน 100 ม.)", qty: 6, unit: "ม้วน", unitPrice: 4300, amount: 25800 },
          { lineNo: 2, description: "ตู้ควบคุมไฟ MDB พร้อมเบรกเกอร์หลัก", qty: 1, unit: "ตู้", unitPrice: 17400, amount: 17400 },
        ],
      },
    },
  });

  await prisma.purchaseOrder.create({
    data: {
      poNo: `PO-${period}-001`,
      prId: pr3.id,
      quotationId: q3.id,
      vendorId: vendors["VND-001"],
      orderDate: addDays(now, -4),
      deliveryDate: addDays(now, 1),
      creditDays: 30,
      subTotal: 43200,
      vatAmount: 3024,
      whtAmount: 0,
      totalAmount: 46224,
      status: "SENT",
      approvedBy: "คุณวีระ ผู้อำนวยการ",
      approvedAt: addDays(now, -3),
      createdBy: "Somchai W.",
      note: "ส่งมอบที่คลังอาคาร B ติดต่อคุณวิชัย",
      items: {
        create: [
          { lineNo: 1, description: "สายไฟ THW 1x16 sq.mm. (ม้วน 100 ม.)", qty: 6, receivedQty: 0, unit: "ม้วน", unitPrice: 4300, amount: 25800, expenseCode: "5100-03-02", expenseAccountName: "วัสดุสิ้นเปลือง" },
          { lineNo: 2, description: "ตู้ควบคุมไฟ MDB พร้อมเบรกเกอร์หลัก", qty: 1, receivedQty: 0, unit: "ตู้", unitPrice: 17400, amount: 17400, expenseCode: "5100-03-02", expenseAccountName: "วัสดุสิ้นเปลือง" },
        ],
      },
    },
  });

  // PR-004 -> PO-002 (RECEIVED) -> GR-001 (RECEIVED รอกดส่งตั้งเจ้าหนี้ AP เข้าบัญชีกลาง!)
  const pr4 = await prisma.purchaseRequest.create({
    data: {
      prNo: `PR-${period}-004`,
      title: "จัดซื้อวัสดุสิ้นเปลืองทางการแพทย์ประจำเดือน",
      purpose: "สำรองคลังสำหรับงานบริการหน้างาน รพ.แกลง",
      departmentName: "ฝ่ายปฏิบัติการ",
      requesterName: "ธนพล แก้วมณี",
      costCenter: "รพ.แกลง",
      neededDate: addDays(now, -1),
      priority: "NORMAL",
      estimatedTotal: 28000,
      status: "PO_ISSUED",
      approvedBy: "คุณสมพร ใจดี (ผู้จัดการแผนก)",
      approvedAt: addDays(now, -7),
      items: {
        create: [
          { lineNo: 1, description: "ชุดอุปกรณ์ทำความสะอาดมาตรฐานโรงพยาบาล", qty: 20, unit: "ชุด", estUnitPrice: 1400, estAmount: 28000, expenseCode: "2100-01-01", expenseAccountName: "เจ้าหนี้การค้า" },
        ],
      },
    },
  });

  const q4 = await prisma.quotation.create({
    data: {
      quoteNo: "QT-MD-6912-05",
      prId: pr4.id,
      vendorId: vendors["VND-003"],
      deliveryDays: 3,
      creditDays: 45,
      subTotal: 27000,
      vatAmount: 1890,
      totalAmount: 28890,
      isSelected: true,
      fileName: "QT-MD-6912-05.pdf",
      items: {
        create: [
          { lineNo: 1, description: "ชุดอุปกรณ์ทำความสะอาดมาตรฐานโรงพยาบาล", qty: 20, unit: "ชุด", unitPrice: 1350, amount: 27000 },
        ],
      },
    },
  });

  const po2 = await prisma.purchaseOrder.create({
    data: {
      poNo: `PO-${period}-002`,
      prId: pr4.id,
      quotationId: q4.id,
      vendorId: vendors["VND-003"],
      orderDate: addDays(now, -6),
      deliveryDate: addDays(now, -2),
      creditDays: 45,
      subTotal: 27000,
      vatAmount: 1890,
      whtAmount: 0,
      totalAmount: 28890,
      status: "RECEIVED",
      approvedBy: "คุณวีระ ผู้อำนวยการ",
      approvedAt: addDays(now, -5),
      createdBy: "Somchai W.",
      items: {
        create: [
          { lineNo: 1, description: "ชุดอุปกรณ์ทำความสะอาดมาตรฐานโรงพยาบาล", qty: 20, receivedQty: 20, unit: "ชุด", unitPrice: 1350, amount: 27000, expenseCode: "2100-01-01", expenseAccountName: "เจ้าหนี้การค้า" },
        ],
      },
    },
    include: { items: true },
  });

  await prisma.goodsReceipt.create({
    data: {
      grNo: `GR-${period}-001`,
      poId: po2.id,
      receivedDate: addDays(now, -1),
      receivedBy: "ธนพล แก้วมณี",
      invoiceNo: "INV-MD-6912-104",
      invoiceDate: addDays(now, -1),
      invoiceFileName: "INV-MD-6912-104.pdf",
      totalReceived: 28890,
      note: "ตรวจรับสินค้าครบจำนวน 20 ชุด สภาพสมบูรณ์",
      status: "RECEIVED",
      items: {
        create: [
          {
            poItemId: po2.items[0].id,
            lineNo: 1,
            description: "ชุดอุปกรณ์ทำความสะอาดมาตรฐานโรงพยาบาล",
            orderedQty: 20,
            receivedQty: 20,
            unit: "ชุด",
            unitPrice: 1350,
            amount: 27000,
          },
        ],
      },
    },
  });

  // ───────────────────────── Office Supply, Asset, Gate Pass & Repair Seed ─────────────────────────
  const officeUsersData = [
    { empCode: "EMP-001", name: "กันต์ กันตพล", department: "SYSTEM", role: "EMPLOYEE" },
    { empCode: "EMP-002", name: "สมพร ใจดี", department: "ฝ่ายขาย", role: "APPROVER" },
    { empCode: "EMP-003", name: "อรทัย มั่นคง", department: "ธุรการ/คลังสำนักงาน", role: "ADMIN_STOCK" },
    { empCode: "EMP-004", name: "วิชัย ศรีสุข", department: "ฝ่าย IT / ช่างซ่อม", role: "TECHNICIAN" },
    { empCode: "EMP-005", name: "ธนพล แก้วมณี", department: "รักษาความปลอดภัย", role: "SECURITY" },
  ];
  const oUsers: Record<string, string> = {};
  for (const u of officeUsersData) {
    const created = await prisma.officeUser.create({ data: u });
    oUsers[u.role] = created.id;
  }

  // Consumables (6 items, 2 below minStock -> triggers Low Stock)
  const consumablesData = [
    { sku: "CON-001", name: "กระดาษถ่ายเอกสาร A4 80 แกรม (Double A)", category: "กระดาษและสิ่งพิมพ์", unit: "รีม", unitPrice: 135, maintenanceType: "ไม่ต้องบำรุงรักษา", qtyOnHand: 42, qtyReserved: 5, minStock: 15, location: "คลังชั้น 2 · ชั้น A1" },
    { sku: "CON-002", name: "ปากกาลูกลื่นสีน้ำเงิน 0.5 มม. (กล่อง 50 ด้าม)", category: "เครื่องเขียน", unit: "กล่อง", unitPrice: 220, maintenanceType: "ไม่ต้องบำรุงรักษา", qtyOnHand: 18, qtyReserved: 2, minStock: 8, location: "คลังชั้น 2 · ชั้น A2" },
    { sku: "CON-003", name: "หมึกพิมพ์เลเซอร์ HP 89A (สีดำ)", category: "หมึกและโทนเนอร์", unit: "ตลับ", unitPrice: 3250, maintenanceType: "ไม่ต้องบำรุงรักษา", qtyOnHand: 3, qtyReserved: 1, minStock: 5, location: "คลังชั้น 2 · ตู้ B1" },
    { sku: "CON-004", name: "แฟ้มสันกว้าง 3 นิ้ว สีดำ", category: "แฟ้มและอุปกรณ์จัดเก็บ", unit: "เล่ม", unitPrice: 65, maintenanceType: "ไม่ต้องบำรุงรักษา", qtyOnHand: 28, qtyReserved: 0, minStock: 10, location: "คลังชั้น 2 · ชั้น A3" },
    { sku: "CON-005", name: "ถ่านอัลคาไลน์ AA (แพ็ค 4 ก้อน)", category: "อุปกรณ์สำนักงานทั่วไป", unit: "แพ็ค", unitPrice: 95, maintenanceType: "ไม่ต้องบำรุงรักษา", qtyOnHand: 4, qtyReserved: 0, minStock: 6, location: "คลังชั้น 2 · ตู้ B2" },
    { sku: "CON-006", name: "กระดาษ Post-it 3x3 นิ้ว (แพ็ค 12 ชิ้น)", category: "เครื่องเขียน", unit: "แพ็ค", unitPrice: 180, maintenanceType: "ไม่ต้องบำรุงรักษา", qtyOnHand: 20, qtyReserved: 0, minStock: 5, location: "คลังชั้น 2 · ชั้น A2" },
  ];
  const oItems: Record<string, string> = {};
  for (const c of consumablesData) {
    const item = await prisma.officeItem.create({ data: { ...c, itemType: "CONSUMABLE" } });
    oItems[c.sku] = item.id;
    await prisma.officeStockMovement.create({
      data: {
        itemId: item.id,
        moveType: "STOCK_IN",
        qty: c.qtyOnHand + 10,
        balanceAfter: c.qtyOnHand + 10,
        refNo: `PO-${period}-001`,
        reason: "รับสินค้าตั้งต้นเข้าคลังสำนักงาน",
        actorName: "อรทัย มั่นคง",
        createdAt: addDays(now, -10),
      },
    });
    await prisma.officeStockMovement.create({
      data: {
        itemId: item.id,
        moveType: "ISSUE",
        qty: 10,
        balanceAfter: c.qtyOnHand,
        refNo: `OFF-${period}-001`,
        reason: "เบิกจ่ายใช้งานประจำเดือน",
        actorName: "อรทัย มั่นคง",
        createdAt: addDays(now, -4),
      },
    });
  }

  // Returnable Asset Categories (4) + Serialized Assets (8)
  const assetCatsData = [
    { sku: "AST-CAT-001", name: "โน้ตบุ๊ก Dell Latitude 5440", category: "คอมพิวเตอร์ & IT", unitPrice: 32500, maintenanceType: "ส่งซ่อม/บำรุงรักษา", qtyOnHand: 3 },
    { sku: "AST-CAT-002", name: "โทรศัพท์บริษัท iPhone 15 (128GB)", category: "อุปกรณ์สื่อสาร", unitPrice: 28900, maintenanceType: "ส่งซ่อม/บำรุงรักษา", qtyOnHand: 2 },
    { sku: "AST-CAT-003", name: "โปรเจกเตอร์พกพา Epson EB-FH06", category: "โสตทัศนูปกรณ์", unitPrice: 21500, maintenanceType: "ตรวจเช็คตามรอบ/ส่งซ่อม", qtyOnHand: 2 },
    { sku: "AST-CAT-004", name: "แท็บเล็ต iPad Air M2 (ตรวจหน้างาน)", category: "คอมพิวเตอร์ & IT", unitPrice: 23900, maintenanceType: "ส่งซ่อม/บำรุงรักษา", qtyOnHand: 1 },
  ];
  for (const ac of assetCatsData) {
    const item = await prisma.officeItem.create({
      data: { ...ac, itemType: "RETURNABLE_ASSET", unit: "เครื่อง", qtyReserved: 0, minStock: 1, location: "คลังครุภัณฑ์ IT" },
    });
    oItems[ac.sku] = item.id;
  }

  const assetsData = [
    { assetCode: "AST-0001", serialNumber: "DL-5440-9901A", qrCode: "QR-AST-0001", itemSku: "AST-CAT-001", status: "IN_USE", holderRole: "EMPLOYEE", warrantyEndDate: addDays(now, 320), conditionNote: "ใช้งานปกติ (มีสายชาร์จ+กระเป๋า)" },
    { assetCode: "AST-0002", serialNumber: "DL-5440-9902B", qrCode: "QR-AST-0002", itemSku: "AST-CAT-001", status: "AVAILABLE", holderRole: null, warrantyEndDate: addDays(now, 320), conditionNote: "พร้อมเบิกใช้งาน (เครื่องสำรอง)" },
    { assetCode: "AST-0003", serialNumber: "DL-5440-9903C", qrCode: "QR-AST-0003", itemSku: "AST-CAT-001", status: "UNDER_REPAIR", holderRole: "APPROVER", warrantyEndDate: addDays(now, 180), conditionNote: "ส่งซ่อมคีย์บอร์ดและแบตเตอรี่เสื่อม" },
    { assetCode: "AST-0004", serialNumber: "IP15-882101", qrCode: "QR-AST-0004", itemSku: "AST-CAT-002", status: "IN_USE", holderRole: "APPROVER", warrantyEndDate: addDays(now, 240), conditionNote: "เบอร์ติดต่อลูกค้า 081-999-0011" },
    { assetCode: "AST-0005", serialNumber: "IP15-882102", qrCode: "QR-AST-0005", itemSku: "AST-CAT-002", status: "AVAILABLE", holderRole: null, warrantyEndDate: addDays(now, 240), conditionNote: "สภาพใหม่พร้อมเบิก" },
    { assetCode: "AST-0006", serialNumber: "EPS-FH06-7711", qrCode: "QR-AST-0006", itemSku: "AST-CAT-003", status: "EXTERNAL_USE", holderRole: "EMPLOYEE", warrantyEndDate: addDays(now, 400), conditionNote: "นำออกพรีเซนต์ รพ.แกลง (เลยกำหนดคืน)" },
    { assetCode: "AST-0007", serialNumber: "EPS-FH06-7712", qrCode: "QR-AST-0007", itemSku: "AST-CAT-003", status: "RESERVED", holderRole: null, warrantyEndDate: addDays(now, 400), conditionNote: "จองไว้สำหรับ Gate Pass GP-001" },
    { assetCode: "AST-0008", serialNumber: "IPAD-M2-4410", qrCode: "QR-AST-0008", itemSku: "AST-CAT-004", status: "AVAILABLE", holderRole: null, warrantyEndDate: addDays(now, 500), conditionNote: "พร้อมเคสกันกระแทก" },
  ];
  const oAssets: Record<string, string> = {};
  for (const a of assetsData) {
    const created = await prisma.officeAsset.create({
      data: {
        assetCode: a.assetCode,
        serialNumber: a.serialNumber,
        qrCode: a.qrCode,
        itemId: oItems[a.itemSku],
        status: a.status,
        currentHolderId: a.holderRole ? oUsers[a.holderRole] : null,
        warrantyEndDate: a.warrantyEndDate,
        conditionNote: a.conditionNote,
      },
    });
    oAssets[a.assetCode] = created.id;
  }

  // M3 Internal Requisitions (2: 1 PENDING_APPROVAL mixed, 1 ISSUED with digital sign-off)
  await prisma.officeRequisition.create({
    data: {
      reqNo: `OFF-${period}-001`,
      reqType: "INTERNAL",
      requesterId: oUsers["EMPLOYEE"],
      departmentName: "SYSTEM",
      purpose: "เบิกกระดาษ A4 และหมึกพิมพ์สำหรับทีมพัฒนาระบบ",
      approvalSteps: 1,
      currentStep: 0,
      status: "PENDING_APPROVAL",
      items: {
        create: [
          { itemType: "CONSUMABLE", itemId: oItems["CON-001"], qtyRequested: 5 },
          { itemType: "CONSUMABLE", itemId: oItems["CON-003"], qtyRequested: 1 },
        ],
      },
    },
  });

  await prisma.officeRequisition.create({
    data: {
      reqNo: `OFF-${period}-002`,
      reqType: "INTERNAL",
      requesterId: oUsers["EMPLOYEE"],
      departmentName: "SYSTEM",
      purpose: "เบิกโน้ตบุ๊กประจำตัวและปากกาสำหรับเริ่มงานโครงการใหม่",
      approvalSteps: 1,
      currentStep: 1,
      approvedByStep1: "สมพร ใจดี",
      signedBy: "กันต์ กันตพล",
      signedAt: addDays(now, -3),
      status: "ISSUED",
      items: {
        create: [
          { itemType: "CONSUMABLE", itemId: oItems["CON-002"], qtyRequested: 2, qtyIssued: 2 },
          { itemType: "RETURNABLE_ASSET", assetId: oAssets["AST-0001"], qtyRequested: 1, qtyIssued: 1 },
        ],
      },
    },
  });

  // M4 External Gate Passes (2: 1 APPROVED with QR ready for Security Check-out, 1 OVERDUE)
  await prisma.officeRequisition.create({
    data: {
      reqNo: `GP-${period}-001`,
      reqType: "EXTERNAL_GATE_PASS",
      requesterId: oUsers["APPROVER"],
      departmentName: "ฝ่ายขาย",
      purpose: "นำโปรเจกเตอร์ออกไปนำเสนองานลูกค้าที่โรงพยาบาลระยอง",
      destination: "โรงพยาบาลระยอง จ.ระยอง",
      outDate: now,
      dueDate: addDays(now, 3),
      approvalSteps: 2,
      currentStep: 2,
      approvedByStep1: "สมพร ใจดี",
      approvedByStep2: "อรทัย มั่นคง",
      gatePassQr: `QR-GP-${period}-001`,
      status: "APPROVED",
      items: {
        create: [
          { itemType: "RETURNABLE_ASSET", assetId: oAssets["AST-0007"], qtyRequested: 1 },
        ],
      },
    },
  });

  await prisma.officeRequisition.create({
    data: {
      reqNo: `GP-${period}-002`,
      reqType: "EXTERNAL_GATE_PASS",
      requesterId: oUsers["EMPLOYEE"],
      departmentName: "SYSTEM",
      purpose: "นำโปรเจกเตอร์ไปติดตั้งและอบรมหน้างาน รพ.แกลง",
      destination: "รพ.แกลง จ.ระยอง",
      outDate: addDays(now, -6),
      dueDate: addDays(now, -2),
      approvalSteps: 2,
      currentStep: 2,
      approvedByStep1: "สมพร ใจดี",
      approvedByStep2: "อรทัย มั่นคง",
      gatePassQr: `QR-GP-${period}-002`,
      checkoutBy: "ธนพล แก้วมณี",
      checkedOutAt: addDays(now, -6),
      checkoutPhotoUrl: "checkout-AST0006.jpg",
      status: "OVERDUE",
      items: {
        create: [
          { itemType: "RETURNABLE_ASSET", assetId: oAssets["AST-0006"], qtyRequested: 1, qtyIssued: 1 },
        ],
      },
    },
  });

  // M5 Repair Tickets (2: 1 IN_PROGRESS on AST-0003, 1 CLOSED)
  await prisma.officeRepairTicket.create({
    data: {
      ticketNo: `REP-${period}-001`,
      assetId: oAssets["AST-0003"],
      reporterId: oUsers["APPROVER"],
      technicianId: oUsers["TECHNICIAN"],
      priority: "HIGH",
      issueDesc: "แป้นพิมพ์บางปุ่มกดไม่ติด และแบตเตอรี่ชาร์จไม่เข้าเกิน 20%",
      photoUrl: "repair-AST0003-kb.jpg",
      previousAssetStatus: "IN_USE",
      partsUsed: "รออะไหล่ Battery 54Wh + Keyboard Module",
      repairCost: 3450,
      vendorName: "ศูนย์บริการ Dell Thailand",
      status: "WAITING_PARTS",
    },
  });

  await prisma.officeRepairTicket.create({
    data: {
      ticketNo: `REP-${period}-002`,
      assetId: oAssets["AST-0008"],
      reporterId: oUsers["EMPLOYEE"],
      technicianId: oUsers["TECHNICIAN"],
      priority: "LOW",
      issueDesc: "หน้าจอสัมผัสหน่วงและพอร์ตชาร์จหลวม",
      previousAssetStatus: "AVAILABLE",
      partsUsed: "ทำความสะอาดพอร์ต USB-C + อัปเดต iPadOS",
      repairCost: 0,
      resolution: "ซ่อมบำรุงและทดสอบการใช้งานผ่านเรียบร้อย",
      status: "CLOSED",
      closedAt: addDays(now, -2),
    },
  });

  // M6 Notifications & Audit Logs
  await prisma.officeNotification.createMany({
    data: [
      { type: "LOW_STOCK", title: "สต็อกใกล้หมด: หมึกพิมพ์เลเซอร์ HP 89A (สีดำ)", message: "คงเหลือ 3 ตลับ (ติดจอง 1 · ต่ำกว่าขั้นต่ำ 5 ตลับ)", targetRole: "ADMIN_STOCK", refUrl: "/office/inventory" },
      { type: "LOW_STOCK", title: "สต็อกใกล้หมด: ถ่านอัลคาไลน์ AA (แพ็ค 4 ก้อน)", message: "คงเหลือ 4 แพ็ค (ต่ำกว่าขั้นต่ำ 6 แพ็ค)", targetRole: "ADMIN_STOCK", refUrl: "/office/inventory" },
      { type: "OVERDUE", title: "เลยกำหนดคืน Gate Pass: GP-" + period + "-002", message: "AST-0006 (โปรเจกเตอร์ Epson) เกินกำหนดคืน 2 วัน — ผู้เบิก: กันต์ กันตพล", targetRole: "SECURITY", refUrl: "/office/gate-pass" },
      { type: "APPROVAL", title: "ใบเบิกรออนุมัติ: OFF-" + period + "-001", message: "กันต์ กันตพล (SYSTEM) ขอเบิกกระดาษ A4 และหมึกพิมพ์", targetRole: "APPROVER", refUrl: "/office/requisitions" },
      { type: "REPAIR", title: "งานซ่อมรออะไหล่: REP-" + period + "-001", message: "AST-0003 (Dell Latitude 5440) รออะไหล่จากศูนย์บริการ Dell", targetRole: "TECHNICIAN", refUrl: "/office/repairs" },
    ],
  });

  await prisma.officeAuditLog.createMany({
    data: [
      { module: "INVENTORY", action: "STOCK_IN", refNo: "CON-001", actorName: "อรทัย มั่นคง", actorRole: "ADMIN_STOCK", detail: "รับเข้า กระดาษถ่ายเอกสาร A4 +52 รีม", createdAt: addDays(now, -10) },
      { module: "GATE_PASS", action: "SECURITY_CHECKOUT", refNo: `GP-${period}-002`, actorName: "ธนพล แก้วมณี", actorRole: "SECURITY", detail: "สแกน QR ตรวจของออกนอกพื้นที่ (รพ.แกลง จ.ระยอง)", createdAt: addDays(now, -6) },
      { module: "REQUISITION", action: "ISSUE_AND_SIGNOFF", refNo: `OFF-${period}-002`, actorName: "อรทัย มั่นคง", actorRole: "ADMIN_STOCK", detail: "จ่ายของและผูกผู้ถือครอง AST-0001 · ผู้เซ็นรับ: กันต์ กันตพล", createdAt: addDays(now, -3) },
      { module: "REPAIR", action: "CREATE_TICKET", refNo: `REP-${period}-001`, actorName: "สมพร ใจดี", actorRole: "APPROVER", detail: "เปิดใบซ่อม AST-0003 → เปลี่ยนสถานะเป็น UNDER_REPAIR", createdAt: addDays(now, -1) },
    ],
  });

  // ───────────────────────── HR & บุคลากร Seed Data ─────────────────────────
  const defaultDocs = JSON.stringify([
    { key: "id_card", label: "สำเนาบัตรประจำตัวประชาชน (ID Card Copy)", fileName: "national_id_copy.pdf", fileSize: "1.42 MB", uploadedAt: "14 มี.ค. 2569", status: "VERIFIED" },
    { key: "house_reg", label: "สำเนาทะเบียนบ้าน (House Registration Copy)", fileName: "house_reg_copy.pdf", fileSize: "2.18 MB", uploadedAt: "14 มี.ค. 2569", status: "VERIFIED" },
    { key: "transcript", label: "สำเนาใบแสดงผลการศึกษา (Transcript) & ปริญญาบัตร", fileName: "transcript_degree_cert.pdf", fileSize: "4.85 MB", uploadedAt: "14 มี.ค. 2569", status: "VERIFIED" },
    { key: "bank_book", label: "สำเนาหน้าสมุดบัญชีธนาคาร (Bank Book Copy)", fileName: "bank_kbank_passbook.pdf", fileSize: "890 KB", uploadedAt: "14 มี.ค. 2569", status: "VERIFIED" },
    { key: "medical", label: "ใบรับรองแพทย์ตรวจสุขภาพก่อนเข้าทำงาน", fileName: "medical_cert_bgh.pdf", fileSize: "3.20 MB", uploadedAt: "15 มี.ค. 2569", status: "PENDING" },
    { key: "nda", label: "หนังสือข้อตกลงรักษาความลับ (Non-Disclosure Agreement - NDA)", fileName: "nda_signed.pdf", fileSize: "1.15 MB", uploadedAt: "14 มี.ค. 2569", status: "VERIFIED" },
  ]);

  const defaultEdu = JSON.stringify([
    { level: "ปริญญาตรี (Bachelor's Degree)", institution: "จุฬาลงกรณ์มหาวิทยาลัย (Chulalongkorn University)", major: "วิศวกรรมศาสตร์ สาขาวิศวกรรมคอมพิวเตอร์", gpa: "3.68", gradYear: "2563 (2020)", docStatus: "VERIFIED" },
    { level: "มัธยมศึกษาตอนปลาย (High School)", institution: "โรงเรียนเตรียมอุดมศึกษา (Triam Udom Suksa)", major: "แผนการเรียนวิทยาศาสตร์-คณิตศาสตร์", gpa: "3.75", gradYear: "2559 (2016)", docStatus: "NOT_REQUIRED" },
  ]);

  const defaultCerts = JSON.stringify([
    { name: "AWS Solutions Architect Associate", issuer: "Amazon Web Services", year: "2567", fileName: "cert_aws_saa.pdf" },
    { name: "ISO/IEC 27001 Information Security", issuer: "BSI Thailand", year: "2568", fileName: "cert_iso27001.pdf" },
  ]);

  const hrEmployeesSeed = [
    {
      seqNo: 1,
      empCode: "EMP-10293",
      startDate: new Date("2021-01-15"),
      employmentStatus: "FULL_TIME",
      position: "IT Support Specialist",
      department: "SYSTEM",
      branch: "สำนักงานใหญ่ กรุงเทพมหานคร (Hybrid 3/2)",
      deptDocCode: "DOC-DEPT-001",
      titleTh: "นาย",
      firstNameTh: "สมชาย",
      lastNameTh: "ใจดี",
      nicknameTh: "ชาย",
      titleEn: "Mr.",
      firstNameEn: "Somchai",
      lastNameEn: "Jaidee",
      nicknameEn: "Chai",
      idCardNo: "1-1004-99382-10-1",
      birthDate: new Date("1994-05-12"),
      heightCm: 175,
      weightKg: 68,
      bloodGroup: "O",
      phonePrimary: "081-234-5678",
      chatAppId: "somchai.it",
      personalEmail: "somchai.j@gmail.com",
      corporateEmail: "somchai.j@company.com",
      emergencyContacts: JSON.stringify([{ name: "นางสมพร ใจดี", relation: "มารดา (Mother)", phone: "081-998-1122", address: "128/45 ถ.แจ้งวัฒนะ เขตหลักสี่ กทม. 10210" }]),
      registeredAddress: JSON.stringify({ postalCode: "10210", houseNo: "128/45", moo: "3", building: "หมู่บ้านสุขเกษมวิลล่า", soi: "แจ้งวัฒนะ 14", road: "แจ้งวัฒนะ", subdistrict: "ทุ่งสองห้อง", district: "หลักสี่", province: "กรุงเทพมหานคร" }),
      currentAddress: JSON.stringify({ sameAsRegistered: false, housingStatus: "คอนโดมิเนียม / หอพัก", distanceKm: "14.8", commuteType: "รถไฟฟ้า (BTS / MRT / สายสีแดง)", postalCode: "10310", houseNo: "88/421 ชั้น 18", building: "เดอะ ลุมพินี พาร์ค วิว พระราม 9", road: "พระราม 9", subdistrict: "บางกะปิ", district: "ห้วยขวาง", province: "กรุงเทพมหานคร" }),
      bankProvider: "ธนาคารกสิกรไทย (KBANK)",
      bankAccountNo: "045-8-91234-7",
      bankAccountName: "นายสมชาย ใจดี",
      bankBranch: "สาขาสยามพารากอน (รหัส 0451)",
      bankBookFile: "bookbank_somchai_kbank.pdf",
      educations: defaultEdu,
      certifications: defaultCerts,
      documents: defaultDocs,
      contractSignedOrg: true,
      contractSignedEmp: true,
      baseSalary: 40000,
      positionAllowance: 5000,
      skillAllowance: 2000,
      transportAllowance: 1500,
      colaAllowance: 1000,
      annualLeaveQuota: 12,
      annualLeaveUsed: 3.5,
      businessLeaveQuota: 6,
      businessLeaveUsed: 1,
      unpaidLeaveQuota: 6,
      unpaidLeaveUsed: 1,
      sickLeaveQuota: 30,
      sickLeaveUsed: 2,
      kpiGrade: "A",
      kpiScore: 4.85,
      attendanceRate: 99.2,
    },
    {
      seqNo: 2,
      empCode: "EMP-2024-0042",
      startDate: new Date("2022-01-15"),
      employmentStatus: "FULL_TIME",
      position: "Senior Fullstack Engineer",
      department: "SYSTEM",
      branch: "สำนักงานใหญ่ กรุงเทพมหานคร",
      deptDocCode: "DOC-DEPT-001",
      titleTh: "นาย",
      firstNameTh: "กันต์",
      lastNameTh: "กันตพล",
      nicknameTh: "กันต์",
      titleEn: "Mr.",
      firstNameEn: "Thanakrit",
      lastNameEn: "W.",
      nicknameEn: "Kan",
      idCardNo: "1-1004-99382-12-4",
      birthDate: new Date("1996-08-15"),
      heightCm: 178,
      weightKg: 70,
      bloodGroup: "B",
      phonePrimary: "081-456-7890",
      chatAppId: "kan.dev",
      personalEmail: "kan.dev@gmail.com",
      corporateEmail: "thanakrit.w@siamhr.co.th",
      emergencyContacts: JSON.stringify([{ name: "นางสาวนภา กันตพล", relation: "พี่สาว", phone: "089-221-3344", address: "กรุงเทพมหานคร" }]),
      registeredAddress: JSON.stringify({ postalCode: "10210", houseNo: "99/12", road: "แจ้งวัฒนะ", subdistrict: "ทุ่งสองห้อง", district: "หลักสี่", province: "กรุงเทพมหานคร" }),
      currentAddress: JSON.stringify({ sameAsRegistered: true, housingStatus: "บ้านส่วนตัว", distanceKm: "10.2", commuteType: "รถยนต์ส่วนตัว" }),
      bankProvider: "ธนาคารกสิกรไทย (KBANK)",
      bankAccountNo: "123-4-56781-0",
      bankAccountName: "นายกันต์ กันตพล",
      bankBranch: "สาขาแจ้งวัฒนะ",
      bankBookFile: "bookbank_kan_kbank.pdf",
      educations: defaultEdu,
      certifications: defaultCerts,
      documents: defaultDocs,
      contractSignedOrg: true,
      contractSignedEmp: true,
      baseSalary: 85000,
      positionAllowance: 10000,
      skillAllowance: 5000,
      transportAllowance: 3000,
      colaAllowance: 2000,
      annualLeaveQuota: 12,
      annualLeaveUsed: 2,
      businessLeaveQuota: 6,
      businessLeaveUsed: 0,
      sickLeaveQuota: 30,
      sickLeaveUsed: 1,
      kpiGrade: "A",
      kpiScore: 4.9,
      attendanceRate: 99.6,
    },
    {
      seqNo: 3,
      empCode: "EMP-2026-0001",
      startDate: new Date("2026-05-10"),
      employmentStatus: "PROBATION",
      position: "Senior Software Engineer",
      department: "SYSTEM",
      branch: "สำนักงานใหญ่ กรุงเทพมหานคร",
      deptDocCode: "DOC-DEPT-001",
      titleTh: "นาย",
      firstNameTh: "สมศักดิ์",
      lastNameTh: "เจริญสุข",
      nicknameTh: "ศักดิ์",
      titleEn: "Mr.",
      firstNameEn: "Somsak",
      lastNameEn: "Charoensuk",
      nicknameEn: "Sak",
      idCardNo: "1-1004-99382-15-9",
      birthDate: new Date("1996-08-15"),
      heightCm: 175,
      weightKg: 68,
      bloodGroup: "O",
      phonePrimary: "089-456-7898",
      chatAppId: "somsak.hr2026",
      personalEmail: "somsak.suk@gmail.com",
      corporateEmail: "somsak.c@company.com",
      emergencyContacts: JSON.stringify([{ name: "นางสมพร สุขเกษม", relation: "มารดา (Mother)", phone: "081-998-1122", address: "128/45 หมู่บ้านสุขเกษมวิลล่า ซอย 5 ถ.แจ้งวัฒนะ เขตหลักสี่ กทม. 10210" }]),
      registeredAddress: JSON.stringify({ postalCode: "10210", houseNo: "128/45", moo: "3", building: "หมู่บ้านสุขเกษมวิลล่า", soi: "แจ้งวัฒนะ 14", road: "แจ้งวัฒนะ", subdistrict: "ทุ่งสองห้อง", district: "หลักสี่", province: "กรุงเทพมหานคร" }),
      currentAddress: JSON.stringify({ sameAsRegistered: false, housingStatus: "คอนโดมิเนียม / หอพัก", distanceKm: "14.8", commuteType: "รถไฟฟ้า (BTS / MRT / สายสีแดง)", postalCode: "10310", houseNo: "88/421 ชั้น 18", building: "เดอะ ลุมพินี พาร์ค วิว พระราม 9", road: "พระราม 9", subdistrict: "บางกะปิ", district: "ห้วยขวาง", province: "กรุงเทพมหานคร" }),
      bankProvider: "ธนาคารกสิกรไทย (KBANK)",
      bankAccountNo: "045-8-91235-8",
      bankAccountName: "นายสมศักดิ์ เจริญสุข",
      bankBranch: "สาขาสยามพารากอน (รหัส 0451)",
      bankBookFile: "bookbank_somsak_kbank.pdf",
      educations: defaultEdu,
      certifications: defaultCerts,
      documents: defaultDocs,
      contractSignedOrg: true,
      contractSignedEmp: false,
      baseSalary: 85000,
      positionAllowance: 10000,
      skillAllowance: 5000,
      transportAllowance: 3000,
      colaAllowance: 2000,
      annualLeaveQuota: 12,
      annualLeaveUsed: 0,
      kpiGrade: "B+",
      kpiScore: 4.35,
      attendanceRate: 98.5,
    },
    {
      seqNo: 4,
      empCode: "EMP-2024-0018",
      startDate: new Date("2024-03-01"),
      employmentStatus: "FULL_TIME",
      position: "Account Executive",
      department: "SALE",
      branch: "สำนักงานใหญ่ กรุงเทพมหานคร",
      deptDocCode: "DOC-DEPT-002",
      titleTh: "นางสาว",
      firstNameTh: "วรัญญา",
      lastNameTh: "สิริโภคิน",
      nicknameTh: "ฟ้า",
      titleEn: "Ms.",
      firstNameEn: "Waranya",
      lastNameEn: "Siriphokin",
      nicknameEn: "Fah",
      idCardNo: "1-1012-88211-33-2",
      birthDate: new Date("1997-02-20"),
      heightCm: 164,
      weightKg: 52,
      bloodGroup: "A",
      phonePrimary: "086-771-2233",
      corporateEmail: "waranya.s@company.com",
      bankProvider: "ธนาคารกสิกรไทย (KBANK)",
      bankAccountNo: "045-8-91234-9",
      bankAccountName: "นางสาววรัญญา สิริโภคิน",
      bankBranch: "สาขาสยามพารากอน (รหัส 0451)",
      bankBookFile: "bookbank_waranya_kbank.pdf",
      educations: defaultEdu,
      documents: defaultDocs,
      contractSignedOrg: true,
      contractSignedEmp: true,
      baseSalary: 42000,
      positionAllowance: 5000,
      skillAllowance: 0,
      transportAllowance: 4000,
      colaAllowance: 1500,
      annualLeaveQuota: 12,
      annualLeaveUsed: 4,
      kpiGrade: "A",
      kpiScore: 4.75,
      attendanceRate: 99.0,
    },
    {
      seqNo: 5,
      empCode: "EMP-2025-0031",
      startDate: new Date("2025-07-01"),
      employmentStatus: "CONTRACT",
      position: "Site Engineer (สัญญาจ้าง 1 ปี)",
      department: "ฝ่ายวิศวกรรม",
      branch: "สาขาระยอง",
      deptDocCode: "DOC-DEPT-003",
      titleTh: "นาย",
      firstNameTh: "วิชัย",
      lastNameTh: "ศรีสุข",
      nicknameTh: "ชัย",
      titleEn: "Mr.",
      firstNameEn: "Wichai",
      lastNameEn: "Srisuk",
      nicknameEn: "Chai",
      idCardNo: "1-2101-77654-21-0",
      birthDate: new Date("1993-11-04"),
      heightCm: 172,
      weightKg: 69,
      bloodGroup: "AB",
      phonePrimary: "082-334-9988",
      corporateEmail: "wichai.s@company.com",
      bankProvider: "ธนาคารไทยพาณิชย์ (SCB)",
      bankAccountNo: "234-5-67892-1",
      bankAccountName: "นายวิชัย ศรีสุข",
      educations: defaultEdu,
      documents: defaultDocs,
      contractSignedOrg: true,
      contractSignedEmp: true,
      baseSalary: 48000,
      positionAllowance: 4000,
      skillAllowance: 3000,
      transportAllowance: 3000,
      colaAllowance: 1500,
      annualLeaveQuota: 10,
      annualLeaveUsed: 1,
      kpiGrade: "B+",
      kpiScore: 4.4,
      attendanceRate: 97.8,
    },
    {
      seqNo: 6,
      empCode: "EMP-2023-0009",
      startDate: new Date("2023-04-01"),
      employmentStatus: "FULL_TIME",
      position: "HR & Admin Manager",
      department: "ฝ่ายบุคคล",
      branch: "สำนักงานใหญ่ กรุงเทพมหานคร",
      deptDocCode: "DOC-DEPT-004",
      titleTh: "นางสาว",
      firstNameTh: "อรทัย",
      lastNameTh: "มั่นคง",
      nicknameTh: "อ้อ",
      titleEn: "Ms.",
      firstNameEn: "Orathai",
      lastNameEn: "Mankong",
      nicknameEn: "Aor",
      idCardNo: "1-1005-55432-88-7",
      birthDate: new Date("1991-09-18"),
      heightCm: 162,
      weightKg: 54,
      bloodGroup: "O",
      phonePrimary: "089-112-4455",
      corporateEmail: "orathai.m@company.com",
      bankProvider: "ธนาคารกรุงเทพ (BBL)",
      bankAccountNo: "456-7-89014-3",
      bankAccountName: "นางสาวอรทัย มั่นคง",
      educations: defaultEdu,
      documents: defaultDocs,
      contractSignedOrg: true,
      contractSignedEmp: true,
      baseSalary: 58000,
      positionAllowance: 8000,
      skillAllowance: 2000,
      transportAllowance: 2000,
      colaAllowance: 1500,
      annualLeaveQuota: 12,
      annualLeaveUsed: 3,
      kpiGrade: "A",
      kpiScore: 4.88,
      attendanceRate: 99.8,
    },
  ];

  const hrEmps: Record<string, string> = {};
  for (const e of hrEmployeesSeed) {
    const created = await prisma.hrEmployee.create({ data: e });
    hrEmps[e.empCode] = created.id;
  }

  // Attendance records
  await prisma.hrAttendance.createMany({
    data: [
      { employeeId: hrEmps["EMP-10293"], workDate: now, checkIn: "08:48", checkOut: "18:05", workHours: 8.2, status: "ON_TIME", location: "สำนักงานใหญ่" },
      { employeeId: hrEmps["EMP-2024-0042"], workDate: now, checkIn: "08:55", checkOut: "18:30", workHours: 8.5, status: "WFH", location: "Work From Home" },
      { employeeId: hrEmps["EMP-2026-0001"], workDate: now, checkIn: "09:14", checkOut: "18:15", workHours: 8.0, status: "LATE", location: "สำนักงานใหญ่", note: "รถไฟฟ้าขัดข้อง" },
      { employeeId: hrEmps["EMP-2024-0018"], workDate: now, checkIn: "08:40", checkOut: "18:00", workHours: 8.0, status: "ON_TIME", location: "เข้าพบลูกค้า รพ.ระยอง" },
      { employeeId: hrEmps["EMP-2025-0031"], workDate: now, checkIn: "08:30", checkOut: "17:45", workHours: 8.2, status: "ON_TIME", location: "หน้างาน รพ.แกลง" },
      { employeeId: hrEmps["EMP-2023-0009"], workDate: now, checkIn: "08:45", checkOut: "18:00", workHours: 8.2, status: "ON_TIME", location: "สำนักงานใหญ่" },
    ],
  });

  // Leave Requests
  await prisma.hrLeaveRequest.createMany({
    data: [
      { leaveNo: `LV-${period}-001`, employeeId: hrEmps["EMP-10293"], leaveType: "ANNUAL", startDate: addDays(now, 5), endDate: addDays(now, 6), days: 2, reason: "ลาพักร้อนเดินทางต่างจังหวัดกับครอบครัว", status: "PENDING" },
      { leaveNo: `LV-${period}-002`, employeeId: hrEmps["EMP-2024-0018"], leaveType: "BUSINESS", startDate: addDays(now, 2), endDate: addDays(now, 2), days: 1, reason: "ติดต่อธุระทางราชการที่สำนักงานเขต", status: "PENDING" },
      { leaveNo: `LV-${period}-003`, employeeId: hrEmps["EMP-2024-0042"], leaveType: "SICK", startDate: addDays(now, -4), endDate: addDays(now, -4), days: 1, reason: "มีไข้และปวดศีรษะ (มีใบรับรองแพทย์)", status: "APPROVED", approvedBy: "อรทัย มั่นคง" },
    ],
  });

  // OT & Allowance Requests
  await prisma.hrOtAllowance.createMany({
    data: [
      { otNo: `OT-${period}-001`, employeeId: hrEmps["EMP-10293"], workDate: addDays(now, -1), otType: "OT_1_5X", hours: 3.5, rateAmount: 875, project: "ย้ายเซิร์ฟเวอร์ รพ.แกลง", reason: "อยู่ล่วงเวลาอัปเกรดฐานข้อมูลนอกเวลาทำการ", status: "PENDING" },
      { otNo: `OT-${period}-002`, employeeId: hrEmps["EMP-2025-0031"], workDate: addDays(now, -2), otType: "ALLOWANCE_SITE", hours: 8, rateAmount: 1200, project: "ปรับปรุงระบบไฟฟ้าอาคาร B", reason: "เบี้ยเลี้ยงปฏิบัติงานหน้างานต่างจังหวัด 2 วัน", status: "APPROVED", approvedBy: "อรทัย มั่นคง" },
      { otNo: `OT-${period}-003`, employeeId: hrEmps["EMP-2024-0042"], workDate: addDays(now, -3), otType: "OT_2X", hours: 5, rateAmount: 3542, project: "Deploy ERP Phase 2", reason: "ปฏิบัติงานวันเสาร์เพื่อทดสอบระบบก่อน Go-Live", status: "APPROVED", approvedBy: "สมพร ใจดี" },
    ],
  });

  // 14 Thai Public Holidays (พ.ศ. 2569 / 2026)
  await prisma.hrHoliday.createMany({
    data: [
      { date: new Date("2026-01-01"), nameTh: "วันขึ้นปีใหม่", nameEn: "New Year's Day", holidayType: "PUBLIC", yearBe: 2569 },
      { date: new Date("2026-03-03"), nameTh: "วันมาฆบูชา", nameEn: "Makha Bucha Day", holidayType: "PUBLIC", yearBe: 2569 },
      { date: new Date("2026-04-06"), nameTh: "วันจักรี", nameEn: "Chakri Memorial Day", holidayType: "PUBLIC", yearBe: 2569 },
      { date: new Date("2026-04-13"), nameTh: "วันสงกรานต์", nameEn: "Songkran Festival", holidayType: "PUBLIC", yearBe: 2569 },
      { date: new Date("2026-04-14"), nameTh: "วันสงกรานต์", nameEn: "Songkran Festival", holidayType: "PUBLIC", yearBe: 2569 },
      { date: new Date("2026-04-15"), nameTh: "วันสงกรานต์", nameEn: "Songkran Festival", holidayType: "PUBLIC", yearBe: 2569 },
      { date: new Date("2026-05-01"), nameTh: "วันแรงงานแห่งชาติ", nameEn: "National Labour Day", holidayType: "PUBLIC", yearBe: 2569 },
      { date: new Date("2026-05-04"), nameTh: "วันฉัตรมงคล", nameEn: "Coronation Day", holidayType: "PUBLIC", yearBe: 2569 },
      { date: new Date("2026-06-01"), nameTh: "วันชดเชยวันวิสาขบูชา", nameEn: "Substitution for Visakha Bucha Day", holidayType: "SUBSTITUTE", yearBe: 2569 },
      { date: new Date("2026-06-03"), nameTh: "วันเฉลิมพระชนมพรรษาสมเด็จพระนางเจ้าฯ พระบรมราชินี", nameEn: "H.M. Queen's Birthday", holidayType: "PUBLIC", yearBe: 2569 },
      { date: new Date("2026-07-28"), nameTh: "วันเฉลิมพระชนมพรรษาพระบาทสมเด็จพระเจ้าอยู่หัว", nameEn: "H.M. King's Birthday", holidayType: "PUBLIC", yearBe: 2569 },
      { date: new Date("2026-08-12"), nameTh: "วันแม่แห่งชาติ", nameEn: "Mother's Day", holidayType: "PUBLIC", yearBe: 2569 },
      { date: new Date("2026-10-13"), nameTh: "วันนวมินทรมหาราช", nameEn: "King Bhumibol Memorial Day", holidayType: "PUBLIC", yearBe: 2569 },
      { date: new Date("2026-12-05"), nameTh: "วันพ่อแห่งชาติ", nameEn: "Father's Day", holidayType: "PUBLIC", yearBe: 2569 },
      { date: new Date("2026-12-10"), nameTh: "วันรัฐธรรมนูญ", nameEn: "Constitution Day", holidayType: "PUBLIC", yearBe: 2569 },
      { date: new Date("2026-12-31"), nameTh: "วันสิ้นปี", nameEn: "New Year's Eve", holidayType: "COMPANY", yearBe: 2569 },
    ],
  });

  // ───────────────────────── Inventory & Warehouse (8-Module End-to-End ERP) Seed ─────────────────────────
  const invWarehousesData = [
    { code: "WH-NEW", name: "คลังเครื่องใหม่ (พร้อมขาย)", whType: "SALES", defaultZone: "Zone A / Shelf 1 / Bin 01" },
    { code: "WH-INK", name: "คลังหมึกและวัสดุสิ้นเปลือง", whType: "CONSUMABLE", defaultZone: "Zone B / Shelf 2 / Bin 01" },
    { code: "WH-PART", name: "คลังอะไหล่เครื่องพิมพ์", whType: "CONSUMABLE", defaultZone: "Zone C / Shelf 3 / Bin 01" },
    { code: "WH-RENTAL", name: "คลังเครื่องเช่า & สำรอง (Rental Pool)", whType: "RENTAL", defaultZone: "Zone R / Shelf 1 / Bin 01" },
    { code: "VAN-01", name: "คลังรถช่าง 01 (วิชัย ศรีสุข)", whType: "VAN", defaultZone: "รถบริการ กท-8821", technicianName: "วิชัย ศรีสุข" },
    { code: "VAN-02", name: "คลังรถช่าง 02 (ธนพล แก้วมณี)", whType: "VAN", defaultZone: "รถบริการ กท-9940", technicianName: "ธนพล แก้วมณี" },
    { code: "WH-QUARANTINE", name: "คลังรอตรวจสภาพ (Quarantine)", whType: "QUARANTINE", defaultZone: "Zone Q / ตรวจเช็คสภาพ" },
    { code: "WH-DEFECTIVE", name: "คลังของเสียรอเคลม (Defective / RMA)", whType: "DEFECTIVE", defaultZone: "Zone D / รอส่งเคลมศูนย์" },
  ];
  for (const w of invWarehousesData) {
    await prisma.invWarehouse.create({ data: w });
  }

  const invProductsData = [
    {
      sku: "PRT-EPS-L3250",
      name: "เครื่องปริ้นเตอร์ Epson EcoTank L3250 Wi-Fi All-in-One",
      brand: "Epson",
      itemClass: "HARDWARE",
      category: "เครื่องปริ้นเตอร์",
      trackingType: "SERIALIZED",
      unit: "เครื่อง",
      costPrice: 4600,
      sellPrice: 5990,
      minStock: 3,
      maxStock: 15,
      warrantyMonths: 24,
      defaultLocation: "Zone A / Shelf 1 / Bin 01",
      companyBarcode: "CMP-000001",
      vendorBarcode: "8885007029912",
      description: "เครื่องพิมพ์อิงค์แท็งค์สี ความละเอียดสูง รองรับ Wi-Fi Direct",
    },
    {
      sku: "PRT-HP-M404DN",
      name: "เครื่องปริ้นเตอร์เลเซอร์ HP LaserJet Pro M404dn",
      brand: "HP",
      itemClass: "HARDWARE",
      category: "เครื่องปริ้นเตอร์",
      trackingType: "SERIALIZED",
      unit: "เครื่อง",
      costPrice: 8900,
      sellPrice: 11900,
      minStock: 2,
      maxStock: 10,
      warrantyMonths: 36,
      defaultLocation: "Zone A / Shelf 1 / Bin 02",
      companyBarcode: "CMP-000002",
      vendorBarcode: "0192545577953",
      description: "เลเซอร์ขาว-ดำ ความเร็ว 38 ppm พิมพ์สองหน้าอัตโนมัติ + LAN",
    },
    {
      sku: "PRT-BR-MFC2715",
      name: "เครื่องปริ้นเตอร์ Brother MFC-L2715DW มัลติฟังก์ชัน",
      brand: "Brother",
      itemClass: "HARDWARE",
      category: "เครื่องปริ้นเตอร์",
      trackingType: "SERIALIZED",
      unit: "เครื่อง",
      costPrice: 6800,
      sellPrice: 8900,
      minStock: 2,
      maxStock: 10,
      warrantyMonths: 24,
      defaultLocation: "Zone A / Shelf 1 / Bin 03",
      companyBarcode: "CMP-000003",
      vendorBarcode: "4977766782234",
      description: "เลเซอร์ 4-in-1 พิมพ์/สแกน/ถ่ายเอกสาร/แฟกซ์ พร้อม ADF",
    },
    {
      sku: "INK-EPS-003BK",
      name: "หมึกพิมพ์แท้ Epson 003 สีดำ (65 ml.)",
      brand: "Epson",
      itemClass: "CONSUMABLE",
      category: "หมึกพิมพ์",
      trackingType: "CONSUMABLE_FEFO",
      unit: "ขวด",
      costPrice: 185,
      sellPrice: 250,
      minStock: 15,
      maxStock: 60,
      warrantyMonths: 0,
      defaultLocation: "Zone B / Shelf 2 / Bin 01",
      companyBarcode: "CMP-000004",
      vendorBarcode: "4988617316874",
      description: "หมึกเติมแท้สำหรับ Epson EcoTank L3250",
    },
    {
      sku: "TNR-HP-76A",
      name: "ตลับโทนเนอร์ HP 76A (CF276A) สีดำแท้",
      brand: "HP",
      itemClass: "CONSUMABLE",
      category: "โทนเนอร์",
      trackingType: "CONSUMABLE_FEFO",
      unit: "กล่อง",
      costPrice: 2450,
      sellPrice: 3290,
      minStock: 6,
      maxStock: 25,
      warrantyMonths: 0,
      defaultLocation: "Zone B / Shelf 2 / Bin 02",
      companyBarcode: "CMP-000005",
      vendorBarcode: "0192018046603",
      description: "โทนเนอร์แท้สำหรับ HP LaserJet Pro M404dn (3,000 แผ่น)",
    },
    {
      sku: "PRT-FUSER-M404",
      name: "ชุดความร้อน Fuser Kit HP M404 / M428 (RM2-2585)",
      brand: "HP",
      itemClass: "PART",
      category: "อะไหล่เครื่องพิมพ์",
      trackingType: "CONSUMABLE_FEFO",
      unit: "ชุด",
      costPrice: 3200,
      sellPrice: 4500,
      minStock: 3,
      maxStock: 10,
      warrantyMonths: 0,
      defaultLocation: "Zone C / Shelf 3 / Bin 01",
      companyBarcode: "CMP-000006",
      vendorBarcode: "0192545990123",
      description: "อะไหล่ชุดความร้อนแท้สำหรับงานซ่อม HP M404dn",
    },
    {
      sku: "TNR-BR-TN2480",
      name: "ตลับหมึก Brother TN-2480 (3,000 แผ่น)",
      brand: "Brother",
      itemClass: "CONSUMABLE",
      category: "โทนเนอร์",
      trackingType: "CONSUMABLE_FEFO",
      unit: "กล่อง",
      costPrice: 1450,
      sellPrice: 1990,
      minStock: 5,
      maxStock: 20,
      warrantyMonths: 0,
      defaultLocation: "Zone B / Shelf 2 / Bin 03",
      companyBarcode: "CMP-000007",
      vendorBarcode: "4977766789999",
      description: "โทนเนอร์แท้สำหรับ Brother MFC-L2715DW",
    },
  ];

  const invProds: Record<string, string> = {};
  for (const p of invProductsData) {
    const created = await prisma.invProduct.create({ data: p });
    invProds[p.sku] = created.id;
  }

  // Compatibility Matrix (เครื่องรุ่นไหนใช้หมึก/อะไหล่ตัวไหน)
  await prisma.invCompatibility.createMany({
    data: [
      { machineId: invProds["PRT-EPS-L3250"], supplyId: invProds["INK-EPS-003BK"], note: "หมึกหลักของ Epson L3250" },
      { machineId: invProds["PRT-HP-M404DN"], supplyId: invProds["TNR-HP-76A"], note: "โทนเนอร์มาตรฐาน HP M404dn" },
      { machineId: invProds["PRT-HP-M404DN"], supplyId: invProds["PRT-FUSER-M404"], note: "อะไหล่ชุดความร้อน HP M404dn" },
      { machineId: invProds["PRT-BR-MFC2715"], supplyId: invProds["TNR-BR-TN2480"], note: "โทนเนอร์มาตรฐาน Brother MFC-L2715DW" },
    ],
  });

  // Balances across Central, Rental Pool, Van Stock, Quarantine, Defective (including near-expiry FEFO & Dead Stock aging)
  await prisma.invStockBalance.createMany({
    data: [
      { productId: invProds["PRT-EPS-L3250"], warehouse: "WH-NEW", lotNo: "DEFAULT", locationBin: "Zone A / Shelf 1 / Bin 01", qtyOnHand: 2, receivedAt: addDays(now, -12) },
      { productId: invProds["PRT-EPS-L3250"], warehouse: "WH-RENTAL", lotNo: "DEFAULT", locationBin: "Zone R / Shelf 1 / Bin 01", qtyOnHand: 1, receivedAt: addDays(now, -45) },
      { productId: invProds["PRT-HP-M404DN"], warehouse: "WH-NEW", lotNo: "DEFAULT", locationBin: "Zone A / Shelf 1 / Bin 02", qtyOnHand: 2, receivedAt: addDays(now, -15) },
      { productId: invProds["PRT-HP-M404DN"], warehouse: "WH-QUARANTINE", lotNo: "DEFAULT", locationBin: "Zone Q / ตรวจเช็คสภาพ", qtyOnHand: 1, receivedAt: addDays(now, -5) },
      { productId: invProds["PRT-BR-MFC2715"], warehouse: "WH-NEW", lotNo: "DEFAULT", locationBin: "Zone A / Shelf 1 / Bin 03", qtyOnHand: 1, receivedAt: addDays(now, -105) }, // Dead stock > 90 days
      { productId: invProds["INK-EPS-003BK"], warehouse: "WH-INK", lotNo: "LOT-6906-A", locationBin: "Zone B / Shelf 2 / Bin 01", expiryDate: addDays(now, 25), qtyOnHand: 10, receivedAt: addDays(now, -95) }, // Near expiry FEFO!
      { productId: invProds["INK-EPS-003BK"], warehouse: "WH-INK", lotNo: "LOT-6911-B", locationBin: "Zone B / Shelf 2 / Bin 01", expiryDate: addDays(now, 310), qtyOnHand: 24, receivedAt: addDays(now, -10) },
      { productId: invProds["INK-EPS-003BK"], warehouse: "VAN-01", lotNo: "LOT-6906-A", locationBin: "รถบริการ กท-8821", expiryDate: addDays(now, 25), qtyOnHand: 4, receivedAt: addDays(now, -5) },
      { productId: invProds["TNR-HP-76A"], warehouse: "WH-INK", lotNo: "LOT-6910-A", locationBin: "Zone B / Shelf 2 / Bin 02", expiryDate: addDays(now, 180), qtyOnHand: 4, receivedAt: addDays(now, -20) }, // Low stock (< min 6)
      { productId: invProds["TNR-HP-76A"], warehouse: "VAN-01", lotNo: "LOT-6910-A", locationBin: "รถบริการ กท-8821", expiryDate: addDays(now, 180), qtyOnHand: 2, receivedAt: addDays(now, -4) },
      { productId: invProds["PRT-FUSER-M404"], warehouse: "WH-PART", lotNo: "LOT-6908-P", locationBin: "Zone C / Shelf 3 / Bin 01", expiryDate: addDays(now, 600), qtyOnHand: 2, receivedAt: addDays(now, -40) },
      { productId: invProds["PRT-FUSER-M404"], warehouse: "VAN-01", lotNo: "LOT-6908-P", locationBin: "รถบริการ กท-8821", expiryDate: addDays(now, 600), qtyOnHand: 1, receivedAt: addDays(now, -3) },
      { productId: invProds["PRT-FUSER-M404"], warehouse: "WH-DEFECTIVE", lotNo: "DEF-001", locationBin: "Zone D / รอส่งเคลมศูนย์", qtyOnHand: 1, receivedAt: addDays(now, -8) },
      { productId: invProds["TNR-BR-TN2480"], warehouse: "WH-INK", lotNo: "LOT-6909-BR", locationBin: "Zone B / Shelf 2 / Bin 03", expiryDate: addDays(now, 210), qtyOnHand: 8, receivedAt: addDays(now, -18) },
    ],
  });

  // Serial Units with S/N Timelines covering every lifecycle status
  const snSeed = [
    { serialNo: "EPS-L3250-26001", sku: "PRT-EPS-L3250", warehouse: "WH-NEW", locationBin: "Zone A / Shelf 1 / Bin 01", unitStatus: "READY_TO_SELL", grnNo: `GR-${period}-001`, poNo: `PO-${period}-001`, vendorWarrantyStart: addDays(now, -12), warrantyStatus: "NOT_SOLD" },
    { serialNo: "EPS-L3250-26002", sku: "PRT-EPS-L3250", warehouse: "WH-NEW", locationBin: "รอจัดเก็บ (Receiving Dock)", unitStatus: "READY_TO_SELL", grnNo: `GR-${period}-001`, poNo: `PO-${period}-001`, vendorWarrantyStart: addDays(now, -2), warrantyStatus: "NOT_SOLD" },
    { serialNo: "EPS-L3250-25088", sku: "PRT-EPS-L3250", warehouse: "WH-RENTAL", locationBin: "Zone R / Shelf 1 / Bin 01", unitStatus: "DEMO_SWAP", grnNo: `GR-${period}-001`, isAsset: true, assetCode: `AST-${period}-001`, warrantyStatus: "NOT_SOLD", note: "เครื่องสำรองสำหรับสลับลูกค้า (Swap Pool)" },
    { serialNo: "HP-M404-26011", sku: "PRT-HP-M404DN", warehouse: "WH-NEW", locationBin: "Zone A / Shelf 1 / Bin 02", unitStatus: "READY_TO_SELL", grnNo: `GR-${period}-002`, poNo: `PO-${period}-002`, vendorWarrantyStart: addDays(now, -15), warrantyStatus: "NOT_SOLD" },
    { serialNo: "HP-M404-26012", sku: "PRT-HP-M404DN", warehouse: "WH-NEW", locationBin: "Zone A / Shelf 1 / Bin 02", unitStatus: "READY_TO_SELL", grnNo: `GR-${period}-002`, poNo: `PO-${period}-002`, vendorWarrantyStart: addDays(now, -15), warrantyStatus: "NOT_SOLD" },
    { serialNo: "HP-M404-25099", sku: "PRT-HP-M404DN", warehouse: "WH-QUARANTINE", locationBin: "Zone Q / ตรวจเช็คสภาพ", unitStatus: "QUARANTINE", grnNo: `GR-${period}-002`, customerName: "โรงพยาบาลแกลง", warrantyStatus: "NOT_SOLD", note: "รับคืนอาการดึงกระดาษติด — รอประเมินสภาพ Quarantine" },
    { serialNo: "BR-2715-26005", sku: "PRT-BR-MFC2715", warehouse: "WH-NEW", locationBin: "Zone A / Shelf 1 / Bin 03", unitStatus: "READY_TO_SELL", grnNo: `GR-${period}-002`, vendorWarrantyStart: addDays(now, -105), warrantyStatus: "NOT_SOLD" },
    { serialNo: "HP-M404-26001", sku: "PRT-HP-M404DN", warehouse: "CUSTOMER", locationBin: "โรงพยาบาลแกลง จ.ระยอง", unitStatus: "IN_RENTAL", grnNo: `GR-${period}-001`, outboundDocNo: `DO-${period}-001`, contractNo: "CNT-RENT-6901", customerName: "โรงพยาบาลแกลง จ.ระยอง", isAsset: true, assetCode: `AST-${period}-002`, warrantyStatus: "PENDING_INSTALL", note: "ส่งมอบเครื่องเช่าแล้ว รอติดตั้งเปิดประกัน" },
    { serialNo: "EPS-L3250-25001", sku: "PRT-EPS-L3250", warehouse: "CUSTOMER", locationBin: "แผนก OPD ชั้น 2 รพ.ระยอง", unitStatus: "SOLD", grnNo: `GR-${period}-001`, outboundDocNo: `DO-${period}-002`, contractNo: `SO-${period}-001`, customerName: "โรงพยาบาลระยอง", warrantyStatus: "ACTIVE", installedDate: addDays(now, -60), installedBy: "วิชัย ศรีสุข", installLocation: "แผนก OPD ชั้น 2 รพ.ระยอง", warrantyStartDate: addDays(now, -60), warrantyEndDate: addDays(now, 670) },
  ];

  const snIds: Record<string, string> = {};
  for (const s of snSeed) {
    const { sku, ...rest } = s;
    const u = await prisma.invSerialUnit.create({ data: { ...rest, productId: invProds[sku] } });
    snIds[s.serialNo] = u.id;
    await prisma.invSerialEvent.create({
      data: {
        serialUnitId: u.id,
        eventType: "GR_IN",
        refDocNo: s.grnNo,
        fromLoc: "Supplier",
        toLoc: "WH-NEW",
        detail: `รับเครื่องเข้าคลังกลางตาม ${s.grnNo}${s.poNo ? ` (PO: ${s.poNo})` : ""}`,
        actorName: "อรทัย มั่นคง",
        createdAt: addDays(now, -20),
      },
    });
  }
  await prisma.invSerialEvent.createMany({
    data: [
      { serialUnitId: snIds["HP-M404-26001"], eventType: "FIXED_ASSET", refDocNo: `TRF-${period}-001`, fromLoc: "WH-NEW", toLoc: "WH-RENTAL", detail: "อนุมัติโอนเข้า Rental Pool แปลงเป็น Fixed Asset (FA-6912-001)", actorName: "คุณมาลี หัวหน้าบัญชี", createdAt: addDays(now, -10) },
      { serialUnitId: snIds["HP-M404-26001"], eventType: "RENTAL", refDocNo: `DO-${period}-001`, fromLoc: "WH-RENTAL", toLoc: "โรงพยาบาลแกลง จ.ระยอง", detail: "ส่งมอบเครื่องเช่าตามสัญญา CNT-RENT-6901 (รอติดตั้งเปิดประกัน)", actorName: "อรทัย มั่นคง", createdAt: addDays(now, -3) },
      { serialUnitId: snIds["EPS-L3250-25001"], eventType: "INSTALL_WARRANTY", refDocNo: `DO-${period}-002`, fromLoc: "WH-NEW", toLoc: "รพ.ระยอง", detail: "ติดตั้งเครื่องและเปิดรับประกัน 24 เดือน ณ แผนก OPD ชั้น 2", actorName: "วิชัย ศรีสุข", createdAt: addDays(now, -60) },
    ],
  });

  // Put-away Task Pending
  await prisma.invPutAwayTask.create({
    data: {
      grnNo: `GR-${period}-001`,
      poNo: `PO-${period}-001`,
      productId: invProds["PRT-EPS-L3250"],
      warehouse: "WH-NEW",
      qty: 1,
      serialList: "EPS-L3250-26002",
      suggestedLocation: "Zone A / Shelf 1 / Bin 01",
      status: "PENDING",
    },
  });

  // Transfer Order Pending Fixed Asset Approval + Completed Van Stock Replenish
  await prisma.invTransferOrder.createMany({
    data: [
      {
        transferNo: `TRF-${period}-001`,
        transferType: "RENTAL_FIXED_ASSET",
        fromWarehouse: "WH-NEW",
        toWarehouse: "WH-RENTAL",
        productId: invProds["PRT-HP-M404DN"],
        productSku: "PRT-HP-M404DN",
        productName: "เครื่องปริ้นเตอร์เลเซอร์ HP LaserJet Pro M404dn",
        qty: 1,
        serialNos: "HP-M404-26012",
        fixedAssetRequested: true,
        status: "PENDING_APPROVAL",
        requestedBy: "อรทัย มั่นคง",
        note: "ขออนุมัติเปลี่ยนสถานะสินค้าคงเหลือ → Fixed Asset สำหรับปล่อยเช่า รพ.ระยอง",
      },
      {
        transferNo: `TRF-${period}-002`,
        transferType: "VAN_REPLENISH",
        fromWarehouse: "WH-INK",
        toWarehouse: "VAN-01",
        productId: invProds["TNR-HP-76A"],
        productSku: "TNR-HP-76A",
        productName: "ตลับโทนเนอร์ HP 76A (CF276A) สีดำแท้",
        qty: 2,
        lotNo: "LOT-6910-A",
        fixedAssetRequested: false,
        status: "COMPLETED",
        requestedBy: "วิชัย ศรีสุข",
        approvedBy: "อรทัย มั่นคง",
        note: "เบิกเติมโทนเนอร์สำรองขึ้นรถช่าง วิชัย ศรีสุข",
      },
    ],
  });

  // Outbound Docs (Rental + Sale + Service Job)
  await prisma.invOutboundDoc.create({
    data: {
      docNo: `DO-${period}-001`,
      contractNo: "CNT-RENT-6901",
      outboundType: "RENTAL",
      customerName: "โรงพยาบาลแกลง จ.ระยอง",
      contactName: "คุณสมชาย ฝ่ายพัสดุ",
      subTotal: 8900,
      vatAmount: 0,
      totalAmount: 8900,
      status: "ISSUED",
      createdBy: "อรทัย มั่นคง",
      items: {
        create: [{ productId: invProds["PRT-HP-M404DN"], warehouse: "WH-RENTAL", qty: 1, unitPrice: 8900, amount: 8900, serialNos: "HP-M404-26001" }],
      },
    },
  });

  await prisma.invOutboundDoc.create({
    data: {
      docNo: `JOB-${period}-001`,
      jobOrderNo: "SVC-6912-018",
      targetSerialNo: "HP-M404-26001",
      outboundType: "SERVICE_JOB",
      customerName: "โรงพยาบาลแกลง จ.ระยอง",
      subTotal: 2450,
      vatAmount: 0,
      totalAmount: 2450,
      status: "COMPLETED",
      createdBy: "วิชัย ศรีสุข",
      note: "เปลี่ยนโทนเนอร์หน้างาน ตัดจากรถช่าง VAN-01",
      items: {
        create: [{ productId: invProds["TNR-HP-76A"], warehouse: "VAN-01", qty: 1, unitPrice: 2450, amount: 2450, lotNo: "LOT-6910-A" }],
      },
    },
  });

  // Return & Swap (Quarantine) + Supplier RMA Claim
  await prisma.invReturnRma.createMany({
    data: [
      {
        docNo: `RET-${period}-001`,
        recordType: "CUSTOMER_RETURN_SWAP",
        serialNo: "HP-M404-25099",
        swapSerialNo: "EPS-L3250-25088",
        productSku: "PRT-HP-M404DN",
        productName: "เครื่องปริ้นเตอร์เลเซอร์ HP LaserJet Pro M404dn",
        qty: 1,
        partyName: "โรงพยาบาลแกลง จ.ระยอง",
        reason: "เครื่องดึงกระดาษติดบ่อย รับคืนเข้าคลังรอตรวจสภาพ (Quarantine)",
        disposition: "QUARANTINE",
        status: "OPEN",
        actorName: "วิชัย ศรีสุข",
      },
      {
        docNo: `RMA-${period}-001`,
        recordType: "SUPPLIER_RMA",
        serialNo: "FUSER-DEF-991",
        productSku: "PRT-FUSER-M404",
        productName: "ชุดความร้อน Fuser Kit HP M404 / M428 (RM2-2585)",
        qty: 1,
        partyName: "ศูนย์บริการ HP Thailand (RMA)",
        reason: "ฟิล์มความร้อนขาดในระยะประกันศูนย์ แยกเข้าคลังของเสียรอส่งเคลม",
        disposition: "DEFECTIVE",
        status: "WAITING_SEND",
        actorName: "อรทัย มั่นคง",
      },
    ],
  });

  // Stock Cards (ใบฟ้า)
  await prisma.invStockCard.createMany({
    data: [
      { cardNo: `SC-${period}-001`, productId: invProds["PRT-EPS-L3250"], warehouse: "WH-NEW", moveType: "GRN_IN", qtyIn: 3, qtyOut: 0, balanceAfter: 3, unitCost: 4600, serialList: "EPS-L3250-26001, EPS-L3250-26002, EPS-L3250-25001", refDocNo: `GR-${period}-001 (PO: PO-${period}-001)`, note: "รับเครื่องใหม่เข้าคลัง", actorName: "อรทัย มั่นคง", createdAt: addDays(now, -12) },
      { cardNo: `SC-${period}-002`, productId: invProds["TNR-HP-76A"], warehouse: "WH-INK", moveType: "TRANSFER_OUT", qtyIn: 0, qtyOut: 2, balanceAfter: 4, unitCost: 2450, lotNo: "LOT-6910-A", refDocNo: `TRF-${period}-002`, note: "เบิกเติมขึ้นรถช่าง VAN-01", actorName: "อรทัย มั่นคง", createdAt: addDays(now, -4) },
      { cardNo: `SC-${period}-003`, productId: invProds["TNR-HP-76A"], warehouse: "VAN-01", moveType: "SERVICE_OUT", qtyIn: 0, qtyOut: 1, balanceAfter: 2, unitCost: 2450, lotNo: "LOT-6910-A", refDocNo: "SVC-6912-018", note: "ตัดจ่ายหน้างานซ่อม รพ.แกลง", actorName: "วิชัย ศรีสุข", createdAt: addDays(now, -1) },
      { cardNo: `SC-${period}-004`, productId: invProds["PRT-HP-M404DN"], warehouse: "WH-QUARANTINE", moveType: "RETURN_IN", qtyIn: 1, qtyOut: 0, balanceAfter: 1, unitCost: 8900, serialList: "HP-M404-25099", refDocNo: `RET-${period}-001`, note: "รับคืนเครื่องเสียเข้า Quarantine", actorName: "วิชัย ศรีสุข", createdAt: addDays(now, -1) },
    ],
  });

  // Stock Count (1 Pending Approval with Variance to demo Approval Flow!)
  await prisma.invStockCount.createMany({
    data: [
      {
        countNo: `CNT-${period}-001`,
        countType: "CYCLE",
        warehouse: "WH-INK",
        productId: invProds["INK-EPS-003BK"],
        productSku: "INK-EPS-003BK",
        productName: "หมึกพิมพ์แท้ Epson 003 สีดำ (65 ml.)",
        barcodeUsed: "CMP-000004",
        systemQty: 34,
        countedQty: 33,
        variance: -1,
        costImpact: -185,
        approvalStatus: "PENDING_APPROVAL",
        adjusted: false,
        note: "ตรวจนับ Cycle Count พบขวดหมึกรั่วซึม 1 ขวด รอหัวหน้าอนุมัติปรับยอดส่งบัญชี",
        countedBy: "อรทัย มั่นคง",
      },
      {
        countNo: `CNT-${period}-002`,
        countType: "CYCLE",
        warehouse: "VAN-01",
        productId: invProds["TNR-HP-76A"],
        productSku: "TNR-HP-76A",
        productName: "ตลับโทนเนอร์ HP 76A (CF276A) สีดำแท้",
        barcodeUsed: "CMP-000005",
        systemQty: 2,
        countedQty: 2,
        variance: 0,
        costImpact: 0,
        approvalStatus: "NO_VARIANCE",
        adjusted: false,
        note: "ตรวจนับคลังรถช่างวิชัย ยอดตรง 100%",
        countedBy: "วิชัย ศรีสุข",
      },
    ],
  });

  // ───────────────────────── Customer Service & Field Service (M1 - M6) Seed Data ─────────────────────────
  const csCust1 = await prisma.csCustomer.create({
    data: {
      code: "CUST-001",
      companyName: "โรงพยาบาลแกลง",
      branchName: "อาคารผู้ป่วยนอก (OPD)",
      address: "184 ถ.สุขุมวิท ต.ทางเกวียน อ.แกลง จ.ระยอง 21110",
      gpsLatLng: "12.7812, 101.6524",
      zone: "ภาคตะวันออก (ระยอง-ชลบุรี)",
      contactName: "คุณสมชาย ฝ่ายพัสดุ",
      phone: "038-671-111",
      lineId: "@klaeng-hosp",
    },
  });
  const csCust2 = await prisma.csCustomer.create({
    data: {
      code: "CUST-002",
      companyName: "โรงพยาบาลระยอง",
      branchName: "แผนก OPD ชั้น 2",
      address: "138 ถ.สุขุมวิท ต.ท่าประดู่ อ.เมือง จ.ระยอง 21000",
      gpsLatLng: "12.6815, 101.2788",
      zone: "ภาคตะวันออก (ระยอง-ชลบุรี)",
      contactName: "คุณวรรณา เวชระเบียน",
      phone: "038-611-104",
      lineId: "@rayong-hosp",
    },
  });
  const csCust3 = await prisma.csCustomer.create({
    data: {
      code: "CUST-003",
      companyName: "บริษัท สยามเมดิคอล กรุ๊ป จำกัด",
      branchName: "สำนักงานใหญ่ พระราม 9",
      address: "99/18 ถ.พระราม 9 แขวงห้วยขวาง เขตห้วยขวาง กทม. 10310",
      gpsLatLng: "13.7563, 100.5651",
      zone: "กรุงเทพฯ และปริมณฑล",
      contactName: "คุณปิยะนุช ธุรการ",
      phone: "02-645-8899",
      lineId: "@siammed-hq",
    },
  });

  const csMc1 = await prisma.csMachineContract.create({
    data: {
      machineCode: "MC-001",
      serialNo: "HP-M404-26001",
      productSku: "PRT-HP-M404DN",
      modelName: "เครื่องปริ้นเตอร์เลเซอร์ HP LaserJet Pro M404dn",
      customerId: csCust1.id,
      contractNo: "CNT-RENT-6901",
      contractType: "RENTAL",
      warrantyStart: addDays(now, -30),
      warrantyEnd: addDays(now, 1065),
      pmCycleMonths: 3,
      nextPmDate: addDays(now, 12),
      countpageDay: 25,
      lastBwMeter: 18420,
      lastColorMeter: 0,
      bwRate: 0.35,
      colorRate: 0,
      qrCode: "QR-CS-HP-M404-26001",
      status: "ACTIVE",
    },
  });
  const csMc2 = await prisma.csMachineContract.create({
    data: {
      machineCode: "MC-002",
      serialNo: "EPS-L3250-25001",
      productSku: "PRT-EPS-L3250",
      modelName: "เครื่องปริ้นเตอร์ Epson EcoTank L3250 Wi-Fi All-in-One",
      customerId: csCust2.id,
      contractNo: `SO-${period}-001`,
      contractType: "PMA",
      warrantyStart: addDays(now, -60),
      warrantyEnd: addDays(now, 670),
      pmCycleMonths: 3,
      nextPmDate: addDays(now, 5),
      countpageDay: 25,
      lastBwMeter: 9650,
      lastColorMeter: 2410,
      bwRate: 0.3,
      colorRate: 2.2,
      qrCode: "QR-CS-EPS-L3250-25001",
      status: "ACTIVE",
    },
  });
  const csMc3 = await prisma.csMachineContract.create({
    data: {
      machineCode: "MC-003",
      serialNo: "BR-2715-25901",
      productSku: "PRT-BR-MFC2715",
      modelName: "เครื่องปริ้นเตอร์ Brother MFC-L2715DW มัลติฟังก์ชัน",
      customerId: csCust3.id,
      contractNo: "CNT-RENT-6908",
      contractType: "RENTAL",
      warrantyStart: addDays(now, -90),
      warrantyEnd: addDays(now, 640),
      pmCycleMonths: 2,
      nextPmDate: addDays(now, 3),
      countpageDay: 28,
      lastBwMeter: 24100,
      lastColorMeter: 0,
      bwRate: 0.32,
      colorRate: 0,
      qrCode: "QR-CS-BR-2715-25901",
      status: "ACTIVE",
    },
  });

  const csTech1 = await prisma.csTechnician.create({
    data: {
      techCode: "TECH-01",
      name: "วิชัย ศรีสุข",
      phone: "081-555-0101",
      skills: "ซ่อม, ติดตั้ง, PMA, Countpage",
      zone: "ภาคตะวันออก (ระยอง-ชลบุรี)",
      vanWarehouse: "VAN-01",
    },
  });
  const csTech2 = await prisma.csTechnician.create({
    data: {
      techCode: "TECH-02",
      name: "ธนพล แก้วมณี",
      phone: "089-555-0202",
      skills: "ติดตั้ง, ซ่อม, ทดสอบเครื่อง",
      zone: "กรุงเทพฯ และปริมณฑล",
      vanWarehouse: "VAN-02",
    },
  });
  const csTech3 = await prisma.csTechnician.create({
    data: {
      techCode: "TECH-03",
      name: "สมชาย ใจดี",
      phone: "086-555-0303",
      skills: "Helpdesk, IT Network, ซ่อม",
      zone: "กรุงเทพฯ และปริมณฑล",
      vanWarehouse: "VAN-02",
    },
  });

  const thFullYear = now.getFullYear() + 543;
  const curBillingMonth = `${thFullYear}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  await prisma.csTicket.createMany({
    data: [
      {
        ticketNo: `CS-${period}-001`,
        channel: "LINE_QR",
        jobType: "REPAIR",
        priority: "URGENT",
        customerId: csCust1.id,
        machineId: csMc1.id,
        serialNo: csMc1.serialNo,
        issueSummary: "พิมพ์แล้วมีรอยดำเป็นเส้นแนวตั้ง และขึ้นไฟเตือน Toner Low (ลูกค้าสแกน QR หน้าเครื่อง)",
        status: "OPEN",
        slaTargetHours: 2,
        openedAt: new Date(now.getTime() - 45 * 60000),
        createdBy: "ลูกค้า (LINE OA / QR)",
      },
      {
        ticketNo: `CS-${period}-002`,
        channel: "CALL",
        jobType: "INSTALL",
        priority: "HIGH",
        customerId: csCust3.id,
        technicianId: csTech2.id,
        scheduledDate: now,
        scheduledSlot: "09:00 - 12:00",
        issueSummary: "ติดตั้งเครื่องปริ้นเตอร์ใหม่จากคลัง (เบิก WH-NEW) พร้อมสอนใช้งานฝ่ายบัญชีและเปิดรับประกัน",
        status: "ON_SITE",
        slaTargetHours: 4,
        openedAt: addDays(now, -1),
        travelStartedAt: new Date(now.getTime() - 90 * 60000),
        checkedInAt: new Date(now.getTime() - 35 * 60000),
        checkedInGps: "13.7563, 100.5651",
        createdBy: "เจ้าหน้าที่ CS",
      },
      {
        ticketNo: `CS-${period}-003`,
        channel: "AUTO_PLAN",
        jobType: "COUNTPAGE",
        priority: "NORMAL",
        customerId: csCust2.id,
        machineId: csMc2.id,
        serialNo: csMc2.serialNo,
        technicianId: csTech1.id,
        scheduledDate: now,
        scheduledSlot: "13:00 - 16:00",
        issueSummary: `จดมิเตอร์ Countpage ประจำเดือน ${curBillingMonth} — รพ.ระยอง`,
        status: "DISPATCHED",
        slaTargetHours: 8,
        openedAt: addDays(now, -1),
        createdBy: "ระบบ Auto-Plan",
      },
      {
        ticketNo: `CS-${period}-004`,
        channel: "CALL",
        jobType: "REPAIR",
        priority: "HIGH",
        customerId: csCust2.id,
        machineId: csMc2.id,
        serialNo: csMc2.serialNo,
        technicianId: csTech1.id,
        scheduledDate: now,
        scheduledSlot: "09:00 - 12:00",
        issueSummary: "หัวพิมพ์สีดำขาดเส้น สั่งล้างหัวพิมพ์แล้วไม่หาย (เตรียมเปลี่ยนหมึกจาก VAN-01)",
        status: "EN_ROUTE",
        slaTargetHours: 4,
        openedAt: new Date(now.getTime() - 120 * 60000),
        travelStartedAt: new Date(now.getTime() - 25 * 60000),
        createdBy: "เจ้าหน้าที่ CS",
      },
      {
        ticketNo: `CS-${period}-005`,
        channel: "AUTO_PLAN",
        jobType: "PMA",
        priority: "NORMAL",
        customerId: csCust3.id,
        machineId: csMc3.id,
        serialNo: csMc3.serialNo,
        technicianId: csTech3.id,
        scheduledDate: addDays(now, -2),
        scheduledSlot: "09:00 - 12:00",
        issueSummary: "บำรุงรักษาตามรอบ PMA ไตรมาส 4 — ทำความสะอาดลูกยางดึงกระดาษและชุดความร้อน",
        status: "COMPLETED",
        slaTargetHours: 8,
        openedAt: addDays(now, -3),
        travelStartedAt: addDays(now, -2),
        checkedInAt: addDays(now, -2),
        checkedInGps: "13.7563, 100.5651",
        checkedOutAt: addDays(now, -2),
        completedAt: addDays(now, -2),
        eformData: JSON.stringify({
          formCode: "1.5",
          cleanedRoller: true,
          checkedFuser: true,
          checkedDrum: true,
          wearingPartsNote: "ลูกยางดึงกระดาษเริ่มสึก แนะนำเปลี่ยนรอบหน้า",
        }),
        customerSignedBy: "คุณปิยะนุช ธุรการ",
        signedAt: addDays(now, -2),
        createdBy: "ระบบ Auto-Plan",
      },
      {
        ticketNo: `CS-${period}-006`,
        channel: "CALL",
        jobType: "HELPDESK",
        priority: "LOW",
        customerId: csCust1.id,
        machineId: csMc1.id,
        serialNo: csMc1.serialNo,
        issueSummary: "พนักงานแผนกใหม่เพิ่ม Printer Network บน Windows 11 ไม่ได้",
        status: "CLOSED",
        slaTargetHours: 4,
        openedAt: addDays(now, -4),
        completedAt: addDays(now, -4),
        eformData: JSON.stringify({
          formCode: "1.6",
          reportedSymptom: "เพิ่ม Printer Network ไม่ได้",
          remoteSteps: "รีโมตผ่าน AnyDesk ติดตั้ง HP Universal Driver PCL6 และตั้งค่า TCP/IP Port 192.168.10.45 ทดสอบพิมพ์ผ่านเรียบร้อย",
          durationMinutes: 18,
          resolvedBy: "สมชาย ใจดี (Helpdesk)",
        }),
        createdBy: "เจ้าหน้าที่ CS",
      },
    ],
  });

  await prisma.csCountpageLog.createMany({
    data: [
      {
        billingMonth: curBillingMonth,
        machineId: csMc1.id,
        ticketNo: `CS-${period}-000`,
        prevBw: 13200,
        currBw: 18420,
        usedBw: 5220,
        prevColor: 0,
        currColor: 0,
        usedColor: 0,
        estimatedAmount: 1827,
        meterPhotoFile: "meter-hp-m404-26001.jpg",
        recordedBy: "วิชัย ศรีสุข",
        recordedAt: addDays(now, -5),
      },
      {
        billingMonth: curBillingMonth,
        machineId: csMc3.id,
        ticketNo: `CS-${period}-005`,
        prevBw: 19800,
        currBw: 24100,
        usedBw: 4300,
        prevColor: 0,
        currColor: 0,
        usedColor: 0,
        estimatedAmount: 1376,
        meterPhotoFile: "meter-br-2715-25901.jpg",
        recordedBy: "ธนพล แก้วมณี",
        recordedAt: addDays(now, -2),
      },
    ],
  });

  await prisma.csWorkshopClaim.createMany({
    data: [
      {
        docNo: `WKS-${period}-001`,
        claimType: "INTERNAL_WORKSHOP",
        ticketNo: `CS-${period}-001`,
        customerName: "โรงพยาบาลแกลง",
        serialNo: "HP-M404-25099",
        modelName: "เครื่องปริ้นเตอร์เลเซอร์ HP LaserJet Pro M404dn",
        loanerSerialNo: "EPS-L3250-25088",
        pickupCondition: "ตัวเครื่องครบ สายไฟ + ถาดกระดาษ มีรอยขีดข่วนฝาบนเล็กน้อย",
        status: "REPAIRING",
        assignedTech: "วิชัย ศรีสุข",
        partsUsed: "ชุดความร้อน Fuser Kit RM2-2585 + ลูกยาง Pickup Roller",
        dueDate: addDays(now, 3),
        note: "กำลังเปลี่ยนชุดความร้อนและเตรียมเข้าคิวทดสอบ QC 50 แผ่น",
        createdBy: "วิชัย ศรีสุข",
      },
      {
        docNo: `CLM-${period}-001`,
        claimType: "PARTNER_CLAIM",
        ticketNo: `CS-${period}-001`,
        customerName: "โรงพยาบาลแกลง",
        serialNo: "FUSER-DEF-991",
        modelName: "ชุดความร้อน Fuser Kit HP M404 / M428 (RM2-2585)",
        partnerName: "ศูนย์บริการ HP Thailand (RMA Partner)",
        status: "SENT_PARTNER",
        dueDate: addDays(now, -3),
        note: "ส่งเคลมศูนย์ HP Thailand เกินกำหนด 3 วัน — ต้องเร่งติดตามสถานะ Partner",
        createdBy: "เจ้าหน้าที่ CS",
      },
    ],
  });

  await prisma.counter.createMany({
    data: [
      { key: `REQ-${period}`, value: reqSeq },
      { key: `PAY-${period}`, value: paySeq },
      { key: `BATCH-${period}`, value: batchSeq },
      { key: `PR-${period}`, value: 4 },
      { key: `PO-${period}`, value: 2 },
      { key: `GR-${period}`, value: 1 },
      { key: "VENDOR", value: vendorsData.length },
      { key: `OFF-${period}`, value: 2 },
      { key: `GP-${period}`, value: 2 },
      { key: `REP-${period}`, value: 2 },
      { key: "OFFICE_CON", value: consumablesData.length },
      { key: "OFFICE_AST_CAT", value: assetCatsData.length },
      { key: "OFFICE_AST", value: assetsData.length },
      { key: "HR_EMP", value: hrEmployeesSeed.length },
      { key: `LV-${period}`, value: 3 },
      { key: `OT-${period}`, value: 3 },
      { key: "INV_BARCODE", value: invProductsData.length },
      { key: `INV_GR-${period}`, value: 2 },
      { key: `INV_DO-${period}`, value: 2 },
      { key: `INV_SO-${period}`, value: 1 },
      { key: `INV_JOB-${period}`, value: 1 },
      { key: `INV_TRF-${period}`, value: 2 },
      { key: `INV_FA-${period}`, value: 1 },
      { key: `INV_RET-${period}`, value: 1 },
      { key: `INV_RMA-${period}`, value: 1 },
      { key: `INV_SC-${period}`, value: 4 },
      { key: `INV_CNT-${period}`, value: 2 },
      { key: `INV_AST-${period}`, value: 2 },
      { key: "CS_CUST", value: 3 },
      { key: "CS_MC", value: 3 },
      { key: "CS_TECH", value: 3 },
      { key: `CS_CS-${period}`, value: 6 },
      { key: `CS_WKS-${period}`, value: 1 },
      { key: `CS_CLM-${period}`, value: 1 },
    ],
  });

  console.log(`Seeded ${reqSeq} requests, ${paySeq} payments, ${batchSeq} batches + Procurement + Office + HR + 8-Module Inventory + Customer Service (M1-M6)`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
