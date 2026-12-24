import { ItemMasterCategoryKey } from "./inventoryItemMasterMock";

// ───────────────────────── Warehouses ─────────────────────────
export type WarehouseInfo = {
  code: string;
  name: string;
  shortName: string;
  type: "MAIN" | "RENTAL" | "VAN" | "QUARANTINE" | "DEFECTIVE";
  location: string;
  manager: string;
  zones: string[];
};

export const INVENTORY_WAREHOUSES: WarehouseInfo[] = [
  {
    code: "WH-NEW",
    name: "คลังเครื่องพิมพ์ใหม่ (Main Printer Warehouse)",
    shortName: "คลังเครื่องพิมพ์ใหม่",
    type: "MAIN",
    location: "อาคาร A ชั้น 1 โซน A-B",
    manager: "สมบัติ คลังมั่น",
    zones: ["Zone A / Shelf 1-4", "Zone B / Pallet 1-8"],
  },
  {
    code: "WH-INK",
    name: "คลังหมึกและโทนเนอร์ (Ink & Toner Warehouse)",
    shortName: "คลังหมึกและโทนเนอร์",
    type: "MAIN",
    location: "อาคาร A ชั้น 2 โซนควบคุมอุณหภูมิ",
    manager: "สุภาวดี เก็บรักษา",
    zones: ["Zone C / Shelf 1-6 (FEFO)", "Zone D / Cool Rack"],
  },
  {
    code: "WH-PART",
    name: "คลังอะไหล่เครื่องพิมพ์ (Spare Parts Warehouse)",
    shortName: "คลังอะไหล่เครื่องพิมพ์",
    type: "MAIN",
    location: "อาคาร B ชั้น 1 โซนช่าง",
    manager: "อรทัย มั่นคง",
    zones: ["Zone P / Bin 01-40", "Zone P / Heavy Shelf"],
  },
  {
    code: "WH-RENTAL",
    name: "คลังเครื่องเช่า & สำรอง (Rental Pool)",
    shortName: "คลังเครื่องเช่า & สำรอง",
    type: "RENTAL",
    location: "อาคาร B ชั้น 2",
    manager: "สมบัติ คลังมั่น",
    zones: ["Zone R / Rental Ready", "Zone R / Demo & Swap"],
  },
  {
    code: "VAN-01",
    name: "คลังรถช่าง 01 — วิชัย ศรีสุข (Van Stock)",
    shortName: "คลังรถช่าง 01 (วิชัย)",
    type: "VAN",
    location: "รถบริการทะเบียน ญข-4412 (โซนตะวันออก)",
    manager: "วิชัย ศรีสุข",
    zones: ["Van Box A (Toner)", "Van Box B (Spare Parts)"],
  },
  {
    code: "VAN-02",
    name: "คลังรถช่าง 02 — ธนพล แก้วมณี (Van Stock)",
    shortName: "คลังรถช่าง 02 (ธนพล)",
    type: "VAN",
    location: "รถบริการทะเบียน ฒก-8821 (โซน กทม.-ปริมณฑล)",
    manager: "ธนพล แก้วมณี",
    zones: ["Van Box A (Toner)", "Van Box B (Spare Parts)"],
  },
  {
    code: "WH-QUARANTINE",
    name: "คลังกักกันรอตรวจสภาพ (Quarantine)",
    shortName: "คลังกักกันรอตรวจสภาพ",
    type: "QUARANTINE",
    location: "อาคาร B ชั้น 1 โซน QC",
    manager: "ช่างสมศักดิ์ ตรวจเช็ก",
    zones: ["Zone Q / Incoming QC", "Zone Q / Return Inspection"],
  },
  {
    code: "WH-DEFECTIVE",
    name: "คลังของเสียรอเคลมศูนย์ (Defective / RMA)",
    shortName: "คลังของเสียรอเคลมศูนย์",
    type: "DEFECTIVE",
    location: "อาคาร B ชั้น 1 โซน RMA",
    manager: "อรทัย มั่นคง",
    zones: ["Zone X / Vendor RMA Hold"],
  },
];

// ───────────────────────── 1. Stock Overview ─────────────────────────
export type StockHealthStatus = "NORMAL" | "LOW" | "OUT" | "OVER";

export type StockOverviewRow = {
  id: string;
  itemCode: string;
  itemName: string;
  model: string;
  category: ItemMasterCategoryKey;
  warehouseCode: string;
  warehouseName: string;
  unit: string;
  onHand: number;
  reserved: number;
  inTransit: number;
  quarantine: number;
  damagedExpired: number;
  unitPrice: number;
  minStock: number;
  maxStock: number;
  reorderPoint: number;
  lastUpdated: string;
};

export function computeAvailableQty(row: StockOverviewRow): number {
  return Math.max(0, row.onHand - row.reserved - row.quarantine - row.damagedExpired);
}

export function computeStockStatus(row: StockOverviewRow): StockHealthStatus {
  const avail = computeAvailableQty(row);
  if (avail <= 0) return "OUT";
  if (avail <= row.minStock) return "LOW";
  if (avail > row.maxStock) return "OVER";
  return "NORMAL";
}

