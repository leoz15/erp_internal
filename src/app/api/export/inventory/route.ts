import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function csvCell(v: unknown): string {
  return `"${String(v ?? "").replace(/"/g, '""')}"`;
}

function toCsv(headers: string[], rows: unknown[][]): string {
  return "\uFEFF" + [headers.map(csvCell).join(","), ...rows.map((r) => r.map(csvCell).join(","))].join("\r\n");
}

export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get("type") || "valuation";

  if (type === "sn") {
    const units = await prisma.invSerialUnit.findMany({
      include: { product: true },
      orderBy: { updatedAt: "desc" },
    });
    const csv = toCsv(
      ["S/N", "SKU", "ชื่อสินค้า", "สถานะเครื่อง", "คลัง/ตำแหน่ง", "ลูกค้า", "สัญญา/เอกสาร", "Fixed Asset", "รหัสทรัพย์สิน", "สถานะประกัน", "วันเริ่มประกัน", "วันหมดประกัน"],
      units.map((u) => [
        u.serialNo,
        u.product.sku,
        u.product.name,
        u.unitStatus,
        `${u.warehouse} (${u.locationBin ?? "-"})`,
        u.customerName ?? "-",
        u.contractNo ?? u.outboundDocNo ?? "-",
        u.isAsset ? "ใช่" : "ไม่",
        u.assetCode ?? "-",
        u.warrantyStatus,
        u.warrantyStartDate ? u.warrantyStartDate.toISOString().slice(0, 10) : "-",
        u.warrantyEndDate ? u.warrantyEndDate.toISOString().slice(0, 10) : "-",
      ]),
    );
    return new NextResponse(csv, {
      headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="inventory-sn-inquiry.csv"` },
    });
  }

  if (type === "stockcard") {
    const cards = await prisma.invStockCard.findMany({
      include: { product: true },
      orderBy: { createdAt: "desc" },
      take: 300,
    });
    const csv = toCsv(
      ["เลขที่ใบฟ้า", "วันที่", "คลัง", "SKU", "ชื่อสินค้า", "ประเภท", "รับเข้า", "จ่ายออก", "คงเหลือ", "Lot", "S/N", "เอกสารอ้างอิง", "หมายเหตุ"],
      cards.map((c) => [
        c.cardNo,
        c.createdAt.toISOString().slice(0, 16).replace("T", " "),
        c.warehouse,
        c.product.sku,
        c.product.name,
        c.moveType,
        c.qtyIn,
        c.qtyOut,
        c.balanceAfter,
        c.lotNo ?? "-",
        c.serialList ?? "-",
        c.refDocNo ?? "-",
        c.note ?? "",
      ]),
    );
    return new NextResponse(csv, {
      headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="inventory-stock-card.csv"` },
    });
  }

  // Default: Valuation & Balance by Warehouse
  const balances = await prisma.invStockBalance.findMany({
    where: { qtyOnHand: { gt: 0 } },
    include: { product: true },
    orderBy: [{ warehouse: "asc" }, { product: { sku: "asc" } }],
  });
  const csv = toCsv(
    ["คลัง", "ตำแหน่งจัดเก็บ", "SKU", "ชื่อสินค้า", "ประเภท", "Lot", "วันหมดอายุ", "คงเหลือ", "หน่วย", "ต้นทุนต่อหน่วย", "มูลค่าสต็อก (บาท)"],
    balances.map((b) => [
      b.warehouse,
      b.locationBin,
      b.product.sku,
      b.product.name,
      b.product.itemClass,
      b.lotNo,
      b.expiryDate ? b.expiryDate.toISOString().slice(0, 10) : "-",
      b.qtyOnHand,
      b.product.unit,
      b.product.costPrice,
      Math.round(b.qtyOnHand * b.product.costPrice * 100) / 100,
    ]),
  );
  return new NextResponse(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="inventory-valuation.csv"` },
  });
}
