import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { thDate } from "@/lib/format";
import { REQUEST_STATUS } from "@/lib/constants";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const source = searchParams.get("source") || undefined;
  const status = searchParams.get("status") || undefined;
  const q = searchParams.get("q") || undefined;

  const rows = await prisma.request.findMany({
    where: {
      ...(source ? { sourceSystem: { code: source } } : {}),
      ...(status ? { status } : {}),
      ...(q
        ? {
            OR: [
              { requestNo: { contains: q } },
              { sourceDocNo: { contains: q } },
              { requesterName: { contains: q } },
              { beneficiaryName: { contains: q } },
            ],
          }
        : {}),
    },
    include: { sourceSystem: true },
    orderBy: { createdAt: "desc" },
  });

  const headers = [
    "เลขที่อ้างอิง",
    "เลขที่เอกสารต้นทาง",
    "ระบบต้นทาง",
    "ประเภทการเบิก",
    "ผู้ขอเบิก",
    "แผนก",
    "ผู้รับเงิน",
    "ธนาคาร",
    "เลขบัญชี",
    "วันที่จัดทำ",
    "กำหนดจ่าย",
    "ยอดรวม (บาท)",
    "ภาษีหัก ณ ที่จ่าย",
    "ยอดสุทธิ",
    "สถานะ",
  ];

  const escapeCsv = (str: unknown) => {
    const s = String(str ?? "").replace(/"/g, '""');
    return `"${s}"`;
  };

  const csvRows = [
    headers.map(escapeCsv).join(","),
    ...rows.map((r) =>
      [
        r.requestNo,
        r.sourceDocNo || r.sourceRequestId,
        r.sourceSystem.name,
        r.expenseType,
        r.requesterName,
        r.departmentName,
        r.beneficiaryName,
        r.bankName || "-",
        r.bankAccountNo || "-",
        thDate(r.docDate),
        thDate(r.dueDate),
        r.totalAmount.toFixed(2),
        r.whtAmount.toFixed(2),
        (r.totalAmount - r.whtAmount).toFixed(2),
        REQUEST_STATUS[r.status as keyof typeof REQUEST_STATUS]?.label || r.status,
      ]
        .map(escapeCsv)
        .join(",")
    ),
  ];

  // UTF-8 BOM (\uFEFF) for Microsoft Excel compatibility
  const csvContent = "\uFEFF" + csvRows.join("\r\n");

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="requests-${Date.now()}.csv"`,
    },
  });
}