export const INITIAL_STOCK_OVERVIEW_ROWS: StockOverviewRow[] = [
  {
    id: "STK-01",
    itemCode: "PRN-001",
    itemName: "HP LaserJet Pro M404dn",
    model: "M404dn (W1A53A)",
    category: "PRINTERS",
    warehouseCode: "WH-NEW",
    warehouseName: "คลังเครื่องพิมพ์ใหม่",
    unit: "Printer",
    onHand: 18,
    reserved: 3,
    inTransit: 5,
    quarantine: 1,
    damagedExpired: 0,
    unitPrice: 8900,
    minStock: 5,
    maxStock: 40,
    reorderPoint: 10,
    lastUpdated: "15/12/2569 09:10",
  },
  {
    id: "STK-02",
    itemCode: "PRN-002",
    itemName: "Epson EcoTank L3250",
    model: "L3250 Wi-Fi All-in-One",
    category: "PRINTERS",
    warehouseCode: "WH-NEW",
    warehouseName: "คลังเครื่องพิมพ์ใหม่",
    unit: "Printer",
    onHand: 7,
    reserved: 2,
    inTransit: 0,
    quarantine: 0,
    damagedExpired: 0,
    unitPrice: 5490,
    minStock: 8,
    maxStock: 50,
    reorderPoint: 15,
    lastUpdated: "15/12/2569 08:45",
  },
  {
    id: "STK-03",
    itemCode: "PRN-003",
    itemName: "Brother MFC-L2750DW",
    model: "MFC-L2750DW Multifunction",
    category: "PRINTERS",
    warehouseCode: "WH-RENTAL",
    warehouseName: "คลังเครื่องเช่า & สำรอง",
    unit: "Printer",
    onHand: 12,
    reserved: 1,
    inTransit: 2,
    quarantine: 0,
    damagedExpired: 0,
    unitPrice: 10500,
    minStock: 4,
    maxStock: 30,
    reorderPoint: 8,
    lastUpdated: "14/12/2569 16:30",
  },
  {
    id: "STK-04",
    itemCode: "PRN-004",
    itemName: "Zebra ZD421 Thermal Label Printer",
    model: "ZD421t (300 dpi)",
    category: "PRINTERS",
    warehouseCode: "WH-NEW",
    warehouseName: "คลังเครื่องพิมพ์ใหม่",
    unit: "Printer",
    onHand: 2,
    reserved: 2,
    inTransit: 4,
    quarantine: 0,
    damagedExpired: 0,
    unitPrice: 14900,
    minStock: 3,
    maxStock: 20,
    reorderPoint: 6,
    lastUpdated: "14/12/2569 15:10",
  },
  {
    id: "STK-05",
    itemCode: "TON-001",
    itemName: "HP 76A Black Toner Cartridge",
    model: "CF276A (3,000 pages)",
    category: "INK_TONER",
    warehouseCode: "WH-INK",
    warehouseName: "คลังหมึกและโทนเนอร์",
    unit: "Toner",
    onHand: 64,
    reserved: 10,
    inTransit: 20,
    quarantine: 2,
    damagedExpired: 1,
    unitPrice: 3450,
    minStock: 20,
    maxStock: 120,
    reorderPoint: 35,
    lastUpdated: "15/12/2569 09:05",
  },
  {
    id: "STK-06",
    itemCode: "TON-002",
    itemName: "Canon PG-47 Black Ink Cartridge",
    model: "PG-47 Original",
    category: "INK_TONER",
    warehouseCode: "WH-INK",
    warehouseName: "คลังหมึกและโทนเนอร์",
    unit: "Cartridge",
    onHand: 16,
    reserved: 4,
    inTransit: 0,
    quarantine: 0,
    damagedExpired: 2,
    unitPrice: 420,
    minStock: 25,
    maxStock: 150,
    reorderPoint: 45,
    lastUpdated: "14/12/2569 14:20",
  },
  {
    id: "STK-07",
    itemCode: "TON-003",
    itemName: "Epson 003 Black Ink Bottle 65ml",
    model: "C13T00V100",
    category: "INK_TONER",
    warehouseCode: "WH-INK",
    warehouseName: "คลังหมึกและโทนเนอร์",
    unit: "Bottle",
    onHand: 215,
    reserved: 15,
    inTransit: 0,
    quarantine: 0,
    damagedExpired: 0,
    unitPrice: 250,
    minStock: 30,
    maxStock: 180,
    reorderPoint: 60,
    lastUpdated: "14/12/2569 11:00",
  },
  {
    id: "STK-08",
    itemCode: "TON-004",
    itemName: "Brother TN-2480 Black Toner",
    model: "TN-2480 High Yield",
    category: "INK_TONER",
    warehouseCode: "VAN-01",
    warehouseName: "คลังรถช่าง 01 (วิชัย)",
    unit: "Toner",
    onHand: 18,
    reserved: 2,
    inTransit: 5,
    quarantine: 0,
    damagedExpired: 0,
    unitPrice: 2190,
    minStock: 10,
    maxStock: 40,
    reorderPoint: 15,
    lastUpdated: "15/12/2569 08:30",
  },
  {
    id: "STK-09",
    itemCode: "TON-005",
    itemName: "Brother DR-2455 Drum Unit",
    model: "DR-2455 (12,000 pages)",
    category: "INK_TONER",
    warehouseCode: "WH-INK",
    warehouseName: "คลังหมึกและโทนเนอร์",
    unit: "Unit",
    onHand: 28,
    reserved: 4,
    inTransit: 0,
    quarantine: 0,
    damagedExpired: 0,
    unitPrice: 2650,
    minStock: 10,
    maxStock: 60,
    reorderPoint: 18,
    lastUpdated: "13/12/2569 17:15",
  },
  {
    id: "STK-10",
    itemCode: "SPT-001",
    itemName: "HP Fuser Assembly M404/M428",
    model: "RM2-2585-000CN (220V)",
    category: "SPARE_PARTS",
    warehouseCode: "WH-PART",
    warehouseName: "คลังอะไหล่เครื่องพิมพ์",
    unit: "Unit",
    onHand: 9,
    reserved: 2,
    inTransit: 3,
    quarantine: 1,
    damagedExpired: 1,
    unitPrice: 3850,
    minStock: 4,
    maxStock: 25,
    reorderPoint: 8,
    lastUpdated: "14/12/2569 16:00",
  },
  {
    id: "STK-11",
    itemCode: "SPT-002",
    itemName: "Pickup Roller Assembly HP/Canon",
    model: "RM2-5452 / RM2-5741",
    category: "SPARE_PARTS",
    warehouseCode: "VAN-02",
    warehouseName: "คลังรถช่าง 02 (ธนพล)",
    unit: "Set",
    onHand: 6,
    reserved: 1,
    inTransit: 10,
    quarantine: 0,
    damagedExpired: 0,
    unitPrice: 480,
    minStock: 10,
    maxStock: 50,
    reorderPoint: 15,
    lastUpdated: "14/12/2569 13:45",
  },
  {
    id: "STK-12",
    itemCode: "SPT-003",
    itemName: "Epson PrecisionCore Print Head L3250",
    model: "FA04010 Original",
    category: "SPARE_PARTS",
    warehouseCode: "WH-PART",
    warehouseName: "คลังอะไหล่เครื่องพิมพ์",
    unit: "Unit",
    onHand: 1,
    reserved: 0,
    inTransit: 0,
    quarantine: 0,
    damagedExpired: 1,
    unitPrice: 2950,
    minStock: 5,
    maxStock: 20,
    reorderPoint: 8,
    lastUpdated: "13/12/2569 10:20",
  },
  {
    id: "STK-13",
    itemCode: "CON-001",
    itemName: "กระดาษถ่ายเอกสาร A4 80 แกรม (Double A)",
    model: "A4 80gsm (500 แผ่น/รีม)",
    category: "CONSUMABLES",
    warehouseCode: "WH-INK",
    warehouseName: "คลังหมึกและโทนเนอร์",
    unit: "Ream",
    onHand: 240,
    reserved: 25,
    inTransit: 50,
    quarantine: 0,
    damagedExpired: 0,
    unitPrice: 135,
    minStock: 50,
    maxStock: 300,
    reorderPoint: 100,
    lastUpdated: "15/12/2569 09:00",
  },
  {
    id: "STK-14",
    itemCode: "CON-002",
    itemName: "Thermal Label Roll 100x150mm",
    model: "Direct Thermal 500 ดวง/ม้วน",
    category: "CONSUMABLES",
    warehouseCode: "WH-INK",
    warehouseName: "คลังหมึกและโทนเนอร์",
    unit: "Roll",
    onHand: 145,
    reserved: 15,
    inTransit: 0,
    quarantine: 0,
    damagedExpired: 0,
    unitPrice: 165,
    minStock: 40,
    maxStock: 250,
    reorderPoint: 80,
    lastUpdated: "14/12/2569 12:10",
  },
  {
    id: "STK-15",
    itemCode: "ACC-001",
    itemName: "USB 2.0 Printer Cable A-to-B 1.5M",
    model: "UGREEN US135 Shielded",
    category: "ACCESSORIES",
    warehouseCode: "WH-PART",
    warehouseName: "คลังอะไหล่เครื่องพิมพ์",
    unit: "Piece",
    onHand: 72,
    reserved: 4,
    inTransit: 0,
    quarantine: 0,
    damagedExpired: 0,
    unitPrice: 120,
    minStock: 20,
    maxStock: 100,
    reorderPoint: 35,
    lastUpdated: "12/12/2569 15:40",
  },
  {
    id: "STK-16",
    itemCode: "ACC-002",
    itemName: "HP 550-Sheet Paper Feeder Tray",
    model: "D9P29A Optional Tray 3",
    category: "ACCESSORIES",
    warehouseCode: "WH-NEW",
    warehouseName: "คลังเครื่องพิมพ์ใหม่",
    unit: "Unit",
    onHand: 8,
    reserved: 1,
    inTransit: 0,
    quarantine: 0,
    damagedExpired: 0,
    unitPrice: 4900,
    minStock: 3,
    maxStock: 15,
    reorderPoint: 5,
    lastUpdated: "12/12/2569 11:30",
  },
];

