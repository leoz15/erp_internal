// ───────────────────────── Projects & Sites ─────────────────────────
export type CsProjectStatus = "RECEIVED" | "WAITING_STOCK" | "IN_SERVICE";

export type CsProjectMachine = {
  model: string;
  serialNo: string;
  location: string;
  status: "ACTIVE" | "PENDING_INSTALL" | "PM_DUE";
};

export type CsProject = {
  id: string;
  code: string;
  siteName: string;
  contactName: string;
  contactPhone: string;
  installedCount: number;
  pendingStockCount: number;
  nextCheckDate: string;
  address: string;
  gps: string;
  status: CsProjectStatus;
  theme: "night-city" | "day-tower" | "modern-hub";
  assignedTech: string;
  contractType: string;
  machines: CsProjectMachine[];
};

export const INITIAL_CS_PROJECTS: CsProject[] = [
  {
    id: "PRJ-1",
    code: "#CS-016",
    siteName: "บจก. สยามเทค (สาทร สแควร์)",
    contactName: "คุณวิภาดา",
    contactPhone: "02-679-4410",
    installedCount: 12,
    pendingStockCount: 0,
    nextCheckDate: "19/12/2026",
    address: "102 ถ.สาทรเหนือ แขวงสีลม เขตบางรัก กทม.",
    gps: "13.7224, 100.5293",
    status: "IN_SERVICE",
    theme: "night-city",
    assignedTech: "ช่างธนพล วงศ์สุวรรณ",
    contractType: "สัญญาเช่า + Click Charge (24 เดือน)",
    machines: [
      { model: "Ricoh IM C3000", serialNo: "SN-PRN-90421", location: "ชั้น 14 ฝ่ายบัญชี", status: "ACTIVE" },
      { model: "Canon iR-ADV C3826i", serialNo: "SN-CN-22019", location: "ชั้น 15 ฝ่ายขาย", status: "PM_DUE" },
      { model: "HP LaserJet Pro M404dn", serialNo: "SN-HP-40412", location: "ชั้น 12 ห้องประชุม", status: "ACTIVE" },
    ],
  },
  {
    id: "PRJ-2",
    code: "#CS-024",
    siteName: "รพ. เมืองสมุทร (อาคาร B)",
    contactName: "คุณสมชาย",
    contactPhone: "02-387-1190",
    installedCount: 8,
    pendingStockCount: 2,
    nextCheckDate: "20/12/2026",
    address: "88 ถ.สุขุมวิท ต.ปากน้ำ อ.เมือง จ.สมุทรปราการ",
    gps: "13.5991, 100.5998",
    status: "WAITING_STOCK",
    theme: "day-tower",
    assignedTech: "ช่างณัฐวุฒิ ศรีใส",
    contractType: "สัญญาเช่า + บำรุงรักษารายเดือน (PMA)",
    machines: [
      { model: "Ricoh IM C3000", serialNo: "SN-MSH-1002", location: "ห้องเวชระเบียน ชั้น 1", status: "ACTIVE" },
      { model: "Brother MFC-L8900", serialNo: "SN-MSH-1008", location: "ห้องจ่ายยา OPD", status: "ACTIVE" },
      { model: "HP LaserJet Pro M404dn", serialNo: "รอเบิกคลัง WH-NEW", location: "คลินิกเฉพาะทาง ชั้น 3", status: "PENDING_INSTALL" },
    ],
  },
  {
    id: "PRJ-3",
    code: "#CS-031",
    siteName: "ศูนย์กระจายสินค้า บางนา",
    contactName: "คุณนฤมล",
    contactPhone: "02-750-8821",
    installedCount: 6,
    pendingStockCount: 0,
    nextCheckDate: "22/12/2026",
    address: "55/12 ถ.บางนา-ตราด กม.19 จ.สมุทรปราการ",
    gps: "13.6122, 100.7351",
    status: "RECEIVED",
    theme: "modern-hub",
    assignedTech: "ช่างณัฐวุฒิ ศรีใส",
    contractType: "สัญญาซ่อมบำรุง + อะไหล่ (Full Service)",
    machines: [
      { model: "Zebra ZT411", serialNo: "SN-ZBR-44102", location: "โซนแพ็คสินค้า Gate 4", status: "PM_DUE" },
      { model: "Ricoh IM C3000", serialNo: "SN-BNA-0041", location: "สำนักงานคลังสินค้า", status: "ACTIVE" },
    ],
  },
];

