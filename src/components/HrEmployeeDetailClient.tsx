"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import {
  ArrowLeft,
  Award,
  BadgeCheck,
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Mail,
  Printer,
  Settings2,
  Shield,
  X,
} from "lucide-react";
import { HR_ATTENDANCE_STATUS, HR_EMPLOYMENT_STATUS, HR_LEAVE_TYPE, HR_REQUEST_STATUS } from "@/lib/constants";
import { money } from "@/lib/format";
import {
  calcGradeFromScore,
  loadEvaluations,
  PROBATION_OUTCOME_META,
  type EvaluationType,
  type HrEvaluationRecord,
} from "@/lib/hrEvaluations";
import { HrEvaluationModal } from "./HrEvaluationModal";

export type HrEmployeeProfile = {
  id: string;
  empCode: string;
  fullNameTh: string;
  fullNameEn: string;
  initial: string;
  employmentStatus: string;
  position: string;
  department: string;
  branch: string;
  startDateStr: string;
  tenureStr: string;
  phone: string;
  email: string;
  idCardNo: string;
  bloodGroup: string;
  bankProvider: string;
  bankAccountNo: string;
  bankAccountName: string;
  bankBranch: string;
  workSchedule: string;
  probationDays: number;
  otEligible: boolean;
  noticePeriod: string;
  payrollCycle: string;
  baseSalary: number;
  positionAllowance: number;
  skillAllowance: number;
  transportAllowance: number;
  colaAllowance: number;
  annualLeaveQuota: number;
  annualLeaveUsed: number;
  businessLeaveQuota: number;
  businessLeaveUsed: number;
  unpaidLeaveQuota: number;
  unpaidLeaveUsed: number;
  sickLeaveQuota: number;
  sickLeaveUsed: number;
  kpiGrade: string;
  kpiScore: number;
  attendanceRate: number;
  otHoursMonth: number;
  documents: { key: string; label: string; fileName: string; fileSize?: string; status?: string }[];
  educations: { level: string; institution: string; major: string; gpa: string; gradYear: string }[];
  attendances: { id: string; workDate: string; checkIn: string; checkOut: string; status: string; location: string }[];
  leaves: { id: string; leaveNo: string; leaveType: string; startDate: string; days: number; reason: string; status: string }[];
};

const PROFILE_TABS = [
  { key: "personal", label: "ข้อมูลส่วนตัว" },
  { key: "attendance", label: "การสถิติการทำงาน & การลา" },
  { key: "salary", label: "เงินเดือน & สิทธิประโยชน์" },
  { key: "contract", label: "สัญญาจ้าง" },
  { key: "kpi", label: "ผลการประเมิน KPI & การทำงาน" },
  { key: "system", label: "ข้อมูลระบบและสิทธิ์การใช้งาน" },
] as const;

type ErpRoleKey = "EMPLOYEE" | "APPROVER" | "HR_ADMIN" | "FINANCE" | "SUPER_ADMIN";
type AccountStatusKey = "ACTIVE" | "PENDING" | "SUSPENDED";
type PermFlag = "view" | "create" | "approve" | "admin";

type ModulePerm = {
  enabled: boolean;
  perms: Record<PermFlag, boolean>;
};

type EmployeeAccessConfig = {
  role: ErpRoleKey;
  accountStatus: AccountStatusKey;
  modules: Record<string, ModulePerm>;
  updatedAt: string;
  updatedBy: string;
};

