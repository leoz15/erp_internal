import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PrintPoButton } from "@/components/PrintPoButton";
import { money, thDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function PrintPoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const po = await prisma.purchaseOrder.findUnique({
    where: { id },
    include: {
      vendor: true,
      pr: true,
      quotation: true,
      items: { orderBy: { lineNo: "asc" } },
    },
  });
  if (!po) notFound();

  return (
    <div className="min-h-screen bg-slate-100 p-6 print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-4xl items-center justify-between print:hidden">
        <Link href="/procurement/po" className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:underline">
          <ArrowLeft size={14} /> กลับไปรายการใบสั่งซื้อ (PO)
        </Link>
        <PrintPoButton />
      </div>

      <article className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm print:rounded-none print:border-none print:shadow-none">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-navy-800 pb-5">
          <div>
            <div className="text-lg font-extrabold text-navy-900">บริษัท ท็อป โพรไวเดอร์ ซิสเต็ม กรุ๊ป จำกัด</div>
            <div className="text-xs text-slate-500">TOP PROVIDER SYSTEM GROUP CO., LTD.</div>
            <div className="mt-1 text-xs text-slate-500">
              เลขประจำตัวผู้เสียภาษี 0105559999999 (สำนักงานใหญ่) · โทร. 02-555-0000
            </div>
          </div>
          <div className="text-right">
            <div className="text-xl font-extrabold tracking-wide text-navy-800">ใบสั่งซื้อ (PURCHASE ORDER)</div>
            <div className="mt-1 font-mono text-sm font-bold text-brand-700">{po.poNo}</div>
            <div className="text-xs text-slate-500">วันที่สั่งซื้อ: {thDate(po.orderDate)}</div>
          </div>
        </div>

        {/* Vendor & Order Info */}
        <div className="mt-5 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1">
            <div className="font-bold text-slate-800">ผู้ขาย (Vendor)</div>
            <div className="text-sm font-bold text-navy-900">{po.vendor.name}</div>
            <div className="text-slate-600">{po.vendor.address || "-"}</div>
            <div className="text-slate-600">
              เลขผู้เสียภาษี: {po.vendor.taxId || "-"} · โทร: {po.vendor.phone || "-"}
            </div>
            <div className="text-slate-600">ผู้ติดต่อ: {po.vendor.contactName || "-"}</div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1">
            <div className="font-bold text-slate-800">เงื่อนไขการสั่งซื้อ (Order Terms)</div>
            <div>อ้างอิงใบขอซื้อ (PR): <b>{po.pr?.prNo || "-"}</b></div>
            <div>อ้างอิงใบเสนอราคา: <b>{po.quotation?.quoteNo || "-"}</b></div>
            <div>กำหนดส่งมอบสินค้า: <b className="text-brand-700">{thDate(po.deliveryDate)}</b></div>
            <div>เงื่อนไขชำระเงิน: <b>เครดิต {po.creditDays} วัน</b></div>
            <div>แผนก / หน่วยงาน: <b>{po.pr?.departmentName || "ฝ่ายจัดซื้อ"}</b></div>
          </div>
        </div>

        {/* Items Table */}
        <div className="mt-6 overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-navy-800 text-white">
              <tr>
                <th className="px-3 py-2.5 w-12 text-center">ลำดับ</th>
                <th className="px-3 py-2.5">รายการสินค้า / บริการ</th>
                <th className="px-3 py-2.5 text-right">จำนวน</th>
                <th className="px-3 py-2.5 text-center">หน่วย</th>
                <th className="px-3 py-2.5 text-right">ราคา/หน่วย (บาท)</th>
                <th className="px-3 py-2.5 text-right">จำนวนเงิน (บาท)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {po.items.map((it) => (
                <tr key={it.id}>
                  <td className="px-3 py-2.5 text-center text-slate-500">{it.lineNo}</td>
                  <td className="px-3 py-2.5 font-medium text-slate-800">{it.description}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{it.qty}</td>
                  <td className="px-3 py-2.5 text-center text-slate-600">{it.unit}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{money(it.unitPrice)}</td>
                  <td className="px-3 py-2.5 text-right font-semibold tabular-nums">{money(it.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals & Note */}
        <div className="mt-5 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 p-4">
            <div className="font-bold text-slate-700">หมายเหตุ / สถานที่ส่งมอบ</div>
            <p className="mt-1 text-slate-600">{po.note || "กรุณาแนบสำเนาใบสั่งซื้อ (PO) พร้อมใบกำกับภาษี/ใบส่งของเมื่อส่งมอบสินค้า"}</p>
          </div>
          <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex justify-between">
              <span className="text-slate-600">รวมมูลค่าสินค้า (Sub Total)</span>
              <span className="font-semibold tabular-nums">฿{money(po.subTotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">ภาษีมูลค่าเพิ่ม (VAT 7%)</span>
              <span className="font-semibold tabular-nums">฿{money(po.vatAmount)}</span>
            </div>
            {po.whtAmount > 0 && (
              <div className="flex justify-between text-rose-600">
                <span>ภาษีหัก ณ ที่จ่าย (WHT)</span>
                <span className="font-semibold tabular-nums">-฿{money(po.whtAmount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-300 pt-2 text-sm font-extrabold text-navy-900">
              <span>ยอดรวมทั้งสิ้น (Grand Total)</span>
              <span className="tabular-nums">฿{money(po.totalAmount)}</span>
            </div>
          </div>
        </div>

        {/* Signatures */}
        <div className="mt-10 grid grid-cols-3 gap-6 text-center text-xs text-slate-600">
          <div className="space-y-8">
            <div className="border-b border-dashed border-slate-400 pb-1 font-medium text-slate-800">{po.createdBy}</div>
            <div>ผู้จัดทำใบสั่งซื้อ (ฝ่ายจัดซื้อ)</div>
          </div>
          <div className="space-y-8">
            <div className="border-b border-dashed border-slate-400 pb-1 font-medium text-slate-800">
              {po.approvedBy || "........................................"}
            </div>
            <div>ผู้อนุมัติสั่งซื้อ (ผู้มีอำนาจลงนาม)</div>
          </div>
          <div className="space-y-8">
            <div className="border-b border-dashed border-slate-400 pb-1 font-medium text-slate-800">
              ........................................
            </div>
            <div>ผู้ขายรับทราบคำสั่งซื้อ</div>
          </div>
        </div>
      </article>
    </div>
  );
}
