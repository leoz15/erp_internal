"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { HR_HOLIDAY_TYPE } from "@/lib/constants";
import { createHolidayAction } from "@/app/hr/actions";

export type HrHolidayRow = {
  id: string;
  isoDate: string;
  year: number;
  month: number; // 0-indexed (0 = Jan)
  day: number;
  dateStr: string;
  dayOfWeek: string;
  monthLabel: string;
  nameTh: string;
  nameEn: string | null;
  holidayType: string;
  yearBe: number;
};

const TH_MONTHS_FULL = [
  "มกราคม",
  "กุมภาพันธ์",
  "มีนาคม",
  "เมษายน",
  "พฤษภาคม",
  "มิถุนายน",
  "กรกฎาคม",
  "สิงหาคม",
  "กันยายน",
  "ตุลาคม",
  "พฤศจิกายน",
  "ธันวาคม",
];

const TH_DAYS_SHORT = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];
const TH_DAYS_FULL = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"];

const TYPE_CALENDAR_STYLE: Record<
  string,
  { cellBg: string; cellText: string; dot: string; chip: string }
> = {
  PUBLIC: {
    cellBg: "bg-sky-500 text-white hover:bg-sky-600",
    cellText: "text-sky-700",
    dot: "bg-sky-500",
    chip: "border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100",
  },
  SUBSTITUTE: {
    cellBg: "bg-amber-500 text-white hover:bg-amber-600",
    cellText: "text-amber-700",
    dot: "bg-amber-500",
    chip: "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100",
  },
  COMPANY: {
    cellBg: "bg-emerald-500 text-white hover:bg-emerald-600",
    cellText: "text-emerald-700",
    dot: "bg-emerald-500",
    chip: "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100",
  },
};

