/**
 * สถานะและค่าคงที่ของ Accounting Center
 *
 * Request Status  : PENDING_REVIEW → PENDING_APPROVAL → PENDING_PAYMENT → PAYING → PAID / PENDING_CLEARING → COMPLETED
 *                   (RETURNED / REJECTED เป็นทางออกจากขั้นตรวจสอบ)
 * Payment Status  : PENDING → PREPARING → AWAITING_CONFIRM → PAID   (FAILED → กลับเข้าคิว PENDING ได้โดยไม่ต้องอนุมัติใหม่)
 */

export type Tone = "orange" | "blue" | "green" | "red" | "gray" | "purple" | "amber";

export const REQUEST_STATUS = {
  ADMIN_REVIEW: { label: "รอหัวหน้าอนุมัติ (Admin)", tone: "amber" },
  PENDING_REVIEW: { label: "รอตรวจสอบ", tone: "orange" },
  PENDING_APPROVAL: { label: "รออนุมัติ", tone: "amber" },
  RETURNED: { label: "ส่งกลับแก้ไข", tone: "purple" },
  REJECTED: { label: "ไม่อนุมัติ", tone: "red" },
  CANCELLED: { label: "ยกเลิก", tone: "gray" },
  PENDING_PAYMENT: { label: "รอจ่ายเงิน", tone: "blue" },
  PAYING: { label: "กำลังจ่าย", tone: "blue" },
  PAID: { label: "จ่ายสำเร็จ", tone: "green" },
  PENDING_CLEARING: { label: "รอเคลียร์บิล", tone: "amber" },
  CLEARING_SUBMITTED: { label: "ส่งบิลเคลียร์แล้ว (รอบัญชีตรวจ)", tone: "blue" },
  COMPLETED: { label: "ปิดรายการ", tone: "gray" },
} as const satisfies Record<string, { label: string; tone: Tone }>;

export type RequestStatus = keyof typeof REQUEST_STATUS;

export const PAYMENT_STATUS = {
  PENDING: { label: "รอจ่ายเงิน", tone: "orange" },
  PREPARING: { label: "เตรียมจ่าย", tone: "blue" },
  AWAITING_CONFIRM: { label: "รอยืนยันการจ่าย", tone: "amber" },
  PAID: { label: "จ่ายสำเร็จ", tone: "green" },
  FAILED: { label: "จ่ายไม่สำเร็จ", tone: "red" },
  CANCELLED: { label: "ยกเลิก", tone: "gray" },
} as const satisfies Record<string, { label: string; tone: Tone }>;

export type PaymentStatus = keyof typeof PAYMENT_STATUS;

export const PAYMENT_METHOD: Record<string, string> = {
  BANK_TRANSFER: "โอนเงิน",
  CHEQUE: "เช็ค",
  CASH: "เงินสด",
};

export const SOURCE_SYSTEMS: { code: string; name: string }[] = [
  { code: "PETTY_CASH", name: "เงินสดย่อย" },
  { code: "BUDGET_SITE", name: "Budget Site" },
  { code: "BUDGET_TRIP", name: "Budget Trip" },
  { code: "GENERAL_EXPENSE", name: "ค่าใช้จ่ายทั่วไป" },
  { code: "TELEPHONE", name: "ค่าโทรศัพท์" },
  { code: "EASY_PASS", name: "Easy Pass" },
  { code: "UTILITIES", name: "ค่าน้ำ / ค่าไฟ" },
  { code: "PROCUREMENT", name: "จัดซื้อ (AP)" },
];

export const STAGE_LABEL: Record<string, string> = {
  SOURCE: "ระบบต้นทาง",
  DEPARTMENT: "หัวหน้าแผนก",
  MANAGEMENT: "ผู้บริหาร",
  ACCOUNTING_REVIEW: "บัญชีตรวจสอบ",
  FINAL_APPROVAL: "บัญชีอนุมัติขั้นสุดท้าย",
  PAYMENT: "ฝ่ายการเงิน",
  CLEARING: "เคลียร์เงินทดรอง",
};

