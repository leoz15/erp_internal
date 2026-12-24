export type EvaluationType = "PROBATION" | "ANNUAL";

export type ProbationOutcome = "PASS" | "EXTEND" | "FAIL";

export type EvaluationCriterion = {
  key: string;
  label: string;
  description: string;
  weight: number; // percentage, sums to 100
};

export const PROBATION_CRITERIA: EvaluationCriterion[] = [
  {
    key: "learning",
    label: "การเรียนรู้และเข้าใจงานในหน้าที่",
    description: "สามารถเรียนรู้งานตาม Job Description และปฏิบัติงานได้ด้วยตนเอง",
    weight: 30,
  },
  {
    key: "quality",
    label: "คุณภาพและความถูกต้องของผลงาน",
    description: "งานเสร็จตามกำหนด มีความละเอียดรอบคอบ และข้อผิดพลาดน้อย",
    weight: 30,
  },
  {
    key: "discipline",
    label: "วินัย การมาทำงาน และความตรงต่อเวลา",
    description: "ปฏิบัติตามกฎระเบียบ เข้างานตรงเวลา และไม่ขาดลามาแบบไม่แจ้งล่วงหน้า",
    weight: 20,
  },
  {
    key: "teamwork",
    label: "การทำงานร่วมกับทีมและการสื่อสาร",
    description: "เปิดรับคำแนะนำ ประสานงานกับเพื่อนร่วมทีมและหัวหน้าได้ดี",
    weight: 20,
  },
];

export const ANNUAL_CRITERIA: EvaluationCriterion[] = [
  {
    key: "kpi",
    label: "ความสำเร็จตามเป้าหมาย KPI หลัก",
    description: "บรรลุเป้าหมายที่กำหนดไว้ในรอบการประเมินตามตำแหน่งงาน",
    weight: 35,
  },
  {
    key: "quality",
    label: "คุณภาพงานและความรับผิดชอบ",
    description: "ผลงานได้มาตรฐาน มีความรับผิดชอบต่อผลลัพธ์จนจบงาน",
    weight: 20,
  },
  {
    key: "discipline",
    label: "ความตรงต่อเวลาและวินัยการทำงาน",
    description: "พิจารณาจากสถิติการมาทำงาน การมาสาย และการใช้สิทธิวันลา",
    weight: 15,
  },
  {
    key: "teamwork",
    label: "การทำงานเป็นทีมและการแก้ปัญหา",
    description: "ช่วยเหลือทีม รับมือปัญหาเฉพาะหน้า และสื่อสารอย่างสร้างสรรค์",
    weight: 15,
  },
  {
    key: "growth",
    label: "การพัฒนาตนเองและความคิดสร้างสรรค์",
    description: "เรียนรู้ทักษะใหม่ เสนอแนวทางปรับปรุงกระบวนการทำงาน",
    weight: 15,
  },
];

export function getCriteriaByType(type: EvaluationType): EvaluationCriterion[] {
  return type === "PROBATION" ? PROBATION_CRITERIA : ANNUAL_CRITERIA;
}

export function calcWeightedScore(
  type: EvaluationType,
  scores: Record<string, number>,
): number {
  const criteria = getCriteriaByType(type);
  const total = criteria.reduce((sum, c) => {
    const val = Number(scores[c.key] ?? 0);
    return sum + val * (c.weight / 100);
  }, 0);
  return Math.round(total * 100) / 100;
}

export function calcGradeFromScore(score: number): { grade: string; label: string; cls: string } {
  if (score >= 4.5) return { grade: "A", label: "ดีเยี่ยม", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" };
  if (score >= 4.0) return { grade: "B+", label: "ดีมาก", cls: "border-sky-200 bg-sky-50 text-sky-700" };
  if (score >= 3.5) return { grade: "B", label: "ดี", cls: "border-blue-200 bg-blue-50 text-blue-700" };
  if (score >= 3.0) return { grade: "C+", label: "ปานกลางค่อนข้างดี", cls: "border-amber-200 bg-amber-50 text-amber-800" };
  if (score >= 2.5) return { grade: "C", label: "พอใช้", cls: "border-orange-200 bg-orange-50 text-orange-700" };
  return { grade: "D", label: "ต้องปรับปรุง", cls: "border-rose-200 bg-rose-50 text-rose-700" };
}

export const PROBATION_OUTCOME_META: Record<
  ProbationOutcome,
  { label: string; short: string; cls: string }
> = {
  PASS: {
    label: "ผ่านทดลองงาน → บรรจุเป็นพนักงานประจำ",
    short: "ผ่าน (บรรจุประจำ)",
    cls: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  EXTEND: {
    label: "ขยายเวลาทดลองงาน",
    short: "ขยายทดลองงาน",
    cls: "border-amber-200 bg-amber-50 text-amber-800",
  },
  FAIL: {
    label: "ไม่ผ่านทดลองงาน",
    short: "ไม่ผ่าน",
    cls: "border-rose-200 bg-rose-50 text-rose-700",
  },
};

export type HrEvaluationRecord = {
  id: string;
  employeeId: string;
  empCode: string;
  empName: string;
  department: string;
  position: string;
  type: EvaluationType;
  roundLabel: string; // e.g. "ประเมินประจำปี 2569" or "ทดลองงาน 119 วัน"
  evaluatedAt: string; // ISO date YYYY-MM-DD
  evaluatorName: string;
  scores: Record<string, number>;
  totalScore: number;
  grade: string;
  probationOutcome?: ProbationOutcome;
  comment: string;
  attendanceSnapshot?: number;
};

export const EVALUATIONS_STORAGE_KEY = "erp_hr_evaluations_v1";

export function loadEvaluations(): HrEvaluationRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(EVALUATIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HrEvaluationRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveEvaluations(list: HrEvaluationRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(EVALUATIONS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore quota errors
  }
}