// ───────────────────────── 2. Goods Receiving (GR) ─────────────────────────
export type GrDocStatus = "PENDING" | "DRAFT" | "POSTED";

export type GrLineItem = {
  itemCode: string;
  itemName: string;
  orderedQty: number;
  acceptedQty: number;
  quarantineQty: number;
  unit: string;
  lotOrSn: string;
  expiryDate: string | null;
  putAwayLocation: string;
};

export type GrDocument = {
  id: string;
  grNo: string;
  poRef: string;
  supplier: string;
  warehouseCode: string;
  warehouseName: string;
  acceptedTotal: number;
  quarantineTotal: number;
  receivedDate: string;
  recordedBy: string;
  status: GrDocStatus;
  note: string;
  lines: GrLineItem[];
};

export const INITIAL_GR_DOCS: GrDocument[] = [
  {
    id: "GR-1",
    grNo: "GR-202612-0006",
    poRef: "PO-202612-0018",
    supplier: "บริษัท เอชพี อิงค์ (ประเทศไทย) จำกัด",
    warehouseCode: "WH-NEW",
    warehouseName: "คลังเครื่องพิมพ์ใหม่ (WH-NEW)",
    acceptedTotal: 15,
    quarantineTotal: 1,
    receivedDate: "15/12/2569",
    recordedBy: "สมบัติ คลังมั่น",
    status: "DRAFT",
    note: "ตรวจพบกล่องบุบ 1 เครื่อง แยกเข้า Quarantine ตรวจสอบก่อนเปิดรับ",
    lines: [
      {
        itemCode: "PRN-001",
        itemName: "HP LaserJet Pro M404dn",
        orderedQty: 16,
        acceptedQty: 15,
        quarantineQty: 1,
        unit: "Printer",
        lotOrSn: "SN: HPM404-261201..261215",
        expiryDate: null,
        putAwayLocation: "Zone A / Shelf 1 / Bin 02",
      },
    ],
  },
  {
    id: "GR-2",
    grNo: "GR-202612-0005",
    poRef: "PO-202612-0015",
    supplier: "บริษัท เอปสัน (ประเทศไทย) จำกัด",
    warehouseCode: "WH-INK",
    warehouseName: "คลังหมึกและโทนเนอร์ (WH-INK)",
    acceptedTotal: 120,
    quarantineTotal: 0,
    receivedDate: "15/12/2569",
    recordedBy: "สุภาวดี เก็บรักษา",
    status: "PENDING",
    note: "รถขนส่งเข้าเทียบท่า 10:30 น. รอยิง Lot และวันหมดอายุ",
    lines: [
      {
        itemCode: "TON-003",
        itemName: "Epson 003 Black Ink Bottle 65ml",
        orderedQty: 120,
        acceptedQty: 120,
        quarantineQty: 0,
        unit: "Bottle",
        lotOrSn: "LOT-EPS-2612A",
        expiryDate: "30/06/2571",
        putAwayLocation: "Zone C / Shelf 2 (FEFO)",
      },
    ],
  },
  {
    id: "GR-3",
    grNo: "GR-202612-0004",
    poRef: "PO-202612-0012",
    supplier: "บริษัท บราเดอร์ คอมเมอร์เชี่ยล (ประเทศไทย) จำกัด",
    warehouseCode: "WH-INK",
    warehouseName: "คลังหมึกและโทนเนอร์ (WH-INK)",
    acceptedTotal: 50,
    quarantineTotal: 2,
    receivedDate: "14/12/2569",
    recordedBy: "สุภาวดี เก็บรักษา",
    status: "DRAFT",
    note: "โทนเนอร์ TN-2480 ตรวจสอบซีล 2 กล่องฉีกขาด แยกเข้ากักกัน",
    lines: [
      {
        itemCode: "TON-004",
        itemName: "Brother TN-2480 Black Toner",
        orderedQty: 52,
        acceptedQty: 50,
        quarantineQty: 2,
        unit: "Toner",
        lotOrSn: "LOT-BRO-2611C",
        expiryDate: "15/11/2570",
        putAwayLocation: "Zone C / Shelf 4",
      },
    ],
  },
  {
    id: "GR-4",
    grNo: "GR-202612-0003",
    poRef: "PO-202612-0009",
    supplier: "บริษัท ซีบรา เทคโนโลยีส์ (ประเทศไทย) จำกัด",
    warehouseCode: "WH-NEW",
    warehouseName: "คลังเครื่องพิมพ์ใหม่ (WH-NEW)",
    acceptedTotal: 10,
    quarantineTotal: 0,
    receivedDate: "13/12/2569",
    recordedBy: "สมบัติ คลังมั่น",
    status: "POSTED",
    note: "ตรวจรับครบถ้วน บันทึก S/N และติดบาร์โค้ดบริษัทเรียบร้อย",
    lines: [
      {
        itemCode: "PRN-004",
        itemName: "Zebra ZD421 Thermal Label Printer",
        orderedQty: 10,
        acceptedQty: 10,
        quarantineQty: 0,
        unit: "Printer",
        lotOrSn: "SN: ZBR421-261201..261210",
        expiryDate: null,
        putAwayLocation: "Zone A / Shelf 3 / Bin 01",
      },
    ],
  },
  {
    id: "GR-5",
    grNo: "GR-202612-0002",
    poRef: "PO-202612-0005",
    supplier: "บริษัท ดั๊บเบิ้ล เอ (1991) จำกัด (มหาชน)",
    warehouseCode: "WH-INK",
    warehouseName: "คลังหมึกและโทนเนอร์ (WH-INK)",
    acceptedTotal: 200,
    quarantineTotal: 0,
    receivedDate: "12/12/2569",
    recordedBy: "อรทัย มั่นคง",
    status: "POSTED",
    note: "รับกระดาษ A4 40 ลัง (200 รีม) เข้าคลังเรียบร้อย",
    lines: [
      {
        itemCode: "CON-001",
        itemName: "กระดาษถ่ายเอกสาร A4 80 แกรม (Double A)",
        orderedQty: 200,
        acceptedQty: 200,
        quarantineQty: 0,
        unit: "Ream",
        lotOrSn: "NONE (General Stock)",
        expiryDate: null,
        putAwayLocation: "Zone B / Pallet 04",
      },
    ],
  },
  {
    id: "GR-6",
    grNo: "GR-202612-0001",
    poRef: "PO-202612-0002",
    supplier: "บริษัท เอชพี อิงค์ (ประเทศไทย) จำกัด",
    warehouseCode: "WH-PART",
    warehouseName: "คลังอะไหล่เครื่องพิมพ์ (WH-PART)",
    acceptedTotal: 12,
    quarantineTotal: 0,
    receivedDate: "10/12/2569",
    recordedBy: "อรทัย มั่นคง",
    status: "POSTED",
    note: "รับชุด Fuser และ Pickup Roller สำหรับงาน PM ประจำเดือน",
    lines: [
      {
        itemCode: "SPT-001",
        itemName: "HP Fuser Assembly M404/M428",
        orderedQty: 12,
        acceptedQty: 12,
        quarantineQty: 0,
        unit: "Unit",
        lotOrSn: "SN: FUS404-261201..261212",
        expiryDate: null,
        putAwayLocation: "Zone P / Heavy Shelf 02",
      },
    ],
  },
];

