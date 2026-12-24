"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  BookCheck,
  BookOpen,
  Boxes,
  Building2,
  CalendarClock,
  CalendarDays,
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  Clock,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  Headset,
  History,
  Home,
  Inbox,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  MapPin,
  Package,
  PackageCheck,
  QrCode,
  RotateCcw,
  Scale,
  ScanBarcode,
  Settings,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Truck,
  UserPlus,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";

type Counts = {
  inbox: number;
  review: number;
  payment: number;
  clearing: number;
  portalTrack: number;
  procPr: number;
  procRfq: number;
  procPo: number;
  procGr: number;
  officeLowStock: number;
  officeReqPending: number;
  officeGatePass: number;
  officeRepairs: number;
  officeNotif: number;
  hrOtPending: number;
  hrLeavePending: number;
  invPutAway: number;
  invTransferPending: number;
  invReturnOpen: number;
  invCountPending: number;
  csUnassigned: number;
  csFieldActive: number;
  csWorkshopOpen: number;
};

type NavItem = { href: string; label: string; icon: React.ElementType; count?: keyof Counts };

const ACCOUNTING_SECTIONS: { title?: string; items: NavItem[] }[] = [
  { items: [{ href: "/dashboard", label: "ภาพรวม (Dashboard)", icon: LayoutDashboard }] },
  {
    title: "Request Management",
    items: [
      { href: "/inbox", label: "กล่องคำขอเบิก (Inbox)", icon: Inbox, count: "inbox" },
      { href: "/review", label: "ตรวจสอบและอนุมัติ", icon: ClipboardCheck, count: "review" },
      { href: "/clearing", label: "เคลียร์เงินทดรอง", icon: BookCheck, count: "clearing" },
    ],
  },
  {
    title: "Payment Management",
    items: [
      { href: "/payments", label: "ศูนย์จ่ายเงิน", icon: Wallet, count: "payment" },
      { href: "/payments/batches", label: "รอบการจ่าย (Batch)", icon: Layers },
      { href: "/payments/history", label: "ประวัติการจ่ายเงิน", icon: History },
    ],
  },
  {
    title: "Accounts & Reports",
    items: [
      { href: "/gl", label: "บัญชีแยกประเภท (GL)", icon: BookOpen },
      { href: "/ap", label: "เจ้าหนี้ (AP)", icon: FileText },
      { href: "/reports", label: "รายงานบัญชี", icon: BarChart3 },
      { href: "/settings", label: "ตั้งค่า", icon: Settings },
    ],
  },
];

const PORTAL_ITEMS: NavItem[] = [
  { href: "/portal/new", label: "ขึ้นทะเบียนเบิกค่าใช้จ่าย", icon: Home },
  { href: "/portal/track", label: "ติดตามการเบิกค่าใช้จ่าย", icon: FilePlus2, count: "portalTrack" },
  { href: "/portal/history", label: "ประวัติการเบิกค่าใช้จ่าย", icon: History },
];

const GENERAL_EXPENSE_ITEMS: NavItem[] = [
  { href: "/general-expense/new", label: "ขึ้นทะเบียนเบิกค่าใช้จ่าย", icon: Home },
  { href: "/general-expense/track", label: "ติดตามการเบิกค่าใช้จ่าย", icon: FilePlus2, count: "portalTrack" },
  { href: "/general-expense/history", label: "ประวัติการเบิกค่าใช้จ่าย", icon: History },
];

const PROCUREMENT_SECTIONS: { title?: string; items: NavItem[] }[] = [
  { items: [{ href: "/procurement", label: "ภาพรวมจัดซื้อ (Dashboard)", icon: LayoutDashboard }] },
  {
    title: "Procure-to-Pay",
    items: [
      { href: "/procurement/pr", label: "ใบขอซื้อ (PR)", icon: ClipboardList, count: "procPr" },
      { href: "/procurement/rfq", label: "เปรียบเทียบใบเสนอราคา", icon: Scale, count: "procRfq" },
      { href: "/procurement/po", label: "ใบสั่งซื้อ (PO)", icon: ShoppingCart, count: "procPo" },
      { href: "/procurement/gr", label: "ตรวจรับ (GR) & ส่งบัญชี", icon: PackageCheck, count: "procGr" },
    ],
  },
  {
    title: "Master Data",
    items: [
      { href: "/procurement/vendors", label: "ทะเบียนผู้ขาย (Vendors)", icon: Building2 },
      { href: "/ap", label: "ไปหน้าเจ้าหนี้บัญชี (AP)", icon: FileSpreadsheet },
    ],
  },
];

