"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import {
  Box,
  CheckCircle2,
  Paperclip,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  Trash2,
  Upload,
  UserCheck,
  Wallet,
} from "lucide-react";
import { actionCreatePortalRequest } from "@/app/actions";
import { docNoRange, isoDate, money } from "@/lib/format";

type Category = { id: string; code: string; name: string };

type LineRow = {
  id: string;
  docNo: string;
  vendorName: string;
  description: string;
  expenseCode: string;
  expenseAccountName: string;
  vatRate: number;
  whtRate: number;
  grossAmount: string;
  extraNote: string;
  attachmentName: string;
  attachmentUrl: string;
};

type ExpenseTypeOption = {
  key: string;
  sourceCode: string;
  label: string;
  prefix: string;
  isAdvance: boolean;
};

const BUDGET_TYPE_OPTIONS: ExpenseTypeOption[] = [
  { key: "BUDGET_SITE", sourceCode: "BUDGET_SITE", label: "ค่าใช้จ่าย Budget Site", prefix: "BG", isAdvance: true },
  { key: "BUDGET_TRIP_COMPANY", sourceCode: "BUDGET_TRIP", label: "ค่าใช้จ่าย Budget trip บริษัทฯ", prefix: "BTC", isAdvance: true },
  { key: "BUDGET_TRIP_CUSTOMER", sourceCode: "BUDGET_TRIP", label: "ค่าใช้จ่าย Budget Trip ลูกค้า", prefix: "BTU", isAdvance: true },
];

// แยกประเภทการเบิกในหน้า Request ค่าใช้จ่ายทั่วไป เป็น 2 ประเภทหลัก: ค่าใช้จ่ายทั่วไป | เงินสดย่อย
const GENERAL_TYPE_OPTIONS: ExpenseTypeOption[] = [
  { key: "GENERAL_EXPENSE", sourceCode: "GENERAL_EXPENSE", label: "ค่าใช้จ่ายทั่วไป", prefix: "REQ", isAdvance: false },
  { key: "PETTY_CASH", sourceCode: "PETTY_CASH", label: "เงินสดย่อย", prefix: "PC", isAdvance: false },
];

type GeneralMasterCategoryKey = "TELEPHONE" | "WATER" | "ELECTRICITY" | "EASY_PASS";

type GeneralMasterCategoryMeta = {
  key: GeneralMasterCategoryKey;
  label: string;
  dropdownLabel: string;
  sourceCode: string;
  prefix: string;
  expenseCode: string;
  expenseAccountName: string;
};

const GENERAL_MASTER_CATEGORIES: GeneralMasterCategoryMeta[] = [
  {
    key: "TELEPHONE",
    label: "ค่าโทรศัพท์",
    dropdownLabel: "ค่าโทรศัพท์ (เบอร์โทรศัพท์)",
    sourceCode: "TELEPHONE",
    prefix: "TL",
    expenseCode: "6200-06-01",
    expenseAccountName: "ค่าโทรศัพท์",
  },
  {
    key: "WATER",
    label: "ค่าน้ำ",
    dropdownLabel: "ค่าน้ำประปา",
    sourceCode: "UTILITIES",
    prefix: "WT",
    expenseCode: "6200-07-01",
    expenseAccountName: "ค่าสาธารณูปโภค",
  },
  {
    key: "ELECTRICITY",
    label: "ค่าไฟ",
    dropdownLabel: "ค่าไฟฟ้า",
    sourceCode: "UTILITIES",
    prefix: "EL",
    expenseCode: "6200-07-01",
    expenseAccountName: "ค่าสาธารณูปโภค",
  },
  {
    key: "EASY_PASS",
    label: "ค่า Easy Pass",
    dropdownLabel: "ค่า Easy Pass",
    sourceCode: "EASY_PASS",
    prefix: "EP",
    expenseCode: "6200-04-05",
    expenseAccountName: "ค่าทางด่วน",
  },
];

type MasterExpenseRow = {
  id: string;
  categoryKey: GeneralMasterCategoryKey;
  docNo: string;
  itemTitle: string;
  provider: string;
  providerBadgeCls: string;
  ownerInitial: string;
  ownerName: string;
  ownerEmpCode: string;
  vatRate: number;
  whtRate: number;
  grossAmount: string;
  selected: boolean;
  attachmentName: string;
  attachmentUrl: string;
};

