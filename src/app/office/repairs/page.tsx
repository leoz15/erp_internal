import { TopBar } from "@/components/TopBar";
import { OfficeRepairsClient } from "@/components/OfficeRepairsClient";
import { prisma } from "@/lib/prisma";
import { thDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function OfficeRepairsPage() {
  const [users, assets, tickets] = await Promise.all([
    prisma.officeUser.findMany({ orderBy: { empCode: "asc" } }),
    prisma.officeAsset.findMany({ include: { item: true }, orderBy: { assetCode: "asc" } }),
    prisma.officeRepairTicket.findMany({
      include: {
        asset: { include: { item: true } },
        reporter: true,
        technician: true,
        loanerAsset: { include: { item: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const technicians = users.filter((u) => u.role === "TECHNICIAN" || u.role === "ADMIN_STOCK");

  return (
    <div className="min-h-screen bg-slate-50">
      <TopBar
        title="แจ้งซ่อมภายใน (M5)"
        subtitle="เปิดใบแจ้งซ่อมจาก Asset/QR Code · เชื่อมสถานะ UNDER_REPAIR อัตโนมัติ · รองรับเครื่องสำรอง (Loaner)"
      />
      <main className="mx-auto max-w-[1440px] p-6">
        <OfficeRepairsClient
          users={users.map((u) => ({ id: u.id, name: u.name, department: u.department }))}
          technicians={technicians.map((t) => ({ id: t.id, name: t.name }))}
          assets={assets.map((a) => ({
            id: a.id,
            assetCode: a.assetCode,
            qrCode: a.qrCode,
            serialNumber: a.serialNumber,
            itemName: a.item.name,
            status: a.status,
          }))}
          tickets={tickets.map((t) => ({
            id: t.id,
            ticketNo: t.ticketNo,
            assetCode: t.asset.assetCode,
            assetName: t.asset.item.name,
            serialNumber: t.asset.serialNumber,
            reporterName: t.reporter.name,
            technicianId: t.technicianId,
            technicianName: t.technician?.name ?? null,
            loanerAssetId: t.loanerAssetId,
            loanerAssetLabel: t.loanerAsset ? `${t.loanerAsset.assetCode} — ${t.loanerAsset.item.name}` : null,
            priority: t.priority,
            issueDesc: t.issueDesc,
            photoUrl: t.photoUrl,
            partsUsed: t.partsUsed,
            repairCost: t.repairCost,
            vendorName: t.vendorName,
            resolution: t.resolution,
            status: t.status,
            createdAt: thDateTime(t.createdAt),
            closedAt: t.closedAt ? thDateTime(t.closedAt) : null,
          }))}
        />
      </main>
    </div>
  );
}
