import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function csvCell(v: unknown): string {
  const s = v == null ? "" : String(v);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get("type") || "countpage";

  if (type === "jobs") {
    const tickets = await prisma.csTicket.findMany({
      include: { customer: true, machine: true, technician: true },
      orderBy: { openedAt: "desc" },
    });
    const header = [
      "Ticket No",
      "Channel",
      "Job Type",
      "Priority",
      "Status",
      "Customer",
      "Branch",
      "Serial No",
      "Technician",
      "Scheduled Date",
      "Issue Summary",
      "Signed By",
      "Opened At",
    ];
    const rows = tickets.map((t) => [
      t.ticketNo,
      t.channel,
      t.jobType,
      t.priority,
      t.status,
      t.customer.companyName,
      t.customer.branchName,
      t.serialNo || "-",
      t.technician?.name || "-",
      t.scheduledDate ? t.scheduledDate.toISOString().slice(0, 10) : "-",
      t.issueSummary,
      t.customerSignedBy || "-",
      t.openedAt.toISOString(),
    ]);
    const csv = "\uFEFF" + [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="cs-service-jobs.csv"`,
      },
    });
  }

  // Default: Countpage Billing Export สำหรับส่งบัญชีออกบิลรายเดือน
  const logs = await prisma.csCountpageLog.findMany({
    include: { machine: { include: { customer: true } } },
    orderBy: { recordedAt: "desc" },
  });

  const header = [
    "รอบบิล (Billing Month)",
    "เลขที่ใบงาน",
    "รหัสลูกค้า",
    "ชื่อบริษัทลูกค้า",
    "สาขา",
    "เลขสัญญา",
    "Serial Number",
    "รุ่นเครื่อง",
    "มิเตอร์ขาว-ดำก่อนหน้า",
    "มิเตอร์ขาว-ดำปัจจุบัน",
    "ยอดใช้ขาว-ดำ (แผ่น)",
    "อัตราขาว-ดำ (บาท)",
    "มิเตอร์สีก่อนหน้า",
    "มิเตอร์สีปัจจุบัน",
    "ยอดใช้สี (แผ่น)",
    "อัตราสี (บาท)",
    "ยอดเรียกเก็บประมาณการ (บาท)",
    "ผู้จดมิเตอร์",
    "วันที่บันทึก",
  ];

  const rows = logs.map((l) => [
    l.billingMonth,
    l.ticketNo || "-",
    l.machine.customer.code,
    l.machine.customer.companyName,
    l.machine.customer.branchName,
    l.machine.contractNo || "-",
    l.machine.serialNo,
    l.machine.modelName,
    l.prevBw,
    l.currBw,
    l.usedBw,
    l.machine.bwRate,
    l.prevColor,
    l.currColor,
    l.usedColor,
    l.machine.colorRate,
    l.estimatedAmount.toFixed(2),
    l.recordedBy,
    l.recordedAt.toISOString().slice(0, 10),
  ]);

  const csv = "\uFEFF" + [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="countpage-billing-export.csv"`,
    },
  });
}
