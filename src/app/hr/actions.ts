"use server";

import { revalidatePath } from "next/cache";
import {
  checkInOutAttendance,
  createEmployee,
  createHoliday,
  createLeaveRequest,
  createOtRequest,
  decideLeaveRequest,
  decideOtRequest,
  deleteHoliday,
  recordAttendance,
  updateEmployeeEvaluationResult,
  type RegisterEmployeeInput,
} from "@/lib/hr";
import type { CompanyAreaConfig } from "@/lib/geofence";
import { WorkflowError } from "@/lib/workflow";

type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

function revalidateHr() {
  revalidatePath("/");
  revalidatePath("/hr");
  revalidatePath("/hr/register");
  revalidatePath("/hr/employees");
  revalidatePath("/hr/ot");
  revalidatePath("/hr/attendance");
  revalidatePath("/hr/holidays");
}

function errMsg(e: unknown): string {
  if (e instanceof WorkflowError) return e.message;
  if (e instanceof Error) return e.message;
  return "เกิดข้อผิดพลาดในการดำเนินการ";
}

export async function createEmployeeAction(input: RegisterEmployeeInput): Promise<ActionResult<{ id: string; empCode: string }>> {
  try {
    const emp = await createEmployee(input);
    revalidateHr();
    return { ok: true, data: { id: emp.id, empCode: emp.empCode } };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function checkInOutAttendanceAction(input: {
  employeeId: string;
  mode: "CHECK_IN" | "CHECK_OUT";
  userLat: number;
  userLng: number;
  area?: CompanyAreaConfig;
  note?: string;
}): Promise<ActionResult<{ timeHHMM: string; status: string; distanceMeters: number }>> {
  try {
    const res = await checkInOutAttendance(input);
    revalidateHr();
    return {
      ok: true,
      data: {
        timeHHMM: res.timeHHMM,
        status: res.status,
        distanceMeters: res.distanceMeters,
      },
    };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function recordAttendanceAction(input: {
  employeeId: string;
  workDate: string;
  checkIn: string;
  checkOut?: string;
  status: string;
  location?: string;
  note?: string;
}): Promise<ActionResult> {
  try {
    await recordAttendance(input);
    revalidateHr();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function createLeaveRequestAction(input: {
  employeeId: string;
  leaveType: "ANNUAL" | "BUSINESS" | "SICK" | "UNPAID";
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  attachmentUrl?: string | null;
  attachmentName?: string | null;
}): Promise<ActionResult<{ leaveNo: string }>> {
  try {
    const lv = await createLeaveRequest(input);
    revalidateHr();
    return { ok: true, data: { leaveNo: lv.leaveNo } };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function decideLeaveRequestAction(
  leaveId: string,
  decision: "APPROVED" | "REJECTED",
  actorName: string,
  reason?: string,
): Promise<ActionResult> {
  try {
    await decideLeaveRequest(leaveId, decision, actorName, reason);
    revalidateHr();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function createOtRequestAction(input: {
  employeeId: string;
  workDate: string;
  otType: string;
  hours: number;
  rateAmount?: number;
  project?: string;
  reason: string;
}): Promise<ActionResult<{ otNo: string }>> {
  try {
    const ot = await createOtRequest(input);
    revalidateHr();
    return { ok: true, data: { otNo: ot.otNo } };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function decideOtRequestAction(
  otId: string,
  decision: "APPROVED" | "REJECTED",
  actorName: string,
): Promise<ActionResult> {
  try {
    await decideOtRequest(otId, decision, actorName);
    revalidateHr();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function createHolidayAction(input: {
  date: string;
  nameTh: string;
  nameEn?: string;
  holidayType: string;
}): Promise<ActionResult> {
  try {
    await createHoliday(input);
    revalidateHr();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function deleteHolidayAction(id: string): Promise<ActionResult> {
  try {
    await deleteHoliday(id);
    revalidateHr();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}

export async function saveEmployeeEvaluationAction(input: {
  employeeId: string;
  kpiScore: number;
  kpiGrade: string;
  promoteToActive?: boolean;
}): Promise<ActionResult> {
  try {
    await updateEmployeeEvaluationResult(input);
    revalidateHr();
    revalidatePath(`/hr/employees/${input.employeeId}`);
    revalidatePath("/hr/evaluations");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errMsg(e) };
  }
}
