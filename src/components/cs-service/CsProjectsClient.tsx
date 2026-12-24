"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ChevronRight,
  MapPin,
  Navigation,
  Phone,
  PlusCircle,
  Printer,
  Wrench,
  X,
} from "lucide-react";
import { TopBar } from "@/components/TopBar";
import {
  CsProject,
  CsProjectStatus,
  INITIAL_CS_PROJECTS,
} from "@/lib/csServiceMock";

const PROJECT_STATUS_BADGE: Record<
  CsProjectStatus,
  { label: string; badgeClass: string }
> = {
  IN_SERVICE: {
    label: "ช่างเข้าบริการ",
    badgeClass: "bg-[#113163] text-white",
  },
  WAITING_STOCK: {
    label: "รอเบิกคลังติดตั้ง",
    badgeClass: "bg-[#FDE6CE] text-[#9A5311]",
  },
  RECEIVED: {
    label: "รับเรื่อง",
    badgeClass: "bg-[#D5F5E3] text-[#186A3B]",
  },
};

function SiteCoverBanner({
  theme,
  status,
}: {
  theme: CsProject["theme"];
  status: CsProjectStatus;
}) {
  const badge = PROJECT_STATUS_BADGE[status];

  const bgStyles: Record<CsProject["theme"], string> = {
    "night-city":
      "bg-gradient-to-br from-[#0b1e4d] via-[#173b82] to-[#2c5ec4]",
    "day-tower":
      "bg-gradient-to-br from-[#cbd5e1] via-[#94a3b8] to-[#475569]",
    "modern-hub":
      "bg-gradient-to-br from-[#334155] via-[#475569] to-[#78716c]",
  };

  return (
    <div
      className={`relative h-44 w-full overflow-hidden rounded-xl ${bgStyles[theme]}`}
    >
      {/* Clean vector architectural skyline accent */}
      <svg
        viewBox="0 0 400 180"
        className="h-full w-full opacity-35"
        preserveAspectRatio="none"
      >
        {theme === "night-city" && (
          <>
            <rect x="24" y="65" width="38" height="115" fill="#93c5fd" />
            <rect x="70" y="38" width="46" height="142" fill="#60a5fa" />
            <rect x="126" y="82" width="34" height="98" fill="#bfdbfe" />
            <rect x="172" y="25" width="52" height="155" fill="#3b82f6" />
            <rect x="236" y="55" width="44" height="125" fill="#93c5fd" />
            <rect x="292" y="72" width="36" height="108" fill="#60a5fa" />
            <rect x="338" y="45" width="42" height="135" fill="#bfdbfe" />
          </>
        )}
        {theme === "day-tower" && (
          <>
            <rect x="20" y="50" width="48" height="130" fill="#f8fafc" />
            <rect x="80" y="22" width="58" height="158" fill="#e2e8f0" />
            <rect x="150" y="62" width="44" height="118" fill="#f1f5f9" />
            <rect x="208" y="34" width="60" height="146" fill="#ffffff" />
            <rect x="280" y="58" width="48" height="122" fill="#e2e8f0" />
            <rect x="340" y="40" width="40" height="140" fill="#f8fafc" />
          </>
        )}
        {theme === "modern-hub" && (
          <>
            <rect x="16" y="30" width="64" height="150" fill="#e7e5e4" />
            <rect x="92" y="48" width="54" height="132" fill="#d6d3d1" />
            <rect x="158" y="20" width="66" height="160" fill="#f5f5f4" />
            <rect x="236" y="54" width="58" height="126" fill="#d6d3d1" />
            <rect x="306" y="36" width="76" height="144" fill="#e7e5e4" />
          </>
        )}
      </svg>

      {/* Top-right floating status badge */}
      <span
        className={`absolute right-3 top-3 rounded-full px-3 py-1 text-[11px] font-semibold shadow-xs ${badge.badgeClass}`}
      >
        {badge.label}
      </span>
    </div>
  );
}