export const ACTION_LABEL: Record<string, string> = {
  SUBMITTED: "สร้างคำขอ",
  APPROVED: "อนุมัติส่งต่อบัญชี",
  RECEIVED: "ส่งเข้าบัญชี",
  RESUBMITTED: "แก้ไขและส่งใหม่",
  REVIEW_PASSED: "ตรวจสอบผ่าน",
  RETURNED: "ส่งกลับแก้ไข",
  REJECTED: "ไม่อนุมัติ",
  CANCELLED: "ผู้ขอเบิกยกเลิกคำขอ",
  FINAL_APPROVED: "อนุมัติจ่าย",
  BATCHED: "จัดเข้ารอบจ่าย",
  SENT_TO_BANK: "ส่งรายการโอน",
  PAID: "ยืนยันจ่ายเงิน",
  PAYMENT_FAILED: "จ่ายไม่สำเร็จ",
  REQUEUED: "กลับเข้าคิวจ่าย",
  CLEARING_SUBMITTED: "ผู้เบิกส่งหลักฐานเคลียร์บิล",
  CLEARED: "เคลียร์เงินเรียบร้อย",
};

/** Checklist ที่บัญชีต้องตรวจก่อนกด "ตรวจสอบผ่าน" */
export const REVIEW_CHECKLIST: { key: string; label: string }[] = [
  { key: "amount", label: "ความถูกต้องของยอดเงิน" },
  { key: "documents", label: "เอกสารประกอบการเบิกครบถ้วน" },
  { key: "beneficiary", label: "ข้อมูลผู้รับเงิน / เลขบัญชีธนาคาร" },
  { key: "expenseCode", label: "รหัสค่าใช้จ่าย / ผังบัญชี" },
  { key: "budget", label: "อยู่ในงบประมาณที่ได้รับอนุมัติ" },
  { key: "tax", label: "ภาษี VAT / WHT (ถ้าเกี่ยวข้อง)" },
  { key: "priorApproval", label: "ผ่านการอนุมัติจากหน่วยงานก่อนหน้า" },
];

/** ขั้นตอนที่แสดงใน stepper (ตาม CI เดิม) */
export const STEPPER = [
  { key: "submitted", label: "ยื่นคำร้องแล้ว" },
  { key: "review", label: "รอการตรวจสอบ" },
  { key: "approval", label: "รอการอนุมัติ" },
  { key: "payment", label: "รอการโอนเงิน" },
  { key: "done", label: "เสร็จสิ้น" },
];

export const STEPPER_ADVANCE = [
  { key: "submitted", label: "ยื่นคำร้องแล้ว" },
  { key: "review", label: "ตรวจสอบเอกสาร" },
  { key: "approval", label: "รอการอนุมัติ" },
  { key: "payment", label: "รอการโอนเงิน" },
  { key: "clearing", label: "แนบบิล / คืนเงิน" },
  { key: "done", label: "เสร็จสิ้น" },
];

export function stepIndex(status: string, isAdvance = false): number {
  if (isAdvance) {
    switch (status) {
      case "ADMIN_REVIEW":
        return 0;
      case "PENDING_REVIEW":
      case "RETURNED":
      case "REJECTED":
      case "CANCELLED":
        return 1;
      case "PENDING_APPROVAL":
        return 2;
      case "PENDING_PAYMENT":
      case "PAYING":
        return 3;
      case "PENDING_CLEARING":
      case "CLEARING_SUBMITTED":
        return 4;
      default:
        return 5; // PAID, COMPLETED
    }
  }
  switch (status) {
    case "ADMIN_REVIEW":
      return 0;
    case "PENDING_REVIEW":
    case "RETURNED":
    case "REJECTED":
    case "CANCELLED":
      return 1;
    case "PENDING_APPROVAL":
      return 2;
    case "PENDING_PAYMENT":
    case "PAYING":
      return 3;
    default:
      return 4; // PAID, PENDING_CLEARING, CLEARING_SUBMITTED, COMPLETED
  }
}

// ───────────────────────── Procurement Statuses ─────────────────────────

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

// ───────────────────────── Office Requisition & Asset Enums (M1–M7) ─────────────────────────

