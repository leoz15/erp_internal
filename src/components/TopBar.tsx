"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { Bell, PanelLeft, Search } from "lucide-react";

const REQUEST_SHORTCUTS: {
  key: string;
  label: string;
  href: string | null;
  available: boolean;
}[] = [
  { key: "budget", label: "การเบิก request Budget", href: "/portal/new", available: true },
  { key: "general", label: "Request ค่าใช้จ่ายทั่วไป", href: "/general-expense/new", available: true },
  { key: "office", label: "Request เบิกสำนักงาน", href: "/office", available: true },
  { key: "procurement", label: "Request จัดซื้อจัดจ้าง", href: "/procurement/pr", available: true },
];

export function TopBar({ title, subtitle }: { title: string; subtitle?: string }) {
  const pathname = usePathname();
  const inPortal = pathname.startsWith("/portal");
  const inGeneral = pathname.startsWith("/general-expense");
  const inProcurement = pathname.startsWith("/procurement");
  const inOffice = pathname.startsWith("/office");
  const showShortcutBar = inPortal || inGeneral || inProcurement || inOffice;
  const [notice, setNotice] = useState<string | null>(null);

  if (showShortcutBar) {
    return (
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white px-6 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* คีย์ลัดสลับโมดูล Request ด้านบน (สไตล์ต้นฉบับ) */}
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/"
              title="กลับหน้าหลัก ERP Center"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-900 transition hover:bg-slate-100"
            >
              <PanelLeft size={18} strokeWidth={1.8} />
            </Link>

            <div className="h-4 w-px bg-slate-200" />

            <nav
              aria-label="คีย์ลัดระบบขอเบิก (Request Shortcuts)"
              className="portal-shortcut-bar"
            >
              {REQUEST_SHORTCUTS.map((item) => {
                const active =
                  (item.key === "budget" && inPortal) ||
                  (item.key === "general" && inGeneral) ||
                  (item.key === "office" && inOffice) ||
                  (item.key === "procurement" && inProcurement);
                if (item.available && item.href) {
                  return (
                    <Link
                      key={item.key}
                      href={item.href}
                      className={clsx("portal-shortcut-item", active && "portal-shortcut-active")}
                    >
                      {item.label}
                    </Link>
                  );
                }
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setNotice(`โมดูล “${item.label}” กำลังพัฒนา — พร้อมเปิดใช้งานในเฟสถัดไป`);
                      setTimeout(() => setNotice(null), 3500);
                    }}
                    title="กำลังพัฒนา — พร้อมเปิดใช้งานในเฟสถัดไป"
                    className="portal-shortcut-item cursor-pointer"
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            {notice && (
              <span className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800">
                {notice}
              </span>
            )}
          </div>

          {/* แจ้งเตือน + โปรไฟล์ผู้ใช้ */}
          <div className="flex items-center gap-3">
            <Link
              href={inOffice ? "/office/audit" : "/portal/track"}
              className="relative rounded-full p-2 text-slate-500 hover:bg-slate-100"
              aria-label="แจ้งเตือน"
            >
              <Bell size={18} />
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-danger-500" />
            </Link>
            <div className="h-6 w-px bg-slate-200" />
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-800 text-xs font-bold text-white">
                SW
              </div>
              <div className="leading-tight">
                <div className="text-xs font-semibold text-slate-800">Somchai W.</div>
                <div className="text-[11px] text-slate-500">ฝ่ายการเงินและบัญชีกลาง</div>
              </div>
            </div>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-7 py-3.5">
      <div>
        <h1 className="text-[20px] leading-[1.3] font-bold text-slate-800">{title}</h1>
        {subtitle && <p className="mt-0.5 text-[12px] leading-[1.4] text-slate-500">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-4">
        <form action="/inbox" className="relative hidden w-80 sm:block">
          <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
          <input
            name="q"
            placeholder="ค้นหาเลขที่เอกสาร, ผู้ขอเบิก, โครงการ..."
            className="w-full rounded-full bg-slate-100 py-1.5 pr-4 pl-9 text-xs outline-none focus:bg-white focus:ring-2 focus:ring-brand-100"
          />
        </form>
        <button type="button" className="relative rounded-full p-2 text-slate-500 hover:bg-slate-100" aria-label="แจ้งเตือน">
          <Bell size={18} />
          <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-danger-500" />
        </button>
        <div className="h-6 w-px bg-slate-200" />
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-800 text-xs font-bold text-white">
            SW
          </div>
          <div className="leading-tight">
            <div className="text-xs font-semibold text-slate-800">Somchai W.</div>
            <div className="text-[11px] text-slate-500">ฝ่ายการเงินและบัญชีกลาง</div>
          </div>
        </div>
      </div>
    </header>
  );
}
