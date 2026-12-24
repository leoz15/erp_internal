import "server-only";
import { prisma } from "./prisma";
import { WorkflowError } from "./workflow";
import {
  computeAttendanceStatus,
  DEFAULT_COMPANY_AREA,
  formatDistanceTh,
  getBangkokNow,
  isWithinGeofence,
  type CompanyAreaConfig,
} from "./geofence";

function periodKey(d = new Date()) {
  const thYear = String((d.getFullYear() + 543) % 100).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  return `${thYear}${month}`;
}

async function nextSeq(key: string): Promise<number> {
  const c = await prisma.counter.upsert({
    where: { key },
    update: { value: { increment: 1 } },
    create: { key, value: 1 },
  });
  return c.value;
}

export type RegisterEmployeeInput = {
  empCode: string;
  startDate: string;
  employmentStatus: string;
  position: string;
  department: string;
  branch: string;
  vendorType?: string;
  deptDocCode?: string;

  titleTh: string;
  firstNameTh: string;
  lastNameTh: string;
  nicknameTh?: string;
  titleEn?: string;
  firstNameEn?: string;
  lastNameEn?: string;
  nicknameEn?: string;
  hrNote?: string;
  idCardNo: string;
  passportNo?: string;
  birthDate?: string;
  nationality?: string;
  religion?: string;
  birthCountry?: string;
  birthProvince?: string;
  birthDistrict?: string;
  birthSubdistrict?: string;
  birthPlace?: string;
  heightCm?: number | null;
  weightKg?: number | null;
  bloodGroup?: string;
  medicalCondition?: string;

  phonePrimary: string;
  phoneSecondary?: string;
  chatAppId?: string;
  personalEmail?: string;
  corporateEmail?: string;
  emergencyContactsJson: string;
  registeredAddressJson: string;
  currentAddressJson: string;

  bankProvider: string;
  bankAccountNo?: string;
  bankAccountName?: string;
  bankBranch?: string;
  bankAccountType: string;
  bankBookFile?: string;

  educationsJson: string;
  certificationsJson: string;
  documentsJson: string;
  contractSignedOrg?: boolean;
  contractSignedEmp?: boolean;

  contractStartDate?: string;
  probationDays: number;
  workSchedule: string;
  otEligible: boolean;
  noticePeriod: string;
  baseSalary: number;
  positionAllowance: number;
  skillAllowance: number;
  transportAllowance: number;
  colaAllowance: number;
  payrollCycle: string;
};

