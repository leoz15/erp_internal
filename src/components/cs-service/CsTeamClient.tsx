"use client";

import { useMemo, useState } from "react";
import { Phone, Plus, Search, Users, X } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { CsTeamMember, INITIAL_CS_TEAM } from "@/lib/csServiceMock";

const ROLE_BADGE: Record<CsTeamMember["role"], { label: string; cls: string }> = {
  TECHNICIAN: { label: "ช่างหน้างาน", cls: "bg-[#113163] text-white" },
  CS_COORDINATOR: { label: "เจ้าหน้าที่ CS / Helpdesk", cls: "bg-blue-50 text-blue-700" },
  MANAGER: { label: "ผู้จัดการฝ่ายบริการ", cls: "bg-amber-100 text-amber-800" },
};

const STATUS_BADGE: Record<CsTeamMember["status"], { label: string; dot: string; cls: string }> = {
  AVAILABLE: {
    label: "พร้อมรับงาน",
    dot: "bg-emerald-500",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  },
  ON_SITE: {
    label: "กำลังออกหน้างาน",
    dot: "bg-blue-500",
    cls: "bg-blue-50 text-blue-700 border-blue-200/80",
  },
  OFF_DUTY: {
    label: "นอกเวลาปฏิบัติงาน",
    dot: "bg-slate-400",
    cls: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

export function CsTeamClient() {
  const [members, setMembers] = useState<CsTeamMember[]>(INITIAL_CS_TEAM);
  const [roleFilter, setRoleFilter] = useState<"ALL" | CsTeamMember["role"]>("ALL");
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  const [newName, setNewName] = useState("");
  const [newRole, setNewRole] = useState<CsTeamMember["role"]>("TECHNICIAN");
  const [newSpecialty, setNewSpecialty] = useState("");
  const [newZone, setNewZone] = useState("");
  const [newPhone, setNewPhone] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (roleFilter !== "ALL" && m.role !== roleFilter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.empCode.toLowerCase().includes(q) ||
        m.specialty.toLowerCase().includes(q) ||
        m.zone.toLowerCase().includes(q)
      );
    });
  }, [members, roleFilter, search]);

  function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    const nextNo = String(members.length + 1).padStart(2, "0");
    const created: CsTeamMember = {
      id: `TM-${Date.now()}`,
      empCode: newRole === "TECHNICIAN" ? `CS-TECH-${nextNo}` : `CS-USR-${nextNo}`,
      name: newName.trim() || "พนักงานใหม่",
      role: newRole,
      specialty: newSpecialty.trim() || "ดูแลเครื่องพิมพ์และบำรุงรักษา",
      zone: newZone.trim() || "กทม. และปริมณฑล",
      phone: newPhone.trim() || "08x-xxx-xxxx",
      vanStockCode: newRole === "TECHNICIAN" ? "VAN-02" : "-",
      activeJobs: 0,
      status: "AVAILABLE",
    };
    setMembers((prev) => [created, ...prev]);
    setCreateOpen(false);
    setNewName("");
    setNewSpecialty("");
    setNewZone("");
    setNewPhone("");
  }

  return (
    <div className="min-h-screen bg-[#F7F9FC]">
      <TopBar title="ทีมช่างและผู้ใช้งาน" />

      <main className="mx-auto max-w-[1440px] space-y-5 p-6">
        {/* Header Card */}
        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white px-6 py-5 shadow-2xs sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#113163]">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-[20px] font-bold tracking-tight text-slate-900">
                ทีมช่างและผู้ใช้งานระบบบริการ (CS Team & Technicians)
              </h1>
              <p className="mt-0.5 text-[13px] text-slate-500">
                จัดการรายชื่อช่างหน้างาน เขตพื้นที่รับผิดชอบ คลังรถช่าง (Van Stock) และเจ้าหน้าที่ประสานงาน CS
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#113163] px-4 py-2.5 text-[13px] font-semibold text-white shadow-xs transition hover:bg-[#0d254c]"
          >
            <Plus className="h-4 w-4" />
            เพิ่มช่าง / ผู้ใช้งานใหม่
          </button>
        </section>

        {/* Filter & Table Card */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-6 py-4 md:flex-row md:items-center">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { key: "ALL", label: `ทั้งหมด (${members.length})` },
                  {
                    key: "TECHNICIAN",
                    label: `ทีมช่างหน้างาน (${members.filter((m) => m.role === "TECHNICIAN").length})`,
                  },
                  {
                    key: "CS_COORDINATOR",
                    label: `เจ้าหน้าที่ CS (${members.filter((m) => m.role === "CS_COORDINATOR").length})`,
                  },
                  {
                    key: "MANAGER",
                    label: `ผู้จัดการ (${members.filter((m) => m.role === "MANAGER").length})`,
                  },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setRoleFilter(pill.key)}
                  className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition ${
                    roleFilter === pill.key
                      ? "bg-[#113163] text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ค้นหาชื่อ, รหัส, เขตพื้นที่..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-10 pr-4 text-[13px] focus:border-[#113163] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[12px] font-semibold text-slate-500">
                  <th className="px-5 py-3.5">รหัส / ชื่อ-สกุล</th>
                  <th className="px-4 py-3.5">บทบาท</th>
                  <th className="px-4 py-3.5">ความเชี่ยวชาญ</th>
                  <th className="px-4 py-3.5">เขตพื้นที่รับผิดชอบ</th>
                  <th className="px-4 py-3.5 text-center">คลังรถช่าง</th>
                  <th className="px-4 py-3.5 text-center">งานค้าง</th>
                  <th className="px-4 py-3.5 text-center">สถานะ</th>
                  <th className="px-5 py-3.5 text-right">ติดต่อ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {filtered.map((m) => {
                  const rb = ROLE_BADGE[m.role];
                  const sb = STATUS_BADGE[m.status];
                  return (
                    <tr key={m.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <div className="font-semibold text-slate-900">{m.name}</div>
                        <div className="font-mono text-[11px] text-slate-400">{m.empCode}</div>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-block rounded-lg px-2.5 py-1 text-[11px] font-semibold ${rb.cls}`}
                        >
                          {rb.label}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-slate-600">{m.specialty}</td>
                      <td className="px-4 py-4 text-slate-600">{m.zone}</td>
                      <td className="px-4 py-4 text-center font-mono text-[12px] font-semibold text-slate-700">
                        {m.vanStockCode}
                      </td>
                      <td className="px-4 py-4 text-center font-bold text-[#113163]">
                        {m.activeJobs} งาน
                      </td>
                      <td className="px-4 py-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${sb.cls}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${sb.dot}`} />
                          {sb.label}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <a
                          href={`tel:${m.phone}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-semibold text-slate-700 hover:border-[#113163] hover:text-[#113163]"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          {m.phone}
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Add Team Member Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
          <form
            onSubmit={handleAddMember}
            className="w-full max-w-lg rounded-2xl bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h2 className="text-[16px] font-bold text-slate-900">เพิ่มช่าง / ผู้ใช้งานใหม่</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3.5 px-6 py-5 text-[13px]">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                    ชื่อ-สกุล
                  </label>
                  <input
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="เช่น ช่างเอกชัย มั่นใจ"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                    บทบาท
                  </label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as CsTeamMember["role"])}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2"
                  >
                    <option value="TECHNICIAN">ช่างหน้างาน</option>
                    <option value="CS_COORDINATOR">เจ้าหน้าที่ CS / Helpdesk</option>
                    <option value="MANAGER">ผู้จัดการฝ่ายบริการ</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                  ความเชี่ยวชาญ
                </label>
                <input
                  required
                  value={newSpecialty}
                  onChange={(e) => setNewSpecialty(e.target.value)}
                  placeholder="เช่น เครื่องพิมพ์ Ricoh / HP / งานติดตั้งเครือข่าย"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                    เขตพื้นที่รับผิดชอบ
                  </label>
                  <input
                    required
                    value={newZone}
                    onChange={(e) => setNewZone(e.target.value)}
                    placeholder="เช่น กทม. โซนเหนือ"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2"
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
                    placeholder="08x-xxx-xxxx"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2"
                  />
                </div>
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
                บันทึกผู้ใช้งาน
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