// ───────────────────────── Repair Jobs & Assessment ─────────────────────────
export type CsRepairStatus =
  | "PENDING_URGENT"
  | "PENDING"
  | "ASSESSING"
  | "WAITING_PARTS"
  | "READY_TO_CLOSE"
  | "CLOSED";

export type CsRepairJob = {
  id: string;
  jobCode: string;
  siteName: string;
  machineModel: string;
  serialNo: string;
  symptom: string;
  technician: string;
  reportedAt: string;
  status: CsRepairStatus;
  partsRequested?: string;
  assessmentNote?: string;
};

export const INITIAL_CS_REPAIR_JOBS: CsRepairJob[] = [
  {
    id: "JOB-1",
    jobCode: "CS-2026-6842",
    siteName: "บจก. สยามเทค (สาทร สแควร์)",
    machineModel: "Ricoh IM C3000",
    serialNo: "SN-PRN-90421",
    symptom: "กระดาษติดถาด 2 มีเสียงดัง (SC-542)",
    technician: "ช่างธนพล วงศ์สุวรรณ",
    reportedAt: "14/12/2026 09:15",
    status: "ASSESSING",
    assessmentNote: "ตรวจสอบเบื้องต้นชุด Fuser และเซ็นเซอร์ถาด 2 กำลังทดสอบการดึงกระดาษ",
  },
  {
    id: "JOB-2",
    jobCode: "CS-2026-6843",
    siteName: "ศูนย์กระจายสินค้า บางนา กม.19",
    machineModel: "Zebra ZT411",
    serialNo: "SN-ZBR-44102",
    symptom: "พิมพ์บาร์โค้ดไม่ชัด ตัวอักษรขาดช่วง",
    technician: "รอจ่ายงานช่าง",
    reportedAt: "14/12/2026 10:05",
    status: "PENDING_URGENT",
  },
  {
    id: "JOB-3",
    jobCode: "CS-2026-6839",
    siteName: "รพ. เมืองสมุทร (อาคาร B)",
    machineModel: "Ricoh IM C3000",
    serialNo: "SN-MSH-1002",
    symptom: "ผงหมึกจางและแจ้งเตือนเปลี่ยนชุดดรัม",
    technician: "ช่างณัฐวุฒิ ศรีใส",
    reportedAt: "13/12/2026 16:20",
    status: "WAITING_PARTS",
    partsRequested: "Drum Unit Ricoh IM C3000 (1 ชุด) + Black Toner (2 ตลับ)",
    assessmentNote: "ชุดดรัมครบอายุ 120,000 แผ่น ทำเรื่องขอเบิกอะไหล่จากคลังกลางแล้ว",
  },
  {
    id: "JOB-4",
    jobCode: "CS-2026-6838",
    siteName: "บจก. สยามเทค (สาทร สแควร์)",
    machineModel: "Canon iR-ADV C3826i",
    serialNo: "SN-CN-22019",
    symptom: "สแกนเอกสารส่งเข้าอีเมลไม่ได้",
    technician: "ช่างธนพล วงศ์สุวรรณ",
    reportedAt: "13/12/2026 14:40",
    status: "ASSESSING",
    assessmentNote: "ตรวจสอบค่า SMTP Server ร่วมกับฝ่าย IT ลูกค้า",
  },
  {
    id: "JOB-5",
    jobCode: "CS-2026-6837",
    siteName: "รพ. เมืองสมุทร (อาคาร B)",
    machineModel: "Brother MFC-L8900",
    serialNo: "SN-MSH-1008",
    symptom: "ติดตั้งไดรเวอร์ใหม่หลังเปลี่ยนเครื่องคอมพิวเตอร์",
    technician: "รอจ่ายงานช่าง",
    reportedAt: "13/12/2026 11:10",
    status: "PENDING",
  },
  {
    id: "JOB-6",
    jobCode: "CS-2026-6835",
    siteName: "ศูนย์กระจายสินค้า บางนา กม.19",
    machineModel: "Ricoh IM C3000",
    serialNo: "SN-BNA-0041",
    symptom: "บำรุงรักษาตามรอบและเปลี่ยนชุดลูกยาง",
    technician: "ช่างณัฐวุฒิ ศรีใส",
    reportedAt: "12/12/2026 15:00",
    status: "READY_TO_CLOSE",
    assessmentNote: "เปลี่ยนชุด Pickup Roller และทดสอบพิมพ์ 50 แผ่นผ่านเรียบร้อย รอลูกค้าเซ็นปิดงาน",
  },
];