// ───────────────────────── 3. Stock Issue Management ─────────────────────────
export type IssueType = "DIRECT_SALE" | "SERVICE_JOB" | "VAN_REPLENISH" | "RENTAL_DELIVERY";
export type IssueDocStatus = "PENDING_APPROVAL" | "POSTED" | "REJECTED";

export type IssueLineItem = {
  itemCode: string;
  itemName: string;
  qty: number;
  unit: string;
  allocatedLotSn: string;
  fefoNote?: string;
};

export type IssueDocument = {
  id: string;
  issueNo: string;
  issueType: IssueType;
  refDoc: string;
  departmentOrCustomer: string;
  requester: string;
  warehouseCode: string;
  warehouseName: string;
  itemCount: number;
  requestDate: string;
  status: IssueDocStatus;
  lines: IssueLineItem[];
};

export const ISSUE_TYPE_LABELS: Record<IssueType, string> = {
  DIRECT_SALE: "เบิกส่งมอบขาย (SO)",
  RENTAL_DELIVERY: "เบิกส่งมอบเครื่องเช่า",
  SERVICE_JOB: "เบิกงานซ่อม (Job Order)",
  VAN_REPLENISH: "เบิกเติมคลังรถช่าง",
};

export const INITIAL_ISSUE_DOCS: IssueDocument[] = [
  {
    id: "ISS-1",
    issueNo: "ISS-202612-0005",
    issueType: "SERVICE_JOB",
    refDoc: "JOB-6912-014",
    departmentOrCustomer: "รพ.แกลง จ.ระยอง (แผนกเวชระเบียน)",
    requester: "วิชัย ศรีสุข (ช่างภาคสนาม)",
    warehouseCode: "WH-INK",
    warehouseName: "คลังหมึกและโทนเนอร์ (WH-INK)",
    itemCount: 2,
    requestDate: "15/12/2569",
    status: "PENDING_APPROVAL",
    lines: [
      {
        itemCode: "TON-001",
        itemName: "HP 76A Black Toner Cartridge",
        qty: 4,
        unit: "Toner",
        allocatedLotSn: "LOT-HP76A-2604 (Exp 04/2570)",
        fefoNote: "FEFO: จ่ายล็อตใกล้หมดอายุก่อน",
      },
      {
        itemCode: "SPT-002",
        itemName: "Pickup Roller Assembly HP/Canon",
        qty: 2,
        unit: "Set",
        allocatedLotSn: "BATCH-PR-2610",
      },
    ],
  },
  {
    id: "ISS-2",
    issueNo: "ISS-202612-0004",
    issueType: "RENTAL_DELIVERY",
    refDoc: "CNT-2026-089",
    departmentOrCustomer: "รพ.ตำรวจ (อาคารเฉลิมพระเกียรติ)",
    requester: "ธนพล แก้วมณี (ช่างติดตั้ง)",
    warehouseCode: "WH-RENTAL",
    warehouseName: "คลังเครื่องเช่า & สำรอง (WH-RENTAL)",
    itemCount: 2,
    requestDate: "14/12/2569",
    status: "PENDING_APPROVAL",
    lines: [
      {
        itemCode: "PRN-003",
        itemName: "Brother MFC-L2750DW",
        qty: 2,
        unit: "Printer",
        allocatedLotSn: "SN: BRO2750-R011, BRO2750-R012",
      },
      {
        itemCode: "ACC-001",
        itemName: "USB 2.0 Printer Cable A-to-B 1.5M",
        qty: 2,
        unit: "Piece",
        allocatedLotSn: "NONE",
      },
    ],
  },
  {
    id: "ISS-3",
    issueNo: "ISS-202612-0003",
    issueType: "DIRECT_SALE",
    refDoc: "SO-202612-041",
    departmentOrCustomer: "บริษัท สยามเมดิคอล กรุ๊ป จำกัด",
    requester: "กนกวรรณ ฝ่ายขาย",
    warehouseCode: "WH-NEW",
    warehouseName: "คลังเครื่องพิมพ์ใหม่ (WH-NEW)",
    itemCount: 1,
    requestDate: "14/12/2569",
    status: "POSTED",
    lines: [
      {
        itemCode: "PRN-001",
        itemName: "HP LaserJet Pro M404dn",
        qty: 3,
        unit: "Printer",
        allocatedLotSn: "SN: HPM404-261101..261103",
      },
    ],
  },
  {
    id: "ISS-4",
    issueNo: "ISS-202612-0002",
    issueType: "VAN_REPLENISH",
    refDoc: "REQ-VAN01-019",
    departmentOrCustomer: "คลังรถช่าง 01 — วิชัย ศรีสุข",
    requester: "วิชัย ศรีสุข (ช่างภาคสนาม)",
    warehouseCode: "WH-INK",
    warehouseName: "คลังหมึกและโทนเนอร์ (WH-INK)",
    itemCount: 2,
    requestDate: "13/12/2569",
    status: "POSTED",
    lines: [
      {
        itemCode: "TON-004",
        itemName: "Brother TN-2480 Black Toner",
        qty: 6,
        unit: "Toner",
        allocatedLotSn: "LOT-BRO-2608A (Exp 08/2570)",
        fefoNote: "FEFO Verified",
      },
      {
        itemCode: "CON-002",
        itemName: "Thermal Label Roll 100x150mm",
        qty: 10,
        unit: "Roll",
        allocatedLotSn: "NONE",
      },
    ],
  },
  {
    id: "ISS-5",
    issueNo: "ISS-202612-0001",
    issueType: "SERVICE_JOB",
    refDoc: "JOB-6912-008",
    departmentOrCustomer: "รพ.ระยอง (ห้องจ่ายยาผู้ป่วยนอก)",
    requester: "ธนพล แก้วมณี (ช่างซ่อมบำรุง)",
    warehouseCode: "WH-PART",
    warehouseName: "คลังอะไหล่เครื่องพิมพ์ (WH-PART)",
    itemCount: 1,
    requestDate: "12/12/2569",
    status: "POSTED",
    lines: [
      {
        itemCode: "SPT-001",
        itemName: "HP Fuser Assembly M404/M428",
        qty: 1,
        unit: "Unit",
        allocatedLotSn: "SN: FUS404-261005",
      },
    ],
  },
];