function getMonthDaysGrid(year: number, month: number): (number | null)[] {
  const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0 = Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function toIsoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function HrHolidaysClient({ holidays }: { holidays: HrHolidayRow[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [items, setItems] = useState<HrHolidayRow[]>(holidays);
  useEffect(() => {
    setItems(holidays);
  }, [holidays]);

  const defaultYear = holidays[0]?.year ?? 2026;
  const [viewMode, setViewMode] = useState<"calendar" | "table">("calendar");
  const [calendarScale, setCalendarScale] = useState<"year" | "month">("year");
  const [selectedYear, setSelectedYear] = useState<number>(defaultYear);
  const [selectedMonth, setSelectedMonth] = useState<number>(0); // 0 = Jan

  const [showCreate, setShowCreate] = useState(false);
  const [date, setDate] = useState(`${defaultYear}-12-25`);
  const [nameTh, setNameTh] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [holidayType, setHolidayType] = useState("PUBLIC");

  const [selectedHoliday, setSelectedHoliday] = useState<HrHolidayRow | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null,
  );

  const showToast = (type: "success" | "error", text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  const holidaysByIso = useMemo(() => {
    const map = new Map<string, HrHolidayRow[]>();
    for (const h of items) {
      const list = map.get(h.isoDate) ?? [];
      list.push(h);
      map.set(h.isoDate, list);
    }
    return map;
  }, [items]);

  const yearHolidays = useMemo(
    () => items.filter((h) => h.year === selectedYear),
    [items, selectedYear],
  );

  const yearCountsByType = useMemo(() => {
    return {
      PUBLIC: yearHolidays.filter((h) => h.holidayType === "PUBLIC").length,
      SUBSTITUTE: yearHolidays.filter((h) => h.holidayType === "SUBSTITUTE").length,
      COMPANY: yearHolidays.filter((h) => h.holidayType === "COMPANY").length,
    };
  }, [yearHolidays]);

  const openCreateWithDate = (iso: string) => {
    setDate(iso);
    setNameTh("");
    setNameEn("");
    setHolidayType("PUBLIC");
    setShowCreate(true);
  };

  const handleCreate = () => {
    if (!date || !nameTh.trim()) {
      showToast("error", "กรุณาระบุวันที่และชื่อวันหยุด (ภาษาไทย)");
      return;
    }
    startTransition(async () => {
      try {
        const res = await createHolidayAction({
          date,
          nameTh: nameTh.trim(),
          nameEn: nameEn.trim(),
          holidayType,
        });
        if (res.ok) {
          setShowCreate(false);
          setNameTh("");
          setNameEn("");
          showToast("success", "บันทึกวันหยุดเรียบร้อยแล้ว");
          router.refresh();
        } else {
          showToast("error", res.error || "ไม่สามารถบันทึกวันหยุดได้");
        }
      } catch (e) {
        showToast("error", e instanceof Error ? e.message : "เกิดข้อผิดพลาดในการบันทึกวันหยุด");
      }
    });
  };

  const handleDelete = async (holiday: HrHolidayRow) => {
    if (deletingId) return;
    setDeletingId(holiday.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/hr/holidays/${encodeURIComponent(holiday.id)}`, {
        method: "DELETE",
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        showToast("error", json.error || "ไม่สามารถลบวันหยุดได้ กรุณาลองใหม่อีกครั้ง");
        return;
      }
      // Update UI immediately without waiting for refresh
      setItems((prev) => prev.filter((item) => item.id !== holiday.id));
      setSelectedHoliday((prev) => (prev?.id === holiday.id ? null : prev));
      showToast("success", `ลบวันหยุด "${holiday.nameTh}" เรียบร้อยแล้ว`);
      router.refresh();
    } catch (e) {
      showToast("error", e instanceof Error ? e.message : "เกิดข้อผิดพลาดในการเชื่อมต่อเพื่อลบวันหยุด");
    } finally {
      setDeletingId(null);
    }
  };

  const goPrevMonth = () => {
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear((y) => y - 1);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear((y) => y + 1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  const selectedMonthGrid = useMemo(
    () => getMonthDaysGrid(selectedYear, selectedMonth),
    [selectedYear, selectedMonth],
  );

  const selectedMonthHolidays = useMemo(
    () => yearHolidays.filter((h) => h.month === selectedMonth),
    [yearHolidays, selectedMonth],
  );

  return (
    <div className="space-y-5">
      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-semibold shadow-xs ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="opacity-70 hover:opacity-100"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Header Card */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-navy-800">
            <CalendarDays size={20} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              ประกาศวันหยุดตามประเพณีประจำปี พ.ศ. {selectedYear + 543} ({yearHolidays.length} วัน)
            </h2>
            <p className="text-xs text-slate-500">
              ไม่น้อยกว่า 13 วันต่อปีตามพระราชบัญญัติคุ้มครองแรงงาน พ.ศ. 2541
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* View Toggle */}
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("calendar")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === "calendar"
                  ? "bg-white text-navy-800 shadow-xs"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              <LayoutGrid size={14} /> ปฏิทิน
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === "table"
                  ? "bg-white text-navy-800 shadow-xs"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              <List size={14} /> ตาราง
            </button>
          </div>

          <button
            type="button"
            onClick={() => openCreateWithDate(`${selectedYear}-12-25`)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy-800 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-900"
          >
            <Plus size={14} /> เพิ่มวันหยุดประจำปี
          </button>
        </div>
      </div>

      {/* Calendar View */}
      {viewMode === "calendar" && (
        <div className="space-y-4">
          {/* Toolbar: Year/Month Switcher + Legend */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-xs">
            <div className="flex flex-wrap items-center gap-3">
              {/* Scale toggle */}
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setCalendarScale("year")}
                  className={`rounded-md px-3 py-1 font-semibold transition ${
                    calendarScale === "year"
                      ? "bg-navy-800 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  รายปี (12 เดือน)
                </button>
                <button
                  type="button"
                  onClick={() => setCalendarScale("month")}
                  className={`rounded-md px-3 py-1 font-semibold transition ${
                    calendarScale === "month"
                      ? "bg-navy-800 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  รายเดือน
                </button>
              </div>

              {/* Navigation */}
              {calendarScale === "year" ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedYear((y) => y - 1)}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                    title="ปีก่อนหน้า"
                  >
                    <ChevronLeft size={15} />
                  </button>
                  <span className="min-w-[100px] text-center text-sm font-bold text-slate-900">
                    พ.ศ. {selectedYear + 543}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedYear((y) => y + 1)}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                    title="ปีถัดไป"
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={goPrevMonth}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                    title="เดือนก่อนหน้า"
                  >
                    <ChevronLeft size={15} />
                  </button>
                  <span className="min-w-[150px] text-center text-sm font-bold text-slate-900">
                    {TH_MONTHS_FULL[selectedMonth]} {selectedYear + 543}
                  </span>
                  <button
                    type="button"
                    onClick={goNextMonth}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                    title="เดือนถัดไป"
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>
              )}
            </div>

            {/* Color Legend */}
            <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium text-slate-600">
              {Object.entries(HR_HOLIDAY_TYPE).map(([key, info]) => {
                const st = TYPE_CALENDAR_STYLE[key] ?? TYPE_CALENDAR_STYLE.PUBLIC;
                const count = yearCountsByType[key as keyof typeof yearCountsByType] ?? 0;
                return (
                  <div key={key} className="flex items-center gap-1.5">
                    <span className={`h-2.5 w-2.5 rounded-full ${st.dot}`} />
                    <span>
                      {info.label} ({count})
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Yearly 12-Month Grid */}
          {calendarScale === "year" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {TH_MONTHS_FULL.map((monthName, mIdx) => {
                const grid = getMonthDaysGrid(selectedYear, mIdx);
                const monthHolidays = yearHolidays.filter((h) => h.month === mIdx);

                return (
                  <div
                    key={monthName}
                    className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-slate-300"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedMonth(mIdx);
                          setCalendarScale("month");
                        }}
                        className="text-sm font-bold text-slate-900 hover:text-navy-800 hover:underline"
                      >
                        {monthName}
                      </button>
                      {monthHolidays.length > 0 ? (
                        <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700">
                          {monthHolidays.length} วันหยุด
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400">ไม่มีวันหยุด</span>
                      )}
                    </div>

                    {/* Weekday header */}
                    <div className="mb-1 grid grid-cols-7 text-center text-[10px] font-semibold">
                      {TH_DAYS_SHORT.map((d, i) => (
                        <div
                          key={d}
                          className={
                            i === 0 ? "text-rose-500" : i === 6 ? "text-slate-400" : "text-slate-500"
                          }
                        >
                          {d}
                        </div>
                      ))}
                    </div>

                    {/* Day cells */}
                    <div className="grid grid-cols-7 gap-1 text-center text-[11px]">
                      {grid.map((day, idx) => {
                        if (day === null) {
                          return <div key={`empty-${idx}`} className="h-7" />;
                        }
                        const iso = toIsoDate(selectedYear, mIdx, day);
                        const dayHolidays = holidaysByIso.get(iso) ?? [];
                        const firstHoliday = dayHolidays[0];
                        const dow = idx % 7;

                        if (firstHoliday) {
                          const st =
                            TYPE_CALENDAR_STYLE[firstHoliday.holidayType] ??
                            TYPE_CALENDAR_STYLE.PUBLIC;
                          return (
                            <button
                              key={iso}
                              type="button"
                              onClick={() => setSelectedHoliday(firstHoliday)}
                              title={dayHolidays.map((h) => h.nameTh).join(" / ")}
                              className={`mx-auto flex h-7 w-7 items-center justify-center rounded-lg font-bold transition ${st.cellBg}`}
                            >
                              {day}
                            </button>
                          );
                        }

                        return (
                          <button
                            key={iso}
                            type="button"
                            onClick={() => openCreateWithDate(iso)}
                            title={`คลิกเพื่อเพิ่มวันหยุดวันที่ ${day} ${monthName}`}
                            className={`mx-auto flex h-7 w-7 items-center justify-center rounded-lg transition hover:bg-slate-100 ${
                              dow === 0
                                ? "text-rose-500"
                                : dow === 6
                                  ? "text-slate-400"
                                  : "text-slate-700"
                            }`}
                          >
                            {day}
                          </button>
                        );
                      })}
                    </div>

                    {/* Month holiday list */}
                    {monthHolidays.length > 0 && (
                      <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-2.5">
                        {monthHolidays.map((h) => {
                          const st =
                            TYPE_CALENDAR_STYLE[h.holidayType] ?? TYPE_CALENDAR_STYLE.PUBLIC;
                          return (
                            <button
                              key={h.id}
                              type="button"
                              onClick={() => setSelectedHoliday(h)}
                              className="flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-left text-[11px] transition hover:bg-slate-50"
                            >
                              <span className={`h-2 w-2 shrink-0 rounded-full ${st.dot}`} />
                              <span className="w-4 shrink-0 font-mono font-bold text-slate-700">
                                {h.day}
                              </span>
                              <span className="truncate text-slate-600">{h.nameTh}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            /* Monthly Detailed Calendar */
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-xs font-semibold">
                {TH_DAYS_FULL.map((d, i) => (
                  <div
                    key={d}
                    className={`py-2.5 ${
                      i === 0 ? "text-rose-600" : i === 6 ? "text-slate-500" : "text-slate-700"
                    }`}
                  >
                    วัน{d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
                {selectedMonthGrid.map((day, idx) => {
                  if (day === null) {
                    return <div key={`m-empty-${idx}`} className="min-h-[110px] bg-slate-50/40" />;
                  }
                  const iso = toIsoDate(selectedYear, selectedMonth, day);
                  const dayHolidays = holidaysByIso.get(iso) ?? [];
                  const dow = idx % 7;

                  return (
                    <div
                      key={iso}
                      onClick={() => {
                        if (dayHolidays.length === 0) openCreateWithDate(iso);
                      }}
                      className={`group min-h-[110px] p-2 transition ${
                        dayHolidays.length === 0
                          ? "cursor-pointer hover:bg-slate-50"
                          : "bg-slate-50/30"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                            dow === 0
                              ? "text-rose-600"
                              : dow === 6
                                ? "text-slate-500"
                                : "text-slate-800"
                          }`}
                        >
                          {day}
                        </span>
                        {dayHolidays.length === 0 && (
                          <span className="hidden text-[10px] font-medium text-navy-700 group-hover:inline">
                            + เพิ่ม
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 space-y-1">
                        {dayHolidays.map((h) => {
                          const st =
                            TYPE_CALENDAR_STYLE[h.holidayType] ?? TYPE_CALENDAR_STYLE.PUBLIC;
                          return (
                            <button
                              key={h.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedHoliday(h);
                              }}
                              className={`block w-full rounded-lg border px-2 py-1 text-left text-[11px] font-semibold transition ${st.chip}`}
                            >
                              <div className="truncate">{h.nameTh}</div>
                              {h.nameEn && (
                                <div className="truncate text-[10px] font-normal opacity-80">
                                  {h.nameEn}
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-xs text-slate-500">
                เดือน{TH_MONTHS_FULL[selectedMonth]} มีวันหยุดทั้งหมด{" "}
                <span className="font-bold text-slate-800">{selectedMonthHolidays.length} วัน</span>{" "}
                · คลิกที่ช่องวันที่ว่างเพื่อเพิ่มวันหยุด หรือคลิกที่วันหยุดเพื่อดูรายละเอียด/ลบ
              </div>
            </div>
          )}
        </div>
      )}

      {/* Table View */}
      {viewMode === "table" && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                <tr>
                  <th className="w-14 px-4 py-3">ลำดับ</th>
                  <th className="px-4 py-3">วันที่</th>
                  <th className="px-4 py-3">วัน</th>
                  <th className="px-4 py-3">ชื่อวันหยุด (ภาษาไทย / อังกฤษ)</th>
                  <th className="px-4 py-3">ประเภทวันหยุด</th>
                  <th className="px-4 py-3 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((h, idx) => {
                  const ht = HR_HOLIDAY_TYPE[h.holidayType] ?? {
                    label: h.holidayType,
                    cls: "bg-slate-100 text-slate-700",
                  };
                  return (
                    <tr key={h.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 text-slate-500">{idx + 1}</td>
                      <td className="px-4 py-3 font-mono font-semibold text-navy-800">
                        {h.dateStr}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{h.dayOfWeek}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{h.nameTh}</div>
                        {h.nameEn && <div className="text-[11px] text-slate-500">{h.nameEn}</div>}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${ht.cls}`}
                        >
                          {ht.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          disabled={deletingId === h.id}
                          onClick={() => handleDelete(h)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                          title="ลบวันหยุด"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Holiday Detail Modal (from Calendar click) */}
      {selectedHoliday && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onClick={() => setSelectedHoliday(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{selectedHoliday.nameTh}</h3>
                {selectedHoliday.nameEn && (
                  <p className="mt-0.5 text-xs text-slate-500">{selectedHoliday.nameEn}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedHoliday(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>
            <div className="space-y-2 rounded-xl bg-slate-50 p-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">วันที่</span>
                <span className="font-mono font-semibold text-navy-800">
                  {selectedHoliday.dateStr} ({selectedHoliday.dayOfWeek})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">ประเภทวันหยุด</span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    (
                      HR_HOLIDAY_TYPE[selectedHoliday.holidayType] ?? {
                        cls: "bg-slate-100 text-slate-700",
                      }
                    ).cls
                  }`}
                >
                  {(
                    HR_HOLIDAY_TYPE[selectedHoliday.holidayType] ?? {
                      label: selectedHoliday.holidayType,
                    }
                  ).label}
                </span>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <button
                type="button"
                disabled={deletingId === selectedHoliday.id}
                onClick={() => handleDelete(selectedHoliday)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-100 disabled:opacity-50"
              >
                <Trash2 size={13} />
                {deletingId === selectedHoliday.id ? "กำลังลบ..." : "ลบวันหยุดนี้"}
              </button>
              <button
                type="button"
                onClick={() => setSelectedHoliday(null)}
                className="rounded-lg bg-navy-800 px-4 py-1.5 text-xs font-semibold text-white hover:bg-navy-900"
              >
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Holiday Modal */}
      {showCreate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onClick={() => setShowCreate(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">เพิ่มวันหยุดประจำปี</h3>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">วันที่ *</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  ชื่อวันหยุด (ภาษาไทย) *
                </label>
                <input
                  value={nameTh}
                  onChange={(e) => setNameTh(e.target.value)}
                  placeholder="เช่น วันหยุดพิเศษประจำปีบริษัท"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  ชื่อวันหยุด (ภาษาอังกฤษ)
                </label>
                <input
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  placeholder="Company Special Holiday"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">ประเภทวันหยุด</label>
                <select
                  value={holidayType}
                  onChange={(e) => setHolidayType(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                >
                  {Object.entries(HR_HOLIDAY_TYPE).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleCreate}
                className="rounded-lg bg-navy-800 px-4 py-2 text-xs font-semibold text-white"
              >
                {isPending ? "กำลังบันทึก..." : "บันทึกวันหยุด"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