// ───────────────────────── Technicians & Users ─────────────────────────
export type CsTeamMember = {
  id: string;
  empCode: string;
  name: string;
  role: "TECHNICIAN" | "CS_COORDINATOR" | "MANAGER";
  specialty: string;
  zone: string;
  phone: string;
  vanStockCode: string;
  activeJobs: number;
  status: "AVAILABLE" | "ON_SITE" | "OFF_DUTY";
};

export const INITIAL_CS_TEAM: CsTeamMember[] = [
  {
    id: "TM-1",
    empCode: "CS-TECH-01",
    name: "ช่างธนพล วงศ์สุวรรณ",
    role: "TECHNICIAN",
    specialty: "เครื่องพิมพ์เลเซอร์ Ricoh / Canon / Network Scan",
    zone: "กทม. ชั้นใน (สาทร • สีลม • พระราม 4)",
    phone: "089-441-2201",
    vanStockCode: "VAN-02",
    activeJobs: 2,
    status: "ON_SITE",
  },
  {
    id: "TM-2",
    empCode: "CS-TECH-02",
    name: "ช่างณัฐวุฒิ ศรีใส",
    role: "TECHNICIAN",
    specialty: "เครื่องพิมพ์มัลติฟังก์ชัน & PM ประจำรอบ",
    zone: "สมุทรปราการ • บางนา • เทพารักษ์",
    phone: "089-552-7741",
    vanStockCode: "VAN-01",
    activeJobs: 2,
    status: "ON_SITE",
  },
  {
    id: "TM-3",
    empCode: "CS-TECH-03",
    name: "ช่างวิชัย ศรีสุข",
    role: "TECHNICIAN",
    specialty: "เครื่องพิมพ์บาร์โค้ด Zebra / ติดตั้งหน้างาน",
    zone: "ภาคตะวันออก (ชลบุรี • ระยอง • บางนา กม.19)",
    phone: "081-990-3321",
    vanStockCode: "VAN-01",
    activeJobs: 0,
    status: "AVAILABLE",
  },
  {
    id: "TM-4",
    empCode: "CS-ADM-01",
    name: "กัญญารัตน์ ใจดี",
    role: "CS_COORDINATOR",
    specialty: "รับแจ้งซ่อม Call/LINE OA • เปิดใบงาน & จ่ายคิวช่าง",
    zone: "สำนักงานใหญ่ (Helpdesk Center)",
    phone: "02-119-8800 ต่อ 201",
    vanStockCode: "-",
    activeJobs: 6,
    status: "AVAILABLE",
  },
  {
    id: "TM-5",
    empCode: "CS-MGR-01",
    name: "Somchai W.",
    role: "MANAGER",
    specialty: "อนุมัติสั่งเบิกอะไหล่ & กำกับดูแล SLA งานบริการ",
    zone: "สำนักงานใหญ่ (Portfolio Manager)",
    phone: "02-119-8800 ต่อ 100",
    vanStockCode: "-",
    activeJobs: 0,
    status: "AVAILABLE",
  },
];
