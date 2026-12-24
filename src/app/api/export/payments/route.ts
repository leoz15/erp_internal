import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { thDate } from "@/lib/format";
import { PAYMENT_METHOD, PAYMENT_STATUS } from "@/lib/constants";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || undefined;
  const batchId = searchParams.get("batchId") || undefined;

  const rows = await prisma.payment.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(batchId ? { batchId } : {}),
    },
    include: {
      batch: true,
      request: { include: { sourceSystem: true } },
    },
    orderBy: { scheduledDate: "asc" },
  });

  const headers = [
    "เลขที่ Payment",
    "เลขที่ Request",
    "ระบบต้นทาง",
    "ชื่อบัญชีผู้รับโอน",
    "ธนาคารปลายทาง",
    "เลขที่บัญชี",
    "ยอดเงินโอน (บาท)",
    "วิธีการจ่าย",
    "ช่องทางที่จ่าย",
    "กำหนดจ่าย",
    "รอบจ่าย (Batch)",
    "สถานะ",
    "Bank Ref",
    "ผู้ดำเนินการ",
  ];

  const escapeCsv = (str: unknown) => {
    const s = String(str ?? "").replace(/"/g, '""');
    return `"${s}"`;
  };

  const csvRows = [
    headers.map(escapeCsv).join(","),
    ...rows.map((p) =>
      [
        p.paymentNo,
        p.request.requestNo,
        p.request.sourceSystem.name,
        p.request.beneficiaryName,
        p.request.bankName || "-",
        p.request.bankAccountNo || "-",
        p.amount.toFixed(2),
        PAYMENT_METHOD[p.method] || p.method,
        p.paymentChannel || "-",
        thDate(p.scheduledDate),
        p.batch?.batchNo || "-",
        PAYMENT_STATUS[p.status as keyof typeof PAYMENT_STATUS]?.label || p.status,
        p.bankRef || "-",
        p.processedBy || "-",
      ]
        .map(escapeCsv)
        .join(",")
    ),
  ];

  const csvContent = "\uFEFF" + csvRows.join("\r\n");

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="payments-${Date.now()}.csv"`,
    },
  });
}