export async function createEmployee(input: RegisterEmployeeInput) {
  if (!input.empCode.trim()) throw new WorkflowError("กรุณาระบุรหัสพนักงาน");
  if (!input.firstNameTh.trim() || !input.lastNameTh.trim()) throw new WorkflowError("กรุณาระบุชื่อ-นามสกุล (ภาษาไทย)");
  if (!input.idCardNo.trim()) throw new WorkflowError("กรุณาระบุเลขบัตรประชาชน 13 หลัก");
  if (!input.phonePrimary.trim()) throw new WorkflowError("กรุณาระบุเบอร์โทรศัพท์มือถือหลัก");

  const dupCode = await prisma.hrEmployee.findUnique({ where: { empCode: input.empCode.trim() } });
  if (dupCode) throw new WorkflowError(`รหัสพนักงาน ${input.empCode.trim()} มีอยู่ในระบบแล้ว`);

  const dupId = await prisma.hrEmployee.findUnique({ where: { idCardNo: input.idCardNo.trim() } });
  if (dupId) throw new WorkflowError(`เลขบัตรประชาชน ${input.idCardNo.trim()} มีอยู่ในระบบแล้ว`);

  const seqNo = await nextSeq("HR_EMP");

  return prisma.hrEmployee.create({
    data: {
      seqNo,
      empCode: input.empCode.trim(),
      startDate: input.startDate ? new Date(input.startDate) : new Date(),
      employmentStatus: input.employmentStatus || "PROBATION",
      position: input.position.trim() || "พนักงาน",
      department: input.department.trim() || "SYSTEM",
      branch: input.branch.trim() || "สำนักงานใหญ่ กรุงเทพมหานคร",
      vendorType: input.vendorType?.trim() || "001 - พนักงานเงินเดือนปกติ",
      deptDocCode: input.deptDocCode?.trim() || null,

      titleTh: input.titleTh || "นาย",
      firstNameTh: input.firstNameTh.trim(),
      lastNameTh: input.lastNameTh.trim(),
      nicknameTh: input.nicknameTh?.trim() || null,
      titleEn: input.titleEn || "Mr.",
      firstNameEn: input.firstNameEn?.trim() || null,
      lastNameEn: input.lastNameEn?.trim() || null,
      nicknameEn: input.nicknameEn?.trim() || null,
      hrNote: input.hrNote?.trim() || null,
      idCardNo: input.idCardNo.trim(),
      passportNo: input.passportNo?.trim() || null,
      birthDate: input.birthDate ? new Date(input.birthDate) : null,
      nationality: input.nationality || "ไทย",
      religion: input.religion || "พุทธ",
      birthCountry: input.birthCountry || "ไทย (Thailand)",
      birthProvince: input.birthProvince || null,
      birthDistrict: input.birthDistrict || null,
      birthSubdistrict: input.birthSubdistrict || null,
      birthPlace: input.birthPlace || null,
      heightCm: input.heightCm ? Number(input.heightCm) : null,
      weightKg: input.weightKg ? Number(input.weightKg) : null,
      bloodGroup: input.bloodGroup || null,
      medicalCondition: input.medicalCondition?.trim() || "ไม่มี",

      phonePrimary: input.phonePrimary.trim(),
      phoneSecondary: input.phoneSecondary?.trim() || null,
      chatAppId: input.chatAppId?.trim() || null,
      personalEmail: input.personalEmail?.trim() || null,
      corporateEmail: input.corporateEmail?.trim() || null,
      emergencyContacts: input.emergencyContactsJson || "[]",
      registeredAddress: input.registeredAddressJson || "{}",
      currentAddress: input.currentAddressJson || "{}",

      bankProvider: input.bankProvider || "ธนาคารกสิกรไทย (KBANK)",
      bankAccountNo: input.bankAccountNo?.trim() || null,
      bankAccountName: input.bankAccountName?.trim() || `${input.titleTh}${input.firstNameTh.trim()} ${input.lastNameTh.trim()}`,
      bankBranch: input.bankBranch?.trim() || null,
      bankAccountType: input.bankAccountType || "SAVINGS",
      bankBookFile: input.bankBookFile?.trim() || null,

      educations: input.educationsJson || "[]",
      certifications: input.certificationsJson || "[]",
      documents: input.documentsJson || "[]",
      contractSignedOrg: input.contractSignedOrg ?? true,
      contractSignedEmp: input.contractSignedEmp ?? false,

      contractStartDate: input.contractStartDate ? new Date(input.contractStartDate) : input.startDate ? new Date(input.startDate) : new Date(),
      probationDays: Number(input.probationDays) || 119,
      workSchedule: input.workSchedule || "ทำงานจันทร์ - ศุกร์ (09:00 - 18:00 น.) Flexible",
      otEligible: Boolean(input.otEligible),
      noticePeriod: input.noticePeriod || "30 วันตามกฎหมายแรงงาน",
      baseSalary: Number(input.baseSalary) || 0,
      positionAllowance: Number(input.positionAllowance) || 0,
      skillAllowance: Number(input.skillAllowance) || 0,
      transportAllowance: Number(input.transportAllowance) || 0,
      colaAllowance: Number(input.colaAllowance) || 0,
      payrollCycle: input.payrollCycle || "ตัดรอบวันที่ 25 จ่ายสิ้นเดือน",
    },
  });
}

export async function recordAttendance(input: {
  employeeId: string;
  workDate: string;
  checkIn: string;
  checkOut?: string;
  status: string;
  location?: string;
  note?: string;
}) {
  if (!input.employeeId) throw new WorkflowError("กรุณาเลือกพนักงาน");
  return prisma.hrAttendance.create({
    data: {
      employeeId: input.employeeId,
      workDate: input.workDate ? new Date(input.workDate) : new Date(),
      checkIn: input.checkIn || "08:55",
      checkOut: input.checkOut || null,
      workHours: input.checkOut ? 8 : 0,
      status: input.status || "ON_TIME",
      location: input.location?.trim() || "สำนักงานใหญ่",
      note: input.note?.trim() || null,
    },
  });
}