// ───────────────────────── 4. Stock Transfer ─────────────────────────
export type TransferDocStatus = "PENDING_ACCOUNTING" | "IN_TRANSIT" | "COMPLETED";

export type TransferLineItem = {
  itemCode: string;
  itemName: string;
  qty: number;
  unit: string;
  serialOrLot: string;
};

export type TransferDocument = {
  id: string;
  trfNo: string;
  transferKind: "WAREHOUSE" | "FIXED_ASSET" | "VAN_STOCK";
  sourceWarehouse: string;
  destWarehouse: string;
  itemCount: number;
  transferDate: string;
  sender: string;
  receiver: string;
  status: TransferDocStatus;
  accountingRef: string | null;
  note: string;
  lines: TransferLineItem[];
};

export const INITIAL_TRANSFER_DOCS: TransferDocument[] = [
  {
    id: "TRF-1",
    trfNo: "TRF-202612-0004",
    transferKind: "FIXED_ASSET",
    sourceWarehouse: "คลังเครื่องพิมพ์ใหม่ (WH-NEW)",
    destWarehouse: "คลังเครื่องเช่า & สำรอง (WH-RENTAL)",
    itemCount: 2,
    transferDate: "15/12/2569",
    sender: "สมบัติ คลังมั่น",
    receiver: "ฝ่ายบัญชีทรัพย์สิน (รออนุมัติ)",
    status: "PENDING_ACCOUNTING",
    accountingRef: null,
    note: "โอนเครื่องใหม่เข้า Rental Pool เพื่อปรับสถานะเป็น Fixed Asset สำหรับสัญญาเช่า รพ.ระยอง",
    lines: [
      {
        itemCode: "PRN-001",
        itemName: "HP LaserJet Pro M404dn",
        qty: 2,
        unit: "Printer",
        serialOrLot: "SN: HPM404-261201, HPM404-261202",
      },
    ],
  },
  {
    id: "TRF-2",
    trfNo: "TRF-202612-0003",
    transferKind: "VAN_STOCK",
    sourceWarehouse: "คลังหมึกและโทนเนอร์ (WH-INK)",
    destWarehouse: "คลังรถช่าง 01 — วิชัย ศรีสุข (VAN-01)",
    itemCount: 2,
    transferDate: "15/12/2569",
    sender: "สุภาวดี เก็บรักษา",
    receiver: "-",
    status: "IN_TRANSIT",
    accountingRef: null,
    note: "โอนโทนเนอร์และหมึกขวดเติมรถช่างโซนตะวันออก",
    lines: [
      {
        itemCode: "TON-001",
        itemName: "HP 76A Black Toner Cartridge",
        qty: 5,
        unit: "Toner",
        serialOrLot: "LOT-HP76A-2605",
      },
      {
        itemCode: "TON-003",
        itemName: "Epson 003 Black Ink Bottle 65ml",
        qty: 10,
        unit: "Bottle",
        serialOrLot: "LOT-EPS-2610B",
      },
    ],
  },
  {
    id: "TRF-3",
    trfNo: "TRF-202612-0002",
    transferKind: "VAN_STOCK",
    sourceWarehouse: "คลังอะไหล่เครื่องพิมพ์ (WH-PART)",
    destWarehouse: "คลังรถช่าง 02 — ธนพล แก้วมณี (VAN-02)",
    itemCount: 1,
    transferDate: "14/12/2569",
    sender: "อรทัย มั่นคง",
    receiver: "-",
    status: "IN_TRANSIT",
    accountingRef: null,
    note: "เติมลูกยางดึงกระดาษสำหรับงาน PM ประจำสัปดาห์",
    lines: [
      {
        itemCode: "SPT-002",
        itemName: "Pickup Roller Assembly HP/Canon",
        qty: 10,
        unit: "Set",
        serialOrLot: "BATCH-PR-2611",
      },
    ],
  },
  {
    id: "TRF-4",
    trfNo: "TRF-202612-0001",
    transferKind: "FIXED_ASSET",
    sourceWarehouse: "คลังเครื่องพิมพ์ใหม่ (WH-NEW)",
    destWarehouse: "คลังเครื่องเช่า & สำรอง (WH-RENTAL)",
    itemCount: 1,
    transferDate: "12/12/2569",
    sender: "สมบัติ คลังมั่น",
    receiver: "วิไลลักษณ์ บัญชีทรัพย์สิน",
    status: "COMPLETED",
    accountingRef: "FA-JV-6912-011",
    note: "บันทึกโอนเป็นสินทรัพย์ถาวรและรับเข้า Rental Pool เรียบร้อย",
    lines: [
      {
        itemCode: "PRN-003",
        itemName: "Brother MFC-L2750DW",
        qty: 3,
        unit: "Printer",
        serialOrLot: "SN: BRO2750-R010..R012",
      },
    ],
  },
];

// ───────────────────────── 5. Return & RMA ─────────────────────────
export type ReturnRmaKind = "CUSTOMER_RETURN" | "SWAP_RETURN" | "SUPPLIER_RMA";
export type ReturnRmaStatus = "QUARANTINE" | "SENT_TO_VENDOR" | "REFURBISHED" | "COMPLETED";

export type ReturnRmaDocument = {
  id: string;
  docNo: string;
  kind: ReturnRmaKind;
  partyName: string;
  itemCode: string;
  itemName: string;
  serialNumber: string;
  swapReplacementSn: string | null;
  targetWarehouse: string;
  date: string;
  reason: string;
  status: ReturnRmaStatus;
};

