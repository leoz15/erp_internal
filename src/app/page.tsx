import { ErpCenterClient } from "@/components/ErpCenterClient";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ErpCenterHomePage() {
  const [portalTotal, portalPending, accReview, accApproval, accPayment, accClearing, procPending, officePending, hrEmployees, invProducts, csOpenTickets] = await Promise.all([
    prisma.request.count(),
    prisma.request.count({ where: { status: { in: ["ADMIN_REVIEW", "PENDING_CLEARING", "RETURNED"] } } }),
    prisma.request.count({ where: { status: "PENDING_REVIEW" } }),
    prisma.request.count({ where: { status: "PENDING_APPROVAL" } }),
    prisma.payment.count({ where: { status: { in: ["PENDING", "PREPARING", "AWAITING_CONFIRM"] } } }),
    prisma.request.count({ where: { status: { in: ["PENDING_CLEARING", "CLEARING_SUBMITTED"] } } }),
    Promise.all([
      prisma.purchaseRequest.count({ where: { status: { in: ["PENDING_APPROVAL", "APPROVED", "RFQ_OPEN"] } } }),
      prisma.purchaseOrder.count({ where: { status: { in: ["PENDING_APPROVAL", "APPROVED", "SENT", "PARTIAL_RECEIVED"] } } }),
      prisma.goodsReceipt.count({ where: { status: "RECEIVED" } }),
    ]).then(([a, b, c]) => a + b + c),
    Promise.all([
      prisma.officeRequisition.count({ where: { status: { in: ["PENDING_APPROVAL", "APPROVED", "OVERDUE"] } } }),
      prisma.officeRepairTicket.count({ where: { status: { notIn: ["COMPLETED", "CLOSED"] } } }),
    ]).then(([a, b]) => a + b),
    prisma.hrEmployee.count(),
    prisma.invProduct.count(),
    prisma.csTicket.count({ where: { status: { notIn: ["COMPLETED", "CLOSED"] } } }),
  ]);

  return (
    <ErpCenterClient
      stats={{
        portalTotal,
        portalPending,
        accReview,
        accApproval,
        accPayment,
        accClearing,
        procPending,
        officePending,
        hrEmployees,
        invProducts,
        csOpenTickets,
      }}
    />
  );
}
