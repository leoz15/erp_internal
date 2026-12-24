"use client";

import { Fragment, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { money, thDate } from "@/lib/format";
import { DueDateCell } from "./DueDateCell";
import { RequestDetailCard, type RequestWithRelations } from "./RequestDetailCard";
import { RequestStatusBadge } from "./StatusBadge";

/**
 * ตารางรายการคำขอเบิก — กดที่แถวเพื่อกางดูรายละเอียด + รายการค่าใช้จ่าย (เหมือนภาพ CI เดิม)
 */
export function RequestTable({
  rows,
  defaultOpenFirst = true,
}: {
  rows: RequestWithRelations[];
  defaultOpenFirst?: boolean;
}) {
  const [openId, setOpenId] = useState<string | null>(defaultOpenFirst && rows[0] ? rows[0].id : null);

  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-400">
        ไม่พบรายการคำขอที่ตรงตามเงื่อนไข
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full text-left">
        <thead className="border-b border-slate-200 bg-slate-50/80">
          <tr>
            <th className="th w-14">ลำดับ</th>
            <th className="th">เลขที่อ้างอิงเอกสาร</th>
            <th className="th">เลขที่เอกสาร</th>
            <th className="th">ระบบต้นทาง</th>
            <th className="th">สถานะอนุมัติ</th>
            <th className="th">ผู้จัดทำเอกสาร</th>
            <th className="th">วันที่จัดทำเอกสาร</th>
            <th className="th">กำหนดวันเสร็จ</th>
            <th className="th">จ่ายให้ใคร</th>
            <th className="th text-right">มูลค่ารวมเบิกทั้งหมด</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((r, idx) => {
            const isOpen = openId === r.id;
            return (
              <Fragment key={r.id}>
                <tr
                  onClick={() => setOpenId(isOpen ? null : r.id)}
                  className={
                    isOpen
                      ? "cursor-pointer bg-brand-50/50 transition"
                      : "cursor-pointer hover:bg-slate-50 transition"
                  }
                >
                  <td className="td font-medium text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      {isOpen ? (
                        <ChevronDown size={15} className="text-brand-600" />
                      ) : (
                        <ChevronRight size={15} className="text-slate-400" />
                      )}
                      {idx + 1}
                    </span>
                  </td>
                  <td className="td font-bold text-slate-800">{r.requestNo}</td>
                  <td className="td font-semibold text-brand-700">{r.sourceDocNo || r.sourceRequestId}</td>
                  <td className="td">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                      {r.sourceSystem.name}
                    </span>
                  </td>
                  <td className="td">
                    <RequestStatusBadge status={r.status} />
                  </td>
                  <td className="td">
                    <div className="font-medium text-slate-800">{r.requesterName}</div>
                    <div className="text-[11px] text-slate-400">{r.departmentName}</div>
                  </td>
                  <td className="td text-slate-600">{thDate(r.docDate)}</td>
                  <td className="td">
                    <DueDateCell dueDate={r.dueDate} done={["PAID", "COMPLETED"].includes(r.status)} />
                  </td>
                  <td className="td text-slate-700">{r.beneficiaryName}</td>
                  <td className="td text-right font-bold tabular-nums text-slate-800">{money(r.totalAmount, 0)}</td>
                </tr>
                {isOpen && (
                  <tr className="bg-slate-50/70">
                    <td colSpan={10} className="p-4">
                      <RequestDetailCard r={r} />
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