export const INITIAL_RETURN_RMA_DOCS: ReturnRmaDocument[] = [
  {
    id: "RMA-1",
    docNo: "RET-202612-0003",
    kind: "SWAP_RETURN",
    partyName: "รพ.แกลง จ.ระยอง",
    itemCode: "PRN-001",
    itemName: "HP LaserJet Pro M404dn",
    serialNumber: "HPM404-25099",
    swapReplacementSn: "HPM404-DEMO-02",
    targetWarehouse: "คลังกักกันรอตรวจสภาพ (WH-QUARANTINE)",
    date: "15/12/2569",
    reason: "ชุด Fuser ร้อนผิดปกติ ถอดกลับเข้า Quarantine และวางเครื่องสำรองให้ลูกค้าแล้ว",
    status: "QUARANTINE",
  },
  {
    id: "RMA-2",
    docNo: "RMA-202612-0002",
    kind: "SUPPLIER_RMA",
    partyName: "ศูนย์บริการ HP Thailand (RMA)",
    itemCode: "SPT-001",
    itemName: "HP Fuser Assembly M404/M428",
    serialNumber: "FUS404-DEF-991",
    swapReplacementSn: null,
    targetWarehouse: "คลังของเสียรอเคลมศูนย์ (WH-DEFECTIVE)",
    date: "14/12/2569",
    reason: "DOA — เปิดใช้งานครั้งแรกฟิล์มความร้อนขาดในระยะประกัน 90 วัน",
    status: "SENT_TO_VENDOR",
  },
  {
    id: "RMA-3",
    docNo: "RET-202612-0002",
    kind: "CUSTOMER_RETURN",
    partyName: "คลินิกเวชกรรมสมิติสุข",
    itemCode: "PRN-003",
    itemName: "Brother MFC-L2750DW",
    serialNumber: "BRO2750-R004",
    swapReplacementSn: null,
    targetWarehouse: "คลังเครื่องเช่า & สำรอง (WH-RENTAL)",
    date: "12/12/2569",
    reason: "ครบสัญญาเช่า 24 เดือน ตรวจสภาพและทำความสะอาดพร้อมเป็นเครื่องสำรอง",
    status: "REFURBISHED",
  },
  {
    id: "RMA-4",
    docNo: "RMA-202612-0001",
    kind: "SUPPLIER_RMA",
    partyName: "ศูนย์บริการ Epson Thailand",
    itemCode: "SPT-003",
    itemName: "Epson PrecisionCore Print Head L3250",
    serialNumber: "EPSPH-2608-112",
    swapReplacementSn: null,
    targetWarehouse: "คลังอะไหล่เครื่องพิมพ์ (WH-PART)",
    date: "08/12/2569",
    reason: "หัวพิมพ์อุดตันจากโรงงาน ได้รับตัวใหม่เคลมคืนเข้าคลังอะไหล่เรียบร้อย",
    status: "COMPLETED",
  },
];

// ───────────────────────── 6. Stock Count & S/N Control ─────────────────────────
export type CountDocStatus = "COUNTING" | "PENDING_APPROVAL" | "APPROVED";

export type StockCountDocument = {
  id: string;
  countNo: string;
  countType: "CYCLE_COUNT" | "FULL_COUNT" | "VAN_AUDIT";
  warehouseCode: string;
  warehouseName: string;
  itemCode: string;
  itemName: string;
  systemQty: number;
  countedQty: number;
  varianceQty: number;
  varianceValue: number;
  countedBy: string;
  countDate: string;
  status: CountDocStatus;
  reason: string;
};

export const INITIAL_COUNT_DOCS: StockCountDocument[] = [
  {
    id: "CNT-1",
    countNo: "CNT-202612-0003",
    countType: "CYCLE_COUNT",
    warehouseCode: "WH-INK",
    warehouseName: "คลังหมึกและโทนเนอร์ (WH-INK)",
    itemCode: "TON-003",
    itemName: "Epson 003 Black Ink Bottle 65ml",
    systemQty: 216,
    countedQty: 215,
    varianceQty: -1,
    varianceValue: -250,
    countedBy: "สุภาวดี เก็บรักษา",
    countDate: "15/12/2569",
    status: "PENDING_APPROVAL",
    reason: "ขวดหมึกชำรุดรั่วซึม 1 ขวดระหว่างจัดเรียง รออนุมัติปรับปรุงยอดและส่งบัญชี",
  },
  {
    id: "CNT-2",
    countNo: "CNT-202612-0002",
    countType: "VAN_AUDIT",
    warehouseCode: "VAN-01",
    warehouseName: "คลังรถช่าง 01 — วิชัย ศรีสุข",
    itemCode: "TON-004",
    itemName: "Brother TN-2480 Black Toner",
    systemQty: 18,
    countedQty: 18,
    varianceQty: 0,
    varianceValue: 0,
    countedBy: "อรทัย มั่นคง",
    countDate: "14/12/2569",
    status: "APPROVED",
    reason: "ตรวจนับยอดบนรถช่างตรงตามระบบ 100%",
  },
  {
    id: "CNT-3",
    countNo: "CNT-202612-0001",
    countType: "CYCLE_COUNT",
    warehouseCode: "WH-PART",
    warehouseName: "คลังอะไหล่เครื่องพิมพ์ (WH-PART)",
    itemCode: "SPT-002",
    itemName: "Pickup Roller Assembly HP/Canon",
    systemQty: 24,
    countedQty: 26,
    varianceQty: 2,
    varianceValue: 960,
    countedBy: "สมบัติ คลังมั่น",
    countDate: "11/12/2569",
    status: "APPROVED",
    reason: "พบอะไหล่คืนจากงานซ่อมที่ยังไม่ได้คีย์รับกลับ ปรับเพิ่มสต็อกเรียบร้อย",
  },
];

export type SnLifecycleStatus =
  | "READY_TO_SELL"
  | "IN_RENTAL"
  | "DEMO_SWAP"
  | "UNDER_REPAIR"
  | "DEFECTIVE";

export type SnTimelineEvent = {
  date: string;
  action: string;
  detail: string;
  actor: string;
};

export type SerialUnitRecord = {
  id: string;
  serialNumber: string;
  companyBarcode: string;
  itemCode: string;
  itemName: string;
  brand: string;
  warehouseName: string;
  customerOrSite: string;
  warrantyStatus: "NOT_ACTIVATED" | "ACTIVE" | "EXPIRED";
  warrantyEnd: string;
  status: SnLifecycleStatus;
  timeline: SnTimelineEvent[];
};

