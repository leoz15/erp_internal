"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import {
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  FileCheck2,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  Phone,
  Plus,
  Save,
  Trash2,
  Upload,
  User,
  Wallet,
} from "lucide-react";
import { createEmployeeAction } from "@/app/hr/actions";
import { money } from "@/lib/format";

const TABS = [
  { key: 0, label: "ข้อมูลการขึ้นทะเบียน" },
  { key: 1, label: "ข้อมูลการติดต่อ" },
  { key: 2, label: "ข้อมูลบัญชีธนาคาร" },
  { key: 3, label: "ข้อมูลการศึกษา" },
  { key: 4, label: "เอกสารสมัครงาน-สัญญาจ้าง" },
  { key: 5, label: "ข้อมูลเงินเดือนและตำแหน่ง" },
] as const;

type EduRow = { level: string; institution: string; major: string; gpa: string; gradYear: string; docStatus: string };
type CertRow = { name: string; issuer: string; year: string; fileName: string };
type DocRow = { key: string; label: string; desc: string; fileName: string; fileSize: string; status: "VERIFIED" | "PENDING" | "MISSING" };

export function HrRegisterClient({ nextSeqNo }: { nextSeqNo: number }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Tab 1: Basic & Personal & Health
  const [empCode, setEmpCode] = useState(`EMP-2026-${String(nextSeqNo).padStart(4, "0")}`);
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [employmentStatus, setEmploymentStatus] = useState("PROBATION");
  const [position, setPosition] = useState("Senior Software Engineer");
  const [department, setDepartment] = useState("SYSTEM");
  const [branch, setBranch] = useState("สำนักงานใหญ่ กรุงเทพมหานคร");
  const [vendorType, setVendorType] = useState("001 - พนักงานเงินเดือนปกติ");
  const [deptDocCode, setDeptDocCode] = useState(`DOC-DEPT-${String(nextSeqNo).padStart(3, "0")}`);

  const [titleTh, setTitleTh] = useState("นาย");
  const [firstNameTh, setFirstNameTh] = useState("");
  const [lastNameTh, setLastNameTh] = useState("");
  const [nicknameTh, setNicknameTh] = useState("");
  const [titleEn, setTitleEn] = useState("Mr.");
  const [firstNameEn, setFirstNameEn] = useState("");
  const [lastNameEn, setLastNameEn] = useState("");
  const [nicknameEn, setNicknameEn] = useState("");
  const [hrNote, setHrNote] = useState("");
  const [idCardNo, setIdCardNo] = useState("");
  const [passportNo, setPassportNo] = useState("");
  const [birthDate, setBirthDate] = useState("1996-08-15");
  const [nationality, setNationality] = useState("ไทย");
  const [religion, setReligion] = useState("พุทธ");
  const [birthCountry, setBirthCountry] = useState("ไทย (Thailand)");
  const [birthProvince, setBirthProvince] = useState("กรุงเทพมหานคร");
  const [birthDistrict, setBirthDistrict] = useState("เขตบางรัก");
  const [birthSubdistrict, setBirthSubdistrict] = useState("แขวงสีลม");
  const [birthPlace, setBirthPlace] = useState("รพ.จุฬาลงกรณ์");
  const [heightCm, setHeightCm] = useState("175");
  const [weightKg, setWeightKg] = useState("68");
  const [bloodGroup, setBloodGroup] = useState("O");
  const [medicalCondition, setMedicalCondition] = useState("ไม่มี");

  // Tab 2: Contact, Emergency & Addresses
  const [phonePrimary, setPhonePrimary] = useState("");
  const [phoneSecondary, setPhoneSecondary] = useState("");
  const [chatAppId, setChatAppId] = useState("");
  const [personalEmail, setPersonalEmail] = useState("");
  const [corporateEmail, setCorporateEmail] = useState("");
  const [emg1, setEmg1] = useState({ name: "", relation: "มารดา (Mother)", phone: "", address: "" });
  const [emg2, setEmg2] = useState({ name: "", relation: "บิดา (Father)", phone: "", address: "" });
  const [regAddr, setRegAddr] = useState({
    postalCode: "10210",
    houseNo: "",
    moo: "",
    building: "",
    soi: "",
    road: "",
    subdistrict: "",
    district: "",
    province: "กรุงเทพมหานคร (Bangkok)",
  });
  const [sameAsReg, setSameAsReg] = useState(false);
  const [curAddr, setCurAddr] = useState({
    housingStatus: "คอนโดมิเนียม / หอพัก",
    distanceKm: "14.8",
    commuteType: "รถไฟฟ้า (BTS / MRT / สายสีแดง)",
    postalCode: "10310",
    houseNo: "",
    moo: "",
    building: "",
    soi: "",
    road: "",
    subdistrict: "",
    district: "",
    province: "กรุงเทพมหานคร (Bangkok)",
  });

  // Tab 3: Bank Account
  const [bankProvider, setBankProvider] = useState("ธนาคารกสิกรไทย (KBANK)");
  const [bankAccountNo, setBankAccountNo] = useState("");
  const [bankAccountName, setBankAccountName] = useState("");
  const [bankBranch, setBankBranch] = useState("สาขาสยามพารากอน (รหัส 0451)");
  const [bankAccountType, setBankAccountType] = useState("SAVINGS");
  const [bankBookFile, setBankBookFile] = useState("");

  // Tab 4: Education & Certifications
  const [educations, setEducations] = useState<EduRow[]>([
    {
      level: "ปริญญาตรี (Bachelor's Degree)",
      institution: "จุฬาลงกรณ์มหาวิทยาลัย (Chulalongkorn University)",
      major: "วิศวกรรมศาสตร์ สาขาวิศวกรรมคอมพิวเตอร์",
      gpa: "3.68",
      gradYear: "2563 (2020)",
      docStatus: "VERIFIED",
    },
  ]);
  const [certs, setCerts] = useState<CertRow[]>([
    { name: "ใบรับรองมาตรฐานวิชาชีพ / อบรมความปลอดภัย", issuer: "สถาบันพัฒนาฝีมือแรงงาน", year: "2568", fileName: "certificate_01.pdf" },
  ]);

  // Tab 5: Documents & Contract
  const [documents, setDocuments] = useState<DocRow[]>([
    { key: "id_card", label: "สำเนาบัตรประจำตัวประชาชน (ID Card Copy) *", desc: "ลงลายมือชื่อรับรองสำเนาถูกต้องสำหรับใช้สมัครงานเท่านั้น", fileName: "", fileSize: "-", status: "MISSING" },
    { key: "house_reg", label: "สำเนาทะเบียนบ้าน (House Registration Copy) *", desc: "หน้าแรกที่มีรายการบ้านและหน้าที่มีชื่อของพนักงาน", fileName: "", fileSize: "-", status: "MISSING" },
    { key: "transcript", label: "สำเนาใบแสดงผลการศึกษา (Transcript) & ปริญญาบัตร *", desc: "เอกสารฉบับสมบูรณ์ระบุวันจบและสำเร็จการศึกษา", fileName: "", fileSize: "-", status: "MISSING" },
    { key: "bank_book", label: "สำเนาหน้าสมุดบัญชีธนาคาร (Bank Book Copy) *", desc: "สำหรับรับโอนเงินเดือนและภาษีหัก ณ ที่จ่าย", fileName: "", fileSize: "-", status: "MISSING" },
    { key: "medical", label: "ใบรับรองแพทย์ตรวจสุขภาพก่อนเข้าทำงาน (Pre-Employment Medical Checkup)", desc: "ออกให้ไม่เกิน 30 วัน ครอบคลุม 5 โรคต้องห้ามตามกฎกระทรวงแรงงาน", fileName: "", fileSize: "-", status: "MISSING" },
    { key: "nda", label: "หนังสือข้อตกลงรักษาความลับ (Non-Disclosure Agreement - NDA) *", desc: "ข้อตกลงคุ้มครองความลับทางการค้าและทรัพย์สินทางปัญญาองค์กร", fileName: "", fileSize: "-", status: "MISSING" },
  ]);
  const [contractSignedOrg] = useState(true);
  const [contractSignedEmp, setContractSignedEmp] = useState(false);

  // Tab 6: Contract & Salary
  const [contractStartDate, setContractStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [probationDays, setProbationDays] = useState(119);
  const [workSchedule, setWorkSchedule] = useState("ทำงานจันทร์ - ศุกร์ (09:00 - 18:00 น.) Flexible");
  const [otEligible, setOtEligible] = useState(true);
  const [noticePeriod, setNoticePeriod] = useState("30 วันตามกฎหมายแรงงาน");
  const [baseSalary, setBaseSalary] = useState(45000);
  const [positionAllowance, setPositionAllowance] = useState(5000);
  const [skillAllowance, setSkillAllowance] = useState(2000);
  const [transportAllowance, setTransportAllowance] = useState(2000);
  const [colaAllowance, setColaAllowance] = useState(1000);
  const [payrollCycle, setPayrollCycle] = useState("ตัดรอบวันที่ 25 จ่ายสิ้นเดือน");

  const fullNameThPreview = [titleTh, firstNameTh, lastNameTh].filter(Boolean).join(" ");
  const fullNameEnPreview = [titleEn, firstNameEn, lastNameEn].filter(Boolean).join(" ");
  const computedAge = (() => {
    if (!birthDate) return "-";
    const b = new Date(birthDate);
    if (Number.isNaN(b.getTime())) return "-";
    const diff = new Date().getFullYear() - b.getFullYear();
    return `${Math.max(0, diff)} ปี`;
  })();
  const idDigits = idCardNo.replace(/\D/g, "");
  const bankDigits = bankAccountNo.replace(/\D/g, "");
  const totalMonthly =
    (Number(baseSalary) || 0) +
    (Number(positionAllowance) || 0) +
    (Number(skillAllowance) || 0) +
    (Number(transportAllowance) || 0) +
    (Number(colaAllowance) || 0);
  const regAddrPreview = [
    regAddr.houseNo ? `เลขที่ ${regAddr.houseNo}` : "",
    regAddr.moo ? `หมู่ ${regAddr.moo}` : "",
    regAddr.building,
    regAddr.soi ? `ซ.${regAddr.soi}` : "",
    regAddr.road ? `ถ.${regAddr.road}` : "",
    regAddr.subdistrict ? `แขวง/ต.${regAddr.subdistrict}` : "",
    regAddr.district ? `เขต/อ.${regAddr.district}` : "",
    regAddr.province,
    regAddr.postalCode,
  ]
    .filter(Boolean)
    .join(" ");

  const handleUploadDoc = (idx: number, file?: File) => {
    if (!file) return;
    const next = [...documents];
    next[idx] = {
      ...next[idx],
      fileName: file.name,
      fileSize: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
      status: "VERIFIED",
    };
    setDocuments(next);
  };

  const handleSubmit = () => {
    setError(null);
    startTransition(async () => {
      const res = await createEmployeeAction({
        empCode,
        startDate,
        employmentStatus,
        position,
        department,
        branch,
        vendorType,
        deptDocCode,
        titleTh,
        firstNameTh,
        lastNameTh,
        nicknameTh,
        titleEn,
        firstNameEn,
        lastNameEn,
        nicknameEn,
        hrNote,
        idCardNo,
        passportNo,
        birthDate,
        nationality,
        religion,
        birthCountry,
        birthProvince,
        birthDistrict,
        birthSubdistrict,
        birthPlace,
        heightCm: Number(heightCm) || null,
        weightKg: Number(weightKg) || null,
        bloodGroup,
        medicalCondition,
        phonePrimary,
        phoneSecondary,
        chatAppId,
        personalEmail,
        corporateEmail,
        emergencyContactsJson: JSON.stringify([emg1, emg2].filter((e) => e.name.trim())),
        registeredAddressJson: JSON.stringify(regAddr),
        currentAddressJson: JSON.stringify(sameAsReg ? { ...regAddr, sameAsRegistered: true, housingStatus: curAddr.housingStatus, distanceKm: curAddr.distanceKm, commuteType: curAddr.commuteType } : { ...curAddr, sameAsRegistered: false }),
        bankProvider,
        bankAccountNo,
        bankAccountName: bankAccountName || fullNameThPreview,
        bankBranch,
        bankAccountType,
        bankBookFile,
        educationsJson: JSON.stringify(educations),
        certificationsJson: JSON.stringify(certs),
        documentsJson: JSON.stringify(documents),
        contractSignedOrg,
        contractSignedEmp,
        contractStartDate,
        probationDays,
        workSchedule,
        otEligible,
        noticePeriod,
        baseSalary,
        positionAllowance,
        skillAllowance,
        transportAllowance,
        colaAllowance,
        payrollCycle,
      });

      if (!res.ok) {
        setError(res.error);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      if (res.data?.id) {
        router.push(`/hr/employees/${res.data.id}`);
      } else {
        router.push("/hr/employees");
      }
    });
  };

  const inputCls =
    "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-navy-600 focus:outline-none";
  const labelCls = "mb-1 block text-[11px] font-semibold text-slate-600";

  return (
    <div className="space-y-5">
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
          {error}
        </div>
      )}

      {/* 6-Tab Bar matching Images 1-6 */}
      <div className="flex flex-wrap gap-1 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key)}
            className={clsx(
              "rounded-xl px-4 py-2 text-xs font-semibold transition",
              activeTab === t.key
                ? "bg-navy-800 text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ────────── TAB 1: ข้อมูลการขึ้นทะเบียน ────────── */}
      {activeTab === 0 && (
        <div className="space-y-5">
          {/* Card 1: ข้อมูลสังกัดและตำแหน่งงาน */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
              <Briefcase size={16} className="text-navy-700" /> ข้อมูลสังกัดและตำแหน่งงาน
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
              <div>
                <label className={labelCls}>ลำดับ</label>
                <input value={String(nextSeqNo).padStart(3, "0")} disabled className={`${inputCls} bg-slate-50 text-slate-500`} />
              </div>
              <div>
                <label className={labelCls}>รหัสพนักงาน *</label>
                <input value={empCode} onChange={(e) => setEmpCode(e.target.value)} className={`${inputCls} font-mono`} />
              </div>
              <div>
                <label className={labelCls}>วันที่เริ่มงาน *</label>
                <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>สถานะการทำงาน *</label>
                <select value={employmentStatus} onChange={(e) => setEmploymentStatus(e.target.value)} className={inputCls}>
                  <option value="PROBATION">ทดลองงาน (Probation)</option>
                  <option value="FULL_TIME">ประจำ (Full-Time)</option>
                  <option value="CONTRACT">สัญญาจ้าง (Contract)</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>ตำแหน่ง *</label>
                <input value={position} onChange={(e) => setPosition(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>แผนก *</label>
                <select value={department} onChange={(e) => setDepartment(e.target.value)} className={inputCls}>
                  <option value="SYSTEM">SYSTEM</option>
                  <option value="SALE">SALE</option>
                  <option value="ฝ่ายวิศวกรรม">ฝ่ายวิศวกรรม</option>
                  <option value="ฝ่ายบุคคล">ฝ่ายบุคคล</option>
                  <option value="ฝ่ายบัญชีและการเงิน">ฝ่ายบัญชีและการเงิน</option>
                  <option value="ฝ่ายปฏิบัติการ">ฝ่ายปฏิบัติการ</option>
                </select>
              </div>
              <div className="lg:col-span-2">
                <label className={labelCls}>สถานะบริษัท / สาขา</label>
                <input value={branch} onChange={(e) => setBranch(e.target.value)} className={inputCls} />
              </div>
              <div className="lg:col-span-2">
                <label className={labelCls}>ประเภทเจ้าหนี้ (Vendor Type)</label>
                <input value={vendorType} onChange={(e) => setVendorType(e.target.value)} className={inputCls} />
              </div>
              <div className="lg:col-span-2">
                <label className={labelCls}>รหัสเอกสารที่กำกับแผนก</label>
                <input value={deptDocCode} onChange={(e) => setDeptDocCode(e.target.value)} className={`${inputCls} font-mono`} />
              </div>
            </div>
          </div>

          {/* Card 2: ข้อมูลส่วนบุคคล */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <User size={16} className="text-navy-700" /> ข้อมูลส่วนบุคคล (Personal Information)
              </h2>
              <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[10px] font-medium text-slate-500">
                โปรดกรอกข้อมูลให้ตรงตามบัตรประชาชน
              </span>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label className={labelCls}>คำนำหน้า (TH)</label>
                <select value={titleTh} onChange={(e) => setTitleTh(e.target.value)} className={inputCls}>
                  <option value="นาย">นาย</option>
                  <option value="นาง">นาง</option>
                  <option value="นางสาว">นางสาว</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>ชื่อ (TH) *</label>
                <input value={firstNameTh} onChange={(e) => setFirstNameTh(e.target.value)} placeholder="สมศักดิ์" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>นามสกุล (TH) *</label>
                <input value={lastNameTh} onChange={(e) => setLastNameTh(e.target.value)} placeholder="เจริญสุข" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>ชื่อเล่น (TH)</label>
                <input value={nicknameTh} onChange={(e) => setNicknameTh(e.target.value)} placeholder="ศักดิ์" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>ชื่อเต็มผู้รับจ้าง (TH)</label>
                <input value={fullNameThPreview} disabled className={`${inputCls} bg-slate-50 text-slate-500`} />
              </div>

              <div>
                <label className={labelCls}>คำนำหน้า (EN)</label>
                <select value={titleEn} onChange={(e) => setTitleEn(e.target.value)} className={inputCls}>
                  <option value="Mr.">Mr.</option>
                  <option value="Mrs.">Mrs.</option>
                  <option value="Ms.">Ms.</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>ชื่อ (EN) *</label>
                <input value={firstNameEn} onChange={(e) => setFirstNameEn(e.target.value)} placeholder="SOMSAK" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>นามสกุล (EN) *</label>
                <input value={lastNameEn} onChange={(e) => setLastNameEn(e.target.value)} placeholder="CHAROENSUK" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>ชื่อเล่น (EN)</label>
                <input value={nicknameEn} onChange={(e) => setNicknameEn(e.target.value)} placeholder="Sak" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>ชื่อเต็มผู้รับจ้าง (EN)</label>
                <input value={fullNameEnPreview} disabled className={`${inputCls} bg-slate-50 text-slate-500`} />
              </div>

              <div className="lg:col-span-5">
                <label className={labelCls}>Note เพิ่มเติม (บันทึกเฉพาะฝ่ายบุคคล)</label>
                <textarea rows={2} value={hrNote} onChange={(e) => setHrNote(e.target.value)} placeholder="ระบุหมายเหตุหรือบันทึกเฉพาะสำหรับการจัดจ้างพนักงานท่านนี้..." className={inputCls} />
              </div>

              <div className="lg:col-span-2">
                <label className={labelCls}>เลขบัตรประชาชน (13 หลัก) *</label>
                <div className="relative">
                  <input value={idCardNo} onChange={(e) => setIdCardNo(e.target.value)} placeholder="1-1004-99382-12-4" className={`${inputCls} font-mono`} />
                  {idDigits.length === 13 && (
                    <CheckCircle2 size={15} className="absolute top-1/2 right-2.5 -translate-y-1/2 text-emerald-600" />
                  )}
                </div>
              </div>
              <div>
                <label className={labelCls}>Passport</label>
                <input value={passportNo} onChange={(e) => setPassportNo(e.target.value)} placeholder="AA1234567" className={`${inputCls} font-mono`} />
              </div>
              <div>
                <label className={labelCls}>วันเดือนปีเกิด *</label>
                <input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>อายุ (คำนวณ)</label>
                <input value={computedAge} disabled className={`${inputCls} bg-slate-50 text-slate-500`} />
              </div>

              <div>
                <label className={labelCls}>สัญชาติ</label>
                <input value={nationality} onChange={(e) => setNationality(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>ศาสนา</label>
                <input value={religion} onChange={(e) => setReligion(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>ประเทศที่เกิด</label>
                <input value={birthCountry} onChange={(e) => setBirthCountry(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>จังหวัดที่เกิด</label>
                <input value={birthProvince} onChange={(e) => setBirthProvince(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>อำเภอ/เขตที่เกิด</label>
                <input value={birthDistrict} onChange={(e) => setBirthDistrict(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>ตำบล/แขวงที่เกิด</label>
                <input value={birthSubdistrict} onChange={(e) => setBirthSubdistrict(e.target.value)} className={inputCls} />
              </div>
              <div className="lg:col-span-2">
                <label className={labelCls}>สถานที่เกิด (เช่น รพ.)</label>
                <input value={birthPlace} onChange={(e) => setBirthPlace(e.target.value)} className={inputCls} />
              </div>
            </div>
          </div>

          {/* Card 3: ข้อมูลร่างกายและสุขภาพ */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
              <HeartPulse size={16} className="text-navy-700" /> ข้อมูลร่างกายและสุขภาพ (Physical & Health Information)
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className={labelCls}>ส่วนสูง (Cm.)</label>
                <input type="number" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>น้ำหนัก (Kg.)</label>
                <input type="number" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>หมู่เลือด</label>
                <select value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)} className={inputCls}>
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="AB">AB</option>
                  <option value="O">O</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>โรคประจำตัว / ประวัติการแพ้ยา</label>
                <input value={medicalCondition} onChange={(e) => setMedicalCondition(e.target.value)} className={inputCls} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ────────── TAB 2: ข้อมูลการติดต่อ ────────── */}
      {activeTab === 1 && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-5">
            <div>
              <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
                <Phone size={16} className="text-navy-700" /> 1. ข้อมูลการติดต่อ (Contact Information)
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className={labelCls}>เบอร์โทรศัพท์มือถือหลัก *</label>
                  <input value={phonePrimary} onChange={(e) => setPhonePrimary(e.target.value)} placeholder="089-456-7898" className={`${inputCls} font-mono`} />
                </div>
                <div>
                  <label className={labelCls}>เบอร์โทรศัพท์สำรอง / โทรศัพท์บ้าน</label>
                  <input value={phoneSecondary} onChange={(e) => setPhoneSecondary(e.target.value)} placeholder="02-XXX-XXXX" className={`${inputCls} font-mono`} />
                </div>
                <div>
                  <label className={labelCls}>LINE ID / WhatsApp / Chat App</label>
                  <input value={chatAppId} onChange={(e) => setChatAppId(e.target.value)} placeholder="somchai.hr2026" className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>อีเมลส่วนบุคคล (Personal Email) *</label>
                  <input value={personalEmail} onChange={(e) => setPersonalEmail(e.target.value)} placeholder="name@gmail.com" className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>อีเมลบริษัท/องค์กร (Corporate Account) *</label>
                  <input value={corporateEmail} onChange={(e) => setCorporateEmail(e.target.value)} placeholder="name@company.com" className={inputCls} />
                </div>
              </div>
            </div>

            {/* Emergency Contacts */}
            <div className="border-t border-slate-100 pt-4">
              <h3 className="mb-3 text-xs font-bold text-slate-800">บุคคลและเบอร์ติดต่อกรณีฉุกเฉิน (Emergency Contacts)</h3>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                  <div className="text-xs font-bold text-navy-800">ผู้ติดต่อฉุกเฉิน ลำดับที่ 1 (หลัก) *</div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>ชื่อ-นามสกุล ผู้ติดต่อ *</label>
                      <input value={emg1.name} onChange={(e) => setEmg1({ ...emg1, name: e.target.value })} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>ความสัมพันธ์ *</label>
                      <input value={emg1.relation} onChange={(e) => setEmg1({ ...emg1, relation: e.target.value })} className={inputCls} />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>เบอร์โทรศัพท์ติดต่อฉุกเฉิน *</label>
                    <input value={emg1.phone} onChange={(e) => setEmg1({ ...emg1, phone: e.target.value })} className={`${inputCls} font-mono`} />
                  </div>
                  <div>
                    <label className={labelCls}>ที่อยู่ของผู้ติดต่อฉุกเฉิน</label>
                    <textarea rows={2} value={emg1.address} onChange={(e) => setEmg1({ ...emg1, address: e.target.value })} className={inputCls} />
                  </div>
                </div>

                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                  <div className="text-xs font-bold text-slate-700">ผู้ติดต่อฉุกเฉิน ลำดับที่ 2 (สำรอง)</div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>ชื่อ-นามสกุล ผู้ติดต่อ</label>
                      <input value={emg2.name} onChange={(e) => setEmg2({ ...emg2, name: e.target.value })} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>ความสัมพันธ์</label>
                      <input value={emg2.relation} onChange={(e) => setEmg2({ ...emg2, relation: e.target.value })} className={inputCls} />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>เบอร์โทรศัพท์ติดต่อฉุกเฉิน</label>
                    <input value={emg2.phone} onChange={(e) => setEmg2({ ...emg2, phone: e.target.value })} className={`${inputCls} font-mono`} />
                  </div>
                  <div>
                    <label className={labelCls}>ที่อยู่ของผู้ติดต่อฉุกเฉิน</label>
                    <textarea rows={2} value={emg2.address} onChange={(e) => setEmg2({ ...emg2, address: e.target.value })} className={inputCls} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Registered Address */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
              <Home size={16} className="text-navy-700" /> 2. ข้อมูลที่อยู่ตามทะเบียนบ้าน (Registered Address according to ID Card)
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div><label className={labelCls}>รหัสไปรษณีย์ *</label><input value={regAddr.postalCode} onChange={(e) => setRegAddr({ ...regAddr, postalCode: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>เลขที่ *</label><input value={regAddr.houseNo} onChange={(e) => setRegAddr({ ...regAddr, houseNo: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>หมู่ที่</label><input value={regAddr.moo} onChange={(e) => setRegAddr({ ...regAddr, moo: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>อาคาร / หมู่บ้าน</label><input value={regAddr.building} onChange={(e) => setRegAddr({ ...regAddr, building: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>ซอย</label><input value={regAddr.soi} onChange={(e) => setRegAddr({ ...regAddr, soi: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>ถนน</label><input value={regAddr.road} onChange={(e) => setRegAddr({ ...regAddr, road: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>ตำบล / แขวง *</label><input value={regAddr.subdistrict} onChange={(e) => setRegAddr({ ...regAddr, subdistrict: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>อำเภอ / เขต *</label><input value={regAddr.district} onChange={(e) => setRegAddr({ ...regAddr, district: e.target.value })} className={inputCls} /></div>
              <div className="sm:col-span-2"><label className={labelCls}>จังหวัด *</label><input value={regAddr.province} onChange={(e) => setRegAddr({ ...regAddr, province: e.target.value })} className={inputCls} /></div>
              <div className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600">
                <div className="font-semibold text-slate-500">การแสดงผลที่อยู่ตามทะเบียนราษฎร์</div>
                <div className="mt-0.5 text-slate-800">{regAddrPreview || "-"}</div>
              </div>
            </div>
          </div>

          {/* 3. Current Address */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Building2 size={16} className="text-navy-700" /> 3. ข้อมูลที่อยู่ปัจจุบันที่สามารถติดต่อได้ (Current Residential Address)
              </h2>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700">
                <input type="checkbox" checked={sameAsReg} onChange={(e) => setSameAsReg(e.target.checked)} />
                ใช้ที่อยู่เดียวกับที่อยู่ตามทะเบียนบ้าน
              </label>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className={labelCls}>สถานะที่พักอาศัย (Housing Status) *</label>
                <select value={curAddr.housingStatus} onChange={(e) => setCurAddr({ ...curAddr, housingStatus: e.target.value })} className={inputCls}>
                  <option value="คอนโดมิเนียม / หอพัก">คอนโดมิเนียม / หอพัก</option>
                  <option value="บ้านส่วนตัว / ครอบครัว">บ้านส่วนตัว / ครอบครัว</option>
                  <option value="บ้านเช่า">บ้านเช่า</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>ระยะทางถึงสำนักงาน/ที่ทำงาน (กม.)</label>
                <input value={curAddr.distanceKm} onChange={(e) => setCurAddr({ ...curAddr, distanceKm: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>รูปแบบการเดินทางหลัก</label>
                <select value={curAddr.commuteType} onChange={(e) => setCurAddr({ ...curAddr, commuteType: e.target.value })} className={inputCls}>
                  <option value="รถไฟฟ้า (BTS / MRT / สายสีแดง)">รถไฟฟ้า (BTS / MRT / สายสีแดง)</option>
                  <option value="รถยนต์ส่วนตัว">รถยนต์ส่วนตัว</option>
                  <option value="รถจักรยานยนต์">รถจักรยานยนต์</option>
                  <option value="รถประจำทาง">รถประจำทาง</option>
                </select>
              </div>
            </div>
            {!sameAsReg && (
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div><label className={labelCls}>รหัสไปรษณีย์ *</label><input value={curAddr.postalCode} onChange={(e) => setCurAddr({ ...curAddr, postalCode: e.target.value })} className={inputCls} /></div>
                <div><label className={labelCls}>เลขที่ / ห้อง / ชั้น *</label><input value={curAddr.houseNo} onChange={(e) => setCurAddr({ ...curAddr, houseNo: e.target.value })} className={inputCls} /></div>
                <div><label className={labelCls}>หมู่ที่</label><input value={curAddr.moo} onChange={(e) => setCurAddr({ ...curAddr, moo: e.target.value })} className={inputCls} /></div>
                <div><label className={labelCls}>อาคาร / โครงการคอนโด</label><input value={curAddr.building} onChange={(e) => setCurAddr({ ...curAddr, building: e.target.value })} className={inputCls} /></div>
                <div><label className={labelCls}>ซอย</label><input value={curAddr.soi} onChange={(e) => setCurAddr({ ...curAddr, soi: e.target.value })} className={inputCls} /></div>
                <div><label className={labelCls}>ถนน</label><input value={curAddr.road} onChange={(e) => setCurAddr({ ...curAddr, road: e.target.value })} className={inputCls} /></div>
                <div><label className={labelCls}>ตำบล / แขวง *</label><input value={curAddr.subdistrict} onChange={(e) => setCurAddr({ ...curAddr, subdistrict: e.target.value })} className={inputCls} /></div>
                <div><label className={labelCls}>อำเภอ / เขต *</label><input value={curAddr.district} onChange={(e) => setCurAddr({ ...curAddr, district: e.target.value })} className={inputCls} /></div>
                <div className="sm:col-span-2"><label className={labelCls}>จังหวัด *</label><input value={curAddr.province} onChange={(e) => setCurAddr({ ...curAddr, province: e.target.value })} className={inputCls} /></div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ────────── TAB 3: ข้อมูลบัญชีธนาคาร ────────── */}
      {activeTab === 2 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Landmark size={16} className="text-navy-700" /> 1. ข้อมูลบัญชีธนาคารสำหรับรับเงินเดือน
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">ระบุข้อมูลบัญชีธนาคารพาณิชย์ในประเทศไทยที่พนักงานเป็นเจ้าของบัญชีเพื่อใช้รับเงินเดือน</p>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className={labelCls}>ธนาคารผู้ให้บริการ (Bank Provider) *</label>
              <select value={bankProvider} onChange={(e) => setBankProvider(e.target.value)} className={inputCls}>
                <option value="ธนาคารกสิกรไทย (KBANK)">ธนาคารกสิกรไทย (KBANK)</option>
                <option value="ธนาคารไทยพาณิชย์ (SCB)">ธนาคารไทยพาณิชย์ (SCB)</option>
                <option value="ธนาคารกรุงเทพ (BBL)">ธนาคารกรุงเทพ (BBL)</option>
                <option value="ธนาคารกรุงไทย (KTB)">ธนาคารกรุงไทย (KTB)</option>
                <option value="ธนาคารกรุงศรีอยุธยา (BAY)">ธนาคารกรุงศรีอยุธยา (BAY)</option>
                <option value="ธนาคารทหารไทยธนชาต (TTB)">ธนาคารทหารไทยธนชาต (TTB)</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>เลขที่บัญชีเงินฝาก (Bank Account Number) *</label>
              <input value={bankAccountNo} onChange={(e) => setBankAccountNo(e.target.value)} placeholder="045-8-91234-7" className={`${inputCls} font-mono`} />
              {bankDigits.length === 10 && (
                <div className="mt-1 text-[11px] font-semibold text-emerald-700">✓ รูปแบบ 10 หลักถูกต้อง (Valid Checksum)</div>
              )}
            </div>
            <div>
              <label className={labelCls}>ชื่อบัญชีธนาคาร (Account Holder Name) *</label>
              <input value={bankAccountName || fullNameThPreview} onChange={(e) => setBankAccountName(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>สาขาธนาคาร (Branch Name / Code)</label>
              <input value={bankBranch} onChange={(e) => setBankBranch(e.target.value)} className={inputCls} />
            </div>
            <div className="md:col-span-2">
              <label className={labelCls}>ประเภทบัญชีเงินฝาก (Account Type) *</label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: "SAVINGS", label: "ออมทรัพย์ (Savings)" },
                  { key: "CURRENT", label: "กระแสรายวัน (Current)" },
                ].map((bt) => (
                  <label
                    key={bt.key}
                    className={clsx(
                      "flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold",
                      bankAccountType === bt.key ? "border-navy-700 bg-sky-50/50 text-navy-800" : "border-slate-200 text-slate-600",
                    )}
                  >
                    <input type="radio" checked={bankAccountType === bt.key} onChange={() => setBankAccountType(bt.key)} />
                    {bt.label}
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className={labelCls}>แนบสำเนาสมุดบัญชีเงินฝาก (Bank Book Copy) *</label>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-4">
              <div className="text-xs">
                <div className="font-semibold text-slate-800">{bankBookFile || "ยังไม่ได้แนบไฟล์สำเนาสมุดบัญชี"}</div>
                <div className="text-[11px] text-slate-500">รองรับไฟล์ JPG, PNG หรือ PDF (สูงสุด 10MB)</div>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                <Upload size={14} /> อัปโหลดไฟล์
                <input type="file" className="hidden" onChange={(e) => setBankBookFile(e.target.files?.[0]?.name ?? "")} />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* ────────── TAB 4: ข้อมูลการศึกษา ────────── */}
      {activeTab === 3 && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <GraduationCap size={16} className="text-navy-700" /> ประวัติการศึกษาและการฝึกอบรม
                </h2>
                <p className="text-xs text-slate-500">ระบุระดับการศึกษา วุฒิบัตรวิชาชีพ และผลการเรียน</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setEducations([...educations, { level: "ปริญญาตรี", institution: "", major: "", gpa: "", gradYear: "", docStatus: "PENDING" }])
                }
                className="inline-flex items-center gap-1 rounded-lg border border-navy-700 px-3 py-1.5 text-xs font-semibold text-navy-800 hover:bg-sky-50"
              >
                <Plus size={14} /> เพิ่มประวัติการศึกษา
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5">ระดับการศึกษา</th>
                    <th className="px-3 py-2.5">สถาบันการศึกษา</th>
                    <th className="px-3 py-2.5">คณะ / สาขาวิชา</th>
                    <th className="px-3 py-2.5 w-24">GPA</th>
                    <th className="px-3 py-2.5 w-28">ปีที่สำเร็จ</th>
                    <th className="px-3 py-2.5 w-16 text-center">ลบ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {educations.map((ed, idx) => (
                    <tr key={idx}>
                      <td className="p-2"><input value={ed.level} onChange={(e) => { const n = [...educations]; n[idx].level = e.target.value; setEducations(n); }} className={inputCls} /></td>
                      <td className="p-2"><input value={ed.institution} onChange={(e) => { const n = [...educations]; n[idx].institution = e.target.value; setEducations(n); }} className={inputCls} /></td>
                      <td className="p-2"><input value={ed.major} onChange={(e) => { const n = [...educations]; n[idx].major = e.target.value; setEducations(n); }} className={inputCls} /></td>
                      <td className="p-2"><input value={ed.gpa} onChange={(e) => { const n = [...educations]; n[idx].gpa = e.target.value; setEducations(n); }} className={inputCls} /></td>
                      <td className="p-2"><input value={ed.gradYear} onChange={(e) => { const n = [...educations]; n[idx].gradYear = e.target.value; setEducations(n); }} className={inputCls} /></td>
                      <td className="p-2 text-center">
                        <button type="button" onClick={() => setEducations(educations.filter((_, i) => i !== idx))} className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Award size={16} className="text-navy-700" /> ใบประกอบวิชาชีพและใบรับรอง (Certifications & Licenses)
              </h2>
              <button
                type="button"
                onClick={() => setCerts([...certs, { name: "", issuer: "", year: "2569", fileName: "" }])}
                className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:underline"
              >
                + เพิ่มใบรับรอง Certificate
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {certs.map((c, idx) => (
                <div key={idx} className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 text-xs">
                  <input value={c.name} onChange={(e) => { const n = [...certs]; n[idx].name = e.target.value; setCerts(n); }} placeholder="ชื่อใบรับรอง / ใบอนุญาต" className={inputCls} />
                  <div className="grid grid-cols-2 gap-2">
                    <input value={c.issuer} onChange={(e) => { const n = [...certs]; n[idx].issuer = e.target.value; setCerts(n); }} placeholder="หน่วยงานที่ออก" className={inputCls} />
                    <input value={c.year} onChange={(e) => { const n = [...certs]; n[idx].year = e.target.value; setCerts(n); }} placeholder="ปี พ.ศ." className={inputCls} />
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="truncate text-[11px] text-slate-500">{c.fileName || "ยังไม่แนบไฟล์"}</span>
                    <button type="button" onClick={() => setCerts(certs.filter((_, i) => i !== idx))} className="text-rose-500 hover:text-rose-700">
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ────────── TAB 5: เอกสารสมัครงาน-สัญญาจ้าง ────────── */}
      {activeTab === 4 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <FileCheck2 size={16} className="text-navy-700" /> เอกสารหลักฐานประกอบการสมัครงานและสัญญาจ้าง
            </h2>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              อัปโหลดแล้ว {documents.filter((d) => d.status !== "MISSING").length}/{documents.length} รายการ
            </span>
          </div>

          <div className="space-y-2.5">
            {documents.map((doc, idx) => (
              <div key={doc.key} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5 text-xs">
                <div>
                  <div className="font-bold text-slate-900">{doc.label}</div>
                  <div className="text-[11px] text-slate-500">{doc.desc}</div>
                  {doc.fileName && <div className="mt-0.5 font-mono text-[11px] text-sky-700">{doc.fileName} ({doc.fileSize})</div>}
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={clsx(
                      "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                      doc.status === "VERIFIED"
                        ? "bg-emerald-50 text-emerald-700"
                        : doc.status === "PENDING"
                          ? "bg-amber-50 text-amber-800"
                          : "bg-slate-100 text-slate-500",
                    )}
                  >
                    {doc.status === "VERIFIED" ? "● ตรวจสอบผ่านแล้ว (Verified)" : doc.status === "PENDING" ? "รอตรวจสอบ" : "ยังไม่อัปโหลด"}
                  </span>
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">
                    <Upload size={12} /> แนบไฟล์
                    <input type="file" className="hidden" onChange={(e) => handleUploadDoc(idx, e.target.files?.[0])} />
                  </label>
                </div>
              </div>
            ))}
          </div>

          {/* E-Signature Contract Box */}
          <div className="rounded-xl border border-sky-200 bg-sky-50/40 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-navy-800">สัญญาจ้างแรงงาน (Employment Contract — E-Signature)</div>
              <button
                type="button"
                onClick={() => setContractSignedEmp(!contractSignedEmp)}
                className="rounded-lg bg-navy-800 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-navy-900"
              >
                {contractSignedEmp ? "✓ ลูกจ้างลงนาม E-Signature แล้ว" : "ส่งคำขอลงนาม E-Signature"}
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-3">
                <div>
                  <div className="text-[11px] text-slate-500">ผู้มีอำนาจลงนามแทนนายจ้าง</div>
                  <div className="font-semibold text-slate-800">นายกิตติศักดิ์ พัฒนากูล (กรรมการผู้จัดการ)</div>
                </div>
                <span className="font-semibold text-emerald-600">✓ ลงนามแล้ว</span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-3">
                <div>
                  <div className="text-[11px] text-slate-500">ลูกจ้าง (พนักงานใหม่)</div>
                  <div className="font-semibold text-slate-800">{fullNameThPreview || "รอระบุชื่อพนักงาน"}</div>
                </div>
                <span className={contractSignedEmp ? "font-semibold text-emerald-600" : "font-semibold text-amber-600"}>
                  {contractSignedEmp ? "✓ ลงนามแล้ว" : "รอยืนยันลายมือชื่อ"}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ────────── TAB 6: ข้อมูลเงินเดือนและตำแหน่ง ────────── */}
      {activeTab === 5 && (
        <div className="space-y-5">
          {/* Read-only summary */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="mb-3 text-sm font-bold text-slate-900">ข้อมูลสังกัดและตำแหน่งงาน (สรุป)</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 text-xs">
              <div><label className={labelCls}>ชื่อ</label><input value={firstNameTh || "-"} disabled className={`${inputCls} bg-slate-50`} /></div>
              <div><label className={labelCls}>นามสกุล</label><input value={lastNameTh || "-"} disabled className={`${inputCls} bg-slate-50`} /></div>
              <div><label className={labelCls}>รหัสพนักงาน</label><input value={empCode} disabled className={`${inputCls} bg-slate-50 font-mono`} /></div>
              <div><label className={labelCls}>ตำแหน่ง</label><input value={position} disabled className={`${inputCls} bg-slate-50`} /></div>
              <div><label className={labelCls}>แผนก</label><input value={department} disabled className={`${inputCls} bg-slate-50`} /></div>
              <div><label className={labelCls}>สถานะการทำงาน</label><input value={employmentStatus} disabled className={`${inputCls} bg-slate-50`} /></div>
            </div>
          </div>

          {/* Contract Terms */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="mb-4 text-sm font-bold text-slate-900">ข้อมูลสัญญาจ้างและเงื่อนไขการทำงาน</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-xs">
              <div>
                <label className={labelCls}>วันที่เริ่มต้นสัญญาจ้าง *</label>
                <input type="date" value={contractStartDate} onChange={(e) => setContractStartDate(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>ระยะเวลาทดลองงาน (วัน) *</label>
                <input type="number" value={probationDays} onChange={(e) => setProbationDays(Number(e.target.value))} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>ตารางการทำงาน *</label>
                <select value={workSchedule} onChange={(e) => setWorkSchedule(e.target.value)} className={inputCls}>
                  <option value="ทำงานจันทร์ - ศุกร์ (09:00 - 18:00 น.) Flexible">ทำงานจันทร์ - ศุกร์ (09:00 - 18:00 น.) Flexible</option>
                  <option value="ทำงานจันทร์ - ศุกร์ (08:30 - 17:30 น.)">ทำงานจันทร์ - ศุกร์ (08:30 - 17:30 น.)</option>
                  <option value="ทำงานกะหมุนเวียน (Shift Work)">ทำงานกะหมุนเวียน (Shift Work)</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>สถานะสิทธิเบิกค่าล่วงเวลา (OT) *</label>
                <div className="flex items-center gap-4 pt-1.5">
                  <label className="inline-flex cursor-pointer items-center gap-1.5">
                    <input type="radio" checked={otEligible} onChange={() => setOtEligible(true)} /> ได้รับสิทธิ (ม.61)
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5">
                    <input type="radio" checked={!otEligible} onChange={() => setOtEligible(false)} /> ไม่ได้รับสิทธิ (บริหาร)
                  </label>
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>คำขอบอกกล่าวล่วงหน้า *</label>
                <input value={noticePeriod} onChange={(e) => setNoticePeriod(e.target.value)} className={inputCls} />
              </div>
            </div>
          </div>

          {/* Salary & Fixed Compensation Structure */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Wallet size={16} className="text-navy-700" /> โครงสร้างเงินเดือนและค่าตอบแทนประจำ (Salary & Fixed Compensation Structure)
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-xs">
              <div>
                <label className={labelCls}>ฐานเงินเดือนประจำ (Base Salary) * (THB)</label>
                <input type="number" value={baseSalary} onChange={(e) => setBaseSalary(Number(e.target.value))} className={`${inputCls} text-right font-mono font-bold`} />
              </div>
              <div>
                <label className={labelCls}>ค่าตอบแทนประจำตำแหน่ง (Position Allowance) * (THB)</label>
                <input type="number" value={positionAllowance} onChange={(e) => setPositionAllowance(Number(e.target.value))} className={`${inputCls} text-right font-mono font-bold`} />
              </div>
              <div>
                <label className={labelCls}>ค่าวิชาชีพและความสามารถพิเศษ (Skill Allowance) (THB)</label>
                <input type="number" value={skillAllowance} onChange={(e) => setSkillAllowance(Number(e.target.value))} className={`${inputCls} text-right font-mono font-bold`} />
              </div>
              <div>
                <label className={labelCls}>ค่าพาหนะและเดินทางเหมาจ่าย (Transport Allowance) (THB)</label>
                <input type="number" value={transportAllowance} onChange={(e) => setTransportAllowance(Number(e.target.value))} className={`${inputCls} text-right font-mono font-bold`} />
              </div>
              <div>
                <label className={labelCls}>ค่าครองชีพประจำ (Cost of Living - COLA) (THB)</label>
                <input type="number" value={colaAllowance} onChange={(e) => setColaAllowance(Number(e.target.value))} className={`${inputCls} text-right font-mono font-bold`} />
              </div>
              <div>
                <label className={labelCls}>รอบการจ่ายเงินเดือน (Payroll Cycle) *</label>
                <select value={payrollCycle} onChange={(e) => setPayrollCycle(e.target.value)} className={inputCls}>
                  <option value="ตัดรอบวันที่ 25 จ่ายสิ้นเดือน">ตัดรอบวันที่ 25 จ่ายสิ้นเดือน</option>
                  <option value="ตัดรอบสิ้นเดือน จ่ายวันที่ 5">ตัดรอบสิ้นเดือน จ่ายวันที่ 5</option>
                </select>
              </div>
            </div>

            {/* Total Guaranteed Monthly Banner (matching Image 6) */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-sky-200 bg-sky-50/70 p-4">
              <div>
                <div className="text-[11px] font-bold tracking-wide text-sky-700 uppercase">TOTAL GUARANTEED MONTHLY</div>
                <div className="text-sm font-bold text-slate-900">รวมเงินได้ประจำต่อเดือน</div>
                <div className="text-[11px] text-slate-500">ไม่รวมค่าล่วงเวลาและเบี้ยเลี้ยงตามผลงาน</div>
              </div>
              <div className="text-right">
                <div className="font-mono text-2xl font-extrabold text-navy-800">
                  {money(totalMonthly)} <span className="text-xs font-semibold text-slate-600">บาท/เดือน</span>
                </div>
                <div className="text-[11px] text-slate-500">ฐานรวมต่อปี (ภ.ง.ด.1): {money(totalMonthly * 12, 0)} THB/ปี</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer Navigation */}
      <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-xs">
        <button
          type="button"
          disabled={activeTab === 0}
          onClick={() => setActiveTab((p) => Math.max(0, p - 1))}
          className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40"
        >
          ← ย้อนกลับ
        </button>

        {activeTab < TABS.length - 1 ? (
          <button
            type="button"
            onClick={() => {
              setActiveTab((p) => Math.min(TABS.length - 1, p + 1));
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy-800 px-5 py-2 text-xs font-semibold text-white hover:bg-navy-900"
          >
            ถัดไป →
          </button>
        ) : (
          <button
            type="button"
            disabled={isPending}
            onClick={handleSubmit}
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy-800 px-5 py-2 text-xs font-semibold text-white hover:bg-navy-900 disabled:opacity-50"
          >
            <Save size={14} /> {isPending ? "กำลังบันทึก..." : "บันทึกขึ้นทะเบียนพนักงาน"}
          </button>
        )}
      </div>
    </div>
  );
}