export const OFFICE_ROLES: Record<string, { label: string; desc: string; cls: string }> = {
  EMPLOYEE: { label: "Employee (ผู้เบิก/แจ้งซ่อม)", desc: "เบิกวัสดุ/ทรัพย์สิน และแจ้งซ่อม", cls: "bg-slate-100 text-slate-700" },
  APPROVER: { label: "Approver (หัวหน้า/ผู้อนุมัติ)", desc: "อนุมัติใบเบิกภายในและ Gate Pass", cls: "bg-sky-50 text-sky-700" },
  ADMIN_STOCK: { label: "Admin/Stock (ธุรการคลัง)", desc: "รับเข้า/ปรับสต็อก จ่ายของ และรับคืน", cls: "bg-emerald-50 text-emerald-700" },
  TECHNICIAN: { label: "Technician (ช่าง/IT)", desc: "รับงานซ่อม อัปเดตสถานะ และจ่ายเครื่องสำรอง", cls: "bg-indigo-50 text-indigo-700" },
  SECURITY: { label: "Security (รปภ. จุดตรวจ)", desc: "สแกน QR Gate Pass ตรวจของออก-เข้า", cls: "bg-amber-50 text-amber-800" },
};

export const OFFICE_ASSET_STATUS: Record<string, { label: string; cls: string }> = {
  AVAILABLE: { label: "พร้อมเบิก", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  RESERVED: { label: "ติดจองรออนุมัติ", cls: "border-amber-200 bg-amber-50 text-amber-800" },
  IN_USE: { label: "อยู่กับพนักงาน", cls: "border-sky-200 bg-sky-50 text-sky-700" },
  EXTERNAL_USE: { label: "นำออกภายนอก", cls: "border-indigo-200 bg-indigo-50 text-indigo-700" },
  UNDER_REPAIR: { label: "ส่งซ่อม", cls: "border-orange-200 bg-orange-50 text-orange-700" },
  DAMAGED: { label: "ชำรุด", cls: "border-rose-200 bg-rose-50 text-rose-700" },
  DISPOSED: { label: "จำหน่ายออก", cls: "border-slate-200 bg-slate-100 text-slate-500" },
};

export const OFFICE_REQ_STATUS: Record<string, { label: string; cls: string }> = {
  DRAFT: { label: "ร่าง", cls: "border-slate-200 bg-slate-50 text-slate-600" },
  PENDING_APPROVAL: { label: "รออนุมัติ", cls: "border-amber-200 bg-amber-50 text-amber-800" },
  APPROVED: { label: "อนุมัติแล้ว", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  ISSUED: { label: "จ่ายของแล้ว", cls: "border-sky-200 bg-sky-50 text-sky-700" },
  PARTIAL_RETURNED: { label: "คืนบางส่วน", cls: "border-indigo-200 bg-indigo-50 text-indigo-700" },
  RETURNED: { label: "รับคืนครบแล้ว", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  OVERDUE: { label: "เลยกำหนดคืน", cls: "border-rose-300 bg-rose-50 text-rose-700 font-bold" },
  REJECTED: { label: "ไม่อนุมัติ", cls: "border-rose-200 bg-rose-50 text-rose-700" },
  CANCELLED: { label: "ยกเลิก", cls: "border-slate-200 bg-slate-100 text-slate-500" },
};

export const OFFICE_REPAIR_STATUS: Record<string, { label: string; cls: string }> = {
  OPEN: { label: "เปิดใบซ่อม", cls: "border-amber-200 bg-amber-50 text-amber-800" },
  ASSIGNED: { label: "จ่ายงานช่างแล้ว", cls: "border-sky-200 bg-sky-50 text-sky-700" },
  IN_PROGRESS: { label: "กำลังซ่อม", cls: "border-blue-200 bg-blue-50 text-brand-700" },
  WAITING_PARTS: { label: "รออะไหล่", cls: "border-orange-200 bg-orange-50 text-orange-700" },
  EXTERNAL_VENDOR: { label: "ส่งซ่อมภายนอก", cls: "border-purple-200 bg-purple-50 text-purple-700" },
  COMPLETED: { label: "ซ่อมเสร็จแล้ว", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  CLOSED: { label: "ปิดงานแล้ว", cls: "border-slate-200 bg-slate-100 text-slate-600" },
};

export const OFFICE_PRIORITY: Record<string, { label: string; cls: string }> = {
  LOW: { label: "ต่ำ", cls: "bg-slate-100 text-slate-600" },
  MEDIUM: { label: "ปานกลาง", cls: "bg-amber-50 text-amber-700" },
  HIGH: { label: "ด่วนมาก", cls: "bg-rose-50 text-rose-700 font-bold" },
};

// ───────────────────────── HR & บุคลากร Statuses ─────────────────────────

export const HR_EMPLOYMENT_STATUS: Record<string, { label: string; short: string; cls: string }> = {
  FULL_TIME: { label: "ประจำ (Full-Time)", short: "Active Employee / พนักงานประจำ", cls: "border-sky-200 bg-sky-50 text-sky-700" },
  PROBATION: { label: "ทดลองงาน (Probation)", short: "ทดลองงาน", cls: "border-amber-200 bg-amber-50 text-amber-700" },
  CONTRACT: { label: "สัญญาจ้าง (Contract)", short: "สัญญาจ้าง (1 ปี)", cls: "border-indigo-200 bg-indigo-50 text-indigo-700" },
  RESIGNED: { label: "ลาออก / พ้นสภาพ", short: "พ้นสภาพ", cls: "border-slate-200 bg-slate-100 text-slate-500" },
};

export const HR_LEAVE_TYPE: Record<string, { label: string; cls: string }> = {
  ANNUAL: { label: "ลาพักร้อน (Annual Leave)", cls: "bg-sky-50 text-sky-700 border-sky-200" },
  BUSINESS: { label: "ลากิจ (Business Leave)", cls: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  SICK: { label: "ลาป่วย (Sick Leave)", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  UNPAID: { label: "ลาไม่รับค่าตอบแทน", cls: "bg-slate-100 text-slate-700 border-slate-200" },
};

export const HR_REQUEST_STATUS: Record<string, { label: string; cls: string }> = {
  PENDING: { label: "รออนุมัติ", cls: "border-amber-200 bg-amber-50 text-amber-800" },
  APPROVED: { label: "อนุมัติแล้ว", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  REJECTED: { label: "ไม่อนุมัติ", cls: "border-rose-200 bg-rose-50 text-rose-700" },
};

export const HR_OT_TYPE: Record<string, { label: string; multiplier: number; cls: string }> = {
  OT_1_5X: { label: "OT วันทำงานปกติ (1.5x)", multiplier: 1.5, cls: "bg-sky-50 text-sky-700" },
  OT_2X: { label: "OT วันหยุด (2.0x)", multiplier: 2, cls: "bg-indigo-50 text-indigo-700" },
  OT_3X: { label: "OT ล่วงเวลาวันหยุด (3.0x)", multiplier: 3, cls: "bg-purple-50 text-purple-700" },
  ALLOWANCE_SITE: { label: "เบี้ยเลี้ยงหน้างาน (Site)", multiplier: 0, cls: "bg-emerald-50 text-emerald-700" },
  ALLOWANCE_TRIP: { label: "เบี้ยเลี้ยงเดินทางต่างจังหวัด", multiplier: 0, cls: "bg-amber-50 text-amber-800" },
};

export const HR_ATTENDANCE_STATUS: Record<string, { label: string; cls: string }> = {
  ON_TIME: { label: "ตรงเวลา", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  LATE: { label: "มาสาย", cls: "bg-amber-50 text-amber-800 border-amber-200" },
  WFH: { label: "Work From Home", cls: "bg-sky-50 text-sky-700 border-sky-200" },
  LEAVE: { label: "ลาหยุด", cls: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  ABSENT: { label: "ขาดงาน", cls: "bg-rose-50 text-rose-700 border-rose-200" },
};

export const HR_HOLIDAY_TYPE: Record<string, { label: string; cls: string }> = {
  PUBLIC: { label: "วันหยุดตามประเพณี", cls: "bg-sky-50 text-sky-700 border-sky-200" },
  SUBSTITUTE: { label: "วันหยุดชดเชย", cls: "bg-amber-50 text-amber-800 border-amber-200" },
  COMPANY: { label: "วันหยุดพิเศษบริษัท", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
};

// ───────────────────────── Inventory & Warehouse Statuses (8-Module ERP) ─────────────────────────

export const INV_ITEM_CLASS: Record<string, { label: string; cls: string }> = {
  HARDWARE: { label: "ตัวเครื่อง (Hardware)", cls: "border-indigo-200 bg-indigo-50 text-indigo-800" },
  CONSUMABLE: { label: "หมึก / วัสดุสิ้นเปลือง", cls: "border-amber-200 bg-amber-50 text-amber-800" },
  PART: { label: "อะไหล่ (Spare Part)", cls: "border-sky-200 bg-sky-50 text-sky-800" },
};

export const INV_WH_TYPE: Record<string, { label: string; cls: string }> = {
  SALES: { label: "คลังขาย / เครื่องใหม่", cls: "border-sky-200 bg-sky-50 text-sky-800" },
  CONSUMABLE: { label: "คลังหมึก / อะไหล่", cls: "border-amber-200 bg-amber-50 text-amber-800" },
  RENTAL: { label: "คลังเครื่องเช่า (Rental Pool)", cls: "border-indigo-200 bg-indigo-50 text-indigo-800" },
  VAN: { label: "คลังรถช่าง (Van Stock)", cls: "border-emerald-200 bg-emerald-50 text-emerald-800" },
  QUARANTINE: { label: "คลังรอตรวจสภาพ (Quarantine)", cls: "border-orange-200 bg-orange-50 text-orange-800" },
  DEFECTIVE: { label: "คลังของเสียรอเคลม (Defective)", cls: "border-rose-200 bg-rose-50 text-rose-800" },
};

export const INV_UNIT_STATUS: Record<string, { label: string; cls: string }> = {
  READY_TO_SELL: { label: "พร้อมขาย (Ready to Sell)", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  IN_RENTAL: { label: "ติดสัญญาเช่า (In Rental)", cls: "border-indigo-200 bg-indigo-50 text-indigo-700" },
  DEMO_SWAP: { label: "เครื่องสำรอง (Demo / Swap)", cls: "border-sky-200 bg-sky-50 text-sky-700" },
  QUARANTINE: { label: "รอตรวจสภาพ (Quarantine)", cls: "border-amber-200 bg-amber-50 text-amber-800" },
  UNDER_REPAIR: { label: "รอซ่อม (Under Repair)", cls: "border-orange-200 bg-orange-50 text-orange-800" },
  DEFECTIVE: { label: "เสียรอเคลม (Defective)", cls: "border-rose-200 bg-rose-50 text-rose-700" },
  SOLD: { label: "ขายขาดแล้ว (Sold)", cls: "border-slate-200 bg-slate-100 text-slate-700" },
  DISPOSED: { label: "ตัดจำหน่าย (Disposed)", cls: "border-slate-300 bg-slate-200 text-slate-500" },
};

export const INV_TRACKING_TYPE: Record<string, { label: string; cls: string }> = {
  SERIALIZED: { label: "คุม Serial (S/N)", cls: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  CONSUMABLE_FEFO: { label: "คุม Lot / FEFO", cls: "bg-amber-50 text-amber-800 border-amber-200" },
};

export const INV_WARRANTY_STATUS: Record<string, { label: string; cls: string }> = {
  NOT_SOLD: { label: "อยู่ในคลัง", cls: "border-slate-200 bg-slate-100 text-slate-600" },
  PENDING_INSTALL: { label: "รอติดตั้ง (ยังไม่เปิดประกัน)", cls: "border-amber-200 bg-amber-50 text-amber-800" },
  ACTIVE: { label: "เปิดรับประกันแล้ว (Active)", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  EXPIRING_SOON: { label: "ใกล้หมดประกัน (≤ 30 วัน)", cls: "border-orange-200 bg-orange-50 text-orange-800" },
  EXPIRED: { label: "หมดประกันแล้ว", cls: "border-rose-200 bg-rose-50 text-rose-700" },
};

export const INV_OUTBOUND_TYPE: Record<string, { label: string; docLabel: string; cls: string }> = {
  SALE: { label: "ขายขาด (Sales Order)", docLabel: "ใบกำกับภาษี + ใบส่งสินค้า", cls: "border-sky-200 bg-sky-50 text-sky-800" },
  RENTAL: { label: "ส่งมอบเครื่องเช่า (Contract)", docLabel: "ใบส่งมอบเครื่องเช่า / สัญญา", cls: "border-indigo-200 bg-indigo-50 text-indigo-800" },
  CLICK_CHARGE: { label: "เบิกหมึกตามสัญญา (Click Charge)", docLabel: "ใบส่งหมึก FEFO ตามสัญญา", cls: "border-amber-200 bg-amber-50 text-amber-800" },
  SERVICE_JOB: { label: "ตัดจ่ายหน้างาน (Service Job)", docLabel: "ใบเบิกซ่อม (ตัดคลังรถช่าง)", cls: "border-emerald-200 bg-emerald-50 text-emerald-800" },
};

export const INV_TRANSFER_TYPE: Record<string, { label: string; cls: string }> = {
  NORMAL: { label: "โอนย้ายคลังทั่วไป", cls: "border-sky-200 bg-sky-50 text-sky-800" },
  RENTAL_FIXED_ASSET: { label: "โอนเข้าคลังเช่า → Fixed Asset", cls: "border-indigo-200 bg-indigo-50 text-indigo-800" },
  VAN_REPLENISH: { label: "เบิกเติมขึ้นรถช่าง (Van Stock)", cls: "border-emerald-200 bg-emerald-50 text-emerald-800" },
};

export const INV_RMA_STATUS: Record<string, { label: string; cls: string }> = {
  OPEN: { label: "รอประเมิน (Quarantine)", cls: "border-amber-200 bg-amber-50 text-amber-800" },
  EVALUATED: { label: "ประเมินสภาพแล้ว", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  WAITING_SEND: { label: "รอส่งเคลมศูนย์", cls: "border-amber-200 bg-amber-50 text-amber-800" },
  SENT_VENDOR: { label: "ส่งเคลม Supplier แล้ว", cls: "border-sky-200 bg-sky-50 text-sky-700" },
  RECEIVED_BACK: { label: "ได้รับของเคลมคืนแล้ว", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  CLOSED: { label: "ปิดรายการแล้ว", cls: "border-slate-200 bg-slate-100 text-slate-600" },
};

export const INV_COUNT_APPROVAL: Record<string, { label: string; cls: string }> = {
  NO_VARIANCE: { label: "ยอดตรงกัน (0)", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  PENDING_APPROVAL: { label: "รออนุมัติปรับยอดบัญชี", cls: "border-amber-200 bg-amber-50 text-amber-800" },
  APPROVED: { label: "อนุมัติปรับยอดแล้ว", cls: "border-sky-200 bg-sky-50 text-sky-700" },
  REJECTED: { label: "ไม่อนุมัติปรับยอด", cls: "border-rose-200 bg-rose-50 text-rose-700" },
};

export const INV_MOVE_TYPE: Record<string, { label: string; isIn: boolean; cls: string }> = {
  GRN_IN: { label: "รับเข้า GR", isIn: true, cls: "bg-sky-100 text-sky-800" },
  TRANSFER_OUT: { label: "โอนออกคลัง", isIn: false, cls: "bg-indigo-100 text-indigo-800" },
  TRANSFER_IN: { label: "รับโอนเข้าคลัง", isIn: true, cls: "bg-indigo-100 text-indigo-800" },
  SALE_OUT: { label: "ขายขาด (SO)", isIn: false, cls: "bg-rose-100 text-rose-800" },
  RENTAL_OUT: { label: "ส่งมอบเครื่องเช่า", isIn: false, cls: "bg-purple-100 text-purple-800" },
  CLICK_CHARGE_OUT: { label: "เบิกหมึก Click Charge", isIn: false, cls: "bg-amber-100 text-amber-800" },
  SERVICE_OUT: { label: "ตัดจ่ายหน้างานซ่อม", isIn: false, cls: "bg-emerald-100 text-emerald-800" },
  RETURN_IN: { label: "รับคืนเข้าคลัง", isIn: true, cls: "bg-teal-100 text-teal-800" },
  RMA_OUT: { label: "ส่งเคลม RMA", isIn: false, cls: "bg-orange-100 text-orange-800" },
  RMA_IN: { label: "รับคืนจากเคลม RMA", isIn: true, cls: "bg-emerald-100 text-emerald-800" },
  COUNT_ADJUST: { label: "ปรับยอดตรวจนับ", isIn: true, cls: "bg-slate-200 text-slate-800" },
};

// ───────────────────────── Customer Service & Field Service (M1 - M6) ─────────────────────────

export const CS_JOB_TYPE: Record<string, { code: string; label: string; shortLabel: string; cls: string }> = {
  TESTING: { code: "1.1", label: "1.1 ทดสอบเครื่อง (Testing)", shortLabel: "ทดสอบ", cls: "border-cyan-200 bg-cyan-50 text-cyan-800" },
  INSTALL: { code: "1.2", label: "1.2 ติดตั้งเครื่อง (Installation)", shortLabel: "ติดตั้ง", cls: "border-indigo-200 bg-indigo-50 text-indigo-800" },
  REPAIR: { code: "1.3", label: "1.3 ซ่อมหน้างาน (Repair)", shortLabel: "ซ่อม", cls: "border-rose-200 bg-rose-50 text-rose-700" },
  COUNTPAGE: { code: "1.4", label: "1.4 จดมิเตอร์ (Countpage)", shortLabel: "Countpage", cls: "border-amber-200 bg-amber-50 text-amber-800" },
  PMA: { code: "1.5", label: "1.5 บำรุงรักษาตามรอบ (PMA)", shortLabel: "PMA", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  HELPDESK: { code: "1.6", label: "1.6 รีโมต/Helpdesk", shortLabel: "Helpdesk", cls: "border-purple-200 bg-purple-50 text-purple-700" },
};

export const CS_TICKET_STATUS: Record<string, { label: string; cls: string }> = {
  OPEN: { label: "รอจ่ายงาน", cls: "border-amber-200 bg-amber-50 text-amber-800" },
  DISPATCHED: { label: "จ่ายงานแล้ว", cls: "border-sky-200 bg-sky-50 text-sky-800" },
  EN_ROUTE: { label: "ช่างกำลังเดินทาง", cls: "border-indigo-200 bg-indigo-50 text-indigo-800" },
  ON_SITE: { label: "กำลังปฏิบัติงานหน้างาน", cls: "border-purple-200 bg-purple-50 text-purple-800" },
  WAITING_PARTS: { label: "รออะไหล่ / ส่งซ่อมต่อ", cls: "border-orange-200 bg-orange-50 text-orange-800" },
  COMPLETED: { label: "ปิดงานแล้ว (มีลายเซ็น)", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  CLOSED: { label: "ปิดเคสสมบูรณ์", cls: "border-slate-200 bg-slate-100 text-slate-700" },
};

export const CS_PRIORITY: Record<string, { label: string; slaHours: number; cls: string }> = {
  LOW: { label: "ต่ำ (Low)", slaHours: 24, cls: "bg-slate-100 text-slate-600" },
  NORMAL: { label: "ปกติ (Normal)", slaHours: 8, cls: "bg-sky-50 text-sky-700" },
  HIGH: { label: "สูง (High)", slaHours: 4, cls: "bg-amber-50 text-amber-800" },
  URGENT: { label: "ด่วนมาก (Urgent)", slaHours: 2, cls: "bg-rose-100 text-rose-700" },
};

export const CS_CONTRACT_TYPE: Record<string, { label: string; cls: string }> = {
  RENTAL: { label: "สัญญาเช่า (Rental)", cls: "border-indigo-200 bg-indigo-50 text-indigo-800" },
  SOLD: { label: "ซื้อขาด (Sold)", cls: "border-sky-200 bg-sky-50 text-sky-800" },
  PMA: { label: "สัญญาบำรุงรักษา (PMA)", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
};

export const CS_CHANNEL: Record<string, { label: string; cls: string }> = {
  CALL: { label: "โทรศัพท์ (Call)", cls: "bg-sky-50 text-sky-700 border-sky-200" },
  LINE_QR: { label: "LINE / สแกน QR", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  AUTO_PLAN: { label: "Auto-Plan ประจำรอบ", cls: "bg-purple-50 text-purple-700 border-purple-200" },
};

export const CS_WORKSHOP_STATUS: Record<string, { label: string; cls: string }> = {
  RECEIVED: { label: "รับเครื่องเข้า Workshop", cls: "border-amber-200 bg-amber-50 text-amber-800" },
  REPAIRING: { label: "กำลังซ่อมภายใน", cls: "border-sky-200 bg-sky-50 text-sky-800" },
  QC_TESTING: { label: "กำลังทดสอบ QC", cls: "border-purple-200 bg-purple-50 text-purple-800" },
  READY_DELIVERY: { label: "พร้อมส่งคืนลูกค้า", cls: "border-indigo-200 bg-indigo-50 text-indigo-800" },
  DELIVERED: { label: "ส่งมอบคืนลูกค้าแล้ว", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
};

export const CS_PARTNER_CLAIM_STATUS: Record<string, { label: string; cls: string }> = {
  WAITING_SEND: { label: "รอส่งเคลม Partner", cls: "border-amber-200 bg-amber-50 text-amber-800" },
  SENT_PARTNER: { label: "ส่งให้ Partner แล้ว", cls: "border-sky-200 bg-sky-50 text-sky-800" },
  PARTNER_PROCESSING: { label: "Partner กำลังดำเนินการ", cls: "border-purple-200 bg-purple-50 text-purple-800" },
  RECEIVED_BACK: { label: "รับของเคลมกลับแล้ว", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
};