export const INITIAL_SN_REGISTRY: SerialUnitRecord[] = [
  {
    id: "SN-1",
    serialNumber: "HPM404-261201",
    companyBarcode: "TP-PRN-000121",
    itemCode: "PRN-001",
    itemName: "HP LaserJet Pro M404dn",
    brand: "HP",
    warehouseName: "คลังเครื่องพิมพ์ใหม่ (WH-NEW)",
    customerOrSite: "-",
    warrantyStatus: "NOT_ACTIVATED",
    warrantyEnd: "เปิดประกันเมื่อติดตั้ง",
    status: "READY_TO_SELL",
    timeline: [
      {
        date: "15/12/2569 09:00",
        action: "รับสินค้าเข้าคลัง (GR-202612-0006)",
        detail: "รับจาก HP Thailand อ้างอิง PO-202612-0018 จัดเก็บ Zone A / Shelf 1",
        actor: "สมบัติ คลังมั่น",
      },
    ],
  },
  {
    id: "SN-2",
    serialNumber: "BRO2750-R011",
    companyBarcode: "TP-RNT-000044",
    itemCode: "PRN-003",
    itemName: "Brother MFC-L2750DW",
    brand: "Brother",
    warehouseName: "คลังเครื่องเช่า & สำรอง (WH-RENTAL)",
    customerOrSite: "รพ.ตำรวจ (สัญญาเช่า CNT-2026-089)",
    warrantyStatus: "ACTIVE",
    warrantyEnd: "12/12/2571",
    status: "IN_RENTAL",
    timeline: [
      {
        date: "10/12/2569 10:15",
        action: "รับสินค้าเข้าคลัง",
        detail: "รับเข้า WH-NEW ตรวจ QC ผ่าน",
        actor: "สมบัติ คลังมั่น",
      },
      {
        date: "12/12/2569 14:00",
        action: "โอนเป็น Fixed Asset (TRF-202612-0001)",
        detail: "โอนเข้าคลังเครื่องเช่า WH-RENTAL อ้างอิง FA-JV-6912-011",
        actor: "วิไลลักษณ์ บัญชีทรัพย์สิน",
      },
      {
        date: "14/12/2569 15:30",
        action: "ติดตั้งหน้างาน & เปิดประกัน",
        detail: "ติดตั้งที่ รพ.ตำรวจ อาคารเฉลิมพระเกียรติ เปิดรับประกัน 24 เดือน",
        actor: "ธนพล แก้วมณี",
      },
    ],
  },
  {
    id: "SN-3",
    serialNumber: "HPM404-DEMO-02",
    companyBarcode: "TP-DMO-000018",
    itemCode: "PRN-001",
    itemName: "HP LaserJet Pro M404dn",
    brand: "HP",
    warehouseName: "คลังเครื่องเช่า & สำรอง (WH-RENTAL)",
    customerOrSite: "รพ.แกลง จ.ระยอง (วางสลับชั่วคราว)",
    warrantyStatus: "ACTIVE",
    warrantyEnd: "01/08/2570",
    status: "DEMO_SWAP",
    timeline: [
      {
        date: "15/12/2569 11:20",
        action: "ส่งมอบเครื่องสำรอง (Swap)",
        detail: "วางทดแทนเครื่อง HPM404-25099 ที่ รพ.แกลง",
        actor: "วิชัย ศรีสุข",
      },
    ],
  },
  {
    id: "SN-4",
    serialNumber: "HPM404-25099",
    companyBarcode: "TP-RNT-000019",
    itemCode: "PRN-001",
    itemName: "HP LaserJet Pro M404dn",
    brand: "HP",
    warehouseName: "คลังกักกันรอตรวจสภาพ (WH-QUARANTINE)",
    customerOrSite: "รับคืนจาก รพ.แกลง",
    warrantyStatus: "ACTIVE",
    warrantyEnd: "15/06/2570",
    status: "UNDER_REPAIR",
    timeline: [
      {
        date: "15/12/2569 11:25",
        action: "รับคืนเข้า Quarantine (RET-202612-0003)",
        detail: "ชุด Fuser ร้อนผิดปกติ รอช่าง Workshop ตรวจเช็กและเปลี่ยนอะไหล่",
        actor: "ช่างสมศักดิ์ ตรวจเช็ก",
      },
    ],
  },
  {
    id: "SN-5",
    serialNumber: "FUS404-DEF-991",
    companyBarcode: "TP-PRT-000309",
    itemCode: "SPT-001",
    itemName: "HP Fuser Assembly M404/M428",
    brand: "HP",
    warehouseName: "คลังของเสียรอเคลมศูนย์ (WH-DEFECTIVE)",
    customerOrSite: "ส่งเคลมศูนย์บริการ HP Thailand",
    warrantyStatus: "ACTIVE",
    warrantyEnd: "10/03/2570",
    status: "DEFECTIVE",
    timeline: [
      {
        date: "14/12/2569 16:40",
        action: "เปิดใบส่งเคลมศูนย์ (RMA-202612-0002)",
        detail: "ฟิล์มความร้อนชำรุดจากโรงงาน ส่งเคลม HP Thailand แล้ว",
        actor: "อรทัย มั่นคง",
      },
    ],
  },
];

// ───────────────────────── 7. Compatibility Matrix ─────────────────────────
export type CompatibilityPair = {
  id: string;
  printerCode: string;
  printerModel: string;
  brand: string;
  compatibleItemCode: string;
  compatibleItemName: string;
  itemType: "INK_TONER" | "SPARE_PARTS" | "ACCESSORIES";
  yieldOrSpec: string;
};

export const INITIAL_COMPAT_MATRIX: CompatibilityPair[] = [
  {
    id: "CMP-1",
    printerCode: "PRN-001",
    printerModel: "HP LaserJet Pro M404dn",
    brand: "HP",
    compatibleItemCode: "TON-001",
    compatibleItemName: "HP 76A Black Toner Cartridge (CF276A)",
    itemType: "INK_TONER",
    yieldOrSpec: "3,000 หน้า (ISO/IEC 19752)",
  },
  {
    id: "CMP-2",
    printerCode: "PRN-001",
    printerModel: "HP LaserJet Pro M404dn",
    brand: "HP",
    compatibleItemCode: "SPT-001",
    compatibleItemName: "HP Fuser Assembly M404/M428 (220V)",
    itemType: "SPARE_PARTS",
    yieldOrSpec: "รอบเปลี่ยนทุก 100,000 หน้า",
  },
  {
    id: "CMP-3",
    printerCode: "PRN-001",
    printerModel: "HP LaserJet Pro M404dn",
    brand: "HP",
    compatibleItemCode: "SPT-002",
    compatibleItemName: "Pickup Roller Assembly HP/Canon",
    itemType: "SPARE_PARTS",
    yieldOrSpec: "รอบเปลี่ยนทุก 50,000 หน้า",
  },
  {
    id: "CMP-4",
    printerCode: "PRN-001",
    printerModel: "HP LaserJet Pro M404dn",
    brand: "HP",
    compatibleItemCode: "ACC-002",
    compatibleItemName: "HP 550-Sheet Paper Feeder Tray (D9P29A)",
    itemType: "ACCESSORIES",
    yieldOrSpec: "ถาดกระดาษเสริม 550 แผ่น",
  },
  {
    id: "CMP-5",
    printerCode: "PRN-002",
    printerModel: "Epson EcoTank L3250",
    brand: "Epson",
    compatibleItemCode: "TON-003",
    compatibleItemName: "Epson 003 Black Ink Bottle 65ml",
    itemType: "INK_TONER",
    yieldOrSpec: "4,500 หน้า (ขาว-ดำ)",
  },
  {
    id: "CMP-6",
    printerCode: "PRN-002",
    printerModel: "Epson EcoTank L3250",
    brand: "Epson",
    compatibleItemCode: "SPT-003",
    compatibleItemName: "Epson PrecisionCore Print Head L3250",
    itemType: "SPARE_PARTS",
    yieldOrSpec: "หัวพิมพ์แท้ศูนย์ Epson",
  },
  {
    id: "CMP-7",
    printerCode: "PRN-003",
    printerModel: "Brother MFC-L2750DW",
    brand: "Brother",
    compatibleItemCode: "TON-004",
    compatibleItemName: "Brother TN-2480 Black Toner High Yield",
    itemType: "INK_TONER",
    yieldOrSpec: "3,000 หน้า",
  },
  {
    id: "CMP-8",
    printerCode: "PRN-003",
    printerModel: "Brother MFC-L2750DW",
    brand: "Brother",
    compatibleItemCode: "TON-005",
    compatibleItemName: "Brother DR-2455 Drum Unit",
    itemType: "INK_TONER",
    yieldOrSpec: "12,000 หน้า",
  },
];

