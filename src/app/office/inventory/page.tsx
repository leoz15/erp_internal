import { TopBar } from "@/components/TopBar";
import { OfficeInventoryClient } from "@/components/OfficeInventoryClient";
import { prisma } from "@/lib/prisma";
import { thDate, thDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function OfficeInventoryPage() {
  const [consumables, assetCategories, assets] = await Promise.all([
    prisma.officeItem.findMany({
      where: { itemType: "CONSUMABLE" },
      include: { movements: { orderBy: { createdAt: "desc" }, take: 30 } },
      orderBy: { sku: "asc" },
    }),
    prisma.officeItem.findMany({
      where: { itemType: "RETURNABLE_ASSET" },
      orderBy: { sku: "asc" },
    }),
    prisma.officeAsset.findMany({
      include: { item: true, currentHolder: true },
      orderBy: { assetCode: "asc" },
    }),
  ]);

  return (
    <div className="min-h-screen bg-slate-50">
      <TopBar
        title="คลังวัสดุ & ทะเบียนครุภัณฑ์ (M2)"
        subtitle="แยกยอดวัสดุสิ้นเปลือง (Consumable) และครุภัณฑ์รายชิ้นพร้อม QR Code (Returnable Asset)"
      />
      <main className="mx-auto max-w-[1440px] p-6">
        <OfficeInventoryClient
          consumables={consumables.map((c) => ({
            id: c.id,
            sku: c.sku,
            name: c.name,
            category: c.category,
            unit: c.unit,
            unitPrice: c.unitPrice,
            maintenanceType: c.maintenanceType,
            imageUrl: c.imageUrl,
            qtyOnHand: c.qtyOnHand,
            qtyReserved: c.qtyReserved,
            minStock: c.minStock,
            location: c.location,
            movements: c.movements.map((m) => ({
              id: m.id,
              moveType: m.moveType,
              qty: m.qty,
              balanceAfter: m.balanceAfter,
              refNo: m.refNo,
              reason: m.reason,
              actorName: m.actorName,
              createdAt: thDateTime(m.createdAt),
            })),
          }))}
          assetCategories={assetCategories.map((ac) => ({
            id: ac.id,
            sku: ac.sku,
            name: ac.name,
            category: ac.category,
            unit: ac.unit,
            unitPrice: ac.unitPrice,
            maintenanceType: ac.maintenanceType,
          }))}
          assets={assets.map((a) => ({
            id: a.id,
            assetCode: a.assetCode,
            serialNumber: a.serialNumber,
            qrCode: a.qrCode,
            status: a.status,
            warrantyEndDate: a.warrantyEndDate ? thDate(a.warrantyEndDate) : null,
            conditionNote: a.conditionNote,
            itemName: a.item.name,
            itemCategory: a.item.category,
            unit: a.item.unit,
            unitPrice: a.item.unitPrice,
            maintenanceType: a.item.maintenanceType,
            imageUrl: a.item.imageUrl,
            holderName: a.currentHolder?.name ?? null,
            holderDept: a.currentHolder?.department ?? null,
          }))}
        />
      </main>
    </div>
  );
}
