"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { AlertTriangle, Bell, CheckCheck, Shield, Wrench } from "lucide-react";
import { OFFICE_ROLES } from "@/lib/constants";
import { markAllNotificationsReadAction } from "@/app/office/actions";

export type NotificationRow = {
  id: string;
  type: string;
  title: string;
  message: string;
  targetRole: string;
  refUrl: string | null;
  isRead: boolean;
  createdAt: string;
};

export type AuditLogRow = {
  id: string;
  module: string;
  action: string;
  refNo: string | null;
  actorName: string;
  actorRole: string;
  detail: string;
  createdAt: string;
};

export type OfficeUserRow = {
  id: string;
  empCode: string;
  name: string;
  department: string;
  role: string;
};

const ROLE_PERMISSIONS: Record<string, string[]> = {
  EMPLOYEE: ["สร้างใบเบิกของใช้ภายใน (M3)", "สร้างคำขอ Gate Pass ออกภายนอก (M4)", "เปิดใบแจ้งซ่อมครุภัณฑ์ (M5)"],
  APPROVER: ["อนุมัติใบเบิกภายใน 1 ขั้น (M3)", "อนุมัติ Gate Pass ขั้นที่ 1/2 (M4)", "ดูรายงานภาพรวมแผนก (M7)"],
  ADMIN_STOCK: ["รับของเข้าคลัง / ปรับสต็อก / ลงทะเบียน QR (M2)", "จ่ายของ Digital Sign-off & รับคืนคลัง (M3)", "อนุมัติ Gate Pass ขั้นที่ 2/2 (M4)"],
  TECHNICIAN: ["รับงานซ่อมและอัปเดตสถานะซ่อม (M5)", "บันทึกอะไหล่ / ค่าซ่อม / ส่ง Vendor (M5)", "จ่ายเครื่องสำรอง (Loaner Asset) (M5)"],
  SECURITY: ["สแกน Digital Gate Pass QR ตรวจของออก (M4)", "ถ่ายภาพสภาพทรัพย์สิน Check-out / Check-in (M4)", "รับแจ้งเตือนรายการเลยกำหนดคืน Overdue (M6)"],
};