const OFFICE_SECTIONS: { title?: string; items: NavItem[] }[] = [
  { items: [{ href: "/office", label: "ภาพรวมเบิกสำนักงาน (M7)", icon: LayoutDashboard }] },
  {
    title: "Inventory & Requisition",
    items: [
      { href: "/office/inventory", label: "คลังวัสดุ & ครุภัณฑ์ (M2)", icon: Boxes, count: "officeLowStock" },
      { href: "/office/requisitions", label: "รายการเบิกสำนักงาน", icon: ClipboardList, count: "officeReqPending" },
      { href: "/office/gate-pass", label: "Gate Pass ออกภายนอก (M4)", icon: QrCode, count: "officeGatePass" },
    ],
  },
  {
    title: "Maintenance & Governance",
    items: [
      { href: "/office/repairs", label: "แจ้งซ่อมภายใน (M5)", icon: Wrench, count: "officeRepairs" },
      { href: "/office/audit", label: "แจ้งเตือน / Audit & สิทธิ์ (M1,M6)", icon: Bell, count: "officeNotif" },
    ],
  },
];

const HR_SECTIONS: { title?: string; items: NavItem[] }[] = [
  { items: [{ href: "/hr", label: "Dashboard", icon: LayoutDashboard }] },
  {
    title: "Employee Management",
    items: [
      { href: "/hr/register", label: "ขึ้นทะเบียนพนักงาน", icon: UserPlus },
      { href: "/hr/employees", label: "พนักงาน", icon: Users },
      { href: "/hr/evaluations", label: "ประเมินผลงาน & ทดลองงาน", icon: ClipboardCheck },
    ],
  },
  {
    title: "Time, OT & Leave",
    items: [
      { href: "/hr/ot", label: "เบี้ยเลี้ยง OT", icon: Clock, count: "hrOtPending" },
      { href: "/hr/attendance", label: "บันทึกเวลา & วันลา", icon: CalendarClock, count: "hrLeavePending" },
      { href: "/hr/holidays", label: "วันหยุดประจำปี", icon: CalendarDays },
    ],
  },
];

const SERVICE_SECTIONS: { title?: string; items: NavItem[] }[] = [
  {
    items: [
      { href: "/service", label: "โครงการทั้งหมด", icon: Home },
      { href: "/service/repairs", label: "แจ้งซ่อมและประเมินอาการ", icon: Wrench },
      { href: "/service/team", label: "ทีมช่างและผู้ใช้งาน", icon: Users },
    ],
  },
];

type InventorySubItem = {
  label: string;
  href?: string;
  dotColor: string;
  disabled?: boolean;
};

const INVENTORY_TX_SUBITEMS: InventorySubItem[] = [
  { label: "รับสินค้าเข้าคลัง (GR)", href: "/inventory/inbound", dotColor: "bg-[#38BDF8]" },
  { label: "เบิกจ่ายสินค้า", href: "/inventory/outbound", dotColor: "bg-[#34D399]" },
  { label: "โอนย้ายพัสดุ", href: "/inventory/transfer", dotColor: "bg-[#FBBF24]" },
  { label: "รับคืนพัสดุ", dotColor: "bg-[#F43F5E]", disabled: true },
];