const INITIAL_MASTER_ROWS: MasterExpenseRow[] = [
  // 1. หมวดค่าโทรศัพท์ (TELEPHONE)
  {
    id: "tel-1",
    categoryKey: "TELEPHONE",
    docNo: "TL691201",
    itemTitle: "081-234-1111",
    provider: "AIS",
    providerBadgeCls: "bg-emerald-50 text-emerald-700 border-emerald-200",
    ownerInitial: "A",
    ownerName: "นาย A (อานนท์ วงศ์ดี)",
    ownerEmpCode: "EMP-10021",
    vatRate: 7,
    whtRate: 3,
    grossAmount: "200",
    selected: true,
    attachmentName: "",
    attachmentUrl: "",
  },
  {
    id: "tel-2",
    categoryKey: "TELEPHONE",
    docNo: "TL691202",
    itemTitle: "081-234-2222",
    provider: "AIS",
    providerBadgeCls: "bg-emerald-50 text-emerald-700 border-emerald-200",
    ownerInitial: "ก",
    ownerName: "กันต์ กันตพล",
    ownerEmpCode: "EMP-2024-0042",
    vatRate: 7,
    whtRate: 3,
    grossAmount: "200",
    selected: true,
    attachmentName: "",
    attachmentUrl: "",
  },
  {
    id: "tel-3",
    categoryKey: "TELEPHONE",
    docNo: "TL691203",
    itemTitle: "089-456-3311",
    provider: "AIS",
    providerBadgeCls: "bg-emerald-50 text-emerald-700 border-emerald-200",
    ownerInitial: "ว",
    ownerName: "วิชัย ศรีสุข",
    ownerEmpCode: "EMP-10035",
    vatRate: 7,
    whtRate: 3,
    grossAmount: "400",
    selected: true,
    attachmentName: "",
    attachmentUrl: "",
  },
  {
    id: "tel-4",
    categoryKey: "TELEPHONE",
    docNo: "TL691204",
    itemTitle: "086-889-4400",
    provider: "True",
    providerBadgeCls: "bg-rose-50 text-rose-600 border-rose-200",
    ownerInitial: "ส",
    ownerName: "สมชาย ใจดี",
    ownerEmpCode: "EMP-10293",
    vatRate: 7,
    whtRate: 3,
    grossAmount: "0",
    selected: false,
    attachmentName: "",
    attachmentUrl: "",
  },
  {
    id: "tel-5",
    categoryKey: "TELEPHONE",
    docNo: "TL691205",
    itemTitle: "082-551-9900",
    provider: "DTAC",
    providerBadgeCls: "bg-sky-50 text-sky-700 border-sky-200",
    ownerInitial: "ว",
    ownerName: "วรัญญา สิริโภคิน",
    ownerEmpCode: "EMP-2024-0018",
    vatRate: 7,
    whtRate: 3,
    grossAmount: "0",
    selected: false,
    attachmentName: "",
    attachmentUrl: "",
  },

  // 2. หมวดค่าน้ำ (WATER)
  {
    id: "wat-1",
    categoryKey: "WATER",
    docNo: "WT691201",
    itemTitle: "มิเตอร์น้ำ MWA-1049281 (สำนักงานใหญ่ กทม.)",
    provider: "MWA ประปานครหลวง",
    providerBadgeCls: "bg-sky-50 text-sky-700 border-sky-200",
    ownerInitial: "อ",
    ownerName: "อรทัย มั่นคง",
    ownerEmpCode: "EMP-10008",
    vatRate: 7,
    whtRate: 0,
    grossAmount: "1250",
    selected: true,
    attachmentName: "",
    attachmentUrl: "",
  },
  {
    id: "wat-2",
    categoryKey: "WATER",
    docNo: "WT691202",
    itemTitle: "มิเตอร์น้ำ PWA-884120 (ศูนย์บริการสาขาระยอง)",
    provider: "PWA ประปาภูมิภาค",
    providerBadgeCls: "bg-cyan-50 text-cyan-700 border-cyan-200",
    ownerInitial: "ว",
    ownerName: "วิชัย ศรีสุข",
    ownerEmpCode: "EMP-10035",
    vatRate: 7,
    whtRate: 0,
    grossAmount: "680",
    selected: true,
    attachmentName: "",
    attachmentUrl: "",
  },
  {
    id: "wat-3",
    categoryKey: "WATER",
    docNo: "WT691203",
    itemTitle: "มิเตอร์น้ำ MWA-1049299 (คลังสินค้า WH1)",
    provider: "MWA ประปานครหลวง",
    providerBadgeCls: "bg-sky-50 text-sky-700 border-sky-200",
    ownerInitial: "ธ",
    ownerName: "ธนพล แก้วมณี",
    ownerEmpCode: "EMP-10042",
    vatRate: 7,
    whtRate: 0,
    grossAmount: "0",
    selected: false,
    attachmentName: "",
    attachmentUrl: "",
  },

  // 3. หมวดค่าไฟ (ELECTRICITY)
  {
    id: "elc-1",
    categoryKey: "ELECTRICITY",
    docNo: "EL691201",
    itemTitle: "CA-200194882 (สำนักงานใหญ่ พระราม 9)",
    provider: "MEA ไฟฟ้านครหลวง",
    providerBadgeCls: "bg-amber-50 text-amber-800 border-amber-200",
    ownerInitial: "อ",
    ownerName: "อรทัย มั่นคง",
    ownerEmpCode: "EMP-10008",
    vatRate: 7,
    whtRate: 0,
    grossAmount: "14850",
    selected: true,
    attachmentName: "",
    attachmentUrl: "",
  },
  {
    id: "elc-2",
    categoryKey: "ELECTRICITY",
    docNo: "EL691202",
    itemTitle: "CA-020088124 (ศูนย์ซ่อม & คลังสาขาระยอง)",
    provider: "PEA ไฟฟ้าภูมิภาค",
    providerBadgeCls: "bg-purple-50 text-purple-700 border-purple-200",
    ownerInitial: "ว",
    ownerName: "วิชัย ศรีสุข",
    ownerEmpCode: "EMP-10035",
    vatRate: 7,
    whtRate: 0,
    grossAmount: "6420",
    selected: true,
    attachmentName: "",
    attachmentUrl: "",
  },
  {
    id: "elc-3",
    categoryKey: "ELECTRICITY",
    docNo: "EL691203",
    itemTitle: "CA-200194910 (อาคารคลังสินค้าและ Workshop)",
    provider: "MEA ไฟฟ้านครหลวง",
    providerBadgeCls: "bg-amber-50 text-amber-800 border-amber-200",
    ownerInitial: "ธ",
    ownerName: "ธนพล แก้วมณี",
    ownerEmpCode: "EMP-10042",
    vatRate: 7,
    whtRate: 0,
    grossAmount: "0",
    selected: false,
    attachmentName: "",
    attachmentUrl: "",
  },

  // 4. หมวดค่า Easy Pass (EASY_PASS)
  {
    id: "ep-1",
    categoryKey: "EASY_PASS",
    docNo: "EP691201",
    itemTitle: "OBU-9901-8821 · รถบริการช่าง 1ฒก-4412 (VAN-01)",
    provider: "EXAT Easy Pass",
    providerBadgeCls: "bg-indigo-50 text-indigo-700 border-indigo-200",
    ownerInitial: "ว",
    ownerName: "วิชัย ศรีสุข",
    ownerEmpCode: "EMP-10035",
    vatRate: 7,
    whtRate: 0,
    grossAmount: "1000",
    selected: true,
    attachmentName: "",
    attachmentUrl: "",
  },
  {
    id: "ep-2",
    categoryKey: "EASY_PASS",
    docNo: "EP691202",
    itemTitle: "OBU-9901-8845 · รถบริการช่าง 2ฒข-7890 (VAN-02)",
    provider: "EXAT Easy Pass",
    providerBadgeCls: "bg-indigo-50 text-indigo-700 border-indigo-200",
    ownerInitial: "ธ",
    ownerName: "ธนพล แก้วมณี",
    ownerEmpCode: "EMP-10042",
    vatRate: 7,
    whtRate: 0,
    grossAmount: "1000",
    selected: true,
    attachmentName: "",
    attachmentUrl: "",
  },
  {
    id: "ep-3",
    categoryKey: "EASY_PASS",
    docNo: "EP691203",
    itemTitle: "MFLOW-3301 · รถส่วนกลางฝ่ายขาย กข-1234",
    provider: "M-Flow",
    providerBadgeCls: "bg-sky-50 text-sky-700 border-sky-200",
    ownerInitial: "ส",
    ownerName: "สมพร ใจดี",
    ownerEmpCode: "EMP-10012",
    vatRate: 7,
    whtRate: 0,
    grossAmount: "0",
    selected: false,
    attachmentName: "",
    attachmentUrl: "",
  },
];

const BENEFICIARY_PRESETS = [
  { name: "กันตพล จันไฉนาย (กัน)", bank: "ธนาคารกสิกรไทย (KBANK)", acc: "123-4-56584-2" },
  { name: "นาย กฤษดา ท่านองค์ (ตั้ม)", bank: "ธนาคารกสิกรไทย (KBANK)", acc: "123-4-56789-0" },
  { name: "อรทัย มั่นคง", bank: "ธนาคารไทยพาณิชย์ (SCB)", acc: "234-5-67890-1" },
];

const GENERAL_ITEM_DESCRIPTIONS = [
  "ค่าเดินทางไปติดต่อลูกค้า",
  "ค่าน้ำมัน - ค่าแก๊ส",
  "ค่าเครื่องเขียน / วัสดุสำนักงาน",
  "ค่ารับรองลูกค้า",
  "ค่าทางด่วน Easy Pass",
  "ค่าโทรศัพท์รายเดือน",
  "ค่าไฟฟ้า / น้ำประปา",
  "ค่าซ่อมแซมและบำรุงรักษา",
  "ค่าใช้จ่ายเบ็ดเตล็ดอื่นๆ",
];

function makeRow(idx: number, categories: Category[], prefix = "BG"): LineRow {
  const cat = categories[0] ?? { code: "6200-01-09", name: "ค่าใช้จ่ายเบ็ดเตล็ดอื่น" };
  return {
    id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    docNo: `${prefix}6911${String(idx).padStart(2, "0")}`,
    vendorName: "ปั๊มบางจาก",
    description: "ค่าเดินทางไปติดต่อลูกค้า",
    expenseCode: cat.code,
    expenseAccountName: cat.name,
    vatRate: 7,
    whtRate: 0,
    grossAmount: "200",
    extraNote: "",
    attachmentName: "",
    attachmentUrl: "",
  };
}