// ───────────────────────── 8. Stock Card & Expiry Reports ─────────────────────────
export type StockCardEntry = {
  id: string;
  date: string;
  docNo: string;
  txType: "IN_GR" | "OUT_ISSUE" | "TRANSFER" | "RETURN" | "ADJUST";
  itemCode: string;
  itemName: string;
  warehouse: string;
  lotOrSn: string;
  qtyIn: number;
  qtyOut: number;
  balanceAfter: number;
  unitCost: number;
  actor: string;
};

export const INITIAL_STOCK_CARDS: StockCardEntry[] = [
  {
    id: "SC-01",
    date: "15/12/2569 09:05",
    docNo: "GR-202612-0006",
    txType: "IN_GR",
    itemCode: "PRN-001",
    itemName: "HP LaserJet Pro M404dn",
    warehouse: "WH-NEW",
    lotOrSn: "HPM404-261201..261215",
    qtyIn: 15,
    qtyOut: 0,
    balanceAfter: 18,
    unitCost: 8900,
    actor: "สมบัติ คลังมั่น",
  },
  {
    id: "SC-02",
    date: "15/12/2569 08:40",
    docNo: "TRF-202612-0003",
    txType: "TRANSFER",
    itemCode: "TON-001",
    itemName: "HP 76A Black Toner Cartridge",
    warehouse: "WH-INK → VAN-01",
    lotOrSn: "LOT-HP76A-2605",
    qtyIn: 0,
    qtyOut: 5,
    balanceAfter: 64,
    unitCost: 3450,
    actor: "สุภาวดี เก็บรักษา",
  },
  {
    id: "SC-03",
    date: "14/12/2569 15:20",
    docNo: "ISS-202612-0003",
    txType: "OUT_ISSUE",
    itemCode: "PRN-001",
    itemName: "HP LaserJet Pro M404dn",
    warehouse: "WH-NEW",
    lotOrSn: "HPM404-261101..261103",
    qtyIn: 0,
    qtyOut: 3,
    balanceAfter: 3,
    unitCost: 8900,
    actor: "กนกวรรณ ฝ่ายขาย",
  },
  {
    id: "SC-04",
    date: "14/12/2569 11:10",
    docNo: "CNT-202612-0003",
    txType: "ADJUST",
    itemCode: "TON-003",
    itemName: "Epson 003 Black Ink Bottle 65ml",
    warehouse: "WH-INK",
    lotOrSn: "LOT-EPS-2609A",
    qtyIn: 0,
    qtyOut: 1,
    balanceAfter: 215,
    unitCost: 250,
    actor: "สุภาวดี เก็บรักษา",
  },
  {
    id: "SC-05",
    date: "13/12/2569 16:00",
    docNo: "GR-202612-0003",
    txType: "IN_GR",
    itemCode: "PRN-004",
    itemName: "Zebra ZD421 Thermal Label Printer",
    warehouse: "WH-NEW",
    lotOrSn: "ZBR421-261201..261210",
    qtyIn: 10,
    qtyOut: 0,
    balanceAfter: 10,
    unitCost: 14900,
    actor: "สมบัติ คลังมั่น",
  },
  {
    id: "SC-06",
    date: "13/12/2569 13:30",
    docNo: "ISS-202612-0002",
    txType: "OUT_ISSUE",
    itemCode: "TON-004",
    itemName: "Brother TN-2480 Black Toner",
    warehouse: "WH-INK",
    lotOrSn: "LOT-BRO-2608A",
    qtyIn: 0,
    qtyOut: 6,
    balanceAfter: 18,
    unitCost: 2190,
    actor: "วิชัย ศรีสุข",
  },
  {
    id: "SC-07",
    date: "12/12/2569 14:45",
    docNo: "RET-202612-0002",
    txType: "RETURN",
    itemCode: "PRN-003",
    itemName: "Brother MFC-L2750DW",
    warehouse: "WH-RENTAL",
    lotOrSn: "BRO2750-R004",
    qtyIn: 1,
    qtyOut: 0,
    balanceAfter: 12,
    unitCost: 10500,
    actor: "ช่างสมศักดิ์ ตรวจเช็ก",
  },
  {
    id: "SC-08",
    date: "12/12/2569 10:00",
    docNo: "GR-202612-0002",
    txType: "IN_GR",
    itemCode: "CON-001",
    itemName: "กระดาษถ่ายเอกสาร A4 80 แกรม (Double A)",
    warehouse: "WH-INK",
    lotOrSn: "NONE",
    qtyIn: 200,
    qtyOut: 0,
    balanceAfter: 240,
    unitCost: 135,
    actor: "อรทัย มั่นคง",
  },
];

export type ExpiryAlertItem = {
  id: string;
  itemCode: string;
  itemName: string;
  lotNo: string;
  warehouse: string;
  qty: number;
  unit: string;
  expiryDate: string;
  daysLeft: number;
  unitCost: number;
};

export const INITIAL_EXPIRY_ALERTS: ExpiryAlertItem[] = [
  {
    id: "EXP-1",
    itemCode: "TON-002",
    itemName: "Canon PG-47 Black Ink Cartridge",
    lotNo: "LOT-CN47-2501",
    warehouse: "WH-INK",
    qty: 6,
    unit: "Cartridge",
    expiryDate: "05/01/2570",
    daysLeft: 21,
    unitCost: 420,
  },
  {
    id: "EXP-2",
    itemCode: "TON-001",
    itemName: "HP 76A Black Toner Cartridge",
    lotNo: "LOT-HP76A-2502",
    warehouse: "WH-INK",
    qty: 8,
    unit: "Toner",
    expiryDate: "28/01/2570",
    daysLeft: 44,
    unitCost: 3450,
  },
  {
    id: "EXP-3",
    itemCode: "TON-003",
    itemName: "Epson 003 Black Ink Bottle 65ml",
    lotNo: "LOT-EPS-2506A",
    warehouse: "WH-INK",
    qty: 25,
    unit: "Bottle",
    expiryDate: "15/03/2570",
    daysLeft: 90,
    unitCost: 250,
  },
  {
    id: "EXP-4",
    itemCode: "TON-004",
    itemName: "Brother TN-2480 Black Toner",
    lotNo: "LOT-BRO-2608A",
    warehouse: "VAN-01",
    qty: 6,
    unit: "Toner",
    expiryDate: "30/08/2570",
    daysLeft: 258,
    unitCost: 2190,
  },
];
