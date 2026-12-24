import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function csvCell(v: unknown): string {
  const s = String(v ?? "");
  return `"${s.replace(/"/g, '""')}"`;
}

function toCsv(headers: string[], rows: unknown[][]): string {
  return "\uFEFF" + [headers.map(csvCell).join(","), ...rows.map((r) => r.map(csvCell).join(","))].join("\r\n");
}

export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get("type") || "inventory";

  if (type === "assets") {
    const assets = await prisma.officeAsset.findMany({
      include: { item: true, currentHolder: true },
      orderBy: { assetCode: "asc" },
    });
    const csv = toCsv(
      ["รหัสทรัพย์สิน", "ชื่อครุภัณฑ์", "หมวดหมู่", "Serial Number", "QR Code", "สถานะ", "ผู้ถือครองปัจจุบัน", "แผนก", "วันหมดประกัน", "หมายเหตุสภาพ"],
      assets.map((a) => [
        a.assetCode,
        a.item.name,
        a.item.category,
        a.serialNumber,
        a.qrCode,
        a.status,
        a.currentHolder?.name ?? "-",
        a.currentHolder?.department ?? "-",
        a.warrantyEndDate ? a.warrantyEndDate.toISOString().slice(0, 10) : "-",
        a.conditionNote ?? "",
      ]),
    );
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="office-assets.csv"`,
      },
    });
  }

  if (type === "requisitions") {
    const reqs = await prisma.officeRequisition.findMany({
      include: { requester: true, items: { include: { item: true, asset: { include: { item: true } } } } },
      orderBy: { createdAt: "desc" },
    });
    const csv = toCsv(
      ["เลขที่ใบเบิก", "ประเภท", "ผู้ขอเบิก", "แผนก", "วัตถุประสงค์", "สถานที่ปลายทาง", "กำหนดวันคืน", "สถานะ", "รายการที่เบิก", "วันที่สร้าง"],
      reqs.map((r) => [
        r.reqNo,
        r.reqType,
        r.requester.name,
        r.departmentName,
        r.purpose,
        r.destination ?? "-",
        r.dueDate ? r.dueDate.toISOString().slice(0, 10) : "-",
        r.status,
        r.items
          .map((it) =>
            it.itemType === "CONSUMABLE"
              ? `${it.item?.name ?? ""} x${it.qtyRequested}`
              : `${it.asset?.assetCode ?? ""} (${it.asset?.item.name ?? ""})`,
          )
          .join(" | "),
        r.createdAt.toISOString().slice(0, 10),
      ]),
    );
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="office-requisitions.csv"`,
      },
    });
  }

  if (type === "repairs") {
    const tickets = await prisma.officeRepairTicket.findMany({
      include: { asset: { include: { item: true } }, reporter: true, technician: true },
      orderBy: { createdAt: "desc" },
    });
    const csv = toCsv(
      ["เลขที่ใบซ่อม", "รหัสทรัพย์สิน", "ชื่อครุภัณฑ์", "ผู้แจ้งซ่อม", "ช่างผู้รับผิดชอบ", "ความเร่งด่วน", "อาการเสีย", "อะไหล่ที่ใช้", "ค่าซ่อม", "ศูนย์ซ่อมภายนอก", "สถานะ", "วันที่แจ้ง"],
      tickets.map((t) => [
        t.ticketNo,
        t.asset.assetCode,
        t.asset.item.name,
        t.reporter.name,
        t.technician?.name ?? "-",
        t.priority,
        t.issueDesc,
        t.partsUsed ?? "",
        t.repairCost,
        t.vendorName ?? "",
        t.status,
        t.createdAt.toISOString().slice(0, 10),
      ]),
    );
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="office-repairs.csv"`,
      },
    });
  }

  // Default: inventory (consumables)
  const items = await prisma.officeItem.findMany({
    where: { itemType: "CONSUMABLE" },
    orderBy: { sku: "asc" },
  });
  const csv = toCsv(
    ["SKU", "ชื่อวัสดุ", "หมวดหมู่", "หน่วย", "คงเหลือ (On Hand)", "ติดจอง (Reserved)", "เบิกได้จริง (Available)", "จุดสั่งซื้อขั้นต่ำ (Min)", "ตำแหน่งจัดเก็บ"],
    items.map((i) => [
      i.sku,
      i.name,
      i.category,
      i.unit,
      i.qtyOnHand,
      i.qtyReserved,
      Math.max(0, i.qtyOnHand - i.qtyReserved),
      i.minStock,
      i.location ?? "-",
    ]),
  );
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="office-consumables.csv"`,
    },
  });
}
