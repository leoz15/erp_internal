import type { Metadata } from "next";
import "./globals.css";
import { Sidebar } from "@/components/Sidebar";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Accounting Center | Request ERP",
  description: "ศูนย์กลางรับคำขอเบิก ตรวจสอบ อนุมัติ และจ่ายเงินจากทุกระบบ ERP",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [
    review,
    approval,
    payment,
    clearing,
    portalTrack,
    procPr,
    procRfq,
    procPo,
    procGr,
    officeConsumables,
    officeReqPending,
    officeGatePass,
    officeRepairs,
    officeNotif,
    hrOtPending,
    hrLeavePending,
    invPutAway,
    invTransferPending,
    invReturnOpen,
    invCountPending,
    csUnassigned,
    csFieldActive,
    csWorkshopOpen,
  ] = await Promise.all([
    prisma.request.count({ where: { status: "PENDING_REVIEW" } }),
    prisma.request.count({ where: { status: "PENDING_APPROVAL" } }),
    prisma.payment.count({ where: { status: { in: ["PENDING", "PREPARING", "AWAITING_CONFIRM"] } } }),
    prisma.request.count({ where: { status: { in: ["PENDING_CLEARING", "CLEARING_SUBMITTED"] } } }),
    prisma.request.count({ where: { status: { in: ["ADMIN_REVIEW", "PENDING_CLEARING", "RETURNED"] } } }),
    prisma.purchaseRequest.count({ where: { status: "PENDING_APPROVAL" } }),
    prisma.purchaseRequest.count({ where: { status: { in: ["APPROVED", "RFQ_OPEN"] } } }),
    prisma.purchaseOrder.count({ where: { status: { in: ["PENDING_APPROVAL", "APPROVED"] } } }),
    prisma.goodsReceipt.count({ where: { status: "RECEIVED" } }),
    prisma.officeItem.findMany({ where: { itemType: "CONSUMABLE" }, select: { qtyOnHand: true, minStock: true } }),
    prisma.officeRequisition.count({ where: { reqType: "INTERNAL", status: { in: ["PENDING_APPROVAL", "APPROVED"] } } }),
    prisma.officeRequisition.count({ where: { reqType: "EXTERNAL_GATE_PASS", status: { in: ["PENDING_APPROVAL", "APPROVED", "OVERDUE"] } } }),
    prisma.officeRepairTicket.count({ where: { status: { notIn: ["COMPLETED", "CLOSED"] } } }),
    prisma.officeNotification.count({ where: { isRead: false } }),
    prisma.hrOtAllowance.count({ where: { status: "PENDING" } }),
    prisma.hrLeaveRequest.count({ where: { status: "PENDING" } }),
    prisma.invPutAwayTask.count({ where: { status: "PENDING" } }),
    prisma.invTransferOrder.count({ where: { status: "PENDING_APPROVAL" } }),
    prisma.invReturnRma.count({ where: { status: { in: ["OPEN", "WAITING_SEND", "SENT_VENDOR"] } } }),
    prisma.invStockCount.count({ where: { approvalStatus: "PENDING_APPROVAL" } }),
    prisma.csTicket.count({ where: { status: "OPEN" } }),
    prisma.csTicket.count({ where: { status: { in: ["DISPATCHED", "EN_ROUTE", "ON_SITE"] } } }),
    prisma.csWorkshopClaim.count({ where: { status: { notIn: ["DELIVERED", "RECEIVED_BACK"] } } }),
  ]);
  const officeLowStock = officeConsumables.filter((i) => i.qtyOnHand <= i.minStock).length;

  return (
    <html lang="th">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Thai+Looped:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen font-sans antialiased">
        <div className="flex min-h-screen">
          <Sidebar
            counts={{
              inbox: review,
              review: approval + review,
              payment,
              clearing,
              portalTrack,
              procPr,
              procRfq,
              procPo,
              procGr,
              officeLowStock,
              officeReqPending,
              officeGatePass,
              officeRepairs,
              officeNotif,
              hrOtPending,
              hrLeavePending,
              invPutAway,
              invTransferPending,
              invReturnOpen,
              invCountPending,
              csUnassigned,
              csFieldActive,
              csWorkshopOpen,
            }}
          />
          <div className="min-w-0 flex-1">{children}</div>
        </div>
      </body>
    </html>
  );
}

