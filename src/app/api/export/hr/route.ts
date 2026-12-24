import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function csvCell(v: unknown): string {
  return `"${String(v ?? "").replace(/"/g, '""')}"`;
}

function toCsv(headers: string[], rows: unknown[][]): string {
  return "\uFEFF" + [headers.map(csvCell).join(","), ...rows.map((r) => r.map(csvCell).join(","))].join("\r\n");
}

export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get("type") || "employees";

  if (type === "ot") {
    const rows = await prisma.hrOtAllowance.findMany({
      include: { employee: true },
      orderBy: { workDate: "desc" },
    });
    const csv = toCsv(
      ["เลขที่คำขอ", "รหัสพนักงาน", "ชื่อ-สกุล", "แผนก", "วันที่", "ประเภท", "ชั่วโมง", "ยอดเงิน (บาท)", "โครงการ", "เหตุผล", "สถานะ"],
      rows.map((r) => [
        r.otNo,
        r.employee.empCode,
        `${r.employee.titleTh}${r.employee.firstNameTh} ${r.employee.lastNameTh}`,
        r.employee.department,
        r.workDate.toISOString().slice(0, 10),
        r.otType,
        r.hours,
        r.rateAmount,
        r.project ?? "-",
        r.reason,
        r.status,
      ]),
    );
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="hr-ot-allowance.csv"`,
      },
    });
  }

  const emps = await prisma.hrEmployee.findMany({ orderBy: { seqNo: "asc" } });
  const csv = toCsv(
    ["รหัสพนักงาน", "คำนำหน้า", "ชื่อ", "นามสกุล", "ชื่อเล่น", "ตำแหน่ง", "แผนก", "สถานะการทำงาน", "วันที่เริ่มงาน", "เบอร์โทร", "อีเมลองค์กร", "ธนาคาร", "เลขบัญชี", "เงินเดือนรวมประจำ (บาท)"],
    emps.map((e) => [
      e.empCode,
      e.titleTh,
      e.firstNameTh,
      e.lastNameTh,
      e.nicknameTh ?? "",
      e.position,
      e.department,
      e.employmentStatus,
      e.startDate.toISOString().slice(0, 10),
      e.phonePrimary,
      e.corporateEmail ?? "",
      e.bankProvider,
      e.bankAccountNo ?? "",
      e.baseSalary + e.positionAllowance + e.skillAllowance + e.transportAllowance + e.colaAllowance,
    ]),
  );
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="hr-employees.csv"`,
    },
  });
}