export async function checkInOutAttendance(input: {
  employeeId: string;
  mode: "CHECK_IN" | "CHECK_OUT";
  userLat: number;
  userLng: number;
  area?: CompanyAreaConfig;
  note?: string;
}) {
  if (!input.employeeId) throw new WorkflowError("กรุณาเลือกพนักงาน");
  if (!Number.isFinite(input.userLat) || !Number.isFinite(input.userLng)) {
    throw new WorkflowError("ไม่พบพิกัด GPS กรุณาเปิดสิทธิ์ระบุตำแหน่งก่อนลงเวลา");
  }

  const area =
    input.area &&
    Number.isFinite(input.area.lat) &&
    Number.isFinite(input.area.lng) &&
    input.area.radiusMeters > 0
      ? input.area
      : DEFAULT_COMPANY_AREA;

  const { distanceMeters, inside } = isWithinGeofence(input.userLat, input.userLng, area);
  if (!inside) {
    throw new WorkflowError(
      `ไม่สามารถลงเวลาได้ เนื่องจากอยู่นอกพื้นที่${area.locationName} (ระยะห่าง ${formatDistanceTh(distanceMeters)} / อนุญาตไม่เกิน ${area.radiusMeters} ม.)`,
    );
  }

  // ใช้เวลาจริงจากฝั่ง Server (Asia/Bangkok) ป้องกันการแก้ไขเวลา
  const { isoDate, timeHHMM } = getBangkokNow();
  const todayStart = new Date(`${isoDate}T00:00:00.000Z`);
  const todayEnd = new Date(`${isoDate}T23:59:59.999Z`);
  const locationLabel = `${area.locationName} (ห่าง ${formatDistanceTh(distanceMeters)})`;

  const existing = await prisma.hrAttendance.findFirst({
    where: {
      employeeId: input.employeeId,
      workDate: { gte: todayStart, lte: todayEnd },
    },
    orderBy: { createdAt: "desc" },
  });

  if (input.mode === "CHECK_IN") {
    const autoStatus = computeAttendanceStatus(timeHHMM, area.workStartTime);
    if (existing) {
      const updated = await prisma.hrAttendance.update({
        where: { id: existing.id },
        data: {
          checkIn: existing.checkIn || timeHHMM,
          status: existing.checkIn ? existing.status : autoStatus,
          location: locationLabel,
          note: input.note?.trim() || existing.note,
        },
      });
      return { record: updated, timeHHMM, status: updated.status, distanceMeters };
    }
    const created = await prisma.hrAttendance.create({
      data: {
        employeeId: input.employeeId,
        workDate: todayStart,
        checkIn: timeHHMM,
        checkOut: null,
        workHours: 0,
        status: autoStatus,
        location: locationLabel,
        note: input.note?.trim() || null,
      },
    });
    return { record: created, timeHHMM, status: autoStatus, distanceMeters };
  }

  // CHECK_OUT
  if (existing) {
    const updated = await prisma.hrAttendance.update({
      where: { id: existing.id },
      data: {
        checkOut: timeHHMM,
        workHours: 8,
        location: locationLabel,
        note: input.note?.trim() || existing.note,
      },
    });
    return { record: updated, timeHHMM, status: updated.status, distanceMeters };
  }

  const created = await prisma.hrAttendance.create({
    data: {
      employeeId: input.employeeId,
      workDate: todayStart,
      checkIn: null,
      checkOut: timeHHMM,
      workHours: 0,
      status: "ON_TIME",
      location: locationLabel,
      note: input.note?.trim() || null,
    },
  });
  return { record: created, timeHHMM, status: created.status, distanceMeters };
}

export async function createLeaveRequest(input: {
  employeeId: string;
  leaveType: "ANNUAL" | "BUSINESS" | "SICK" | "UNPAID";
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  attachmentUrl?: string | null;
  attachmentName?: string | null;
}) {
  if (!input.employeeId) throw new WorkflowError("กรุณาเลือกพนักงาน");
  if (!input.reason.trim()) throw new WorkflowError("กรุณาระบุเหตุผลการลา");
  const days = Number(input.days) || 0;
  if (days <= 0) throw new WorkflowError("จำนวนวันลาต้องมากกว่า 0");

  const p = periodKey();
  const n = await nextSeq(`LV-${p}`);
  const leaveNo = `LV-${p}-${String(n).padStart(3, "0")}`;

  return prisma.hrLeaveRequest.create({
    data: {
      leaveNo,
      employeeId: input.employeeId,
      leaveType: input.leaveType,
      startDate: new Date(input.startDate),
      endDate: new Date(input.endDate || input.startDate),
      days,
      reason: input.reason.trim(),
      attachmentUrl: input.attachmentUrl || null,
      attachmentName: input.attachmentName || null,
      status: "PENDING",
    },
  });
}