export function Sidebar({ counts }: { counts: Counts }) {
  const pathname = usePathname();
  const [invTxOpen, setInvTxOpen] = useState(true);
  if (pathname === "/") return null;

  const inPortal = pathname.startsWith("/portal");
  const inGeneral = pathname.startsWith("/general-expense");
  const inProcurement = pathname.startsWith("/procurement");
  const inOffice = pathname.startsWith("/office");
  const inHr = pathname.startsWith("/hr");
  const inInventory = pathname.startsWith("/inventory");
  const inService = pathname.startsWith("/service");

  const isActive = (href: string) => {
    if (href === "/dashboard" || href === "/payments" || href === "/procurement" || href === "/office" || href === "/hr" || href === "/inventory" || href === "/service") {
      return pathname === href;
    }
    return pathname.startsWith(href);
  };

  const renderSection = (sections: { title?: string; items: NavItem[] }[]) =>
    sections.map((s, i) => (
      <div key={i}>
        {s.title && (
          <div className="px-5 pb-1 text-[10px] font-semibold tracking-wider text-blue-200/60 uppercase">
            {s.title}
          </div>
        )}
        {s.items.map((it) => {
          const active = isActive(it.href);
          const Icon = it.icon;
          const n = it.count ? counts[it.count] : 0;
          return (
            <Link
              key={it.href}
              href={it.href}
              className={clsx(
                "relative flex items-center gap-3 px-5 py-2.5 text-[14px] leading-[1.4] font-medium transition",
                active ? "bg-white/12 font-semibold text-white" : "text-blue-50/85 hover:bg-white/6",
              )}
            >
              {active && <span className="absolute inset-y-0 left-0 w-1 bg-amber-400" />}
              <Icon size={17} strokeWidth={1.8} />
              <span className="flex-1">{it.label}</span>
              {n > 0 && (
                <span className="rounded-full bg-danger-500 px-1.5 py-0.5 text-[10px] leading-none font-semibold">
                  {n}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    ));

  const renderInventoryNav = () => {
    const txGroupActive =
      pathname.startsWith("/inventory/inbound") ||
      pathname.startsWith("/inventory/outbound") ||
      pathname.startsWith("/inventory/transfer");

    const disabledItem = (label: string) => (
      <div
        key={label}
        aria-disabled="true"
        title="ยังไม่มีหน้านี้ในระบบ"
        className="flex cursor-not-allowed items-center gap-3 px-5 py-2.5 text-[14px] leading-[1.4] font-medium text-blue-100/40 select-none"
      >
        <Home size={18} strokeWidth={1.8} />
        <span className="flex-1">{label}</span>
      </div>
    );

    const linkItem = (href: string, label: string) => {
      const active = pathname === href || pathname.startsWith(href + "/");
      return (
        <Link
          key={href}
          href={href}
          className={clsx(
            "relative flex items-center gap-3 px-5 py-2.5 text-[14px] leading-[1.4] font-medium transition",
            active
              ? "bg-[#1947A8] font-semibold text-white"
              : "text-blue-50/90 hover:bg-white/8",
          )}
        >
          <Home size={18} strokeWidth={1.8} />
          <span className="flex-1">{label}</span>
        </Link>
      );
    };

    return (
      <div className="space-y-4">
        {/* DASHBOARD */}
        <div>
          <div className="px-5 pb-1.5 text-[10px] font-semibold tracking-wider text-blue-200/60 uppercase">
            DASHBOARD
          </div>
          {disabledItem("Dashboard")}
        </div>

        {/* INVENTORY CORE */}
        <div>
          <div className="px-5 pb-1.5 text-[10px] font-semibold tracking-wider text-blue-200/60 uppercase">
            INVENTORY CORE
          </div>

          {linkItem("/inventory/master", "ทะเบียนสินค้า (Master)")}

          {/* ธุรกรรมคลังพัสดุ (Collapsible Group) */}
          <div>
            <button
              type="button"
              onClick={() => setInvTxOpen((o) => !o)}
              className={clsx(
                "flex w-full items-center gap-3 px-5 py-2.5 text-left text-[14px] leading-[1.4] font-medium transition",
                txGroupActive
                  ? "text-white font-semibold"
                  : "text-blue-50/90 hover:bg-white/8",
              )}
            >
              <Home size={18} strokeWidth={1.8} />
              <span className="flex-1">ธุรกรรมคลังพัสดุ</span>
              <ChevronDown
                size={15}
                className={clsx(
                  "text-blue-200/80 transition-transform",
                  invTxOpen ? "rotate-0" : "-rotate-90",
                )}
              />
            </button>

            {invTxOpen && (
              <div className="mt-0.5 mb-1 space-y-0.5 pl-9 pr-4">
                {INVENTORY_TX_SUBITEMS.map((sub) => {
                  if (sub.disabled || !sub.href) {
                    return (
                      <div
                        key={sub.label}
                        aria-disabled="true"
                        title="ยังไม่มีหน้านี้ในระบบ"
                        className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium text-blue-100/40 select-none"
                      >
                        <span className={clsx("h-2 w-2 shrink-0 rounded-full opacity-50", sub.dotColor)} />
                        <span>{sub.label}</span>
                      </div>
                    );
                  }
                  const subActive = pathname === sub.href || pathname.startsWith(sub.href + "/");
                  return (
                    <Link
                      key={sub.href}
                      href={sub.href}
                      className={clsx(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition",
                        subActive
                          ? "bg-[#1947A8] font-semibold text-white"
                          : "text-blue-50/85 hover:bg-white/8 hover:text-white",
                      )}
                    >
                      <span className={clsx("h-2 w-2 shrink-0 rounded-full", sub.dotColor)} />
                      <span>{sub.label}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {linkItem("/inventory/stock", "สต็อกคงคลัง (Stock)")}
          {disabledItem("ปรับปรุงสต็อก")}
          {disabledItem("ตรวจนับพัสดุ")}
          {disabledItem("บัตรสต็อก")}
        </div>
      </div>
    );
  };

  return (
    <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col bg-gradient-to-b from-navy-800 to-navy-950 text-white print:hidden">
      <div className="px-5 pt-6 pb-5">
        <div className="text-lg font-bold tracking-wide">
          {inHr ? (
            "Human Soft ERP"
          ) : (
            <>
              Request <span className="text-amber-400">ERP</span>
            </>
          )}
        </div>
        <div className="text-[11px] text-blue-100/80">
          {inPortal || inInventory
            ? "Enterprise Resource Planning"
            : inGeneral
              ? "General Expense Request"
              : inProcurement
                ? "Procurement Center (จัดซื้อจัดจ้าง)"
                : inOffice
                  ? "Office Supply & Asset Center"
                  : inHr
                    ? "HR & Personnel Management"
                    : inService
                      ? "CS Service ERP"
                      : "Accounting Center"}
        </div>
      </div>

      <nav className="no-scrollbar flex-1 space-y-4 overflow-y-auto pb-6">
        {inPortal
          ? renderSection([{ items: PORTAL_ITEMS }])
          : inGeneral
            ? renderSection([{ items: GENERAL_EXPENSE_ITEMS }])
            : inProcurement
              ? renderSection(PROCUREMENT_SECTIONS)
              : inOffice
                ? renderSection(OFFICE_SECTIONS)
                : inHr
                  ? renderSection(HR_SECTIONS)
                  : inInventory
                    ? renderInventoryNav()
                    : inService
                      ? renderSection(SERVICE_SECTIONS)
                      : renderSection(ACCOUNTING_SECTIONS)}
      </nav>

      {/* ปุ่มสลับระบบ + กลับหน้าหลัก ERP Center */}
      <div className="space-y-1.5 border-t border-white/10 p-3">
        <Link
          href={inPortal || inGeneral || inProcurement || inOffice || inHr || inInventory || inService ? "/dashboard" : "/portal/new"}
          className="flex items-center justify-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
        >
          <ArrowLeftRight size={14} />
          <span>{inPortal || inGeneral || inProcurement || inOffice || inHr || inInventory || inService ? "เข้าสู่ระบบบัญชี (Accounting)" : "ระบบขอเบิกต้นทาง (User/Admin)"}</span>
        </Link>
        <Link
          href="/"
          className="flex items-center justify-center gap-2 rounded-lg border border-white/10 px-3 py-1.5 text-[11px] font-medium text-blue-100/90 transition hover:bg-white/10 hover:text-white"
        >
          <LayoutGrid size={13} />
          <span>กลับหน้าหลัก ERP Center</span>
        </Link>
        <div className="pt-1 text-center text-[10px] text-blue-100/50">Phase 1 · v0.3</div>
      </div>
    </aside>
  );
}
