"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  ImagePlus,
  LocateFixed,
  LogIn,
  LogOut,
  MapPin,
  Paperclip,
  Plus,
  RefreshCw,
  Settings2,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { HR_ATTENDANCE_STATUS, HR_LEAVE_TYPE, HR_REQUEST_STATUS } from "@/lib/constants";
import { checkInOutAttendanceAction, createLeaveRequestAction, decideLeaveRequestAction } from "@/app/hr/actions";
import {
  computeAttendanceStatus,
  DEFAULT_COMPANY_AREA,
  formatDistanceTh,
  getBangkokNow,
  isWithinGeofence,
  type CompanyAreaConfig,
} from "@/lib/geofence";

const AREA_STORAGE_KEY = "erp_hr_company_area_v1";

export type HrAttendanceRow = {
  id: string;
  empCode: string;
  empName: string;
  department: string;
  workDate: string;
  checkIn: string;
  checkOut: string;
  workHours: number;
  status: string;
  location: string;
  note: string | null;
};

export type HrLeaveRow = {
  id: string;
  leaveNo: string;
  empCode: string;
  empName: string;
  department: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  attachmentUrl: string | null;
  attachmentName: string | null;
  status: string;
  approvedBy: string | null;
};

export function HrAttendanceClient({
  employees,
  attendances,
  leaves,
}: {
  employees: { id: string; empCode: string; name: string; department: string }[];
  attendances: HrAttendanceRow[];
  leaves: HrLeaveRow[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [tab, setTab] = useState<"TIME" | "LEAVE">("TIME");
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Company Geofence Area Config
  const [companyArea, setCompanyArea] = useState<CompanyAreaConfig>(DEFAULT_COMPANY_AREA);
  const [showAreaModal, setShowAreaModal] = useState(false);
  const [areaDraft, setAreaDraft] = useState<CompanyAreaConfig>(DEFAULT_COMPANY_AREA);
  const [locatingArea, setLocatingArea] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(AREA_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<CompanyAreaConfig>;
        if (
          typeof parsed.lat === "number" &&
          typeof parsed.lng === "number" &&
          typeof parsed.radiusMeters === "number"
        ) {
          setCompanyArea({
            locationName: parsed.locationName || DEFAULT_COMPANY_AREA.locationName,
            lat: parsed.lat,
            lng: parsed.lng,
            radiusMeters: parsed.radiusMeters,
            workStartTime: parsed.workStartTime || DEFAULT_COMPANY_AREA.workStartTime,
          });
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Clock-in / Clock-out Modal (Real-time + Geofence)
  const [showTime, setShowTime] = useState(false);
  const [clockMode, setClockMode] = useState<"CHECK_IN" | "CHECK_OUT">("CHECK_IN");
  const [tEmpId, setTEmpId] = useState(employees[0]?.id ?? "");
  const [tNote, setTNote] = useState("");
  const [nowTick, setNowTick] = useState<Date>(() => new Date());

  const [gpsStatus, setGpsStatus] = useState<"IDLE" | "LOADING" | "OK" | "ERROR">("IDLE");
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [isSimulatedGps, setIsSimulatedGps] = useState(false);

  // Live clock tick while modal is open
  useEffect(() => {
    if (!showTime) return;
    setNowTick(new Date());
    const timer = window.setInterval(() => setNowTick(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, [showTime]);

  const requestUserGps = useCallback(() => {
    setIsSimulatedGps(false);
    setGpsError(null);
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setGpsStatus("ERROR");
      setGpsCoords(null);
      setGpsError("เบราว์เซอร์นี้ไม่รองรับ GPS (สามารถใช้โหมดจำลองพิกัดด้านล่างเพื่อทดสอบได้)");
      return;
    }
    setGpsStatus("LOADING");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGpsStatus("OK");
        setGpsError(null);
      },
      (err) => {
        setGpsStatus("ERROR");
        setGpsCoords(null);
        setGpsError(
          err.code === err.PERMISSION_DENIED
            ? "ไม่ได้รับอนุญาตเข้าถึงตำแหน่ง (กรุณาเปิดสิทธิ์ Location หรือใช้โหมดจำลองพิกัดเพื่อทดสอบ)"
            : "ไม่สามารถระบุพิกัด GPS ได้ในขณะนี้ (สามารถใช้โหมดจำลองพิกัดเพื่อทดสอบได้)",
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  }, []);

  useEffect(() => {
    if (showTime) {
      requestUserGps();
    }
  }, [showTime, requestUserGps]);

  const geofenceCheck = useMemo(() => {
    if (!gpsCoords) return null;
    return isWithinGeofence(gpsCoords.lat, gpsCoords.lng, companyArea);
  }, [gpsCoords, companyArea]);

  const liveClock = useMemo(() => getBangkokNow(nowTick), [nowTick]);
  const liveDateLabel = useMemo(() => {
    return new Intl.DateTimeFormat("th-TH", {
      timeZone: "Asia/Bangkok",
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(nowTick);
  }, [nowTick]);
  const previewStatus = useMemo(
    () => computeAttendanceStatus(liveClock.timeHHMM, companyArea.workStartTime),
    [liveClock.timeHHMM, companyArea.workStartTime],
  );

  const simulateInsideArea = () => {
    // จำลองพิกัดห่างจากบริษัทประมาณ 35 เมตร
    setGpsCoords({ lat: companyArea.lat + 0.00025, lng: companyArea.lng + 0.0002 });
    setGpsStatus("OK");
    setGpsError(null);
    setIsSimulatedGps(true);
  };

  const simulateOutsideArea = () => {
    // จำลองพิกัดห่างจากบริษัทประมาณ 1.5 กิโลเมตร
    setGpsCoords({ lat: companyArea.lat + 0.011, lng: companyArea.lng + 0.009 });
    setGpsStatus("OK");
    setGpsError(null);
    setIsSimulatedGps(true);
  };

  const handleSaveArea = () => {
    if (!areaDraft.locationName.trim() || !Number.isFinite(areaDraft.lat) || !Number.isFinite(areaDraft.lng) || areaDraft.radiusMeters <= 0) {
      flash("err", "กรุณาระบุข้อมูลพื้นที่บริษัทและรัศมีให้ถูกต้อง");
      return;
    }
    setCompanyArea(areaDraft);
    try {
      window.localStorage.setItem(AREA_STORAGE_KEY, JSON.stringify(areaDraft));
    } catch {
      // ignore storage errors
    }
    setShowAreaModal(false);
    flash("ok", `บันทึกพื้นที่บริษัท "${areaDraft.locationName}" (รัศมี ${areaDraft.radiusMeters} ม.) เรียบร้อย`);
  };

  const useCurrentLocationForArea = () => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      flash("err", "เบราว์เซอร์นี้ไม่รองรับ GPS");
      return;
    }
    setLocatingArea(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setAreaDraft((prev) => ({
          ...prev,
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        }));
        setLocatingArea(false);
      },
      () => {
        setLocatingArea(false);
        flash("err", "ไม่สามารถดึงพิกัดปัจจุบันได้ กรุณาตรวจสอบสิทธิ์ Location");
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  // Leave Modal
  const [showLeave, setShowLeave] = useState(false);
  const [lEmpId, setLEmpId] = useState(employees[0]?.id ?? "");
  const [lType, setLType] = useState<"ANNUAL" | "BUSINESS" | "SICK" | "UNPAID">("ANNUAL");
  const [lStart, setLStart] = useState(new Date().toISOString().slice(0, 10));
  const [lEnd, setLEnd] = useState(new Date().toISOString().slice(0, 10));
  const [lDays, setLDays] = useState("1");
  const [lReason, setLReason] = useState("");
  const [lAttachUrl, setLAttachUrl] = useState<string | null>(null);
  const [lAttachName, setLAttachName] = useState<string | null>(null);
  const [lAttachError, setLAttachError] = useState<string | null>(null);

  // Preview attachment modal
  const [previewLeave, setPreviewLeave] = useState<HrLeaveRow | null>(null);

  const flash = (type: "ok" | "err", text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 4000);
  };

  const handleRecordTime = () => {
    if (!gpsCoords) {
      flash("err", "กรุณาตรวจสอบพิกัด GPS ก่อนลงเวลา");
      return;
    }
    if (!geofenceCheck?.inside) {
      flash("err", `อยู่นอกพื้นที่${companyArea.locationName} ไม่สามารถลงเวลาได้`);
      return;
    }
    startTransition(async () => {
      const res = await checkInOutAttendanceAction({
        employeeId: tEmpId,
        mode: clockMode,
        userLat: gpsCoords.lat,
        userLng: gpsCoords.lng,
        area: companyArea,
        note: tNote,
      });
      if (!res.ok) return flash("err", res.error);
      setShowTime(false);
      setTNote("");
      const actionLabel = clockMode === "CHECK_IN" ? "เช็คอินเข้างาน" : "เช็คเอาท์ออกงาน";
      flash("ok", `${actionLabel}สำเร็จ เวลา ${res.data?.timeHHMM} น. (ห่าง ${formatDistanceTh(res.data?.distanceMeters ?? 0)})`);
      router.refresh();
    });
  };

  const handleLeaveFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLAttachError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setLAttachError("กรุณาเลือกไฟล์รูปภาพเท่านั้น (JPG, PNG, WebP)");
      e.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setLAttachError("ขนาดไฟล์รูปภาพต้องไม่เกิน 5 MB");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLAttachUrl(reader.result);
        setLAttachName(file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const clearLeaveAttachment = () => {
    setLAttachUrl(null);
    setLAttachName(null);
    setLAttachError(null);
  };

  const handleCreateLeave = () => {
    startTransition(async () => {
      const res = await createLeaveRequestAction({
        employeeId: lEmpId,
        leaveType: lType,
        startDate: lStart,
        endDate: lEnd,
        days: Number(lDays),
        reason: lReason,
        attachmentUrl: lType === "SICK" ? lAttachUrl : null,
        attachmentName: lType === "SICK" ? lAttachName : null,
      });
      if (!res.ok) return flash("err", res.error);
      setShowLeave(false);
      setLReason("");
      clearLeaveAttachment();
      flash("ok", `ยื่นใบลาเลขที่ ${res.data?.leaveNo} สำเร็จ`);
      router.refresh();
    });
  };

  const handleDecideLeave = (id: string, decision: "APPROVED" | "REJECTED") => {
    startTransition(async () => {
      const res = await decideLeaveRequestAction(id, decision, "อรทัย มั่นคง (HR Manager)");
      if (!res.ok) return flash("err", res.error);
      flash("ok", decision === "APPROVED" ? "อนุมัติใบลาและอัปเดตสิทธิวันลาคงเหลือแล้ว" : "ไม่อนุมัติใบลาแล้ว");
      router.refresh();
    });
  };

  return (
    <div className="space-y-5">
      {banner && (
        <div
          className={clsx(
            "rounded-xl border px-4 py-3 text-xs font-semibold",
            banner.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800",
          )}
        >
          {banner.text}
        </div>
      )}

      {/* Tabs + Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center gap-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setTab("TIME")}
            className={clsx(
              "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition",
              tab === "TIME" ? "bg-white text-navy-800 shadow-xs" : "text-slate-600 hover:text-slate-900",
            )}
          >
            <Clock size={14} /> บันทึกเวลาเข้า-ออกงาน ({attendances.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("LEAVE")}
            className={clsx(
              "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition",
              tab === "LEAVE" ? "bg-white text-navy-800 shadow-xs" : "text-slate-600 hover:text-slate-900",
            )}
          >
            <CalendarClock size={14} /> คำขอลาหยุด ({leaves.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setAreaDraft(companyArea);
              setShowAreaModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            title={`พื้นที่ปัจจุบัน: ${companyArea.locationName} (รัศมี ${companyArea.radiusMeters} ม.)`}
          >
            <Settings2 size={14} /> ตั้งค่าพื้นที่บริษัท
          </button>
          <button
            type="button"
            onClick={() => {
              setClockMode("CHECK_IN");
              setShowTime(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-navy-200 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-navy-800 hover:bg-sky-100"
          >
            <MapPin size={14} /> ลงเวลาเข้า-ออก
          </button>
          <button
            type="button"
            onClick={() => setShowLeave(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy-800 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-900"
          >
            <Plus size={14} /> ยื่นคำขอลาหยุด
          </button>
        </div>
      </div>

      {/* Tab 1: Attendance Table */}
      {tab === "TIME" && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">วันที่</th>
                  <th className="px-4 py-3">พนักงาน / แผนก</th>
                  <th className="px-4 py-3">เข้างาน (Check-in)</th>
                  <th className="px-4 py-3">ออกงาน (Check-out)</th>
                  <th className="px-4 py-3">สถานที่ปฏิบัติงาน</th>
                  <th className="px-4 py-3">สถานะ</th>
                  <th className="px-4 py-3">หมายเหตุ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attendances.map((a) => {
                  const st = HR_ATTENDANCE_STATUS[a.status] ?? { label: a.status, cls: "bg-slate-100 text-slate-700" };
                  return (
                    <tr key={a.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 text-slate-600">{a.workDate}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-800">{a.empName}</div>
                        <div className="text-[11px] text-slate-500">
                          {a.empCode} · {a.department}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-emerald-700">{a.checkIn}</td>
                      <td className="px-4 py-3 font-mono font-semibold text-slate-700">{a.checkOut}</td>
                      <td className="px-4 py-3 text-slate-600">{a.location}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${st.cls}`}>{st.label}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-500">{a.note || "-"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Leave Requests */}
      {tab === "LEAVE" && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">เลขที่ใบลา</th>
                  <th className="px-4 py-3">พนักงาน / แผนก</th>
                  <th className="px-4 py-3">ประเภทการลา</th>
                  <th className="px-4 py-3">ช่วงวันที่</th>
                  <th className="px-4 py-3 text-right">จำนวนวัน</th>
                  <th className="px-4 py-3">เหตุผล</th>
                  <th className="px-4 py-3">รูปภาพแนบ</th>
                  <th className="px-4 py-3">สถานะ</th>
                  <th className="px-4 py-3 text-right">อนุมัติ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leaves.map((lv) => {
                  const lt = HR_LEAVE_TYPE[lv.leaveType] ?? { label: lv.leaveType, cls: "bg-slate-100 text-slate-700" };
                  const st = HR_REQUEST_STATUS[lv.status] ?? { label: lv.status, cls: "bg-slate-100 text-slate-700" };
                  return (
                    <tr key={lv.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono font-bold text-navy-800">{lv.leaveNo}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-800">{lv.empName}</div>
                        <div className="text-[11px] text-slate-500">
                          {lv.empCode} · {lv.department}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${lt.cls}`}>{lt.label}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {lv.startDate} – {lv.endDate}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900">{lv.days} วัน</td>
                      <td className="px-4 py-3 text-slate-700">{lv.reason}</td>
                      <td className="px-4 py-3">
                        {lv.attachmentUrl ? (
                          <button
                            type="button"
                            onClick={() => setPreviewLeave(lv)}
                            className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700 hover:bg-sky-100"
                          >
                            <Paperclip size={12} /> ดูรูปแนบ
                          </button>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${st.cls}`}>{st.label}</span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {lv.status === "PENDING" ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => handleDecideLeave(lv.id, "APPROVED")}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                            >
                              <CheckCircle2 size={12} /> อนุมัติ
                            </button>
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => handleDecideLeave(lv.id, "REJECTED")}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                            >
                              <XCircle size={12} /> ปฏิเสธ
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">{lv.approvedBy || "-"}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Real-time Clock-in / Clock-out with Geofence Check */}
      {showTime && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          onClick={() => setShowTime(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">ลงเวลาเข้า-ออกงาน (เวลาจริง & GPS)</h3>
                <p className="text-[11px] text-slate-500">ตรวจสอบพิกัดก่อนลงเวลา • ไม่อนุญาตให้แก้ไขวันที่/เวลาเอง</p>
              </div>
              <button type="button" onClick={() => setShowTime(false)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>

            {/* Live Real-time Clock Display */}
            <div className="mb-4 rounded-xl border border-navy-100 bg-gradient-to-br from-navy-800 to-navy-950 px-4 py-3.5 text-center text-white">
              <div className="text-[11px] font-medium text-blue-100/90">{liveDateLabel}</div>
              <div className="mt-0.5 font-mono text-3xl font-bold tracking-wider">
                {liveClock.timeHHMMSS} <span className="text-sm font-normal text-blue-200">น.</span>
              </div>
              {clockMode === "CHECK_IN" && (
                <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold">
                  <span
                    className={clsx(
                      "h-2 w-2 rounded-full",
                      previewStatus === "ON_TIME" ? "bg-emerald-400" : "bg-amber-400",
                    )}
                  />
                  {previewStatus === "ON_TIME"
                    ? `สถานะอัตโนมัติ: ตรงเวลา (ก่อน ${companyArea.workStartTime} น.)`
                    : `สถานะอัตโนมัติ: มาสาย (หลัง ${companyArea.workStartTime} น.)`}
                </div>
              )}
            </div>

            {/* Mode Toggle: Check-in / Check-out */}
            <div className="mb-3 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 text-xs">
              <button
                type="button"
                onClick={() => setClockMode("CHECK_IN")}
                className={clsx(
                  "inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition",
                  clockMode === "CHECK_IN" ? "bg-white text-navy-800 shadow-xs" : "text-slate-600 hover:text-slate-900",
                )}
              >
                <LogIn size={14} /> เช็คอินเข้างาน
              </button>
              <button
                type="button"
                onClick={() => setClockMode("CHECK_OUT")}
                className={clsx(
                  "inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition",
                  clockMode === "CHECK_OUT" ? "bg-white text-navy-800 shadow-xs" : "text-slate-600 hover:text-slate-900",
                )}
              >
                <LogOut size={14} /> เช็คเอาท์ออกงาน
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">พนักงาน</label>
                <select value={tEmpId} onChange={(e) => setTEmpId(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2">
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name} ({e.department})
                    </option>
                  ))}
                </select>
              </div>

              {/* Geofence Status Box */}
              <div
                className={clsx(
                  "rounded-xl border p-3",
                  gpsStatus === "OK" && geofenceCheck?.inside
                    ? "border-emerald-200 bg-emerald-50/80"
                    : gpsStatus === "OK" && geofenceCheck && !geofenceCheck.inside
                      ? "border-rose-200 bg-rose-50/80"
                      : "border-slate-200 bg-slate-50",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2">
                    {gpsStatus === "OK" && geofenceCheck?.inside ? (
                      <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-600" />
                    ) : gpsStatus === "OK" && geofenceCheck && !geofenceCheck.inside ? (
                      <AlertTriangle size={16} className="mt-0.5 shrink-0 text-rose-600" />
                    ) : (
                      <LocateFixed size={16} className="mt-0.5 shrink-0 text-slate-500" />
                    )}
                    <div>
                      {gpsStatus === "LOADING" && (
                        <div className="font-semibold text-slate-700">กำลังตรวจสอบพิกัด GPS...</div>
                      )}
                      {gpsStatus === "OK" && geofenceCheck?.inside && (
                        <>
                          <div className="font-bold text-emerald-800">
                            อยู่ในพื้นที่{companyArea.locationName} ✓
                            {isSimulatedGps && <span className="ml-1 text-[10px] font-medium opacity-75">(จำลอง)</span>}
                          </div>
                          <div className="mt-0.5 text-[11px] text-emerald-700">
                            ระยะห่าง {formatDistanceTh(geofenceCheck.distanceMeters)} / รัศมีที่อนุญาต {companyArea.radiusMeters} ม.
                          </div>
                        </>
                      )}
                      {gpsStatus === "OK" && geofenceCheck && !geofenceCheck.inside && (
                        <>
                          <div className="font-bold text-rose-700">
                            อยู่นอกพื้นที่บริษัท — ไม่สามารถลงเวลาได้
                            {isSimulatedGps && <span className="ml-1 text-[10px] font-medium opacity-75">(จำลอง)</span>}
                          </div>
                          <div className="mt-0.5 text-[11px] text-rose-600">
                            ระยะห่าง {formatDistanceTh(geofenceCheck.distanceMeters)} (ต้องไม่เกิน {companyArea.radiusMeters} ม. จาก{companyArea.locationName})
                          </div>
                        </>
                      )}
                      {gpsStatus === "ERROR" && (
                        <div className="text-[11px] font-medium text-amber-800">{gpsError}</div>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={requestUserGps}
                    className="shrink-0 rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
                    title="รีเฟรชพิกัด GPS"
                  >
                    <RefreshCw size={13} className={gpsStatus === "LOADING" ? "animate-spin" : ""} />
                  </button>
                </div>

                {/* Quick Demo Simulation Controls */}
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-slate-200/70 pt-2">
                  <span className="text-[10px] font-medium text-slate-500">ทดสอบเดโม:</span>
                  <button
                    type="button"
                    onClick={simulateInsideArea}
                    className="rounded-md border border-emerald-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-emerald-700 hover:bg-emerald-50"
                  >
                    จำลองในพื้นที่
                  </button>
                  <button
                    type="button"
                    onClick={simulateOutsideArea}
                    className="rounded-md border border-rose-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    จำลองนอกพื้นที่
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">หมายเหตุ (ถ้ามี)</label>
                <input
                  value={tNote}
                  onChange={(e) => setTNote(e.target.value)}
                  placeholder="เช่น เข้าปฏิบัติงานปกติ..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowTime(false)}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={isPending || !geofenceCheck?.inside}
                onClick={handleRecordTime}
                className={clsx(
                  "inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white transition",
                  geofenceCheck?.inside
                    ? clockMode === "CHECK_IN"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-navy-800 hover:bg-navy-900"
                    : "cursor-not-allowed bg-slate-300 text-slate-500",
                )}
              >
                {clockMode === "CHECK_IN" ? <LogIn size={14} /> : <LogOut size={14} />}
                {isPending
                  ? "กำลังบันทึก..."
                  : clockMode === "CHECK_IN"
                    ? "ยืนยันเช็คอินเข้างาน"
                    : "ยืนยันเช็คเอาท์ออกงาน"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Company Geofence Area Settings */}
      {showAreaModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          onClick={() => setShowAreaModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">ตั้งค่าพื้นที่บริษัท (Geofencing)</h3>
                <p className="text-[11px] text-slate-500">กำหนดจุดศูนย์กลางและรัศมีที่อนุญาตให้พนักงานเช็คอินเข้างานได้</p>
              </div>
              <button type="button" onClick={() => setShowAreaModal(false)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">ชื่อสถานที่ / สาขาบริษัท</label>
                <input
                  value={areaDraft.locationName}
                  onChange={(e) => setAreaDraft((p) => ({ ...p, locationName: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Latitude (ละติจูด)</label>
                  <input
                    type="number"
                    step="0.000001"
                    value={areaDraft.lat}
                    onChange={(e) => setAreaDraft((p) => ({ ...p, lat: Number(e.target.value) }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Longitude (ลองจิจูด)</label>
                  <input
                    type="number"
                    step="0.000001"
                    value={areaDraft.lng}
                    onChange={(e) => setAreaDraft((p) => ({ ...p, lng: Number(e.target.value) }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono"
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={locatingArea}
                onClick={useCurrentLocationForArea}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 py-2 text-xs font-semibold text-sky-800 hover:bg-sky-100"
              >
                <LocateFixed size={14} />
                {locatingArea ? "กำลังดึงพิกัด..." : "ใช้พิกัด GPS ปัจจุบันของฉันเป็นจุดบริษัท"}
              </button>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">รัศมีที่อนุญาต (เมตร)</label>
                  <input
                    type="number"
                    min={10}
                    step={10}
                    value={areaDraft.radiusMeters}
                    onChange={(e) => setAreaDraft((p) => ({ ...p, radiusMeters: Number(e.target.value) }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">เวลาเข้างานมาตรฐาน</label>
                  <input
                    type="time"
                    value={areaDraft.workStartTime}
                    onChange={(e) => setAreaDraft((p) => ({ ...p, workStartTime: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setShowAreaModal(false)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600">
                ยกเลิก
              </button>
              <button type="button" onClick={handleSaveArea} className="rounded-lg bg-navy-800 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-900">
                บันทึกพื้นที่บริษัท
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create Leave */}
      {showLeave && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">ยื่นคำขอลาหยุด</h3>
              <button type="button" onClick={() => setShowLeave(false)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">พนักงาน</label>
                <select value={lEmpId} onChange={(e) => setLEmpId(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2">
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name} ({e.department})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">ประเภทการลา</label>
                  <select
                    value={lType}
                    onChange={(e) => {
                      const next = e.target.value as "ANNUAL" | "BUSINESS" | "SICK" | "UNPAID";
                      setLType(next);
                      if (next !== "SICK") clearLeaveAttachment();
                    }}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    {Object.entries(HR_LEAVE_TYPE).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">จำนวนวัน</label>
                  <input type="number" step="0.5" min={0.5} value={lDays} onChange={(e) => setLDays(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">ตั้งแต่วันที่</label>
                  <input type="date" value={lStart} onChange={(e) => setLStart(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">ถึงวันที่</label>
                  <input type="date" value={lEnd} onChange={(e) => setLEnd(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">เหตุผลการลา *</label>
                <textarea rows={2} value={lReason} onChange={(e) => setLReason(e.target.value)} placeholder="ระบุเหตุผลการลา..." className="w-full rounded-lg border border-slate-200 px-3 py-2" />
              </div>

              {lType === "SICK" && (
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    แนบรูปภาพ / ใบรับรองแพทย์ <span className="font-normal text-slate-400">(ไม่เกิน 5 MB)</span>
                  </label>
                  {!lAttachUrl ? (
                    <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-4 text-center transition hover:border-navy-700 hover:bg-sky-50/40">
                      <ImagePlus size={20} className="text-navy-700" />
                      <span className="text-xs font-semibold text-slate-700">คลิกเพื่อเลือกรูปภาพ</span>
                      <span className="text-[10px] text-slate-400">รองรับไฟล์ JPG, PNG, WebP (เช่น ใบรับรองแพทย์ / ซองยา)</span>
                      <input type="file" accept="image/*" onChange={handleLeaveFileChange} className="hidden" />
                    </label>
                  ) : (
                    <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
                      <div className="flex items-center gap-3">
                        <img src={lAttachUrl} alt={lAttachName || "หลักฐานการลาป่วย"} className="h-16 w-16 shrink-0 rounded-lg border border-slate-200 object-cover" />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-semibold text-slate-800">{lAttachName || "รูปภาพแนบ"}</div>
                          <div className="text-[10px] text-emerald-600">แนบรูปภาพพร้อมส่งแล้ว</div>
                        </div>
                        <button
                          type="button"
                          onClick={clearLeaveAttachment}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="ลบรูปภาพ"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  )}
                  {lAttachError && <p className="mt-1 text-[11px] font-medium text-rose-600">{lAttachError}</p>}
                </div>
              )}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowLeave(false);
                  clearLeaveAttachment();
                }}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600"
              >
                ยกเลิก
              </button>
              <button type="button" disabled={isPending} onClick={handleCreateLeave} className="rounded-lg bg-navy-800 px-4 py-2 text-xs font-semibold text-white">
                ส่งใบลาขออนุมัติ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Preview Sick Leave Attachment */}
      {previewLeave && previewLeave.attachmentUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={() => setPreviewLeave(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  รูปภาพแนบใบลา — {previewLeave.leaveNo}
                </h3>
                <p className="text-xs text-slate-500">
                  {previewLeave.empName} · {previewLeave.attachmentName || "หลักฐานการลาป่วย"}
                </p>
              </div>
              <button type="button" onClick={() => setPreviewLeave(null)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
              <img
                src={previewLeave.attachmentUrl}
                alt={previewLeave.attachmentName || "หลักฐานการลาป่วย"}
                className="max-h-[70vh] w-full rounded-lg object-contain"
              />
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewLeave(null)}
                className="rounded-lg bg-navy-800 px-4 py-1.5 text-xs font-semibold text-white hover:bg-navy-900"
              >
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