export function PortalNewForm({
  categories,
  mode = "budget",
  redirectAfterSubmit = "/portal/track",
}: {
  categories: Category[];
  mode?: "budget" | "general";
  redirectAfterSubmit?: string;
}) {
  const router = useRouter();
  const today = isoDate();
  const inThreeDays = isoDate(new Date(Date.now() + 3 * 86_400_000));
  const typeOptions = mode === "general" ? GENERAL_TYPE_OPTIONS : BUDGET_TYPE_OPTIONS;
  const initialOpt = typeOptions[0];

  const [selectedKey, setSelectedKey] = useState(initialOpt.key);
  const [docDate, setDocDate] = useState(today);
  const [priority, setPriority] = useState<"NORMAL" | "URGENT">("URGENT");
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(inThreeDays);

  // Header Requester fields
  const [costCenter, setCostCenter] = useState(mode === "general" ? "ท็อปโปรไวเดอร์" : "รพ.แกลง");
  const [location, setLocation] = useState(mode === "general" ? "ท็อปโปรไวเดอร์" : "ขนย้ายเซิฟเวอร์");
  const [departmentName, setDepartmentName] = useState(mode === "general" ? "Customer Service" : "SYSTEM");
  const [requesterName, setRequesterName] = useState("กันต์ กันตพล");
  const [project, setProject] = useState("ดำเนินการศึกษาดูงาน ณ รพ.แกลง จ.ระยอง");
  const [purpose, setPurpose] = useState(
    mode === "general" ? "" : "ต้องเข้าประชุมกับฝ่ายบริหารเพื่อพูดคุยความต้องการของระบบ",
  );

  // State สำหรับ "ค่าใช้จ่ายทั่วไป" (Master Table: ค่าโทรศัพท์ | ค่าน้ำ | ค่าไฟ | ค่า Easy Pass)
  const [masterCatKey, setMasterCatKey] = useState<GeneralMasterCategoryKey>("TELEPHONE");
  const [masterRows, setMasterRows] = useState<MasterExpenseRow[]>(INITIAL_MASTER_ROWS);
  const [masterSearch, setMasterSearch] = useState("");
  const [providerFilter, setProviderFilter] = useState("ALL");
  const [draftSavedNotice, setDraftSavedNotice] = useState<string | null>(null);

  const [useDirectEstimate, setUseDirectEstimate] = useState(initialOpt.isAdvance);
  const [directEstimate, setDirectEstimate] = useState("5000");

  const [beneficiaryName, setBeneficiaryName] = useState(BENEFICIARY_PRESETS[0].name);
  const [bankName, setBankName] = useState(BENEFICIARY_PRESETS[0].bank);
  const [bankAccountNo, setBankAccountNo] = useState(BENEFICIARY_PRESETS[0].acc);

  const [rows, setRows] = useState<LineRow[]>(() => [
    makeRow(1, categories, mode === "general" ? "PC" : initialOpt.prefix),
    makeRow(2, categories, mode === "general" ? "PC" : initialOpt.prefix),
  ]);
  const [taxChecked, setTaxChecked] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const isGeneral = mode === "general";
  const isGeneralMasterMode = isGeneral && selectedKey === "GENERAL_EXPENSE";
  const selectedType = typeOptions.find((t) => t.key === selectedKey) ?? initialOpt;
  const activeMasterCat =
    GENERAL_MASTER_CATEGORIES.find((c) => c.key === masterCatKey) ?? GENERAL_MASTER_CATEGORIES[0];

  const calcTax = (grossStr: string, vatRate: number, whtRate: number) => {
    const gross = Math.max(0, Number(grossStr) || 0);
    const preVat = vatRate > 0 ? Math.round((gross / (1 + vatRate / 100)) * 100) / 100 : gross;
    const vat = Math.round((gross - preVat) * 100) / 100;
    const wht = Math.round(preVat * (whtRate / 100) * 100) / 100;
    return { gross, preVat, vat, wht };
  };

  const calcRow = (r: LineRow) => calcTax(r.grossAmount, r.vatRate, r.whtRate);

  // Master rows of the currently selected หมวดรายการ
  const categoryMasterRows = useMemo(
    () => masterRows.filter((r) => r.categoryKey === masterCatKey),
    [masterRows, masterCatKey],
  );

  const providerOptions = useMemo(
    () => Array.from(new Set(categoryMasterRows.map((r) => r.provider))),
    [categoryMasterRows],
  );

  const visibleMasterRows = useMemo(() => {
    const q = masterSearch.trim().toLowerCase();
    return categoryMasterRows.filter((r) => {
      if (providerFilter !== "ALL" && r.provider !== providerFilter) return false;
      if (!q) return true;
      return (
        r.docNo.toLowerCase().includes(q) ||
        r.itemTitle.toLowerCase().includes(q) ||
        r.provider.toLowerCase().includes(q) ||
        r.ownerName.toLowerCase().includes(q) ||
        r.ownerEmpCode.toLowerCase().includes(q)
      );
    });
  }, [categoryMasterRows, masterSearch, providerFilter]);

  const selectedMasterRows = useMemo(
    () => categoryMasterRows.filter((r) => r.selected && (Number(r.grossAmount) || 0) > 0),
    [categoryMasterRows],
  );

  const masterTotalGross = selectedMasterRows.reduce(
    (s, r) => s + calcTax(r.grossAmount, r.vatRate, r.whtRate).gross,
    0,
  );
  const masterTotalVat = selectedMasterRows.reduce(
    (s, r) => s + calcTax(r.grossAmount, r.vatRate, r.whtRate).vat,
    0,
  );
  const masterTotalWht = selectedMasterRows.reduce(
    (s, r) => s + calcTax(r.grossAmount, r.vatRate, r.whtRate).wht,
    0,
  );

  const lineTotal = rows.reduce((s, r) => s + calcRow(r).gross, 0);
  const totalVat = rows.reduce((s, r) => s + calcRow(r).vat, 0);
  const totalWht = rows.reduce((s, r) => s + calcRow(r).wht, 0);
  const finalTotal = !isGeneral && useDirectEstimate ? Math.max(0, Number(directEstimate) || 0) : lineTotal;

  const updateRow = (id: string, patch: Partial<LineRow>) =>
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const updateMasterRow = (id: string, patch: Partial<MasterExpenseRow>) =>
    setMasterRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const handleRowFile = (id: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => updateRow(id, { attachmentName: file.name, attachmentUrl: String(reader.result) });
      reader.readAsDataURL(file);
    } else {
      updateRow(id, { attachmentName: file.name });
    }
  };

  const handleMasterRowFile = (id: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () =>
        updateMasterRow(id, { attachmentName: file.name, attachmentUrl: String(reader.result) });
      reader.readAsDataURL(file);
    } else {
      updateMasterRow(id, { attachmentName: file.name });
    }
  };

  const onSubmitMaster = () => {
    setError(null);
    setDraftSavedNotice(null);
    if (selectedMasterRows.length === 0 || masterTotalGross <= 0) {
      setError("กรุณาติ๊กเลือกรายการและระบุมูลค่ารวม VAT มากกว่า 0 บาท อย่างน้อย 1 รายการ");
      return;
    }

    startTransition(async () => {
      const titleText =
        purpose.trim() || `เบิก${activeMasterCat.label}ประจำเดือน (${selectedMasterRows.length} รายการ)`;
      const res = await actionCreatePortalRequest({
        sourceCode: activeMasterCat.sourceCode,
        expenseType: `ค่าใช้จ่ายทั่วไป (${activeMasterCat.label})`,
        docDate,
        dueDate: inThreeDays,
        priority,
        costCenter,
        location,
        departmentName,
        requesterName,
        project: titleText,
        purpose: titleText,
        estimatedAmount: masterTotalGross,
        totalAmount: masterTotalGross,
        vatAmount: masterTotalVat,
        whtAmount: masterTotalWht,
        isAdvance: false,
        beneficiaryName,
        bankName,
        bankAccountNo,
        bankAccountName: beneficiaryName,
        items: selectedMasterRows.map((r) => {
          const c = calcTax(r.grossAmount, r.vatRate, r.whtRate);
          return {
            docNo: r.docNo,
            vendorName: r.provider,
            description: `${activeMasterCat.label} · ${r.itemTitle}`,
            expenseCode: activeMasterCat.expenseCode,
            expenseAccountName: activeMasterCat.expenseAccountName,
            vatRate: r.vatRate,
            whtRate: r.whtRate,
            preVatAmount: c.preVat,
            vatAmount: c.vat,
            whtAmount: c.wht,
            amount: c.gross,
            note: `ผู้ให้บริการ: ${r.provider} · ผู้รับผิดชอบ: ${r.ownerName} (${r.ownerEmpCode})`,
            attachmentName: r.attachmentName || undefined,
            attachmentUrl: r.attachmentUrl || undefined,
          };
        }),
      });
      if (!res.ok) setError(res.error);
      else router.push(redirectAfterSubmit);
    });
  };

  const onSubmit = () => {
    setError(null);
    if (!taxChecked) {
      setError("กรุณาติ๊กยืนยันตรวจสอบข้อมูลภาษี VAT และหัก ณ ที่จ่ายก่อนส่งคำขอ");
      return;
    }
    if (finalTotal <= 0) {
      setError("ยอดขอเบิกต้องมากกว่า 0 บาท");
      return;
    }

    startTransition(async () => {
      const res = await actionCreatePortalRequest({
        sourceCode: selectedType.sourceCode,
        expenseType: selectedType.label,
        docDate,
        startDate: selectedType.isAdvance ? startDate : undefined,
        endDate: selectedType.isAdvance ? endDate : undefined,
        dueDate: endDate || inThreeDays,
        priority,
        costCenter,
        location,
        departmentName,
        requesterName,
        project,
        purpose,
        estimatedAmount: finalTotal,
        totalAmount: finalTotal,
        vatAmount: totalVat,
        whtAmount: totalWht,
        isAdvance: selectedType.isAdvance,
        beneficiaryName,
        bankName,
        bankAccountNo,
        bankAccountName: beneficiaryName,
        items: rows.map((r) => {
          const c = calcRow(r);
          return {
            docNo: r.docNo,
            vendorName: r.vendorName,
            description: r.description,
            expenseCode: r.expenseCode,
            expenseAccountName: r.expenseAccountName,
            vatRate: r.vatRate,
            whtRate: r.whtRate,
            preVatAmount: c.preVat,
            vatAmount: c.vat,
            whtAmount: c.wht,
            amount: c.gross,
            note:
              [r.extraNote.trim(), r.vendorName ? `เจ้าหนี้: ${r.vendorName}` : ""]
                .filter(Boolean)
                .join(" · ") || undefined,
            attachmentName: r.attachmentName || undefined,
            attachmentUrl: r.attachmentUrl || undefined,
          };
        }),
      });
      if (!res.ok) setError(res.error);
      else router.push(redirectAfterSubmit);
    });
  };

  // ═══════════════════════════════════════════════════════════════════════════════════
  // โหมด "ค่าใช้จ่ายทั่วไป" (Master Table แยกหมวด: ค่าโทรศัพท์ | ค่าน้ำ | ค่าไฟ | ค่า Easy Pass)
  // ═══════════════════════════════════════════════════════════════════════════════════
  if (isGeneralMasterMode) {
    const allVisibleChecked =
      visibleMasterRows.length > 0 && visibleMasterRows.every((r) => r.selected);

    return (
      <div className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-700">
            {error}
          </div>
        )}
        {draftSavedNotice && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800">
            {draftSavedNotice}
          </div>
        )}

        {/* แถวบน: เลือกประเภทการเบิก + ผู้ขอเบิกและหน่วยงาน (ตามภาพที่ 2) */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="card p-5 lg:col-span-4">
            <div className="mb-4 flex items-center gap-2 text-[15px] font-bold text-slate-800">
              <Box size={18} className="text-[#165dff]" />
              <span>เลือกประเภทการเบิก</span>
            </div>
            <div className="grid grid-cols-1 gap-3.5 text-[13px] sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-slate-600">
                  เลขที่เอกสาร <span className="font-normal text-slate-400">(Auto-generated)</span>
                </label>
                <input
                  value={docNoRange(
                    selectedMasterRows.map((r) => r.docNo),
                    `REQ-6912-001`,
                  )}
                  readOnly
                  className="input bg-slate-100/80 font-semibold text-slate-700"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-slate-600">ประเภทการเบิกจ่าย</label>
                <select
                  value={selectedKey}
                  onChange={(e) => {
                    const nextKey = e.target.value;
                    setSelectedKey(nextKey);
                    if (nextKey === "PETTY_CASH") {
                      setCostCenter("รพ.แกลง");
                      setLocation("ขนย้ายเซิฟเวอร์");
                      setDepartmentName("SYSTEM");
                      setPurpose("ต้องเข้าประชุมกับฝ่ายบริหารเพื่อพูดคุยความต้องการของระบบ");
                      setRows((prev) =>
                        prev.map((row, idx) => ({
                          ...row,
                          docNo: `PC6911${String(idx + 1).padStart(2, "0")}`,
                        })),
                      );
                    }
                  }}
                  className="input font-semibold"
                >
                  {GENERAL_TYPE_OPTIONS.map((t) => (
                    <option key={t.key} value={t.key}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-slate-600">วันที่จัดทำ</label>
                <input
                  type="date"
                  value={docDate}
                  onChange={(e) => setDocDate(e.target.value)}
                  className="input"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-slate-600">ระดับความสำคัญในการเบิก</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as "NORMAL" | "URGENT")}
                  className="input"
                >
                  <option value="URGENT">ด่วน</option>
                  <option value="NORMAL">ปกติ</option>
                </select>
              </div>
            </div>
          </div>

          <div className="card p-5 lg:col-span-8">
            <div className="mb-4 flex items-center gap-2 text-[15px] font-bold text-slate-800">
              <UserCheck size={18} className="text-[#165dff]" />
              <span>ผู้ขอเบิกและหน่วยงาน (Requester)</span>
            </div>
            <div className="space-y-3.5 text-[13px]">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-slate-600">รหัสและชื่อรพ.</label>
                  <select value={costCenter} onChange={(e) => setCostCenter(e.target.value)} className="input">
                    <option value="ท็อปโปรไวเดอร์">ท็อปโปรไวเดอร์</option>
                    <option value="รพ.แกลง">รพ.แกลง</option>
                    <option value="รพ.ระยอง">รพ.ระยอง</option>
                    <option value="สยามเมดิคอล กรุ๊ป">สยามเมดิคอล กรุ๊ป</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-slate-600">แผนกใน-นอก</label>
                  <select value={location} onChange={(e) => setLocation(e.target.value)} className="input">
                    <option value="ท็อปโปรไวเดอร์">ท็อปโปรไวเดอร์</option>
                    <option value="สำนักงานใหญ่ พระราม 9">สำนักงานใหญ่ พระราม 9</option>
                    <option value="ศูนย์บริการสาขาระยอง">ศูนย์บริการสาขาระยอง</option>
                    <option value="หน้างานลูกค้า">หน้างานลูกค้า</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-slate-600">ชื่อผู้ใช้เงินหรือแผนกที่ใช้เงิน</label>
                  <select
                    value={departmentName}
                    onChange={(e) => setDepartmentName(e.target.value)}
                    className="input"
                  >
                    <option value="Customer Service">Customer Service</option>
                    <option value="SYSTEM">SYSTEM</option>
                    <option value="ฝ่ายวิศวกรรม">ฝ่ายวิศวกรรม</option>
                    <option value="ฝ่ายขาย">ฝ่ายขาย</option>
                    <option value="ฝ่ายปฏิบัติการ">ฝ่ายปฏิบัติการ</option>
                    <option value="ฝ่ายบุคคล">ฝ่ายบุคคล</option>
                    <option value="ฝ่ายบัญชีและการเงิน">ฝ่ายบัญชีและการเงิน</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-slate-600">หมวดรายการ</label>
                  <select
                    value={masterCatKey}
                    onChange={(e) => {
                      setMasterCatKey(e.target.value as GeneralMasterCategoryKey);
                      setProviderFilter("ALL");
                      setMasterSearch("");
                    }}
                    className="input font-semibold text-slate-900"
                  >
                    {GENERAL_MASTER_CATEGORIES.map((mc) => (
                      <option key={mc.key} value={mc.key}>
                        {mc.dropdownLabel}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[12px] font-semibold text-slate-600">
                    ชื่อโครงการ / วัตถุประสงค์การเบิก
                  </label>
                  <input
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    placeholder="ระบุความประสงค์ เช่น ต้องเข้าประชุมกับฝ่ายบริหารและตรวจสอบระบบงานไอที..."
                    className="input"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ตาราง Master รายละเอียดค่าใช้จ่ายตามหมวดรายการ (ตามภาพที่ 2) */}
        <div className="card p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="h-5 w-1 rounded-full bg-[#165dff]" />
              <h2 className="text-[16px] font-bold text-slate-900">รายละเอียดค่าใช้จ่าย</h2>
              <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[12px] font-semibold text-sky-700">
                Master: {activeMasterCat.label}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative w-64 sm:w-72">
                <Search
                  size={15}
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={masterSearch}
                  onChange={(e) => setMasterSearch(e.target.value)}
                  placeholder="ค้นหาเลขที่เอกสาร, รายการ, ผู้ใช้บริการ"
                  className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pr-3 pl-9 text-[13px] outline-none focus:border-[#165dff]"
                />
              </div>
              <select
                value={providerFilter}
                onChange={(e) => setProviderFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[13px] font-medium text-slate-700 outline-none focus:border-[#165dff]"
              >
                <option value="ALL">ผู้ให้บริการ (ทั้งหมด)</option>
                {providerOptions.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto border-b border-slate-100">
            <table className="w-full min-w-[1140px] text-left">
              <thead className="bg-slate-50/90 text-[12px] font-semibold text-slate-600">
                <tr className="whitespace-nowrap">
                  <th className="w-10 px-3 py-3 text-center">
                    <input
                      type="checkbox"
                      checked={allVisibleChecked}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        const ids = new Set(visibleMasterRows.map((r) => r.id));
                        setMasterRows((prev) =>
                          prev.map((r) =>
                            ids.has(r.id)
                              ? {
                                  ...r,
                                  selected: checked,
                                  grossAmount:
                                    checked && (Number(r.grossAmount) || 0) === 0 ? "200" : r.grossAmount,
                                }
                              : r,
                          ),
                        );
                      }}
                      className="h-4 w-4 rounded accent-[#165dff]"
                    />
                  </th>
                  <th className="w-12 px-2.5 py-3 text-center">NO.</th>
                  <th className="px-3 py-3">รายการ</th>
                  <th className="px-3 py-3 text-center">ผู้ให้บริการ</th>
                  <th className="px-3 py-3">ผู้รับผิดชอบ</th>
                  <th className="px-3 py-3 text-center">VAT</th>
                  <th className="px-3 py-3 text-center">หัก ณ ที่จ่าย</th>
                  <th className="px-3 py-3 text-center">มูลค่าก่อน VAT</th>
                  <th className="px-3 py-3 text-center">มูลค่า VAT</th>
                  <th className="px-3 py-3 text-center">มูลค่ารวม VAT (บาท)</th>
                  <th className="px-3 py-3 text-center">อัพโหลด</th>
                  <th className="px-3 py-3 text-center">สถานะ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {visibleMasterRows.map((r, idx) => {
                  const c = calcTax(r.grossAmount, r.vatRate, r.whtRate);
                  const isRecorded = r.selected && c.gross > 0;
                  return (
                    <tr key={r.id} className="transition hover:bg-slate-50/60">
                      <td className="px-3 py-3.5 text-center">
                        <input
                          type="checkbox"
                          checked={r.selected}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            updateMasterRow(r.id, {
                              selected: checked,
                              grossAmount: checked && c.gross === 0 ? "200" : r.grossAmount,
                            });
                          }}
                          className="h-4 w-4 rounded accent-[#165dff]"
                        />
                      </td>
                      <td className="px-2.5 py-3.5 text-center font-semibold text-slate-700">{idx + 1}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 font-semibold text-slate-900">
                        {r.itemTitle}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-center">
                        <span
                          className={clsx(
                            "inline-flex rounded-md border px-2.5 py-0.5 text-[11px] font-semibold",
                            r.providerBadgeCls,
                          )}
                        >
                          {r.provider}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-[12px] font-bold text-indigo-700">
                            {r.ownerInitial}
                          </span>
                          <div className="leading-tight">
                            <div className="text-[13px] font-semibold text-slate-800">{r.ownerName}</div>
                            <div className="font-mono text-[11px] text-slate-400">{r.ownerEmpCode}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3.5 text-center">
                        <select
                          value={r.vatRate}
                          onChange={(e) => updateMasterRow(r.id, { vatRate: Number(e.target.value) })}
                          className="w-28 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] text-slate-700 outline-none focus:border-[#165dff]"
                        >
                          <option value={7}>มี Vat 7%</option>
                          <option value={0}>ไม่มี VAT</option>
                        </select>
                      </td>
                      <td className="px-3 py-3.5 text-center">
                        <select
                          value={r.whtRate}
                          onChange={(e) => updateMasterRow(r.id, { whtRate: Number(e.target.value) })}
                          className="w-20 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[12px] text-slate-700 outline-none focus:border-[#165dff]"
                        >
                          <option value={0}>0 %</option>
                          <option value={1}>1 %</option>
                          <option value={3}>3 %</option>
                          <option value={5}>5 %</option>
                        </select>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-center font-medium text-slate-700 tabular-nums">
                        {money(c.preVat)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-center font-medium text-slate-700 tabular-nums">
                        {money(c.vat)}
                      </td>
                      <td className="px-3 py-3.5 text-center">
                        <input
                          type="number"
                          min="0"
                          value={r.grossAmount}
                          onChange={(e) => {
                            const val = e.target.value;
                            const num = Number(val) || 0;
                            updateMasterRow(r.id, {
                              grossAmount: val,
                              selected: num > 0 ? true : r.selected,
                            });
                          }}
                          className="w-28 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-center text-[13px] font-semibold text-slate-800 tabular-nums outline-none focus:border-[#165dff]"
                        />
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-center">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50">
                          <Paperclip size={12} className="text-slate-500" />
                          <span>{r.attachmentName ? r.attachmentName.slice(0, 10) : "อัพโหลด"}</span>
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            className="hidden"
                            onChange={(e) => handleMasterRowFile(r.id, e)}
                          />
                        </label>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            updateMasterRow(r.id, {
                              selected: !isRecorded,
                              grossAmount: !isRecorded && c.gross === 0 ? "200" : r.grossAmount,
                            })
                          }
                          className={clsx(
                            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-semibold transition",
                            isRecorded
                              ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                              : "border-amber-200 bg-amber-50 text-amber-700",
                          )}
                        >
                          <span
                            className={clsx(
                              "h-2 w-2 rounded-full",
                              isRecorded ? "bg-emerald-500" : "bg-amber-400",
                            )}
                          />
                          {isRecorded ? "บันทึกค่าใช้จ่าย" : "รอการบันทึก"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {visibleMasterRows.length === 0 && (
                  <tr>
                    <td colSpan={12} className="px-4 py-10 text-center text-slate-400">
                      ไม่พบรายการ Master ที่ตรงกับเงื่อนไขการค้นหา
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* แถบสรุปท้ายตารางตามภาพที่ 2 */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1.5 text-[12px] font-medium text-slate-500">
              <CheckCircle2 size={14} className="text-slate-400" />
              <span>
                รวมทั้งหมด {categoryMasterRows.length} รายการ (เลือกบันทึก {selectedMasterRows.length} รายการ)
              </span>
            </div>
            <div className="flex items-center gap-3 text-[13px]">
              <span className="font-bold text-slate-700">Grand Total:</span>
              <span className="rounded-xl bg-[#eafbf1] px-5 py-2 text-[15px] font-extrabold text-[#0b8a4b] tabular-nums">
                ฿ {money(masterTotalGross, masterTotalGross % 1 === 0 ? 0 : 2)}
              </span>
            </div>
          </div>
        </div>

        {/* ปุ่มขวาล่าง 3 ปุ่ม (ตามภาพที่ 2: ยกเลิก | บันทึกเป็นฉบับร่าง | บันทึก) */}
        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => {
              setMasterRows(INITIAL_MASTER_ROWS);
              setPurpose("");
              setError(null);
              setDraftSavedNotice(null);
            }}
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-[13px] font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setDraftSavedNotice(
                `บันทึกฉบับร่างหมวด "${activeMasterCat.label}" (${selectedMasterRows.length} รายการ · ฿${money(masterTotalGross)}) เรียบร้อยแล้ว`,
              );
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#165dff] bg-white px-5 py-2.5 text-[13px] font-semibold text-[#165dff] transition hover:bg-sky-50"
          >
            <Save size={15} /> บันทึกเป็นฉบับร่าง
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={onSubmitMaster}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#165dff] px-6 py-2.5 text-[13px] font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
          >
            <Send size={15} /> {pending ? "กำลังบันทึก..." : "บันทึก"}
          </button>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════════════
  // โหมด "เงินสดย่อย" (หน้าเดิม) และโหมด "การเบิก request Budget" (/portal/new)
  // ═══════════════════════════════════════════════════════════════════════════════════
  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* แถวบน: เลือกประเภทการเบิก + ผู้ขอเบิกและหน่วยงาน (หน้าเดิม) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="card p-5 lg:col-span-5">
          <div className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-800">
            <Wallet size={18} className="text-brand-600" />
            <span>เลือกประเภทการเบิก</span>
          </div>
          <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-slate-500">
                เลขที่เอกสาร <span className="text-[11px] text-slate-400">(สัมพันธ์กับรายการด้านล่าง)</span>
              </label>
              <input
                value={docNoRange(rows.map((r) => r.docNo), "AUTO")}
                readOnly
                className="input bg-slate-50 font-semibold text-brand-700"
              />
            </div>
            <div>
              <label className="mb-1 block text-slate-500">ประเภทการเบิกจ่าย</label>
              <select
                value={selectedKey}
                onChange={(e) => {
                  const nextKey = e.target.value;
                  setSelectedKey(nextKey);
                  const opt = typeOptions.find((t) => t.key === nextKey);
                  setUseDirectEstimate(Boolean(opt?.isAdvance));
                  const prefix = opt?.prefix ?? "DOC";
                  setRows((prev) =>
                    prev.map((row, idx) => ({
                      ...row,
                      docNo: `${prefix}6911${String(idx + 1).padStart(2, "0")}`,
                    })),
                  );
                }}
                className="input font-semibold"
              >
                {typeOptions.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label} {t.isAdvance ? "(เบิกล่วงหน้า/เคลียร์บิลทีหลัง)" : ""}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-slate-500">วันที่จัดทำ</label>
              <input type="date" value={docDate} onChange={(e) => setDocDate(e.target.value)} className="input" />
            </div>
            <div>
              <label className="mb-1 block text-slate-500">ระดับความสำคัญในการเบิก</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as "NORMAL" | "URGENT")}
                className="input"
              >
                <option value="NORMAL">ปกติ</option>
                <option value="URGENT">ด่วน</option>
              </select>
            </div>
            {!isGeneral && (
              <>
                <div>
                  <label className="mb-1 block text-slate-500">วันที่ไป</label>
                  <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input" />
                </div>
                <div>
                  <label className="mb-1 block text-slate-500">วันที่กลับ / กำหนดจ่าย</label>
                  <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="input" />
                </div>
              </>
            )}
          </div>
        </div>

        <div className="card p-5 lg:col-span-7">
          <div className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-800">
            <UserCheck size={18} className="text-brand-600" />
            <span>ผู้ขอเบิกและหน่วยงาน (Requester)</span>
          </div>
          {isGeneral ? (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-slate-500">รหัสและชื่อ รพ.</label>
                  <input value={costCenter} onChange={(e) => setCostCenter(e.target.value)} className="input" />
                </div>
                <div>
                  <label className="mb-1 block text-slate-500">แผนกใน-นอก</label>
                  <input value={location} onChange={(e) => setLocation(e.target.value)} className="input" />
                </div>
                <div>
                  <label className="mb-1 block text-slate-500">ชื่อผู้ใช้เงินหรือแผนกที่ใช้เงิน</label>
                  <select value={departmentName} onChange={(e) => setDepartmentName(e.target.value)} className="input">
                    <option value="SYSTEM">SYSTEM</option>
                    <option value="Customer Service">Customer Service</option>
                    <option value="ฝ่ายวิศวกรรม">ฝ่ายวิศวกรรม</option>
                    <option value="ฝ่ายขาย">ฝ่ายขาย</option>
                    <option value="ฝ่ายปฏิบัติการ">ฝ่ายปฏิบัติการ</option>
                    <option value="ฝ่ายบุคคล">ฝ่ายบุคคล</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-slate-500">ชื่อโครงการ / วัตถุประสงค์การเบิก</label>
                  <input value={project} onChange={(e) => setProject(e.target.value)} className="input" />
                </div>
                <div>
                  <label className="mb-1 block text-slate-500">รายละเอียดวัตถุประสงค์การเบิก</label>
                  <input
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    placeholder="ระบุความประสงค์ เช่น ต้องเข้าประชุมกับฝ่ายบริหารและตรวจสอบระบบงานไอที..."
                    className="input"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-slate-500">รหัสและชื่อ รพ. / หน้างาน</label>
                <input value={costCenter} onChange={(e) => setCostCenter(e.target.value)} className="input" />
              </div>
              <div>
                <label className="mb-1 block text-slate-500">แผนกใน-นอก / งาน</label>
                <input value={location} onChange={(e) => setLocation(e.target.value)} className="input" />
              </div>
              <div>
                <label className="mb-1 block text-slate-500">แผนกที่ใช้เงิน</label>
                <select value={departmentName} onChange={(e) => setDepartmentName(e.target.value)} className="input">
                  <option value="SYSTEM">SYSTEM</option>
                  <option value="ฝ่ายวิศวกรรม">ฝ่ายวิศวกรรม</option>
                  <option value="ฝ่ายขาย">ฝ่ายขาย</option>
                  <option value="ฝ่ายปฏิบัติการ">ฝ่ายปฏิบัติการ</option>
                  <option value="ฝ่ายบุคคล">ฝ่ายบุคคล</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-slate-500">ชื่อผู้ขอเบิก</label>
                <input value={requesterName} onChange={(e) => setRequesterName(e.target.value)} className="input" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-slate-500">ชื่อโครงการ / หัวข้อการเบิก</label>
                <input value={project} onChange={(e) => setProject(e.target.value)} className="input" />
              </div>
              <div className="sm:col-span-3">
                <label className="mb-1 block text-slate-500">วัตถุประสงค์การเบิก</label>
                <input
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="ระบุวัตถุประสงค์ เช่น ต้องเข้าประชุมกับฝ่ายบริหาร..."
                  className="input"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* แถวกลาง: ยอดรวมเงินประมาณการที่ขอเบิก + บัญชีรับเงินโอน (แสดงเฉพาะ Budget เบิกล่วงหน้า) */}
      {!isGeneral && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="card p-5 lg:col-span-5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">
                {useDirectEstimate ? "ยอดรวมเงินประมาณการที่ขอเบิก" : "ยอดรวมสุทธิจากรายการค่าใช้จ่าย"}
              </span>
              <button
                type="button"
                onClick={() => setUseDirectEstimate((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-600 hover:underline"
              >
                <RefreshCw size={11} />
                {useDirectEstimate ? "สลับเป็นคำนวณจากตาราง" : "สลับเป็นกรอกยอดประมาณการตรง"}
              </button>
            </div>
            <div className="flex items-center gap-2 rounded-xl border-2 border-brand-500/40 bg-brand-50/40 px-4 py-2.5">
              <span className="text-lg font-bold text-slate-500">฿</span>
              {useDirectEstimate ? (
                <input
                  type="number"
                  min="0"
                  step="10"
                  value={directEstimate}
                  onChange={(e) => setDirectEstimate(e.target.value)}
                  className="w-full bg-transparent text-2xl font-extrabold text-slate-900 tabular-nums outline-none"
                />
              ) : (
                <div className="w-full text-2xl font-extrabold text-slate-900 tabular-nums">{money(lineTotal)}</div>
              )}
              <span className="text-xs font-bold text-slate-400">THB</span>
            </div>
            <p className="mt-2 text-[11px] text-brand-600">
              ⇄{" "}
              {selectedType.isAdvance
                ? "Budget Site / Trip: สามารถกรอกยอดเบิกล่วงหน้า (เช่น 5,000) แล้วค่อยแนบบิลจริงมาเคลียร์ทีหลังได้"
                : "สามารถกรอกยอดโดยตรง หรือคำนวณรวมอัตโนมัติจากรายการด้านล่าง"}
            </p>
          </div>

          <div className="card p-5 lg:col-span-7">
            <div className="mb-3 text-xs font-bold text-slate-700">บัญชีรับเงินโอน</div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] text-slate-500">ชื่อบัญชี</label>
                <select
                  value={beneficiaryName}
                  onChange={(e) => {
                    const found = BENEFICIARY_PRESETS.find((b) => b.name === e.target.value);
                    setBeneficiaryName(e.target.value);
                    if (found) {
                      setBankName(found.bank);
                      setBankAccountNo(found.acc);
                    }
                  }}
                  className="input text-xs"
                >
                  {BENEFICIARY_PRESETS.map((b) => (
                    <option key={b.name} value={b.name}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-500">ธนาคาร & เลขบัญชี</label>
                <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs">
                  <div className="font-semibold text-emerald-700">● {bankName}</div>
                  <div className="font-mono text-brand-700">{bankAccountNo}</div>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-500">รหัสผังบัญชีหลัก</label>
                <div className="rounded-lg bg-slate-50 px-3 py-2 font-mono text-xs font-bold text-slate-700">
                  {rows[0]?.expenseCode || "6200-01-09"}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* แถวล่าง: ตารางรายละเอียดค่าใช้จ่าย + Add Row + อัปโหลด (หน้าเดิมสำหรับเงินสดย่อย & Budget) */}
      <div className="card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800">
            {isGeneral ? "รายละเอียดค่าใช้จ่าย (เงินสดย่อย)" : "รายละเอียดค่าใช้จ่าย (ประมาณการ / รายการตามบิล)"}
          </h2>
          <button
            type="button"
            onClick={() =>
              setRows((prev) => [...prev, makeRow(prev.length + 1, categories, selectedType.prefix)])
            }
            className="inline-flex items-center gap-1 text-xs font-bold text-brand-600 hover:underline"
          >
            <Plus size={14} /> Add Row
          </button>
        </div>

        {isGeneral ? (
          <div className="overflow-x-auto border-b border-slate-100">
            <table className="w-full text-left">
              <thead className="border-y border-slate-100 bg-slate-50/70 text-[11px] text-slate-600">
                <tr>
                  <th className="px-2.5 py-2.5 text-center font-semibold whitespace-nowrap">ลำดับ</th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap">เลขที่เอกสาร</th>
                  <th className="px-2.5 py-2.5 font-semibold whitespace-nowrap">ชื่อเจ้าหนี้ตามบิล</th>
                  <th className="px-2.5 py-2.5 font-semibold whitespace-nowrap">รายการชื่อค่าใช้จ่าย</th>
                  <th className="px-3 py-2.5 text-center font-semibold whitespace-nowrap">รหัสผังบัญชี</th>
                  <th className="px-2.5 py-2.5 font-semibold whitespace-nowrap">ชื่อผังบัญชี</th>
                  <th className="px-2.5 py-2.5 text-center font-semibold whitespace-nowrap">VAT</th>
                  <th className="px-2.5 py-2.5 text-center font-semibold whitespace-nowrap">หัก ณ ที่จ่าย</th>
                  <th className="px-3 py-2.5 text-center font-semibold whitespace-nowrap">มูลค่าก่อน VAT</th>
                  <th className="px-3 py-2.5 text-center font-semibold whitespace-nowrap">มูลค่า VAT</th>
                  <th className="px-2.5 py-2.5 text-center font-semibold whitespace-nowrap">มูลค่ารวม VAT (บาท)</th>
                  <th className="px-2.5 py-2.5 text-center font-semibold whitespace-nowrap">อัพโหลด</th>
                  <th className="px-2.5 py-2.5 text-center font-semibold whitespace-nowrap">คำอธิบายเพิ่มเติม</th>
                  <th className="px-2.5 py-2.5 text-center font-semibold whitespace-nowrap uppercase">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {rows.map((r, idx) => {
                  const c = calcRow(r);
                  const descList = GENERAL_ITEM_DESCRIPTIONS.includes(r.description)
                    ? GENERAL_ITEM_DESCRIPTIONS
                    : [r.description, ...GENERAL_ITEM_DESCRIPTIONS];
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/50">
                      <td className="px-2.5 py-3 text-center font-medium text-slate-700">{idx + 1}</td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <input
                          value={r.docNo}
                          onChange={(e) => updateRow(r.id, { docNo: e.target.value })}
                          className="w-24 bg-transparent py-1 text-xs font-semibold text-[#165dff] outline-none focus:underline"
                        />
                      </td>
                      <td className="px-2.5 py-3">
                        <input
                          value={r.vendorName}
                          onChange={(e) => updateRow(r.id, { vendorName: e.target.value })}
                          className="w-28 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-brand-500"
                        />
                      </td>
                      <td className="px-2.5 py-3">
                        <select
                          value={r.description}
                          onChange={(e) => updateRow(r.id, { description: e.target.value })}
                          className="w-44 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-brand-500"
                        >
                          {descList.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-3 text-center text-xs font-medium text-slate-700 whitespace-nowrap">
                        {r.expenseCode}
                      </td>
                      <td className="px-2.5 py-3">
                        <select
                          value={r.expenseCode}
                          onChange={(e) => {
                            const cat = categories.find((x) => x.code === e.target.value);
                            updateRow(r.id, {
                              expenseCode: e.target.value,
                              expenseAccountName: cat?.name || r.expenseAccountName,
                            });
                          }}
                          className="w-36 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-brand-500"
                        >
                          {categories.map((cat) => (
                            <option key={cat.code} value={cat.code}>
                              {cat.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-2.5 py-3 text-center">
                        <select
                          value={r.vatRate}
                          onChange={(e) => updateRow(r.id, { vatRate: Number(e.target.value) })}
                          className="w-24 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700 outline-none focus:border-brand-500"
                        >
                          <option value={7}>มี Vat 7%</option>
                          <option value={0}>ไม่มี VAT</option>
                        </select>
                      </td>
                      <td className="px-2.5 py-3 text-center">
                        <select
                          value={r.whtRate}
                          onChange={(e) => updateRow(r.id, { whtRate: Number(e.target.value) })}
                          className="w-18 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700 outline-none focus:border-brand-500"
                        >
                          <option value={0}>0 %</option>
                          <option value={1}>1 %</option>
                          <option value={3}>3 %</option>
                          <option value={5}>5 %</option>
                        </select>
                      </td>
                      <td className="px-3 py-3 text-center text-xs font-medium text-slate-700 tabular-nums whitespace-nowrap">
                        {money(c.preVat)}
                      </td>
                      <td className="px-3 py-3 text-center text-xs font-medium text-slate-700 tabular-nums whitespace-nowrap">
                        {money(c.vat)}
                      </td>
                      <td className="px-2.5 py-3 text-center">
                        <input
                          type="number"
                          min="0"
                          value={r.grossAmount}
                          onChange={(e) => updateRow(r.id, { grossAmount: e.target.value })}
                          className="w-24 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-center text-xs font-semibold text-slate-800 tabular-nums outline-none focus:border-brand-500"
                        />
                      </td>
                      <td className="px-2.5 py-3 text-center whitespace-nowrap">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50">
                          <Paperclip size={12} className="text-slate-500" />
                          <span>{r.attachmentName ? r.attachmentName.slice(0, 10) : "อัพโหลด"}</span>
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            className="hidden"
                            onChange={(e) => handleRowFile(r.id, e)}
                          />
                        </label>
                      </td>
                      <td className="px-2.5 py-3">
                        <input
                          value={r.extraNote}
                          onChange={(e) => updateRow(r.id, { extraNote: e.target.value })}
                          placeholder="อธิบายเพิ่มเติม.."
                          className="w-28 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 placeholder:text-slate-300 outline-none focus:border-brand-500"
                        />
                      </td>
                      <td className="px-2.5 py-3 text-center">
                        <button
                          type="button"
                          disabled={rows.length <= 1}
                          onClick={() => setRows((prev) => prev.filter((x) => x.id !== r.id))}
                          className="inline-flex items-center justify-center text-rose-500 transition hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-35"
                          title="ลบแถว"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px]">
                <tr>
                  <th className="th w-10">ลำดับ</th>
                  <th className="th">เลขที่เอกสาร</th>
                  <th className="th">ชื่อเจ้าหนี้ตามบิล</th>
                  <th className="th">รายการชื่อค่าใช้จ่าย</th>
                  <th className="th">รหัสผังบัญชี</th>
                  <th className="th">VAT</th>
                  <th className="th">หัก ณ ที่จ่าย</th>
                  <th className="th text-right">มูลค่าก่อน VAT</th>
                  <th className="th text-right">มูลค่า VAT</th>
                  <th className="th w-28 text-right">มูลค่ารวม VAT (บาท)</th>
                  <th className="th">อัปโหลด</th>
                  <th className="th w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {rows.map((r, idx) => {
                  const c = calcRow(r);
                  return (
                    <tr key={r.id}>
                      <td className="td text-center font-medium text-slate-500">{idx + 1}</td>
                      <td className="td">
                        <input
                          value={r.docNo}
                          onChange={(e) => updateRow(r.id, { docNo: e.target.value })}
                          className="input w-24 py-1 text-xs font-semibold text-brand-700"
                        />
                      </td>
                      <td className="td">
                        <input
                          value={r.vendorName}
                          onChange={(e) => updateRow(r.id, { vendorName: e.target.value })}
                          className="input w-28 py-1 text-xs"
                        />
                      </td>
                      <td className="td">
                        <input
                          value={r.description}
                          onChange={(e) => updateRow(r.id, { description: e.target.value })}
                          className="input w-44 py-1 text-xs"
                        />
                      </td>
                      <td className="td">
                        <select
                          value={r.expenseCode}
                          onChange={(e) => {
                            const cat = categories.find((x) => x.code === e.target.value);
                            updateRow(r.id, {
                              expenseCode: e.target.value,
                              expenseAccountName: cat?.name || r.expenseAccountName,
                            });
                          }}
                          className="input w-40 py-1 text-xs"
                        >
                          {categories.map((cat) => (
                            <option key={cat.code} value={cat.code}>
                              {cat.code} · {cat.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="td">
                        <select
                          value={r.vatRate}
                          onChange={(e) => updateRow(r.id, { vatRate: Number(e.target.value) })}
                          className="input w-24 py-1 text-xs"
                        >
                          <option value={7}>มี Vat 7%</option>
                          <option value={0}>ไม่มี VAT</option>
                        </select>
                      </td>
                      <td className="td">
                        <select
                          value={r.whtRate}
                          onChange={(e) => updateRow(r.id, { whtRate: Number(e.target.value) })}
                          className="input w-20 py-1 text-xs"
                        >
                          <option value={0}>0 %</option>
                          <option value={1}>1 %</option>
                          <option value={3}>3 %</option>
                          <option value={5}>5 %</option>
                        </select>
                      </td>
                      <td className="td text-right font-mono text-slate-600 tabular-nums">{money(c.preVat)}</td>
                      <td className="td text-right font-mono text-slate-500 tabular-nums">{money(c.vat)}</td>
                      <td className="td">
                        <input
                          type="number"
                          min="0"
                          value={r.grossAmount}
                          onChange={(e) => updateRow(r.id, { grossAmount: e.target.value })}
                          className="input w-24 py-1 text-right text-xs font-bold tabular-nums"
                        />
                      </td>
                      <td className="td">
                        <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50">
                          <Upload size={12} />
                          <span>{r.attachmentName ? r.attachmentName.slice(0, 12) : "อัปโหลด"}</span>
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            className="hidden"
                            onChange={(e) => handleRowFile(r.id, e)}
                          />
                        </label>
                      </td>
                      <td className="td text-center">
                        {rows.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setRows((prev) => prev.filter((x) => x.id !== r.id))}
                            className="text-slate-400 hover:text-rose-500"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={taxChecked}
              onChange={(e) => setTaxChecked(e.target.checked)}
              className="h-4 w-4 rounded accent-emerald-600"
            />
            <span>ตรวจสอบข้อมูลภาษี VAT และหัก ณ ที่จ่ายเรียบร้อยแล้ว</span>
          </label>
          <div className="flex items-center gap-3 text-xs">
            {!isGeneral && <span className="text-slate-500">ยอดรวมรายการตาราง: ฿{money(lineTotal)}</span>}
            <span className="font-bold text-slate-700">
              {isGeneral ? "Grand Total:" : "Grand Total (ยอดขอเบิก):"}
            </span>
            <span
              className={
                isGeneral
                  ? "rounded-xl bg-[#eafbf1] px-5 py-2 text-sm font-extrabold text-[#0b8a4b] tabular-nums"
                  : "rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1 text-sm font-bold text-emerald-700 tabular-nums"
              }
            >
              ฿ {money(finalTotal, isGeneral && finalTotal % 1 === 0 ? 0 : 2)}
            </span>
          </div>
        </div>
      </div>

      {/* ปุ่มยืนยันการเบิก มุมขวาล่าง */}
      <div className="flex items-center justify-end gap-3">
        <button type="button" disabled={pending} onClick={onSubmit} className="btn-primary px-6 py-2.5">
          <CheckCircle2 size={16} /> ยืนยันการเบิก (ส่งรออนุมัติหัวหน้า/Admin)
        </button>
      </div>
    </div>
  );
}
