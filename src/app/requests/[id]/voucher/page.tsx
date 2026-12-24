import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";
import { money, thDate, thDateTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function VoucherPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await prisma.request.findFirst({
    where: { OR: [{ id }, { requestNo: id }] },
    include: {
      sourceSystem: true,
      items: { orderBy: { lineNo: "asc" } },
      approvals: { orderBy: { createdAt: "asc" } },
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
  if (!r) notFound();

  const payment = r.payments[0];

  return (
    <div className="min-h-screen bg-slate-100 p-6 print:bg-white print:p-0">
      <div className="mx-auto max-w-4xl space-y-4">
        {/* Navigation bar (ซ่อนเวลาพิมพ์) */}
        <div className="flex items-center justify-between print:hidden">
          <Link
            href={`/requests/${r.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft size={14} /> กลับไปหน้ารายละเอียดคำขอ
          </Link>
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined") window.print();
            }}
            className="btn-primary"
          >
            <Printer size={15} /> พิมพ์ใบสำคัญจ่าย (Print / Save PDF)
          </button>
        </div>

        {/* ตัวกระดาษใบสำคัญจ่าย A4 */}
        <div className="rounded-xl border border-slate-300 bg-white p-8 shadow-sm print:rounded-none print:border-none print:p-6 print:shadow-none">
          {/* Header */}
          <div className="border-b-2 border-slate-800 pb-4">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-900">บริษัท เอกชน จำกัด (มหาชน)</h1>
                <p className="text-xs text-slate-500">123 ถนนสุขุมวิท แขวงคลองเตย เขตคลองเตย กรุงเทพมหานคร 10110</p>
                <p className="text-xs text-slate-500">เลขประจำตัวผู้เสียภาษีอากร: 0107559000123</p>
              </div>
              <div className="text-right">
                <div className="inline-block rounded border border-navy-800 bg-navy-800 px-3 py-1 text-sm font-bold text-white">
                  ใบสำคัญจ่าย / PAYMENT VOUCHER
                </div>
                <div className="mt-2 text-xs font-bold text-slate-800">
                  เลขที่เอกสาร: <span className="font-mono">{r.requestNo}</span>
                </div>
                <div className="text-xs text-slate-600">วันที่จัดทำ: {thDate(r.docDate)}</div>
              </div>
            </div>
          </div>

          {/* ข้อมูลคำขอเบิก */}
          <div className="mt-4 grid grid-cols-2 gap-4 rounded-lg bg-slate-50 p-4 text-xs">
            <div className="space-y-1">
              <div>
                <span className="font-semibold text-slate-600">ระบบต้นทาง:</span> {r.sourceSystem.name} (
                {r.sourceDocNo || r.sourceRequestId})
              </div>
              <div>
                <span className="font-semibold text-slate-600">ผู้ขอเบิก:</span> {r.requesterName} (แผนก {r.departmentName})
              </div>
              <div>
                <span className="font-semibold text-slate-600">โครงการ / งาน:</span> {r.project || "-"}
              </div>
              <div>
                <span className="font-semibold text-slate-600">วัตถุประสงค์:</span> {r.purpose || "-"}
              </div>
            </div>
            <div className="space-y-1">
              <div>
                <span className="font-semibold text-slate-600">จ่ายให้แก่ (Beneficiary):</span>{" "}
                <b className="text-slate-900">{r.beneficiaryName}</b>
              </div>
              <div>
                <span className="font-semibold text-slate-600">โอนเข้าธนาคาร:</span> {r.bankName || "-"} บัญชี{" "}
                <span className="font-mono">{r.bankAccountNo || "-"}</span>
              </div>
              <div>
                <span className="font-semibold text-slate-600">กำหนดจ่าย:</span> {thDate(r.dueDate)}
              </div>
              {payment && (
                <div>
                  <span className="font-semibold text-slate-600">เลขที่รายการจ่าย (Payment No):</span>{" "}
                  <span className="font-mono font-bold text-brand-700">{payment.paymentNo}</span>
                  {payment.bankRef && <span className="text-slate-500"> (Ref: {payment.bankRef})</span>}
                </div>
              )}
            </div>
          </div>

          {/* ตารางรายการค่าใช้จ่าย / การบันทึกบัญชี GL */}
          <div className="mt-5">
            <div className="mb-2 text-xs font-bold text-slate-800">รายการค่าใช้จ่ายและการลงบัญชี (Accounting Breakdown)</div>
            <table className="w-full border-collapse border border-slate-300 text-xs">
              <thead className="bg-slate-100">
                <tr>
                  <th className="border border-slate-300 px-2 py-2 text-center w-10">ลำดับ</th>
                  <th className="border border-slate-300 px-2 py-2 text-left">รหัสบัญชี</th>
                  <th className="border border-slate-300 px-2 py-2 text-left">รายการ / คำอธิบาย</th>
                  <th className="border border-slate-300 px-2 py-2 text-right w-28">เดบิต (บาท)</th>
                  <th className="border border-slate-300 px-2 py-2 text-right w-28">เครดิต (บาท)</th>
                </tr>
              </thead>
              <tbody>
                {r.items.map((it) => (
                  <tr key={it.id}>
                    <td className="border border-slate-300 px-2 py-1.5 text-center">{it.lineNo}</td>
                    <td className="border border-slate-300 px-2 py-1.5 font-mono">{it.expenseCode || "-"}</td>
                    <td className="border border-slate-300 px-2 py-1.5">
                      <div className="font-semibold">{it.expenseAccountName || it.description}</div>
                      <div className="text-[11px] text-slate-500">
                        {it.description} {it.note ? `(${it.note})` : ""} · อ้างอิง {it.docNo}
                      </div>
                    </td>
                    <td className="border border-slate-300 px-2 py-1.5 text-right font-mono font-semibold tabular-nums">
                      {money(it.amount)}
                    </td>
                    <td className="border border-slate-300 px-2 py-1.5 text-right font-mono text-slate-400 tabular-nums">
                      -
                    </td>
                  </tr>
                ))}
                {r.whtAmount > 0 && (
                  <tr>
                    <td className="border border-slate-300 px-2 py-1.5 text-center"></td>
                    <td className="border border-slate-300 px-2 py-1.5 font-mono">2190-01-01</td>
                    <td className="border border-slate-300 px-2 py-1.5 text-slate-700">ภาษีเงินได้หัก ณ ที่จ่ายค้างจ่าย</td>
                    <td className="border border-slate-300 px-2 py-1.5 text-right font-mono text-slate-400 tabular-nums">-</td>
                    <td className="border border-slate-300 px-2 py-1.5 text-right font-mono font-semibold text-rose-600 tabular-nums">
                      {money(r.whtAmount)}
                    </td>
                  </tr>
                )}
                <tr>
                  <td className="border border-slate-300 px-2 py-1.5 text-center"></td>
                  <td className="border border-slate-300 px-2 py-1.5 font-mono">1110-02-01</td>
                  <td className="border border-slate-300 px-2 py-1.5 text-slate-700">
                    ธนาคาร / เงินฝากกระแสรายวัน ({r.bankName || "บัญชีจ่ายบริษัท"})
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5 text-right font-mono text-slate-400 tabular-nums">-</td>
                  <td className="border border-slate-300 px-2 py-1.5 text-right font-mono font-semibold tabular-nums">
                    {money(r.totalAmount - r.whtAmount)}
                  </td>
                </tr>
              </tbody>
              <tfoot className="bg-slate-100 font-bold">
                <tr>
                  <td colSpan={3} className="border border-slate-300 px-3 py-2 text-right">
                    ยอดรวมสุทธิ (Total Amount):
                  </td>
                  <td className="border border-slate-300 px-2 py-2 text-right font-mono tabular-nums">
                    {money(r.totalAmount)}
                  </td>
                  <td className="border border-slate-300 px-2 py-2 text-right font-mono tabular-nums">
                    {money(r.totalAmount)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* ช่องลายเซ็น 4 ช่อง */}
          <div className="mt-8 grid grid-cols-4 gap-4 text-center text-xs">
            <div className="rounded border border-slate-300 p-3">
              <div className="text-[11px] text-slate-500">ผู้ขอเบิก / ผู้จัดทำ</div>
              <div className="mt-8 font-semibold text-slate-800">{r.requesterName}</div>
              <div className="text-[10px] text-slate-400">{thDate(r.docDate)}</div>
            </div>
            <div className="rounded border border-slate-300 p-3">
              <div className="text-[11px] text-slate-500">ผู้จัดการแผนก / ต้นทาง</div>
              <div className="mt-8 font-semibold text-slate-800">
                {r.approvals.find((a) => a.stage === "DEPARTMENT")?.actorName || "คุณสมพร ใจดี"}
              </div>
              <div className="text-[10px] text-slate-400">อนุมัติแล้ว</div>
            </div>
            <div className="rounded border border-slate-300 p-3">
              <div className="text-[11px] text-slate-500">ผู้ตรวจสอบบัญชี</div>
              <div className="mt-8 font-semibold text-slate-800">
                {r.approvals.find((a) => a.stage === "ACCOUNTING_REVIEW")?.actorName || "Somchai W."}
              </div>
              <div className="text-[10px] text-slate-400">ตรวจสอบถูกต้อง</div>
            </div>
            <div className="rounded border border-slate-300 p-3">
              <div className="text-[11px] text-slate-500">ผู้อนุมัติจ่าย / การเงิน</div>
              <div className="mt-8 font-semibold text-slate-800">
                {r.approvals.find((a) => a.stage === "FINAL_APPROVAL")?.actorName || "คุณมาลี หัวหน้าบัญชี"}
              </div>
              <div className="text-[10px] text-slate-400">
                {payment?.paidAt ? `จ่ายแล้วเมื่อ ${thDateTime(payment.paidAt)}` : "อนุมัติจ่าย"}
              </div>
            </div>
          </div>

          <div className="mt-6 border-t border-slate-200 pt-3 text-center text-[10px] text-slate-400">
            เอกสารนี้สร้างจากระบบบัญชีกลาง Accounting Center · Request ERP
          </div>
        </div>
      </div>
    </div>
  );
}