const ERP_ROLES: Record<ErpRoleKey, { label: string; desc: string; cls: string }> = {
  EMPLOYEE: {
    label: "พนักงานทั่วไป (Employee)",
    desc: "เบิกค่าใช้จ่าย เบิกสำนักงาน และดูข้อมูลส่วนตัว/ลงเวลา",
    cls: "border-slate-200 bg-slate-50 text-slate-700",
  },
  APPROVER: {
    label: "หัวหน้าแผนก / ผู้อนุมัติ (Approver)",
    desc: "ตรวจสอบและอนุมัติคำขอเบิก OT วันลา และใบขอซื้อในแผนก",
    cls: "border-sky-200 bg-sky-50 text-sky-700",
  },
  HR_ADMIN: {
    label: "ฝ่ายบุคคล (HR Admin)",
    desc: "จัดการทะเบียนพนักงาน วันลา OT วันหยุด และการประเมินผล",
    cls: "border-indigo-200 bg-indigo-50 text-indigo-700",
  },
  FINANCE: {
    label: "ฝ่ายบัญชีและการเงิน (Finance)",
    desc: "ตรวจสอบอนุมัติจ่าย เคลียร์เงินทดรอง บัญชีแยกประเภท และเจ้าหนี้",
    cls: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  SUPER_ADMIN: {
    label: "ผู้ดูแลระบบสูงสุด (Super Admin)",
    desc: "เข้าถึงและตั้งค่าได้ทุกโมดูลในระบบ ERP",
    cls: "border-amber-200 bg-amber-50 text-amber-800",
  },
};

const ERP_MODULE_LIST: { key: string; label: string }[] = [
  { key: "request_budget", label: "Request Budget" },
  { key: "general_expense", label: "General Expense" },
  { key: "office", label: "Office Requisition" },
  { key: "hr", label: "HR & Self-Service" },
  { key: "accounting", label: "Accounting (GL/AP/Pay)" },
  { key: "procurement", label: "Procurement (PR/PO)" },
  { key: "inventory", label: "Inventory (คลังพัสดุ)" },
  { key: "service", label: "Customer Service" },
];

const ACCOUNT_STATUS_META: Record<AccountStatusKey, { label: string; cls: string }> = {
  ACTIVE: { label: "Active (เปิดใช้งานปกติ)", cls: "text-emerald-700" },
  PENDING: { label: "Pending (รอเปิดใช้งาน)", cls: "text-amber-700" },
  SUSPENDED: { label: "Suspended (ระงับชั่วคราว)", cls: "text-rose-700" },
};

function buildDefaultAccess(role: ErpRoleKey = "EMPLOYEE"): EmployeeAccessConfig {
  const modules: Record<string, ModulePerm> = {};
  for (const m of ERP_MODULE_LIST) {
    const isBasic = ["request_budget", "general_expense", "office", "hr"].includes(m.key);
    let enabled = isBasic;
    let create = isBasic;
    let approve = false;
    let admin = false;

    if (role === "APPROVER") {
      enabled = isBasic || m.key === "procurement";
      approve = ["request_budget", "general_expense", "office", "hr", "procurement"].includes(m.key);
    } else if (role === "HR_ADMIN") {
      enabled = isBasic;
      approve = m.key === "hr";
      admin = m.key === "hr";
    } else if (role === "FINANCE") {
      enabled = isBasic || m.key === "accounting" || m.key === "procurement";
      create = enabled;
      approve = ["request_budget", "general_expense", "accounting"].includes(m.key);
      admin = m.key === "accounting";
    } else if (role === "SUPER_ADMIN") {
      enabled = true;
      create = true;
      approve = true;
      admin = true;
    }

    modules[m.key] = {
      enabled,
      perms: { view: enabled, create, approve, admin },
    };
  }
  return {
    role,
    accountStatus: "ACTIVE",
    modules,
    updatedAt: "ค่าเริ่มต้นระบบ",
    updatedBy: "System",
  };
}

const ACCESS_STORAGE_PREFIX = "erp_hr_emp_access_v1_";

export function HrEmployeeDetailClient({ emp }: { emp: HrEmployeeProfile }) {
  const router = useRouter();
  const [tab, setTab] = useState<(typeof PROFILE_TABS)[number]["key"]>("personal");
  const [evalModalType, setEvalModalType] = useState<EvaluationType | null>(null);
  const [evalHistory, setEvalHistory] = useState<HrEvaluationRecord[]>([]);
  const [evalToast, setEvalToast] = useState<string | null>(null);

  useEffect(() => {
    setEvalHistory(loadEvaluations().filter((ev) => ev.employeeId === emp.id));
  }, [emp.id]);

  // Role & Permissions state (persisted per employee in localStorage)
  const [accessConfig, setAccessConfig] = useState<EmployeeAccessConfig>(() => buildDefaultAccess("EMPLOYEE"));
  const [showAccessModal, setShowAccessModal] = useState(false);
  const [accessDraft, setAccessDraft] = useState<EmployeeAccessConfig>(() => buildDefaultAccess("EMPLOYEE"));
  const [accessToast, setAccessToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(`${ACCESS_STORAGE_PREFIX}${emp.id}`);
      if (raw) {
        const parsed = JSON.parse(raw) as EmployeeAccessConfig;
        if (parsed && parsed.role && parsed.modules) {
          setAccessConfig(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [emp.id]);

  const openAccessModal = () => {
    setAccessDraft(JSON.parse(JSON.stringify(accessConfig)) as EmployeeAccessConfig);
    setShowAccessModal(true);
  };

  const applyRolePreset = (nextRole: ErpRoleKey) => {
    const preset = buildDefaultAccess(nextRole);
    setAccessDraft((prev) => ({
      ...preset,
      accountStatus: prev.accountStatus,
    }));
  };

  const toggleDraftModule = (modKey: string) => {
    setAccessDraft((prev) => {
      const cur = prev.modules[modKey];
      const nextEnabled = !cur?.enabled;
      return {
        ...prev,
        modules: {
          ...prev.modules,
          [modKey]: {
            enabled: nextEnabled,
            perms: {
              view: nextEnabled,
              create: nextEnabled ? cur?.perms.create ?? true : false,
              approve: nextEnabled ? cur?.perms.approve ?? false : false,
              admin: nextEnabled ? cur?.perms.admin ?? false : false,
            },
          },
        },
      };
    });
  };

  const toggleDraftPerm = (modKey: string, flag: PermFlag) => {
    setAccessDraft((prev) => {
      const cur = prev.modules[modKey];
      if (!cur) return prev;
      const nextVal = !cur.perms[flag];
      return {
        ...prev,
        modules: {
          ...prev.modules,
          [modKey]: {
            enabled: nextVal ? true : cur.enabled,
            perms: {
              ...cur.perms,
              [flag]: nextVal,
              view: flag === "view" ? nextVal : nextVal ? true : cur.perms.view,
            },
          },
        },
      };
    });
  };

  const handleSaveAccess = () => {
    const saved: EmployeeAccessConfig = {
      ...accessDraft,
      updatedAt: new Date().toLocaleString("th-TH"),
      updatedBy: "Somchai W.",
    };
    setAccessConfig(saved);
    try {
      window.localStorage.setItem(`${ACCESS_STORAGE_PREFIX}${emp.id}`, JSON.stringify(saved));
    } catch {
      // ignore storage errors
    }
    setShowAccessModal(false);
    setAccessToast(`บันทึกสิทธิ์การใช้งาน & Role (${ERP_ROLES[saved.role].label}) เรียบร้อยแล้ว`);
    window.setTimeout(() => setAccessToast(null), 4000);
  };

  const st = HR_EMPLOYMENT_STATUS[emp.employmentStatus] ?? {
    label: emp.employmentStatus,
    short: emp.employmentStatus,
    cls: "bg-slate-100 text-slate-700",
  };
  const totalFixed =
    emp.baseSalary + emp.positionAllowance + emp.skillAllowance + emp.transportAllowance + emp.colaAllowance;
  const annualRemaining = Math.max(0, emp.annualLeaveQuota - emp.annualLeaveUsed);

  const leaveBars = [
    { label: "ลาพักร้อน (Annual Leave)", used: emp.annualLeaveUsed, quota: emp.annualLeaveQuota, note: "แบบสะสมได้ 5 วัน", color: "bg-navy-800" },
    { label: "ลากิจ (Business Leave)", used: emp.businessLeaveUsed, quota: emp.businessLeaveQuota, note: "อนุมัติโดยหัวหน้างาน", color: "bg-sky-600" },
    { label: "ลาไม่รับค่าตอบแทน", used: emp.unpaidLeaveUsed, quota: emp.unpaidLeaveQuota, note: "อนุมัติโดยหัวหน้างาน", color: "bg-indigo-600" },
    { label: "ลาป่วย (Sick Leave)", used: emp.sickLeaveUsed, quota: emp.sickLeaveQuota, note: "เกิน 3 วันต้องมีใบรับรองแพทย์", color: "bg-emerald-600" },
  ];

  return (
    <div className="space-y-5">
      {/* Breadcrumb */}
      <div className="flex items-center justify-between print:hidden">
        <Link href="/hr/employees" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-navy-800">
          <ArrowLeft size={14} /> กลับไปหน้ารายชื่อพนักงาน
        </Link>
      </div>

      {/* Header Card (matching Image 7) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-navy-700 to-navy-900 text-xl font-bold text-white">
              {emp.initial}
              <span className="absolute -right-1 -bottom-1 h-4 w-4 rounded-full border-2 border-white bg-emerald-500" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold text-slate-900">{emp.fullNameTh}</h1>
                <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${st.cls}`}>
                  • {st.short}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1 font-mono text-slate-700">
                  <BadgeCheck size={13} className="text-navy-700" /> {emp.empCode}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Briefcase size={13} /> {emp.position}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Building2 size={13} /> แผนก {emp.department}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Mail size={13} /> {emp.email}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer size={14} /> พิมพ์ประวัติ
            </button>
          </div>
        </div>

        {/* 5 Mini KPI Cards */}
        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
            <div className="text-[11px] text-slate-500">วันลาพักร้อนคงเหลือ</div>
            <div className="mt-1 text-xl font-bold text-sky-700">
              {annualRemaining} <span className="text-xs font-normal text-slate-500">/ {emp.annualLeaveQuota} วัน</span>
            </div>
            <div className="mt-0.5 text-[10px] text-slate-500">ใช้ไปแล้ว {emp.annualLeaveUsed} วัน</div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
            <div className="text-[11px] text-slate-500">สถิติการมาทำงาน (Attendance)</div>
            <div className="mt-1 text-xl font-bold text-emerald-600">{emp.attendanceRate.toFixed(1)}%</div>
            <div className="mt-0.5 text-[10px] text-emerald-700">ตรงเวลาต่อเนื่อง</div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
            <div className="text-[11px] text-slate-500">ชั่วโมง OT สะสมเดือนนี้</div>
            <div className="mt-1 text-xl font-bold text-slate-900">
              {emp.otHoursMonth} <span className="text-xs font-normal text-slate-500">ชม.</span>
            </div>
            <div className="mt-0.5 text-[10px] text-slate-500">ผ่านอนุมัติแล้ว</div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
            <div className="text-[11px] text-slate-500">ฐานเงินเดือน & ค่าตำแหน่ง</div>
            <div className="mt-1 text-xl font-bold text-slate-900">฿{money(emp.baseSalary + emp.positionAllowance, 0)}</div>
            <div className="mt-0.5 text-[10px] text-slate-500">{emp.payrollCycle}</div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
            <div className="text-[11px] text-slate-500">ระดับประเมิน KPI ล่าสุด</div>
            <div className="mt-1 text-xl font-bold text-navy-800">
              {emp.kpiGrade} <span className="text-xs font-normal text-slate-500">({emp.kpiScore.toFixed(2)}/5.0)</span>
            </div>
            <div className="mt-0.5 text-[10px] text-sky-700">เกรดดีเยี่ยม</div>
          </div>
        </div>
      </div>

      {/* 6 Sub-Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-slate-200 bg-white px-4 pt-2 rounded-t-2xl print:hidden">
        {PROFILE_TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={clsx(
              "border-b-2 px-4 py-2.5 text-xs font-semibold transition",
              tab === t.key
                ? "border-navy-800 text-navy-800"
                : "border-transparent text-slate-500 hover:text-slate-800",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Personal Info + Leave Summary + Documents */}
      {tab === "personal" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="mb-4 text-sm font-bold text-slate-900">ข้อมูลทะเบียนและตำแหน่งงาน</h2>
              <div className="grid grid-cols-2 gap-y-4 gap-x-4 text-xs sm:grid-cols-3">
                <div>
                  <div className="text-[11px] text-slate-400">ชื่อ-นามสกุล</div>
                  <div className="mt-0.5 font-semibold text-slate-900">{emp.fullNameTh}</div>
                  <div className="text-[11px] text-slate-500">{emp.fullNameEn || "-"}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">EMPLOYEE ID</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900">{emp.empCode}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">EMAIL (อีเมลองค์กร)</div>
                  <div className="mt-0.5 font-semibold text-sky-700">{emp.email}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">DEPARTMENT (แผนก)</div>
                  <div className="mt-0.5 font-semibold text-slate-900">{emp.department}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">ตำแหน่งงาน</div>
                  <div className="mt-0.5 font-semibold text-slate-900">{emp.position}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">เบอร์โทรศัพท์</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900">{emp.phone}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">วันที่เริ่มงาน</div>
                  <div className="mt-0.5 font-semibold text-slate-900">{emp.startDateStr}</div>
                  <div className="text-[11px] text-sky-600">อายุงาน {emp.tenureStr}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">ประเภทการจ้าง</div>
                  <div className="mt-0.5 font-semibold text-slate-900">{st.label}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">สถานที่ปฏิบัติงาน</div>
                  <div className="mt-0.5 font-semibold text-slate-900">{emp.branch}</div>
                </div>
              </div>
              <div className="mt-4 border-t border-slate-100 pt-3">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 size={14} />{" "}
                  {emp.employmentStatus === "PROBATION" ? `อยู่ระหว่างทดลองงาน (${emp.probationDays} วัน)` : "ผ่านการทดลองงานแล้ว"}
                </span>
              </div>
            </div>

            {/* Leave Summary Bars */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">สรุปสิทธิวันลาประจำปี 2569</h2>
                <Link href="/hr/attendance" className="text-xs font-semibold text-navy-700 hover:underline">
                  ประวัติการลา →
                </Link>
              </div>
              <div className="space-y-4">
                {leaveBars.map((lb) => {
                  const remain = Math.max(0, lb.quota - lb.used);
                  const pct = lb.quota > 0 ? Math.min(100, Math.round((remain / lb.quota) * 100)) : 0;
                  return (
                    <div key={lb.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">{lb.label}</span>
                        <span className="font-semibold text-sky-700">
                          คงเหลือ {remain} / {lb.quota} วัน
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div className={`h-full rounded-full ${lb.color}`} style={{ width: `${pct}%` }} />
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-slate-400">
                        <span>ใช้ไปแล้ว {lb.used} วัน</span>
                        <span>{lb.note}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Attached Documents */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="mb-3 text-sm font-bold text-slate-900">เอกสารแนบในระบบ ({emp.documents.length})</h2>
            <div className="divide-y divide-slate-100">
              {emp.documents.map((d, i) => (
                <div key={i} className="flex items-center justify-between py-2.5 text-xs">
                  <div className="flex items-center gap-2.5">
                    <FileText size={15} className="text-sky-600" />
                    <div>
                      <div className="font-semibold text-slate-800">{d.fileName || d.label}</div>
                      <div className="text-[11px] text-slate-500">{d.label}</div>
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-slate-500">{d.fileSize || "PDF"}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Attendance & Leave */}
      {tab === "attendance" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="mb-3 text-sm font-bold text-slate-900">บันทึกเวลาทำงานล่าสุด</h2>
            <div className="divide-y divide-slate-100 text-xs">
              {emp.attendances.length === 0 ? (
                <div className="py-6 text-center text-slate-400">ยังไม่มีข้อมูลลงเวลา</div>
              ) : (
                emp.attendances.map((a) => {
                  const ast = HR_ATTENDANCE_STATUS[a.status] ?? { label: a.status, cls: "bg-slate-100 text-slate-700" };
                  return (
                    <div key={a.id} className="flex items-center justify-between py-2.5">
                      <div>
                        <div className="font-semibold text-slate-800">{a.workDate}</div>
                        <div className="text-[11px] text-slate-500">{a.location}</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-slate-700">
                          {a.checkIn} - {a.checkOut}
                        </span>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${ast.cls}`}>{ast.label}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="mb-3 text-sm font-bold text-slate-900">ประวัติการลาหยุด</h2>
            <div className="divide-y divide-slate-100 text-xs">
              {emp.leaves.length === 0 ? (
                <div className="py-6 text-center text-slate-400">ยังไม่มีประวัติการลา</div>
              ) : (
                emp.leaves.map((lv) => {
                  const lt = HR_LEAVE_TYPE[lv.leaveType] ?? { label: lv.leaveType, cls: "bg-slate-100" };
                  const lst = HR_REQUEST_STATUS[lv.status] ?? { label: lv.status, cls: "bg-slate-100" };
                  return (
                    <div key={lv.id} className="flex items-center justify-between py-2.5">
                      <div>
                        <div className="font-semibold text-slate-800">
                          {lt.label} ({lv.days} วัน)
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {lv.startDate} · {lv.reason}
                        </div>
                      </div>
                      <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${lst.cls}`}>{lst.label}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Salary & Benefits */}
      {tab === "salary" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="mb-4 text-sm font-bold text-slate-900">โครงสร้างเงินเดือน ค่าตอบแทนประจำ และบัญชีรับเงิน</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2.5 rounded-xl border border-slate-200 p-4 text-xs">
              <div className="flex justify-between"><span>ฐานเงินเดือนประจำ (Base Salary)</span><b className="font-mono">฿{money(emp.baseSalary)}</b></div>
              <div className="flex justify-between"><span>ค่าตอบแทนประจำตำแหน่ง (Position Allowance)</span><b className="font-mono">฿{money(emp.positionAllowance)}</b></div>
              <div className="flex justify-between"><span>ค่าวิชาชีพ / ความสามารถพิเศษ (Skill)</span><b className="font-mono">฿{money(emp.skillAllowance)}</b></div>
              <div className="flex justify-between"><span>ค่าพาหนะและเดินทางเหมาจ่าย</span><b className="font-mono">฿{money(emp.transportAllowance)}</b></div>
              <div className="flex justify-between"><span>ค่าครองชีพประจำ (COLA)</span><b className="font-mono">฿{money(emp.colaAllowance)}</b></div>
              <div className="flex justify-between border-t border-slate-200 pt-2.5 text-sm font-bold text-navy-800">
                <span>รวมเงินได้ประจำต่อเดือน</span>
                <span className="font-mono">฿{money(totalFixed)}</span>
              </div>
            </div>
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/50 p-4 text-xs">
              <div className="font-bold text-slate-800">บัญชีธนาคารรับเงินเดือน</div>
              <div>ธนาคาร: <b>{emp.bankProvider}</b></div>
              <div>เลขที่บัญชี: <b className="font-mono">{emp.bankAccountNo || "-"}</b></div>
              <div>ชื่อบัญชี: <b>{emp.bankAccountName || emp.fullNameTh}</b></div>
              <div>สาขา: <b>{emp.bankBranch || "-"}</b></div>
              <div>รอบการจ่าย: <b>{emp.payrollCycle}</b></div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Contract */}
      {tab === "contract" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs text-xs space-y-3">
          <h2 className="text-sm font-bold text-slate-900">ข้อมูลสัญญาจ้างและเงื่อนไขการทำงาน</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-3.5"><div className="text-slate-500">วันที่เริ่มสัญญา</div><div className="mt-1 font-bold">{emp.startDateStr}</div></div>
            <div className="rounded-xl bg-slate-50 p-3.5"><div className="text-slate-500">ระยะเวลาทดลองงาน</div><div className="mt-1 font-bold">{emp.probationDays} วัน</div></div>
            <div className="rounded-xl bg-slate-50 p-3.5"><div className="text-slate-500">ตารางการทำงาน</div><div className="mt-1 font-bold">{emp.workSchedule}</div></div>
            <div className="rounded-xl bg-slate-50 p-3.5"><div className="text-slate-500">สิทธิเบิกค่าล่วงเวลา (OT)</div><div className="mt-1 font-bold">{emp.otEligible ? "ได้รับสิทธิ (ม.61)" : "ไม่ได้รับสิทธิ (ตำแหน่งบริหาร)"}</div></div>
            <div className="rounded-xl bg-slate-50 p-3.5"><div className="text-slate-500">การบอกกล่าวล่วงหน้า</div><div className="mt-1 font-bold">{emp.noticePeriod}</div></div>
          </div>
        </div>
      )}

      {/* Tab 5: KPI */}
      {tab === "kpi" && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 text-xs shadow-xs">
          {evalToast && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 font-semibold text-emerald-800">
              <CheckCircle2 size={15} />
              <span>{evalToast}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">ผลการประเมิน KPI & ประวัติการศึกษา</h2>
              <p className="mt-0.5 text-[11px] text-slate-500">
                รองรับทั้งการประเมินช่วงทดลองงาน (Probation) และการประเมินประจำปี (Annual KPI)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setEvalModalType("PROBATION")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
              >
                <ClipboardCheck size={14} /> ประเมินทดลองงาน
              </button>
              <button
                type="button"
                onClick={() => setEvalModalType("ANNUAL")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-navy-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-navy-900"
              >
                <Award size={14} /> ประเมินประจำปี / KPI
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
            <div className="text-sm font-bold text-emerald-800">
              ผลการประเมินล่าสุด: เกรด {emp.kpiGrade} ({emp.kpiScore.toFixed(2)} / 5.00)
            </div>
            <div className="mt-1 text-emerald-700">
              สถิติการมาทำงานตรงเวลา {emp.attendanceRate.toFixed(1)}% · ใช้ลาพักร้อน {emp.annualLeaveUsed} วัน · OT {emp.otHoursMonth} ชม.
            </div>
          </div>

          {/* Evaluation History */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="font-bold text-slate-800">ประวัติการประเมิน ({evalHistory.length} ครั้ง)</div>
              <Link href="/hr/evaluations" className="text-[11px] font-semibold text-navy-800 hover:underline">
                ดูหน้าประเมินรวมทุกพนักงาน →
              </Link>
            </div>
            {evalHistory.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-4 text-center text-slate-400">
                ยังไม่มีประวัติการประเมินที่บันทึกใหม่ กดปุ่ม &ldquo;ประเมินทดลองงาน&rdquo; หรือ &ldquo;ประเมินประจำปี / KPI&rdquo; ด้านบนเพื่อเริ่มประเมิน
              </div>
            ) : (
              <div className="space-y-2">
                {evalHistory.map((ev) => {
                  const g = calcGradeFromScore(ev.totalScore);
                  return (
                    <div key={ev.id} className="rounded-xl border border-slate-200 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={clsx(
                              "rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                              ev.type === "PROBATION"
                                ? "border-amber-200 bg-amber-50 text-amber-800"
                                : "border-sky-200 bg-sky-50 text-sky-700",
                            )}
                          >
                            {ev.type === "PROBATION" ? "ประเมินทดลองงาน" : "ประเมินประจำปี / KPI"}
                          </span>
                          <span className="font-bold text-slate-900">{ev.roundLabel}</span>
                          {ev.probationOutcome && (
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${PROBATION_OUTCOME_META[ev.probationOutcome].cls}`}
                            >
                              {PROBATION_OUTCOME_META[ev.probationOutcome].short}
                            </span>
                          )}
                        </div>
                        <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${g.cls}`}>
                          {ev.totalScore.toFixed(2)} / 5.00 · เกรด {ev.grade}
                        </span>
                      </div>
                      {ev.comment && <div className="mt-1.5 text-slate-600">ความเห็น: {ev.comment}</div>}
                      <div className="mt-1 text-[10px] text-slate-400">
                        ผู้ประเมิน: {ev.evaluatorName} · วันที่ {ev.evaluatedAt}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-3">
            <div className="font-bold text-slate-800">ประวัติการศึกษา</div>
            {emp.educations.map((ed, i) => (
              <div key={i} className="rounded-xl border border-slate-200 p-3">
                <div className="font-bold text-slate-800">
                  {ed.level} — {ed.institution}
                </div>
                <div className="text-slate-500">
                  {ed.major} · GPA {ed.gpa} · ปีที่สำเร็จ {ed.gradYear}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Evaluation Modal */}
      {evalModalType && (
        <HrEvaluationModal
          employee={{
            id: emp.id,
            empCode: emp.empCode,
            fullName: emp.fullNameTh,
            department: emp.department,
            position: emp.position,
            employmentStatus: emp.employmentStatus,
            probationDays: emp.probationDays,
            attendanceRate: emp.attendanceRate,
            annualLeaveUsed: emp.annualLeaveUsed,
            otHoursMonth: emp.otHoursMonth,
          }}
          defaultType={evalModalType}
          onClose={() => setEvalModalType(null)}
          onSaved={(record) => {
            setEvalHistory((prev) => [record, ...prev]);
            setEvalModalType(null);
            setEvalToast(
              `บันทึกผล${record.type === "PROBATION" ? "ประเมินทดลองงาน" : "ประเมินประจำปี"}เรียบร้อยแล้ว (เกรด ${record.grade} · ${record.totalScore.toFixed(2)}/5.00)`,
            );
            window.setTimeout(() => setEvalToast(null), 4000);
            router.refresh();
          }}
        />
      )}

      {/* Tab 6: System Access */}
      {tab === "system" && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 text-xs shadow-xs">
          {accessToast && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 font-semibold text-emerald-800">
              <CheckCircle2 size={15} />
              <span>{accessToast}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <Shield size={15} className="text-navy-700" /> ข้อมูลบัญชีผู้ใช้และสิทธิ์การใช้งานระบบ ERP
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-500">
                สามารถกลับมาปรับเปลี่ยน Role สถานะบัญชี และสิทธิ์การเข้าใช้งานแต่ละโมดูลภายหลังได้ตลอดเวลา · อัปเดตล่าสุด: {accessConfig.updatedAt}
              </p>
            </div>
            <button
              type="button"
              onClick={openAccessModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-navy-800 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-900"
            >
              <Settings2 size={14} /> ตั้งค่าสิทธิ์ & Role (Set)
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 p-3.5">
              <div className="text-slate-400">Corporate Account</div>
              <div className="mt-1 font-semibold text-slate-900">{emp.email}</div>
            </div>
            <div className="rounded-xl border border-slate-200 p-3.5">
              <div className="text-slate-400">บทบาทในระบบ (Role)</div>
              <div className="mt-1.5">
                <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${ERP_ROLES[accessConfig.role].cls}`}>
                  {ERP_ROLES[accessConfig.role].label}
                </span>
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 p-3.5">
              <div className="text-slate-400">สถานะบัญชี</div>
              <div className={`mt-1 font-semibold ${ACCOUNT_STATUS_META[accessConfig.accountStatus].cls}`}>
                {ACCOUNT_STATUS_META[accessConfig.accountStatus].label}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 p-3.5">
              <div className="text-slate-400">โมดูลที่เปิดใช้งาน</div>
              <div className="mt-1 font-semibold text-slate-900">
                {ERP_MODULE_LIST.filter((m) => accessConfig.modules[m.key]?.enabled).length} / {ERP_MODULE_LIST.length} โมดูล
              </div>
            </div>
          </div>

          {/* Module Permission Matrix (Read-only preview) */}
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-2.5">โมดูลระบบ ERP</th>
                  <th className="px-3 py-2.5 text-center">สถานะเข้าถึง</th>
                  <th className="px-3 py-2.5 text-center">ดูข้อมูล</th>
                  <th className="px-3 py-2.5 text-center">สร้าง/แก้ไข</th>
                  <th className="px-3 py-2.5 text-center">อนุมัติ</th>
                  <th className="px-3 py-2.5 text-center">ตั้งค่า/Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ERP_MODULE_LIST.map((m) => {
                  const mp = accessConfig.modules[m.key];
                  const enabled = Boolean(mp?.enabled);
                  return (
                    <tr key={m.key} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-semibold text-slate-800">{m.label}</td>
                      <td className="px-3 py-2.5 text-center">
                        <span
                          className={clsx(
                            "rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                            enabled
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-slate-200 bg-slate-50 text-slate-400",
                          )}
                        >
                          {enabled ? "เปิดใช้งาน" : "ปิดสิทธิ์"}
                        </span>
                      </td>
                      {(["view", "create", "approve", "admin"] as PermFlag[]).map((f) => (
                        <td key={f} className="px-3 py-2.5 text-center">
                          {enabled && mp?.perms[f] ? (
                            <CheckCircle2 size={15} className="mx-auto text-emerald-600" />
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Set Role & Permissions */}
      {showAccessModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={() => setShowAccessModal(false)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  ตั้งค่าสิทธิ์การใช้งาน & Role — {emp.fullNameTh}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {emp.empCode} · {emp.email} (เลือก Role เพื่อโหลดสิทธิ์แนะนำ หรือกำหนดรายโมดูลเองได้)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAccessModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">บทบาทหลัก (Role)</label>
                  <select
                    value={accessDraft.role}
                    onChange={(e) => applyRolePreset(e.target.value as ErpRoleKey)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 font-semibold text-slate-800"
                  >
                    {(Object.keys(ERP_ROLES) as ErpRoleKey[]).map((rk) => (
                      <option key={rk} value={rk}>
                        {ERP_ROLES[rk].label}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-[11px] text-slate-500">{ERP_ROLES[accessDraft.role].desc}</p>
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">สถานะบัญชีผู้ใช้</label>
                  <select
                    value={accessDraft.accountStatus}
                    onChange={(e) =>
                      setAccessDraft((prev) => ({
                        ...prev,
                        accountStatus: e.target.value as AccountStatusKey,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 font-semibold text-slate-800"
                  >
                    {(Object.keys(ACCOUNT_STATUS_META) as AccountStatusKey[]).map((sk) => (
                      <option key={sk} value={sk}>
                        {ACCOUNT_STATUS_META[sk].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                    <tr>
                      <th className="px-4 py-2.5">โมดูล</th>
                      <th className="px-3 py-2.5 text-center">เปิดใช้</th>
                      <th className="px-3 py-2.5 text-center">ดู</th>
                      <th className="px-3 py-2.5 text-center">สร้าง/แก้</th>
                      <th className="px-3 py-2.5 text-center">อนุมัติ</th>
                      <th className="px-3 py-2.5 text-center">ตั้งค่า</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ERP_MODULE_LIST.map((m) => {
                      const mp = accessDraft.modules[m.key];
                      const enabled = Boolean(mp?.enabled);
                      return (
                        <tr key={m.key} className="hover:bg-slate-50/70">
                          <td className="px-4 py-2.5 font-semibold text-slate-800">{m.label}</td>
                          <td className="px-3 py-2.5 text-center">
                            <input
                              type="checkbox"
                              checked={enabled}
                              onChange={() => toggleDraftModule(m.key)}
                              className="h-4 w-4 accent-navy-800"
                            />
                          </td>
                          {(["view", "create", "approve", "admin"] as PermFlag[]).map((f) => (
                            <td key={f} className="px-3 py-2.5 text-center">
                              <input
                                type="checkbox"
                                checked={Boolean(enabled && mp?.perms[f])}
                                onChange={() => toggleDraftPerm(m.key, f)}
                                className="h-4 w-4 accent-emerald-600"
                              />
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50/50 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setShowAccessModal(false)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleSaveAccess}
                className="rounded-lg bg-navy-800 px-5 py-2 text-xs font-semibold text-white hover:bg-navy-900"
              >
                บันทึกสิทธิ์ & Role
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
