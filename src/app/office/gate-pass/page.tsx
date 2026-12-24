import { TopBar } from "@/components/TopBar";
import { OfficeGatePassClient } from "@/components/OfficeGatePassClient";
import { prisma } from "@/lib/prisma";
import { thDate, thDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function OfficeGatePassPage() {
  const [users, availableAssets, gatePasses] = await Promise.all([
    prisma.officeUser.findMany({ orderBy: { empCode: "asc" } }),
    prisma.officeAsset.findMany({
      where: { status: "AVAILABLE" },
      include: { item: true },
      orderBy: { assetCode: "asc" },
    }),
    prisma.officeRequisition.findMany({
      where: { reqType: "EXTERNAL_GATE_PASS" },
      include: {
        requester: true,
        items: { include: { asset: { include: { item: true } }, item: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const now = new Date();

  return (
    <div className="min-h-screen bg-slate-50">
      <TopBar
        title="Gate Pass เบิกออกภายนอก (M4)"
        subtitle="อนุมัติ 2 ขั้น · สร้าง Digital Gate Pass QR · รปภ. ตรวจ Check-out / Check-in พร้อมแจ้งเตือนเลยกำหนดคืน"
      />
      <main className="mx-auto max-w-[1440px] p-6">
        <OfficeGatePassClient
          users={users.map((u) => ({ id: u.id, name: u.name, department: u.department }))}
          availableAssets={availableAssets.map((a) => ({
            id: a.id,
            assetCode: a.assetCode,
            serialNumber: a.serialNumber,
            itemName: a.item.name,
          }))}
          gatePasses={gatePasses.map((g) => ({
            id: g.id,
            reqNo: g.reqNo,
            requesterName: g.requester.name,
            departmentName: g.departmentName,
            purpose: g.purpose,
            destination: g.destination,
            outDate: g.outDate ? thDate(g.outDate) : null,
            dueDate: g.dueDate ? thDate(g.dueDate) : null,
            isOverdue: g.status === "OVERDUE" || (g.status === "ISSUED" && !!g.dueDate && g.dueDate < now),
            approvalSteps: g.approvalSteps,
            currentStep: g.currentStep,
            approvedByStep1: g.approvedByStep1,
            approvedByStep2: g.approvedByStep2,
            gatePassQr: g.gatePassQr,
            checkoutBy: g.checkoutBy,
            checkedOutAt: g.checkedOutAt ? thDateTime(g.checkedOutAt) : null,
            checkoutPhotoUrl: g.checkoutPhotoUrl,
            checkinBy: g.checkinBy,
            checkedInAt: g.checkedInAt ? thDateTime(g.checkedInAt) : null,
            checkinPhotoUrl: g.checkinPhotoUrl,
            status: g.status,
            statusReason: g.statusReason,
            items: g.items.map((it) => ({
              id: it.id,
              assetCode: it.asset?.assetCode ?? null,
              label: it.asset
                ? `${it.asset.assetCode} — ${it.asset.item.name} (SN: ${it.asset.serialNumber})`
                : `${it.item?.name ?? ""} x${it.qtyRequested}`,
            })),
          }))}
        />
      </main>
    </div>
  );
}