export function CsProjectsClient() {
  const [projects, setProjects] = useState<CsProject[]>(INITIAL_CS_PROJECTS);
  const [filter, setFilter] = useState<"ALL" | CsProjectStatus>("ALL");
  const [detailProject, setDetailProject] = useState<CsProject | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [newSiteName, setNewSiteName] = useState("");
  const [newContact, setNewContact] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newAddress, setNewAddress] = useState("");
  const [newInstalled, setNewInstalled] = useState(4);
  const [newStatus, setNewStatus] = useState<CsProjectStatus>("RECEIVED");

  const counts = useMemo(
    () => ({
      ALL: projects.length,
      RECEIVED: projects.filter((p) => p.status === "RECEIVED").length,
      WAITING_STOCK: projects.filter((p) => p.status === "WAITING_STOCK").length,
      IN_SERVICE: projects.filter((p) => p.status === "IN_SERVICE").length,
    }),
    [projects]
  );

  const filtered = useMemo(() => {
    if (filter === "ALL") return projects;
    return projects.filter((p) => p.status === filter);
  }, [projects, filter]);

  function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    const nextCode = `#CS-0${projects.length + 35}`;
    const created: CsProject = {
      id: `PRJ-${Date.now()}`,
      code: nextCode,
      siteName: newSiteName.trim() || "ไซต์งานลูกค้าใหม่",
      contactName: newContact.trim() || "ผู้ประสานงาน",
      contactPhone: newPhone.trim() || "02-000-0000",
      installedCount: Math.max(0, Number(newInstalled) || 0),
      pendingStockCount: newStatus === "WAITING_STOCK" ? 2 : 0,
      nextCheckDate: "28/12/2026",
      address: newAddress.trim() || "กรุงเทพมหานคร",
      gps: "13.7563, 100.5018",
      status: newStatus,
      theme: projects.length % 3 === 0 ? "night-city" : projects.length % 3 === 1 ? "day-tower" : "modern-hub",
      assignedTech: "ช่างวิชัย ศรีสุข",
      contractType: "สัญญาเช่า + บำรุงรักษา (PMA)",
      machines: [
        {
          model: "HP LaserJet Pro M404dn",
          serialNo: "รอระบุ S/N ตอนติดตั้ง",
          location: "สำนักงานหลัก",
          status: "PENDING_INSTALL",
        },
      ],
    };
    setProjects((prev) => [created, ...prev]);
    setCreateOpen(false);
    setNewSiteName("");
    setNewContact("");
    setNewPhone("");
    setNewAddress("");
  }

  return (
    <div className="min-h-screen bg-[#F7F9FC]">
      <TopBar title="โครงการทั้งหมด" />

      <main className="mx-auto max-w-[1440px] space-y-6 p-6">
        {/* Top Header Section */}
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <h1 className="text-[22px] font-bold tracking-tight text-slate-900">
              โครงการและไซต์งานทั้งหมด
            </h1>
            <p className="mt-1 text-[13px] text-slate-500">
              บริหารจัดการและติดตามความคืบหน้างานติดตั้ง ทดสอบ และซ่อมบำรุงเครื่องปริ้นรายไซต์
            </p>

            {/* Filter Pills */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {(
                [
                  { key: "ALL", label: `ทั้งหมด (${counts.ALL})` },
                  { key: "RECEIVED", label: `รับเรื่อง (${counts.RECEIVED})` },
                  { key: "WAITING_STOCK", label: `รอเบิกคลังติดตั้ง (${counts.WAITING_STOCK})` },
                  { key: "IN_SERVICE", label: `ช่างเข้าบริการ (${counts.IN_SERVICE})` },
                ] as const
              ).map((pill) => {
                const active = filter === pill.key;
                return (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => setFilter(pill.key)}
                    className={`rounded-full px-4 py-1.5 text-[12px] font-semibold transition ${
                      active
                        ? "bg-[#113163] text-white shadow-2xs"
                        : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#113163] px-5 py-2.5 text-[13px] font-semibold text-white shadow-xs transition hover:bg-[#0d254c]"
          >
            สร้างโครงการใหม่
            <PlusCircle className="h-4 w-4" />
          </button>
        </section>

        {/* 3-Column Project Card Grid */}
        <section className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((project) => (
            <article
              key={project.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs transition hover:border-slate-300 hover:shadow-sm"
            >
              <div>
                <SiteCoverBanner theme={project.theme} status={project.status} />

                <div className="mt-4 px-1">
                  <h2 className="text-[16px] font-bold text-slate-900">{project.siteName}</h2>
                  <p className="mt-0.5 text-[12px] font-medium text-slate-500">
                    {project.contactName} |{" "}
                    <span className="font-mono text-slate-600">{project.code}</span>
                  </p>

                  <div className="mt-3 space-y-1.5 text-[12px] text-slate-500">
                    <div className="flex items-center gap-2">
                      <Printer className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>
                        ติดตั้งแล้ว {project.installedCount} เครื่อง
                        {project.pendingStockCount > 0
                          ? ` (+ รอเบิก ${project.pendingStockCount})`
                          : ""}{" "}
                        • รอบตรวจเช็ก: {project.nextCheckDate}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span className="truncate">{project.address}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 px-1">
                <div className="flex items-center gap-2">
                  <a
                    href={`https://maps.google.com/?q=${encodeURIComponent(project.gps)}`}
                    target="_blank"
                    rel="noreferrer"
                    title={`พิกัด GPS: ${project.gps}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-[#113163] hover:text-[#113163]"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                  </a>
                  <a
                    href={`tel:${project.contactPhone}`}
                    title={`โทร ${project.contactPhone}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-[#113163] hover:text-[#113163]"
                  >
                    <Phone className="h-3.5 w-3.5" />
                  </a>
                </div>

                <button
                  type="button"
                  onClick={() => setDetailProject(project)}
                  className="inline-flex items-center gap-1 rounded-full bg-[#113163] px-4 py-1.5 text-[12px] font-semibold text-white transition hover:bg-[#0d254c]"
                >
                  ดูรายละเอียด
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          ))}
        </section>
      </main>

      {/* Project Detail Modal */}
      {detailProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-[16px] font-bold text-slate-900">
                  {detailProject.siteName} ({detailProject.code})
                </h2>
                <p className="text-[12px] text-slate-500">
                  ผู้ติดต่อ: {detailProject.contactName} · โทร {detailProject.contactPhone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailProject(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 px-6 py-5 text-[13px]">
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4">
                <div>
                  <div className="text-[11px] text-slate-400">ประเภทสัญญา</div>
                  <div className="font-semibold text-slate-800">{detailProject.contractType}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">ช่างผู้ดูแลประจำไซต์</div>
                  <div className="font-semibold text-slate-800">{detailProject.assignedTech}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-[11px] text-slate-400">ที่อยู่ไซต์งาน</div>
                  <div className="font-medium text-slate-700">{detailProject.address}</div>
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-[13px] font-bold text-slate-800">
                  รายการเครื่องพิมพ์ในไซต์งาน ({detailProject.machines.length} รายการตัวอย่าง)
                </h3>
                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <table className="w-full text-left text-[12px]">
                    <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5">รุ่นเครื่อง</th>
                        <th className="px-3 py-2.5">Serial No.</th>
                        <th className="px-3 py-2.5">จุดติดตั้ง</th>
                        <th className="px-3 py-2.5 text-center">สถานะ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {detailProject.machines.map((m, i) => (
                        <tr key={i}>
                          <td className="px-4 py-2.5 font-semibold text-slate-900">{m.model}</td>
                          <td className="px-3 py-2.5 font-mono text-slate-600">{m.serialNo}</td>
                          <td className="px-3 py-2.5 text-slate-600">{m.location}</td>
                          <td className="px-3 py-2.5 text-center">
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                m.status === "ACTIVE"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : m.status === "PENDING_INSTALL"
                                  ? "bg-amber-50 text-amber-700"
                                  : "bg-blue-50 text-blue-700"
                              }`}
                            >
                              {m.status === "ACTIVE"
                                ? "ใช้งานปกติ"
                                : m.status === "PENDING_INSTALL"
                                ? "รอเบิกติดตั้ง"
                                : "ถึงรอบ PM"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 px-6 py-3.5">
              <Link
                href="/service/repairs"
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-[12px] font-semibold text-blue-700 hover:bg-blue-100"
              >
                <Wrench className="h-3.5 w-3.5" />
                ดูรายการแจ้งซ่อมไซต์นี้
              </Link>
              <button
                type="button"
                onClick={() => setDetailProject(null)}
                className="rounded-xl bg-[#113163] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#0d254c]"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Project Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
          <form
            onSubmit={handleCreateProject}
            className="w-full max-w-lg rounded-2xl bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h2 className="text-[16px] font-bold text-slate-900">สร้างโครงการ / ไซต์งานใหม่</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3.5 px-6 py-5 text-[13px]">
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                  ชื่อบริษัท / ไซต์งาน
                </label>
                <input
                  required
                  value={newSiteName}
                  onChange={(e) => setNewSiteName(e.target.value)}
                  placeholder="เช่น รพ.แกลง จ.ระยอง (อาคารผู้ป่วยนอก)"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 focus:border-[#113163] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                    ชื่อผู้ติดต่อ
                  </label>
                  <input
                    required
                    value={newContact}
                    onChange={(e) => setNewContact(e.target.value)}
                    placeholder="เช่น คุณสมหญิง"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 focus:border-[#113163] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                    เบอร์โทรศัพท์
                  </label>
                  <input
                    required
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="02-xxx-xxxx"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 focus:border-[#113163] focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                    จำนวนเครื่องพิมพ์ (เครื่อง)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newInstalled}
                    onChange={(e) => setNewInstalled(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 focus:border-[#113163] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                    สถานะเริ่มต้น
                  </label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as CsProjectStatus)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 focus:border-[#113163] focus:outline-none"
                  >
                    <option value="RECEIVED">รับเรื่อง</option>
                    <option value="WAITING_STOCK">รอเบิกคลังติดตั้ง</option>
                    <option value="IN_SERVICE">ช่างเข้าบริการ</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                  ที่อยู่ไซต์งาน
                </label>
                <input
                  required
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  placeholder="ระบุที่อยู่สำหรับนำทางทีมช่าง..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 focus:border-[#113163] focus:outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-[13px] font-semibold text-slate-700"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#113163] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#0d254c]"
              >
                บันทึกโครงการใหม่
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