export async function decideLeaveRequest(leaveId: string, decision: "APPROVED" | "REJECTED", actorName: string, reason?: string) {
  return prisma.$transaction(async (tx) => {
    const lv = await tx.hrLeaveRequest.findUnique({ where: { id: leaveId } });
    if (!lv) throw new WorkflowError("ไม่พบใบลา");
    if (lv.status !== "PENDING") throw new WorkflowError("ใบลานี้ถูกดำเนินการไปแล้ว");

    await tx.hrLeaveRequest.update({
      where: { id: lv.id },
      data: {
        status: decision,
        approvedBy: actorName,
        statusReason: reason?.trim() || null,
      },
    });

    if (decision === "APPROVED") {
      const field =
        lv.leaveType === "ANNUAL"
          ? "annualLeaveUsed"
          : lv.leaveType === "BUSINESS"
            ? "businessLeaveUsed"
            : lv.leaveType === "SICK"
              ? "sickLeaveUsed"
              : "unpaidLeaveUsed";
      await tx.hrEmployee.update({
        where: { id: lv.employeeId },
        data: { [field]: { increment: lv.days } },
      });
    }
  });
}

export async function createOtRequest(input: {
  employeeId: string;
  workDate: string;
  otType: string;
  hours: number;
  rateAmount?: number;
  project?: string;
  reason: string;
}) {
  if (!input.employeeId) throw new WorkflowError("กรุณาเลือกพนักงาน");
  if (!input.reason.trim()) throw new WorkflowError("กรุณาระบุรายละเอียดงาน/เหตุผล");

  const emp = await prisma.hrEmployee.findUnique({ where: { id: input.employeeId } });
  if (!emp) throw new WorkflowError("ไม่พบข้อมูลพนักงาน");

  const hours = Math.max(0, Number(input.hours) || 0);
  const hourlyBase = emp.baseSalary > 0 ? emp.baseSalary / 30 / 8 : 200;
  let computed = Number(input.rateAmount) || 0;
  if (computed <= 0) {
    if (input.otType === "OT_1_5X") computed = Math.round(hourlyBase * 1.5 * hours);
    else if (input.otType === "OT_2X") computed = Math.round(hourlyBase * 2 * hours);
    else if (input.otType === "OT_3X") computed = Math.round(hourlyBase * 3 * hours);
    else computed = 500;
  }

  const p = periodKey();
  const n = await nextSeq(`OT-${p}`);
  const otNo = `OT-${p}-${String(n).padStart(3, "0")}`;

  return prisma.hrOtAllowance.create({
    data: {
      otNo,
      employeeId: emp.id,
      workDate: input.workDate ? new Date(input.workDate) : new Date(),
      otType: input.otType,
      hours,
      rateAmount: computed,
      project: input.project?.trim() || null,
      reason: input.reason.trim(),
      status: "PENDING",
    },
  });
}

export async function decideOtRequest(otId: string, decision: "APPROVED" | "REJECTED", actorName: string) {
  const ot = await prisma.hrOtAllowance.findUnique({ where: { id: otId } });
  if (!ot) throw new WorkflowError("ไม่พบรายการ OT/เบี้ยเลี้ยง");
  if (ot.status !== "PENDING") throw new WorkflowError("รายการนี้ถูกดำเนินการไปแล้ว");

  return prisma.hrOtAllowance.update({
    where: { id: ot.id },
    data: { status: decision, approvedBy: actorName },
  });
}

export async function createHoliday(input: { date: string; nameTh: string; nameEn?: string; holidayType: string }) {
  if (!input.date || !input.nameTh.trim()) throw new WorkflowError("กรุณาระบุวันที่และชื่อวันหยุด");
  const d = new Date(input.date);
  return prisma.hrHoliday.create({
    data: {
      date: d,
      nameTh: input.nameTh.trim(),
      nameEn: input.nameEn?.trim() || null,
      holidayType: input.holidayType || "PUBLIC",
      yearBe: d.getFullYear() + 543,
    },
  });
}

export async function deleteHoliday(id: string) {
  return prisma.hrHoliday.deleteMany({ where: { id } });
}

export async function updateEmployeeEvaluationResult(input: {
  employeeId: string;
  kpiScore: number;
  kpiGrade: string;
  promoteToActive?: boolean;
}) {
  if (!input.employeeId) throw new WorkflowError("ไม่พบรหัสพนักงาน");
  const data: {
    kpiScore: number;
    kpiGrade: string;
    employmentStatus?: string;
  } = {
    kpiScore: input.kpiScore,
    kpiGrade: input.kpiGrade,
  };
  if (input.promoteToActive) {
    data.employmentStatus = "ACTIVE";
  }
  return prisma.hrEmployee.update({
    where: { id: input.employeeId },
    data,
  });
}
