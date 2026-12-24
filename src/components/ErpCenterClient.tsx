"use client";

import { useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import {
  ArrowRight,
  BarChart2,
  Bell,
  BookCheck,
  Box,
  ChevronRight,
  Database,
  FileText,
  FolderKanban,
  Headset,
  LayoutGrid,
  List,
  Lock,
  Search,
  Settings,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  Users,
  Wrench,
} from "lucide-react";

type ErpCenterStats = {
  portalTotal: number;
  portalPending: number;
  accReview: number;
  accApproval: number;
  accPayment: number;
  accClearing: number;
  procPending: number;
  officePending: number;
  hrEmployees: number;
  invProducts: number;
  csOpenTickets: number;
};

type IconKind =
  | "users"
  | "database"
  | "bag"
  | "box"
  | "chart"
  | "service"
  | "project"
  | "cart"
  | "accounting"
  | "settings"
  | "asset";

type IconTone =
  | "erp-icon-blue"
  | "erp-icon-green"
  | "erp-icon-amber"
  | "erp-icon-indigo"
  | "erp-icon-purple"
  | "erp-icon-crimson";

type ModuleItem = {
  key: string;
  title: string;
  description: string;
  href: string | null;
  available: boolean;
  categoryBadge: string;
  metricBadge: string;
  statusNote: string;
  statusLabel: string;
  iconTone: IconTone;
  icon: IconKind;
  keywords: string;
};

export function ErpCenterClient({ stats }: { stats: ErpCenterStats }) {
  const [query, setQuery] = useState("");
  const [viewMode, setViewMode] = useState<"card" | "list">("card");

  const accOpenTotal = stats.accReview + stats.accApproval + stats.accPayment + stats.accClearing;

  const modules: ModuleItem[] = [
    {
      key: "hr",
      title: "HR & บุคลากร",
      description:
        "ขึ้นทะเบียนพนักงาน 6 ขั้นตอน ทะเบียนประวัติบุคลากร เบี้ยเลี้ยง OT บันทึกเวลา & วันลา และปฏิทินวันหยุดประจำปี",
      href: "/hr",
      available: true,
      categoryBadge: "HRM • บุคลากร",
      metricBadge: `พนักงาน ${stats.hrEmployees} คน`,
      statusNote: "ขึ้นทะเบียน · OT · เวลา & วันลา · วันหยุด",
      statusLabel: "พร้อมใช้งาน",
      iconTone: "erp-icon-blue",
      icon: "users",
      keywords: "hr hrm บุคลากร พนักงาน แผนก โครงสร้างองค์กร ot วันลา วันหยุด",
    },
    {
      key: "request-budget",
      title: "การเบิก request Budget",
      description:
        "บริหารคำขอเบิกงบประมาณ เบิกเงินทดรองหน้างาน (Budget Site) อนุมัติเบื้องต้น ติดตามสถานะการจ่าย และแนบหลักฐานเคลียร์ยอดคืนเงิน",
      href: "/portal/new",
      available: true,
      categoryBadge: "FIN • ระบบงบประมาณ",
      metricBadge: `รอดำเนินการ ${stats.portalPending} รายการ`,
      statusNote: "เชื่อมโยงระบบบัญชีกลางอัตโนมัติ",
      statusLabel: "พร้อมใช้งาน",
      iconTone: "erp-icon-green",
      icon: "database",
      keywords: "เบิก budget site request portal งบประมาณ ติดตาม เคลียร์บิล",
    },
    {
      key: "general-expense",
      title: "request ค่าใช้จ่ายทั่วไป",
      description:
        "บริหารคำขอเบิกค่าใช้จ่ายทั่วไป เงินสดย่อย ค่าเดินทาง ค่าโทรศัพท์ และค่าใช้จ่ายดำเนินงานประจำวัน",
      href: "/general-expense/new",
      available: true,
      categoryBadge: "EXPENSE • ค่าใช้จ่ายทั่วไป",
      metricBadge: `รอดำเนินการ ${stats.portalPending} รายการ`,
      statusNote: "เชื่อมโยงระบบบัญชีกลางอัตโนมัติ",
      statusLabel: "พร้อมใช้งาน",
      iconTone: "erp-icon-amber",
      icon: "bag",
      keywords: "request ค่าใช้จ่ายทั่วไป เงินสดย่อย เบิกทั่วไป expense",
    },
    {
      key: "inventory",
      title: "คลังสินค้าและพัสดุ",
      description:
        "บริหารทะเบียนสินค้า (Item Master), สต็อกคงคลัง (Stock Overview), รับสินค้าเข้าคลัง (GR), เบิกจ่ายสินค้า (FEFO) และโอนย้ายพัสดุ",
      href: "/inventory/master",
      available: true,
      categoryBadge: "INVENTORY • คลังพัสดุ",
      metricBadge: `สินค้า ${stats.invProducts} รุ่น`,
      statusNote: "WH1/WH2/WH3 · FEFO · Warranty · Barcode",
      statusLabel: "พร้อมใช้งาน",
      iconTone: "erp-icon-indigo",
      icon: "box",
      keywords: "คลังสินค้า พัสดุ inventory stock สต็อก เบิกจ่าย wh1 wh2 wh3 ประกัน บาร์โค้ด ใบฟ้า",
    },
    {
      key: "office-requisition",
      title: "เบิกสำนักงาน",
      description:
        "บริหารคลังวัสดุสิ้นเปลือง & ครุภัณฑ์รายชิ้น (QR), เบิกใช้ภายใน, Gate Pass นำออกภายนอก พร้อมแจ้งซ่อมภายในและรายงานครบวงจร",
      href: "/office",
      available: true,
      categoryBadge: "OFFICE • เบิกสำนักงาน",
      metricBadge: `งานค้าง ${stats.officePending} รายการ`,
      statusNote: "รองรับ 2 ประเภทสินค้า · QR Gate Pass · แจ้งซ่อม",
      statusLabel: "พร้อมใช้งาน",
      iconTone: "erp-icon-purple",
      icon: "chart",
      keywords: "เบิกสำนักงาน วัสดุสำนักงาน อุปกรณ์ ครุภัณฑ์ gate pass แจ้งซ่อม office",
    },
    {
      key: "customer-service",
      title: "งาน Customer Service",
      description:
        "บริหารงานทีมช่างหน้างาน รับแจ้งซ่อม Call/LINE QR, Helpdesk, ตาราง Dispatch & Auto-Plan PMA/Countpage, E-Form 6 ประเภท พร้อมลายเซ็น และซ่อมภายใน/เคลม Partner เชื่อมคลังสินค้า",
      href: "/service",
      available: true,
      categoryBadge: "CS • บริการหลังการขาย & ทีมช่าง",
      metricBadge: `งานเปิดอยู่ ${stats.csOpenTickets} ใบงาน`,
      statusNote: "E-Form 6 แบบ · เชื่อมคลัง Van Stock & เปิดประกัน · Countpage Billing",
      statusLabel: "พร้อมใช้งาน",
      iconTone: "erp-icon-purple",
      icon: "service",
      keywords: "customer service ช่าง ซ่อม ติดตั้ง เครื่องปริ้น หมึก pma countpage helpdesk dispatch e-form workshop rma",
    },
    {
      key: "project-product",
      title: "Project & Product",
      description:
        "บริหารข้อมูลโครงการ (Project) สินค้าและบริการ (Product) รหัสงาน Cost Center และติดตามงบประมาณรายโครงการ",
      href: null,
      available: false,
      categoryBadge: "PROJECT • โครงการ",
      metricBadge: "กำลังพัฒนา",
      statusNote: "เตรียมเปิดใช้งานในเฟสถัดไป",
      statusLabel: "เร็วๆ นี้",
      iconTone: "erp-icon-crimson",
      icon: "project",
      keywords: "project product โครงการ สินค้า cost center",
    },
    {
      key: "procurement",
      title: "จัดซื้อจัดจ้าง",
      description:
        "บริหารกระบวนการจัดซื้อจัดจ้างครบวงจร ใบขอซื้อ (PR) เปรียบเทียบใบเสนอราคา (RFQ) ใบสั่งซื้อ (PO) ตรวจรับ (GR) และส่งตั้งเจ้าหนี้ AP เข้าบัญชี",
      href: "/procurement",
      available: true,
      categoryBadge: "PROCUREMENT • จัดซื้อ",
      metricBadge: `รอดำเนินการ ${stats.procPending} รายการ`,
      statusNote: "เชื่อมโยงระบบเจ้าหนี้ (AP) อัตโนมัติ",
      statusLabel: "พร้อมใช้งาน",
      iconTone: "erp-icon-crimson",
      icon: "cart",
      keywords: "จัดซื้อจัดจ้าง procurement pr po gr rfq ใบเสนอราคา สั่งซื้อ",
    },
    {
      key: "accounting-center",
      title: "บัญชีและการเงิน",
      description:
        "ศูนย์กลางรับคำขอเบิก (Inbox) ตรวจสอบเอกสาร อนุมัติจ่าย โอนเงิน (Payment Center) เคลียร์เงินทดรอง บัญชีแยกประเภท (GL) เจ้าหนี้ AP และรายงานบัญชี",
      href: "/dashboard",
      available: true,
      categoryBadge: "ACC • ระบบบัญชีกลาง",
      metricBadge: `รอจัดการ ${accOpenTotal} รายการ`,
      statusNote: `รอตรวจ ${stats.accReview} · รออนุมัติ ${stats.accApproval} · รอโอน ${stats.accPayment} · รอเคลียร์ ${stats.accClearing}`,
      statusLabel: "พร้อมใช้งาน",
      iconTone: "erp-icon-crimson",
      icon: "accounting",
      keywords: "บัญชี การเงิน accounting dashboard inbox payment ap gl เคลียร์เงิน จ่ายเงิน",
    },
    {
      key: "settings",
      title: "ตั้งค่า",
      description:
        "จัดการสิทธิ์ผู้ใช้งาน โครงสร้างการอนุมัติ ผังบัญชีหลัก ข้อมูลบริษัท และการเชื่อมต่อระบบภายในองค์กร",
      href: null,
      available: false,
      categoryBadge: "SYSTEM • ตั้งค่าระบบ",
      metricBadge: "กำลังพัฒนา",
      statusNote: "เตรียมเปิดใช้งานในเฟสถัดไป",
      statusLabel: "เร็วๆ นี้",
      iconTone: "erp-icon-crimson",
      icon: "settings",
      keywords: "ตั้งค่า settings system สิทธิ์ ผู้ใช้งาน",
    },
    {
      key: "assets",
      title: "ครุภัณฑ์และทรัพย์สิน",
      description:
        "บริหารทะเบียนครุภัณฑ์ ทะเบียนทรัพย์สินถาวร การตรวจสอบประวัติพัสดุ ค่าเสื่อมราคา และการบำรุงรักษาเชิงป้องกัน",
      href: null,
      available: false,
      categoryBadge: "ASSET • ทรัพย์สิน",
      metricBadge: "กำลังพัฒนา",
      statusNote: "เตรียมเปิดใช้งานในเฟสถัดไป",
      statusLabel: "เร็วๆ นี้",
      iconTone: "erp-icon-crimson",
      icon: "asset",
      keywords: "ครุภัณฑ์ ทรัพย์สิน asset บำรุงรักษา ค่าเสื่อม",
    },
  ];

  const activeCount = modules.filter((m) => m.available).length;

  const filtered = modules.filter((m) => {
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      m.title.toLowerCase().includes(q) ||
      m.description.toLowerCase().includes(q) ||
      m.categoryBadge.toLowerCase().includes(q) ||
      m.keywords.toLowerCase().includes(q)
    );
  });

  const renderModuleIcon = (icon: IconKind, iconTone: IconTone) => {
    const iconEl = (() => {
      switch (icon) {
        case "users":
          return <Users size={22} strokeWidth={2} />;
        case "database":
          return <Database size={22} strokeWidth={2} />;
        case "bag":
          return <ShoppingBag size={22} strokeWidth={2} />;
        case "box":
          return <Box size={22} strokeWidth={2} />;
        case "chart":
          return <BarChart2 size={22} strokeWidth={2} />;
        case "service":
          return <Headset size={22} strokeWidth={2} />;
        case "project":
          return <FolderKanban size={22} strokeWidth={2} />;
        case "cart":
          return <ShoppingCart size={22} strokeWidth={2} />;
        case "accounting":
          return <BookCheck size={22} strokeWidth={2} />;
        case "settings":
          return <Settings size={22} strokeWidth={2} />;
        default:
          return <Wrench size={22} strokeWidth={2} />;
      }
    })();

    return <div className={clsx("erp-icon-box", iconTone)}>{iconEl}</div>;
  };

  return (
    <div className="min-h-screen bg-[#f5f7fb]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="erp-hub-container flex items-center justify-between gap-4 py-3">
          {/* Logo */}
          <Link href="/" className="flex shrink-0 items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/top-provider-logo.png"
              alt="TOP PROVIDER SYSTEM GROUP CO., LTD. บริษัท ท็อป โพรไวเดอร์ ซิสเต็ม กรุ๊ป จำกัด"
              className="h-11 w-auto object-contain"
            />
          </Link>

          {/* Search Bar */}
          <div className="relative max-w-md flex-1">
            <Search size={15} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ..."
              className="w-full rounded-full border border-slate-200 bg-slate-100 py-1.5 pr-4 pl-9 text-xs text-slate-700 outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-100"
            />
          </div>

          {/* User Profile & Notifications */}
          <div className="flex items-center gap-3">
            <Link
              href="/portal/track"
              className="relative rounded-full p-2 text-slate-500 hover:bg-slate-100"
              title="รายการรอดำเนินการ"
            >
              <Bell size={18} />
              {(stats.portalPending > 0 || accOpenTotal > 0) && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-danger-500" />
              )}
            </Link>
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-800 text-xs font-bold text-white">
                SW
              </div>
              <div className="leading-tight">
                <div className="text-xs font-semibold text-slate-800">Somchai W.</div>
                <div className="text-[11px] text-slate-400">Portfolio Manager</div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="erp-hub-container space-y-6 py-7">
        {/* Hero Welcome Banner */}
        <section className="erp-center-hero">
          <div className="flex items-center justify-between gap-6">
            <div className="max-w-2xl">
              <h1 className="text-2xl font-extrabold tracking-tight text-sky-600">
                ยินดีต้อนรับสู่ ERP Center
              </h1>
              <p className="mt-1 text-base font-bold text-slate-800">ศูนย์กลางการจัดการระบบภายในองค์กร</p>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                เชื่อมต่อทุกระบบงาน จัดการทุกกระบวนการ เพื่อให้องค์กรของเราทำงานได้อย่างมีประสิทธิภาพมากขึ้น
              </p>
            </div>

            {/* Right Illustration */}
            <div className="relative flex h-24 w-40 shrink-0 items-center justify-center">
              <div className="erp-hero-badge">
                <span className="text-[9px] font-semibold tracking-wider text-blue-100 uppercase">TOP PROVIDER</span>
                <span className="mt-0.5 text-base font-extrabold tracking-wide">ERP</span>
              </div>
              <span className="absolute top-0 left-2 flex h-7 w-7 items-center justify-center rounded-full bg-white text-sky-600 shadow-sm">
                <Users size={13} />
              </span>
              <span className="absolute top-0 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-white text-emerald-600 shadow-sm">
                <TrendingUp size={13} />
              </span>
              <span className="absolute bottom-0 left-3 flex h-7 w-7 items-center justify-center rounded-full bg-white text-amber-500 shadow-sm">
                <FileText size={13} />
              </span>
              <span className="absolute right-2 bottom-0 flex h-7 w-7 items-center justify-center rounded-full bg-white text-indigo-600 shadow-sm">
                <Settings size={13} />
              </span>
            </div>
          </div>
        </section>

        {/* Section Header + View Switch */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-lg font-extrabold text-slate-800">ระบบงานทั้งหมด</h2>
              <span className="rounded-full border border-slate-200 bg-white px-3 py-0.5 text-xs font-semibold text-slate-600">
                {modules.length} ระบบงานหลัก
              </span>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-0.5 text-xs font-semibold text-emerald-700">
                พร้อมใช้งาน {activeCount} ระบบ
              </span>
            </div>

            <div className="erp-view-switch">
              <button
                type="button"
                onClick={() => setViewMode("card")}
                className={clsx("erp-view-btn", viewMode === "card" && "erp-view-btn-active")}
              >
                <LayoutGrid size={14} />
                <span>มุมมองการ์ด</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={clsx("erp-view-btn", viewMode === "list" && "erp-view-btn-active")}
              >
                <List size={14} />
                <span>มุมมองรายการ</span>
              </button>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="card p-10 text-center text-sm text-slate-500">
              ไม่พบระบบงานที่ตรงกับ “{query}”
            </div>
          ) : viewMode === "card" ? (
            /* Card Grid View (3 columns per row, matching layout) */
            <div className="erp-module-grid">
              {filtered.map((m) => (
                <div
                  key={m.key}
                  className={clsx("erp-module-card", !m.available && "erp-module-card-disabled")}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      {renderModuleIcon(m.icon, m.iconTone)}
                      <div className="flex flex-col items-end gap-1.5">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                          {m.categoryBadge}
                        </span>
                        <span
                          className={clsx(
                            "rounded-full px-2.5 py-0.5 text-[10px] font-bold",
                            m.available ? "bg-sky-50 text-brand-700" : "bg-slate-100 text-slate-400",
                          )}
                        >
                          {m.metricBadge}
                        </span>
                      </div>
                    </div>

                    <h3 className="mt-4 text-base font-extrabold text-slate-900">{m.title}</h3>
                    <p className="mt-2 min-h-[48px] text-xs leading-relaxed text-slate-500">{m.description}</p>
                  </div>

                  <div className="mt-5 space-y-3 border-t border-slate-100 pt-3.5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="flex items-center gap-1.5 truncate text-slate-500">
                        <span
                          className={clsx(
                            "h-2 w-2 shrink-0 rounded-full",
                            m.available ? "bg-emerald-500" : "bg-slate-300",
                          )}
                        />
                        <span className="truncate">{m.statusNote}</span>
                      </span>
                      <span
                        className={clsx(
                          "shrink-0 font-medium",
                          m.available ? "text-emerald-600" : "text-slate-400",
                        )}
                      >
                        {m.statusLabel}
                      </span>
                    </div>

                    {m.available && m.href ? (
                      <Link href={m.href} className="erp-cta-bar">
                        <span className="flex items-center gap-2">
                          <span className="erp-cta-circle">
                            <ChevronRight size={13} />
                          </span>
                          <span>เข้าสู่ระบบงาน</span>
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                          เปิดระบบ <ArrowRight size={12} />
                        </span>
                      </Link>
                    ) : (
                      <div className="erp-cta-bar-disabled" aria-disabled="true">
                        <span className="flex items-center gap-2">
                          <span className="erp-cta-circle-disabled">
                            <Lock size={11} />
                          </span>
                          <span>กำลังพัฒนา</span>
                        </span>
                        <span className="text-[11px] font-medium text-slate-400">ยังไม่เปิดใช้งาน</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* List View */
            <div className="space-y-3">
              {filtered.map((m) => (
                <div
                  key={m.key}
                  className={clsx("erp-module-card", !m.available && "erp-module-card-disabled")}
                >
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex min-w-0 flex-1 items-center gap-4">
                      {renderModuleIcon(m.icon, m.iconTone)}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-extrabold text-slate-900">{m.title}</h3>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                            {m.categoryBadge}
                          </span>
                          <span
                            className={clsx(
                              "rounded-full px-2.5 py-0.5 text-[10px] font-bold",
                              m.available ? "bg-sky-50 text-brand-700" : "bg-slate-100 text-slate-400",
                            )}
                          >
                            {m.metricBadge}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">{m.description}</p>
                        <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                          <span
                            className={clsx(
                              "h-2 w-2 rounded-full",
                              m.available ? "bg-emerald-500" : "bg-slate-300",
                            )}
                          />
                          <span>{m.statusNote}</span>
                          <span>· {m.statusLabel}</span>
                        </div>
                      </div>
                    </div>

                    {m.available && m.href ? (
                      <Link href={m.href} className="erp-cta-bar shrink-0">
                        <span className="flex items-center gap-2 pr-3">
                          <span className="erp-cta-circle">
                            <ChevronRight size={13} />
                          </span>
                          <span>เข้าสู่ระบบงาน</span>
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                          เปิดระบบ <ArrowRight size={12} />
                        </span>
                      </Link>
                    ) : (
                      <div className="erp-cta-bar-disabled shrink-0" aria-disabled="true">
                        <span className="flex items-center gap-2 pr-3">
                          <span className="erp-cta-circle-disabled">
                            <Lock size={11} />
                          </span>
                          <span>กำลังพัฒนา</span>
                        </span>
                        <span className="text-[11px] font-medium text-slate-400">เร็วๆ นี้</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
