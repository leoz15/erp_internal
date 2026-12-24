import { TopBar } from "@/components/TopBar";
import { OfficeRequisitionsClient } from "@/components/OfficeRequisitionsClient";
import { prisma } from "@/lib/prisma";
import { thDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function OfficeRequisitionsPage() {
  const [users, consumables, availableAssets, requisitions, heldAssets] = await Promise.all([
    prisma.officeUser.findMany({ orderBy: { empCode: "asc" } }),
    prisma.officeItem.findMany({ where: { itemType: "CONSUMABLE" }, orderBy: { sku: "asc" } }),
    prisma.officeAsset.findMany({
      where: { status: "AVAILABLE" },
      include: { item: true },
      orderBy: { assetCode: "asc" },
    }),
    prisma.officeRequisition.findMany({
      where: { reqType: "INTERNAL" },
      include: {
        requester: true,
        items: { include: { item: true, asset: { include: { item: true } } } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.officeAsset.findMany({
      where: { currentHolderId: { not: null } },
      include: { item: true, currentHolder: true },
      orderBy: { assetCode: "asc" },
    }),
  ]);

  return (
    <div className="min-h-screen bg-slate-50">
      <TopBar
        title="เบิกของใช้ภายใน & ทะเบียนผู้ถือครอง (M3)"
        subtitle="เบิกวัสดุสิ้นเปลืองและครุภัณฑ์ในใบเดียว พร้อม Digital Sign-off และ Employee Asset Log"
      />
      <main className="mx-auto max-w-[1440px] p-6">
        <OfficeRequisitionsClient
          users={users}
          consumables={consumables.map((c) => ({
            id: c.id,
            sku: c.sku,
            name: c.name,
            category: c.category,
            unit: c.unit,
            unitPrice: c.unitPrice,
            maintenanceType: c.maintenanceType,
            imageUrl: c.imageUrl,
            location: c.location,
            qtyAvailable: Math.max(0, c.qtyOnHand - c.qtyReserved),
          }))}
          availableAssets={availableAssets.map((a) => ({
            id: a.id,
            assetCode: a.assetCode,
            serialNumber: a.serialNumber,
            itemName: a.item.name,
            category: a.item.category,
            unit: a.item.unit,
            unitPrice: a.item.unitPrice,
            maintenanceType: a.item.maintenanceType,
            imageUrl: a.item.imageUrl,
            conditionNote: a.conditionNote,
          }))}
          requisitions={requisitions.map((r) => ({
            id: r.id,
            reqNo: r.reqNo,
            requesterName: r.requester.name,
            departmentName: r.departmentName,
            purpose: r.purpose,
            status: r.status,
            statusReason: r.statusReason,
            approvedByStep1: r.approvedByStep1,
            signedBy: r.signedBy,
            signedAt: r.signedAt ? thDateTime(r.signedAt) : null,
            createdAt: thDateTime(r.createdAt),
            items: r.items.map((it) => ({
              id: it.id,
              itemType: it.itemType,
              label:
                it.itemType === "CONSUMABLE"
                  ? `${it.item?.sku ?? ""} ${it.item?.name ?? ""}`
                  : `${it.asset?.assetCode ?? ""} (${it.asset?.item.name ?? ""})`,
              qtyRequested: it.qtyRequested,
              qtyIssued: it.qtyIssued,
              qtyReturned: it.qtyReturned,
              unit: it.itemType === "CONSUMABLE" ? it.item?.unit ?? "ชิ้น" : "เครื่อง",
            })),
          }))}
          heldAssets={heldAssets
            .filter((a) => a.currentHolder)
            .map((a) => ({
              id: a.id,
              assetCode: a.assetCode,
              serialNumber: a.serialNumber,
              itemName: a.item.name,
              status: a.status,
              conditionNote: a.conditionNote,
              holderId: a.currentHolder!.id,
              holderName: a.currentHolder!.name,
              holderDept: a.currentHolder!.department,
              holderEmpCode: a.currentHolder!.empCode,
            }))}
        />
      </main>
    </div>
  );
}