export function OfficeAuditClient({
  notifications,
  auditLogs,
  users,
}: {
  notifications: NotificationRow[];
  auditLogs: AuditLogRow[];
  users: OfficeUserRow[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [tab, setTab] = useState<"NOTIF" | "AUDIT" | "ROLES">("NOTIF");
  const [moduleFilter, setModuleFilter] = useState("ALL");

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const filteredLogs = auditLogs.filter((l) => moduleFilter === "ALL" || l.module === moduleFilter);

  const handleMarkAllRead = () => {
    startTransition(async () => {
      await markAllNotificationsReadAction();
      router.refresh();
    });
  };

  return (
    <div className="space-y-5">
      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setTab("NOTIF")}
            className={clsx(
              "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition",
              tab === "NOTIF" ? "bg-white text-navy-800 shadow-xs" : "text-slate-600 hover:text-slate-900",
            )}
          >
            <Bell size={14} /> การแจ้งเตือน ({unreadCount} ใหม่)
          </button>
          <button
            type="button"
            onClick={() => setTab("AUDIT")}
            className={clsx(
              "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition",
              tab === "AUDIT" ? "bg-white text-navy-800 shadow-xs" : "text-slate-600 hover:text-slate-900",
            )}
          >
            Audit Log ทั้งหมด ({auditLogs.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("ROLES")}
            className={clsx(
              "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition",
              tab === "ROLES" ? "bg-white text-navy-800 shadow-xs" : "text-slate-600 hover:text-slate-900",
            )}
          >
            <Shield size={14} /> สิทธิ์ผู้ใช้งาน 5 กลุ่ม & สายอนุมัติ (M1)
          </button>
        </div>

        {tab === "NOTIF" && unreadCount > 0 && (
          <button
            type="button"
            disabled={isPending}
            onClick={handleMarkAllRead}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <CheckCheck size={14} /> ทำเครื่องหมายอ่านแล้วทั้งหมด
          </button>
        )}
      </div>

      {/* Tab 1: Notifications */}
      {tab === "NOTIF" && (
        <div className="space-y-2.5">
          {notifications.map((n) => {
            const tone =
              n.type === "OVERDUE"
                ? "border-rose-200 bg-rose-50/60"
                : n.type === "LOW_STOCK"
                  ? "border-amber-200 bg-amber-50/60"
                  : n.type === "REPAIR"
                    ? "border-orange-200 bg-orange-50/50"
                    : "border-sky-200 bg-sky-50/50";
            const roleMeta = OFFICE_ROLES[n.targetRole];
            return (
              <div
                key={n.id}
                className={clsx(
                  "flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4",
                  n.isRead ? "border-slate-200 bg-white opacity-75" : tone,
                )}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5">
                    {n.type === "OVERDUE" || n.type === "LOW_STOCK" ? (
                      <AlertTriangle size={16} className={n.type === "OVERDUE" ? "text-rose-600" : "text-amber-600"} />
                    ) : n.type === "REPAIR" ? (
                      <Wrench size={16} className="text-orange-600" />
                    ) : (
                      <Bell size={16} className="text-sky-600" />
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">{n.title}</span>
                      {!n.isRead && <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">ใหม่</span>}
                      {roleMeta && (
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${roleMeta.cls}`}>
                          แจ้งกลุ่ม: {roleMeta.label}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-600">{n.message}</div>
                    <div className="mt-1 text-[11px] text-slate-400">{n.createdAt}</div>
                  </div>
                </div>
                {n.refUrl && (
                  <Link
                    href={n.refUrl}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-navy-800 hover:bg-slate-50"
                  >
                    เปิดดูรายการ →
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 2: Audit Log */}
      {tab === "AUDIT" && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {["ALL", "INVENTORY", "REQUISITION", "GATE_PASS", "REPAIR"].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setModuleFilter(m)}
                className={clsx(
                  "rounded-full border px-3 py-1 text-xs font-semibold",
                  moduleFilter === m
                    ? "border-navy-800 bg-navy-800 text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
                )}
              >
                {m === "ALL" ? "ทุกโมดูล" : m}
              </button>
            ))}
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">วัน-เวลา</th>
                    <th className="px-4 py-3">โมดูล</th>
                    <th className="px-4 py-3">การกระทำ (Action)</th>
                    <th className="px-4 py-3">เอกสารอ้างอิง</th>
                    <th className="px-4 py-3">ผู้ดำเนินการ</th>
                    <th className="px-4 py-3">รายละเอียด</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLogs.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3 whitespace-nowrap text-slate-500">{l.createdAt}</td>
                      <td className="px-4 py-3">
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                          {l.module}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] font-semibold text-navy-800">{l.action}</td>
                      <td className="px-4 py-3 font-mono text-slate-700">{l.refNo ?? "-"}</td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-slate-800">{l.actorName}</span>
                        <span className="ml-1.5 text-[10px] text-slate-400">({l.actorRole})</span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{l.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: M1 5-Role Permission Matrix & Approval Rules */}
      {tab === "ROLES" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900">เงื่อนไขสายอนุมัติ (Approval Workflow Rules — M1)</h3>
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-3.5 text-xs">
                <div className="font-bold text-sky-900">1. ใบเบิกของใช้ภายใน (Internal Requisition)</div>
                <div className="mt-1 text-slate-700">
                  อนุมัติ <b>1 ขั้น</b>: พนักงานส่งคำขอ → หัวหน้าแผนก (Approver) อนุมัติ → ธุรการคลัง (Admin/Stock) จ่ายของและลงนามรับ (Digital Sign-off)
                </div>
              </div>
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 text-xs">
                <div className="font-bold text-indigo-900">2. ใบเบิกออกนอกสถานที่ (External Gate Pass)</div>
                <div className="mt-1 text-slate-700">
                  อนุมัติ <b>2 ขั้น</b>: ขั้นที่ 1 หัวหน้าแผนก (Approver) → ขั้นที่ 2 ธุรการคลัง (Admin/Stock) → ออก QR Gate Pass → รปภ. (Security) สแกน Check-out / Check-in
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {users.map((u) => {
              const meta = OFFICE_ROLES[u.role] ?? { label: u.role, cls: "bg-slate-100 text-slate-700" };
              const perms = ROLE_PERMISSIONS[u.role] ?? [];
              return (
                <div key={u.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.cls}`}>{meta.label}</span>
                    <span className="font-mono text-[11px] text-slate-400">{u.empCode}</span>
                  </div>
                  <div className="mt-2 text-sm font-bold text-slate-900">{u.name}</div>
                  <div className="text-xs text-slate-500">แผนก {u.department}</div>
                  <ul className="mt-3 space-y-1 border-t border-slate-100 pt-2.5 text-[11px] text-slate-600">
                    {perms.map((p) => (
                      <li key={p}>• {p}</li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
