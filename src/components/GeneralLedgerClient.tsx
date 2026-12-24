"use client";

import { Fragment, useMemo, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Paperclip,
  Printer,
  Scale,
  Search,
  X,
} from "lucide-react";
import { PAYMENT_METHOD } from "@/lib/constants";
import { maskAccount, money, thDate, thDateTime } from "@/lib/format";
import {
  classifyAccount,
  summarizeAccountsFromLines,
  type AccountCategory,
  type GlDrilldownSource,
  type GlLine,
  type GlVoucher,
} from "@/lib/ledger";

type ViewTab = "LEDGER" | "JOURNAL" | "TRIAL_BALANCE";

const TH_MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];

const CATEGORY_META: Record<AccountCategory, { label: string; badgeClass: string }> = {
  ASSET: { label: "สินทรัพย์ (1xxx)", badgeClass: "bg-sky-50 text-sky-700 border-sky-200" },
  LIABILITY: { label: "หนี้สิน (2xxx)", badgeClass: "bg-amber-50 text-amber-800 border-amber-200" },
  EQUITY: { label: "ทุน (3xxx)", badgeClass: "bg-purple-50 text-purple-700 border-purple-200" },
  REVENUE: { label: "รายได้ (4xxx)", badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  COST: { label: "ต้นทุน (5xxx)", badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  EXPENSE: { label: "ค่าใช้จ่าย (6xxx)", badgeClass: "bg-rose-50 text-rose-700 border-rose-200" },
};

const FILE_TYPE_LABEL: Record<string, string> = {
  PAYMENT_PROOF: "สลิปการจ่ายเงิน",
  RECEIPT: "ใบเสร็จรับเงิน",
  INVOICE: "ใบแจ้งหนี้",
  QUOTATION: "ใบเสนอราคา",
  OTHER: "เอกสารแนบ",
};

function monthRange(ym: string): { from: string; to: string } {
  const [yStr, mStr] = ym.split("-");
  const y = Number(yStr);
  const m = Number(mStr);
  const lastDay = new Date(y, m, 0).getDate();
  return {
    from: `${yStr}-${mStr}-01`,
    to: `${yStr}-${mStr}-${String(lastDay).padStart(2, "0")}`,
  };
}

function monthLabel(ym: string): string {
  const [yStr, mStr] = ym.split("-");
  const y = Number(yStr) + 543;
  const m = Number(mStr) - 1;
  return `${TH_MONTHS[m] ?? mStr} ${y}`;
}

/** การ์ดกางดูรายละเอียดเฉพาะส่วนที่เกี่ยวกับบัญชีแยกประเภท (คู่บัญชี Dr/Cr + ข้อมูลจ่ายเงิน/ภาษี + สลิป/บิลต้นทาง) */
function GlInlineDetailCard({
  voucher,
  src,
  activeLineId,
  onSelectAccount,
  onPreviewImg,
}: {
  voucher?: GlVoucher;
  src: GlDrilldownSource;
  activeLineId?: string;
  onSelectAccount?: (code: string) => void;
  onPreviewImg: (img: { title: string; url: string }) => void;
}) {
  const paidPayments = src.payments.filter((p) => p.status === "PAID");
  const netPaid = Math.max(0, src.totalAmount - src.whtAmount);

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      {/* 1. หัวการ์ดใบสำคัญบัญชี (ไม่มี Stepper การอนุมัติ) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {voucher && (
            <span
              className={clsx(
                "rounded-lg px-2.5 py-1 font-mono font-bold text-white",
                voucher.voucherType === "PV" ? "bg-navy-800" : "bg-amber-700",
              )}
            >
              {voucher.voucherNo}
            </span>
          )}
          <span className="text-sm font-bold text-slate-800">
            ข้อมูลการลงบัญชีและเอกสารประกอบ
          </span>
          <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
            {src.sourceName}
          </span>
          <span className="text-slate-500">
            อ้างอิง: <b className="text-brand-700">{src.requestNo}</b>
            {src.sourceDocNo ? ` · เอกสารต้นทาง: ${src.sourceDocNo}` : ""}
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <Link
            href={`/requests/${src.requestId}`}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ExternalLink size={12} /> เปิดหน้าคำขอเต็ม
          </Link>
          <Link
            href={`/requests/${src.requestId}/voucher`}
            className="inline-flex items-center gap-1 rounded-lg bg-navy-800 px-2.5 py-1 font-semibold text-white hover:bg-navy-700"
          >
            <Printer size={12} /> ใบสำคัญจ่าย (Voucher)
          </Link>
        </div>
      </div>

      {/* 2. คู่บัญชีเดบิต-เครดิตของใบสำคัญนี้ + สรุปข้อมูลภาษีและการโอนเงิน */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* ด้านซ้าย (7 cols): คู่บัญชี Double-Entry ของใบสำคัญนี้ */}
        {voucher && (
          <div className="rounded-xl border border-slate-200 overflow-hidden lg:col-span-7">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3.5 py-2 text-xs">
              <span className="font-bold text-slate-800">
                การบันทึกบัญชีคู่ (Journal Entry — {voucher.voucherNo})
              </span>
              <span className="text-[11px] text-slate-500">
                วันที่ลงบัญชี {thDate(voucher.postingDate)}
              </span>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-white text-[11px] text-slate-500">
                <tr>
                  <th className="px-3 py-2">รหัสบัญชี</th>
                  <th className="px-3 py-2">ชื่อบัญชีแยกประเภท</th>
                  <th className="px-3 py-2 text-right">เดบิต (Dr.)</th>
                  <th className="px-3 py-2 text-right">เครดิต (Cr.)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {voucher.lines.map((l) => {
                  const isCurrentLine = activeLineId === l.id;
                  return (
                    <tr
                      key={l.id}
                      className={clsx(
                        isCurrentLine ? "bg-brand-50/80 font-semibold" : "hover:bg-slate-50/60",
                      )}
                    >
                      <td className="px-3 py-2 font-mono font-bold text-brand-700">
                        {onSelectAccount ? (
                          <button
                            type="button"
                            onClick={() => onSelectAccount(l.accountCode)}
                            className="hover:underline"
                          >
                            {l.accountCode}
                          </button>
                        ) : (
                          l.accountCode
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <span className={clsx(l.credit > 0 && "pl-4 text-slate-700")}>
                          {l.credit > 0 ? `Cr. ${l.accountName}` : `Dr. ${l.accountName}`}
                        </span>
                        <div className={clsx("text-[11px] font-normal text-slate-400", l.credit > 0 && "pl-4")}>
                          {l.description}
                        </div>
                      </td>
                      <td className="px-3 py-2 text-right font-semibold tabular-nums text-brand-700">
                        {l.debit > 0 ? `฿${money(l.debit)}` : "-"}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold tabular-nums text-emerald-700">
                        {l.credit > 0 ? `฿${money(l.credit)}` : "-"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="border-t border-slate-200 bg-slate-50 font-bold text-xs">
                <tr>
                  <td colSpan={2} className="px-3 py-2 text-right text-slate-600">
                    รวมใบสำคัญ {voucher.voucherNo}:
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums text-brand-700">
                    ฿{money(voucher.totalDebit)}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums text-emerald-700">
                    ฿{money(voucher.totalCredit)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        {/* ด้านขวา (5 cols): ข้อมูลคู่ค้า ภาษี การโอนเงิน และไฟล์แนบ (สลิป/ใบเสร็จ) */}
        <div
          className={clsx(
            "space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 text-xs",
            voucher ? "lg:col-span-5" : "lg:col-span-12",
          )}
        >
          <div className="font-bold text-slate-800">ข้อมูลผู้รับเงิน ภาษี และหลักฐานการจ่าย</div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
            <div>
              <span className="text-slate-500">ผู้รับเงิน / เจ้าหนี้:</span>{" "}
              <b className="text-slate-800">{src.beneficiaryName}</b>
            </div>
            <div>
              <span className="text-slate-500">แผนก / รหัสงาน:</span>{" "}
              <b className="text-slate-700">
                {src.departmentName}
                {src.costCenter ? ` (${src.costCenter})` : ""}
              </b>
            </div>
            <div>
              <span className="text-slate-500">ธนาคารปลายทาง:</span>{" "}
              <span className="text-slate-700">
                {src.bankName || "-"} {src.bankAccountNo ? `(${maskAccount(src.bankAccountNo)})` : ""}
              </span>
            </div>
            <div>
              <span className="text-slate-500">ประเภทค่าใช้จ่าย:</span>{" "}
              <span className="text-slate-700">{src.expenseType}</span>
            </div>
          </div>

          {/* สรุปยอดภาษีและยอดจ่ายสุทธิ */}
          <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] sm:grid-cols-4">
            <div>
              <div className="text-[10px] text-slate-400">ยอดรวมเบิก</div>
              <b className="tabular-nums text-slate-800">฿{money(src.totalAmount)}</b>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">ภาษีมูลค่าเพิ่ม (VAT)</div>
              <b className={clsx("tabular-nums", src.vatAmount > 0 ? "text-sky-700" : "text-slate-600")}>
                ฿{money(src.vatAmount)}
              </b>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">หัก ณ ที่จ่าย (WHT)</div>
              <b className={clsx("tabular-nums", src.whtAmount > 0 ? "text-rose-600" : "text-slate-600")}>
                ฿{money(src.whtAmount)}
              </b>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">จ่ายสุทธิ</div>
              <b className="tabular-nums text-emerald-700">฿{money(netPaid)}</b>
            </div>
          </div>

          {/* ข้อมูลการโอนเงินจริง */}
          {paidPayments.map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-[11px]"
            >
              <div>
                <b className="text-emerald-800">{p.paymentNo}</b> · {PAYMENT_METHOD[p.method] ?? p.method}
                {p.paymentChannel ? ` (${p.paymentChannel})` : ""}
              </div>
              <div className="font-mono text-emerald-900">
                Ref: <b>{p.bankRef || "-"}</b> · {thDateTime(p.paidAt)}
              </div>
            </div>
          ))}

          {/* เอกสารแนบ & สลิป (แยกประเภทชัดเจน: สลิปโอนเงิน + ใบเสร็จรับเงิน/ใบกำกับภาษี) */}
          <div className="space-y-1.5 pt-0.5 text-[11px]">
            <div className="inline-flex items-center gap-1 font-semibold text-slate-600">
              <Paperclip size={12} /> เอกสารแนบ & สลิปหลักฐาน:
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(() => {
                const slipNamesInAtt = new Set(
                  src.attachments.filter((a) => a.fileType === "PAYMENT_PROOF").map((a) => a.fileName),
                );
                const extraSlips = paidPayments
                  .filter((p) => p.proofFileName && !slipNamesInAtt.has(p.proofFileName))
                  .map((p) => ({
                    id: `pay-slip-${p.id}`,
                    fileName: p.proofFileName!,
                    fileType: "PAYMENT_PROOF",
                    url: null as string | null,
                  }));
                const allAtts = [...extraSlips, ...src.attachments];
                if (allAtts.length === 0) {
                  return <span className="text-slate-400">ไม่มีไฟล์แนบระดับเอกสาร</span>;
                }
                return allAtts.map((att) => {
                  const isSlip = att.fileType === "PAYMENT_PROOF";
                  return (
                    <span
                      key={att.id}
                      className={clsx(
                        "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1",
                        isSlip
                          ? "border-emerald-200 bg-emerald-50/80"
                          : "border-slate-200 bg-white",
                      )}
                    >
                      <span
                        className={clsx(
                          "rounded px-1.5 py-0.5 text-[10px] font-bold",
                          isSlip
                            ? "bg-emerald-600 text-white"
                            : "bg-brand-50 text-brand-700",
                        )}
                      >
                        {FILE_TYPE_LABEL[att.fileType] ?? att.fileType}
                      </span>
                      <span className="font-medium text-slate-800">{att.fileName}</span>
                      {att.url && att.url.startsWith("data:image") && (
                        <button
                          type="button"
                          onClick={() => onPreviewImg({ title: att.fileName, url: att.url! })}
                          className="inline-flex items-center gap-0.5 font-semibold text-brand-700 hover:underline"
                        >
                          <ImageIcon size={11} /> ดูรูป
                        </button>
                      )}
                    </span>
                  );
                });
              })()}
            </div>
          </div>
        </div>
      </div>

      {/* 3. ตารางรายการย่อยทางบัญชี (ตัดคอลัมน์สถานะ/กำหนดวันเสร็จออก เหลือเฉพาะข้อมูลผังบัญชีและภาษี) */}
      <div>
        <div className="mb-1.5 text-xs font-bold text-slate-700">
          รายการย่อยตามเอกสารต้นทาง ({src.items.length} รายการ)
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px]">
              <tr>
                <th className="px-3 py-2 w-12">ลำดับ</th>
                <th className="px-3 py-2">เลขที่เอกสาร</th>
                <th className="px-3 py-2">รายการค่าใช้จ่าย</th>
                <th className="px-3 py-2">รหัสผังบัญชี</th>
                <th className="px-3 py-2">ชื่อบัญชีแยกประเภท</th>
                <th className="px-3 py-2 text-right">ก่อน VAT</th>
                <th className="px-3 py-2 text-right">VAT</th>
                <th className="px-3 py-2 text-right">รวมสุทธิ (บาท)</th>
                <th className="px-3 py-2">บิลแนบ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {src.items.map((it) => (
                <tr key={it.id} className="hover:bg-slate-50/60">
                  <td className="px-3 py-2 text-slate-500">{it.lineNo}</td>
                  <td className="px-3 py-2 font-semibold text-brand-700">{it.docNo}</td>
                  <td className="px-3 py-2 font-medium text-slate-800">{it.description}</td>
                  <td className="px-3 py-2 font-mono font-semibold text-brand-700">
                    {it.expenseCode || "-"}
                  </td>
                  <td className="px-3 py-2 text-slate-600">{it.expenseAccountName || "-"}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-slate-600">
                    ฿{money(it.preVatAmount || it.amount)}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums text-slate-500">
                    {it.vatAmount > 0 ? `฿${money(it.vatAmount)}` : "-"}
                  </td>
                  <td className="px-3 py-2 text-right font-bold tabular-nums text-slate-800">
                    ฿{money(it.amount)}
                  </td>
                  <td className="px-3 py-2">
                    {it.attachmentName ? (
                      it.attachmentUrl && it.attachmentUrl.startsWith("data:image") ? (
                        <button
                          type="button"
                          onClick={() =>
                            onPreviewImg({ title: it.attachmentName!, url: it.attachmentUrl! })
                          }
                          className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
                        >
                          ✓ {it.attachmentName}
                        </button>
                      ) : (
                        <span className="font-medium text-emerald-700">✓ {it.attachmentName}</span>
                      )
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function GeneralLedgerClient({
  lines,
  vouchers,
  drilldowns,
}: {
  lines: GlLine[];
  vouchers: GlVoucher[];
  drilldowns: Record<string, GlDrilldownSource>;
}) {
  const [tab, setTab] = useState<ViewTab>("LEDGER");
  const [selectedAccount, setSelectedAccount] = useState<string>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [q, setQ] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // แถวที่คลิกกางออกดูรายละเอียดบัญชี (Inline Drill-down)
  const [openLineId, setOpenLineId] = useState<string | null>(null);
  const [openVoucherNo, setOpenVoucherNo] = useState<string | null>(null);
  const [previewImg, setPreviewImg] = useState<{ title: string; url: string } | null>(null);

  const voucherMap = useMemo(
    () => Object.fromEntries(vouchers.map((v) => [v.voucherNo, v])),
    [vouchers],
  );

  // สกัดงวดเดือนที่มีข้อมูลจริงใน GL
  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    for (const l of lines) {
      const d = new Date(l.postingDate);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      set.add(ym);
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [lines]);

  const activeMonth = useMemo(() => {
    if (!dateFrom || !dateTo) return "";
    return (
      availableMonths.find((ym) => {
        const r = monthRange(ym);
        return r.from === dateFrom && r.to === dateTo;
      }) ?? "CUSTOM"
    );
  }, [availableMonths, dateFrom, dateTo]);

  const onSelectMonth = (ym: string) => {
    if (!ym) {
      setDateFrom("");
      setDateTo("");
      return;
    }
    const r = monthRange(ym);
    setDateFrom(r.from);
    setDateTo(r.to);
  };

  // 1) กรองตามช่วงวันที่ (งวดบัญชี)
  const periodLines = useMemo(() => {
    const fromTs = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null;
    const toTs = dateTo ? new Date(`${dateTo}T23:59:59`).getTime() : null;
    if (fromTs === null && toTs === null) return lines;
    return lines.filter((l) => {
      const ts = new Date(l.postingDate).getTime();
      if (fromTs !== null && ts < fromTs) return false;
      if (toTs !== null && ts > toTs) return false;
      return true;
    });
  }, [lines, dateFrom, dateTo]);

  const periodAccounts = useMemo(() => summarizeAccountsFromLines(periodLines), [periodLines]);

  const filteredAccounts = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return periodAccounts.filter((a) => {
      if (categoryFilter !== "ALL" && a.category !== categoryFilter) return false;
      if (needle && tab === "TRIAL_BALANCE") {
        const hay = `${a.accountCode} ${a.accountName}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [periodAccounts, categoryFilter, q, tab]);

  // 2) กรองรายการบรรทัด GL สำหรับตารางสมุดบัญชีแยกประเภท
  const filteredLines = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return periodLines.filter((l) => {
      if (categoryFilter !== "ALL" && l.category !== categoryFilter) return false;
      if (selectedAccount !== "ALL" && tab === "LEDGER" && l.accountCode !== selectedAccount) {
        return false;
      }
      if (needle) {
        const hay = `${l.voucherNo} ${l.accountCode} ${l.accountName} ${l.requestNo} ${l.beneficiaryName} ${l.description} ${l.departmentName} ${l.docRef}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [periodLines, categoryFilter, selectedAccount, tab, q]);

  // คำนวณยอดคงเหลือสะสม (Running Balance) ต่อบัญชี
  const ledgerRowsWithBalance = useMemo(() => {
    const runningByAcc = new Map<string, number>();
    return filteredLines.map((l) => {
      const info = classifyAccount(l.accountCode);
      const prev = runningByAcc.get(l.accountCode) ?? 0;
      const delta = info.normalBalance === "DEBIT" ? l.debit - l.credit : l.credit - l.debit;
      const next = Math.round((prev + delta) * 100) / 100;
      runningByAcc.set(l.accountCode, next);
      return { ...l, runningBalance: next, normalBalance: info.normalBalance };
    });
  }, [filteredLines]);

  const filteredVouchers = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const fromTs = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null;
    const toTs = dateTo ? new Date(`${dateTo}T23:59:59`).getTime() : null;

    return vouchers.filter((v) => {
      const ts = new Date(v.postingDate).getTime();
      if (fromTs !== null && ts < fromTs) return false;
      if (toTs !== null && ts > toTs) return false;
      if (categoryFilter !== "ALL" && !v.lines.some((l) => l.category === categoryFilter)) {
        return false;
      }
      if (selectedAccount !== "ALL" && !v.lines.some((l) => l.accountCode === selectedAccount)) {
        return false;
      }
      if (needle) {
        const hay = `${v.voucherNo} ${v.requestNo} ${v.beneficiaryName} ${v.summary} ${v.lines
          .map((l) => `${l.accountCode} ${l.accountName} ${l.description}`)
          .join(" ")}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [vouchers, categoryFilter, selectedAccount, dateFrom, dateTo, q]);

  const periodTotalDebit = useMemo(
    () => Math.round(periodLines.reduce((s, l) => s + l.debit, 0) * 100) / 100,
    [periodLines],
  );
  const periodTotalCredit = useMemo(
    () => Math.round(periodLines.reduce((s, l) => s + l.credit, 0) * 100) / 100,
    [periodLines],
  );

  const visibleDebit = useMemo(
    () => Math.round(filteredLines.reduce((s, l) => s + l.debit, 0) * 100) / 100,
    [filteredLines],
  );
  const visibleCredit = useMemo(
    () => Math.round(filteredLines.reduce((s, l) => s + l.credit, 0) * 100) / 100,
    [filteredLines],
  );

  const activeAccountObj = periodAccounts.find((a) => a.accountCode === selectedAccount) ?? null;

  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;

  const exportCsv = () => {
    const periodTag =
      dateFrom || dateTo ? `${dateFrom || "start"}_${dateTo || "end"}` : "all-periods";
    let filename = "";
    let csvLines: string[] = [];

    if (tab === "TRIAL_BALANCE") {
      filename = `trial-balance-${periodTag}.csv`;
      const headers = [
        "รหัสบัญชี",
        "ชื่อบัญชีแยกประเภท",
        "หมวดบัญชี",
        "จำนวนรายการ",
        "เดบิตสะสม (Dr.)",
        "เครดิตสะสม (Cr.)",
        "คงเหลือเดบิต",
        "คงเหลือเครดิต",
      ];
      csvLines = [
        headers.join(","),
        ...filteredAccounts.map((a) =>
          [
            a.accountCode,
            esc(a.accountName),
            esc(CATEGORY_META[a.category].label),
            a.entryCount,
            a.totalDebit.toFixed(2),
            a.totalCredit.toFixed(2),
            a.endingDebit.toFixed(2),
            a.endingCredit.toFixed(2),
          ].join(","),
        ),
      ];
    } else if (tab === "JOURNAL") {
      filename = `journal-entries-${periodTag}.csv`;
      const headers = [
        "วันที่ลงบัญชี",
        "เลขที่ใบสำคัญ",
        "ประเภท",
        "เลขที่ Request",
        "รหัสบัญชี",
        "ชื่อบัญชี",
        "ผู้รับเงิน/คู่ค้า",
        "คำอธิบายรายการ",
        "เดบิต (Dr.)",
        "เครดิต (Cr.)",
      ];
      csvLines = [
        headers.join(","),
        ...filteredVouchers.flatMap((v) =>
          v.lines.map((l) =>
            [
              thDate(v.postingDate),
              v.voucherNo,
              v.voucherType,
              v.requestNo,
              l.accountCode,
              esc(l.accountName),
              esc(v.beneficiaryName),
              esc(l.description),
              l.debit.toFixed(2),
              l.credit.toFixed(2),
            ].join(","),
          ),
        ),
      ];
    } else {
      const accTag = selectedAccount === "ALL" ? "all-accounts" : selectedAccount;
      filename = `general-ledger-${accTag}-${periodTag}.csv`;
      const headers = [
        "วันที่ลงบัญชี",
        "เลขที่ใบสำคัญ",
        "ประเภท",
        "รหัสบัญชี",
        "ชื่อบัญชี",
        "เลขที่คำขอ (Request)",
        "เอกสารอ้างอิง",
        "ผู้รับเงิน/คู่ค้า",
        "แผนก",
        "คำอธิบายรายการ",
        "เดบิต (Dr.)",
        "เครดิต (Cr.)",
        "ยอดคงเหลือสะสม",
      ];
      csvLines = [
        headers.join(","),
        ...ledgerRowsWithBalance.map((r) =>
          [
            thDate(r.postingDate),
            r.voucherNo,
            r.voucherType,
            r.accountCode,
            esc(r.accountName),
            r.requestNo,
            esc(r.docRef),
            esc(r.beneficiaryName),
            esc(r.departmentName),
            esc(r.description),
            r.debit.toFixed(2),
            r.credit.toFixed(2),
            r.runningBalance.toFixed(2),
          ].join(","),
        ),
      ];
    }

    const blob = new Blob(["\uFEFF" + csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportLabel =
    tab === "TRIAL_BALANCE"
      ? "ส่งออกงบทดลอง CSV"
      : tab === "JOURNAL"
        ? "ส่งออกสมุดรายวัน CSV"
        : "ส่งออกบัญชีแยกประเภท CSV";

  const colCount = selectedAccount === "ALL" ? 9 : 8;

  return (
    <div className="space-y-4">
      {/* KPI สรุปภาพรวมบัญชีแยกประเภทตามงวดที่เลือก */}
      <div className="gl-kpi-grid">
        <div className="card px-4 py-3">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>ผังบัญชีที่เคลื่อนไหว</span>
            <BookOpen size={14} className="text-brand-600" />
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="text-xl font-bold text-slate-800">{periodAccounts.length} บัญชี</span>
            <span className="text-[11px] text-slate-400">{periodLines.length} รายการ GL</span>
          </div>
        </div>

        <div className="card px-4 py-3">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>ใบสำคัญ (PV / JV)</span>
            <FileText size={14} className="text-brand-600" />
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="text-xl font-bold text-slate-800">{filteredVouchers.length} ใบ</span>
            <span className="text-[11px] text-slate-400">
              PV {filteredVouchers.filter((v) => v.voucherType === "PV").length} · JV{" "}
              {filteredVouchers.filter((v) => v.voucherType === "JV").length}
            </span>
          </div>
        </div>

        <div className="card px-4 py-3">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>เดบิตสะสมประจำงวด (Dr.)</span>
            <Scale size={14} className="text-brand-600" />
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="text-xl font-bold text-brand-700 tabular-nums">
              ฿{money(periodTotalDebit)}
            </span>
            <span className="text-[11px] text-slate-400">Double-Entry</span>
          </div>
        </div>

        <div className="card px-4 py-3">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>เครดิตสะสมประจำงวด (Cr.)</span>
            <CheckCircle2 size={14} className="text-emerald-600" />
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="text-xl font-bold text-emerald-700 tabular-nums">
              ฿{money(periodTotalCredit)}
            </span>
            <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
              {periodTotalDebit === periodTotalCredit ? "✓ Dr = Cr" : "ตรวจสอบยอด"}
            </span>
          </div>
        </div>
      </div>

      {/* แถบสลับมุมมอง + เลือกงวดเดือน + ตัวกรองผังบัญชี + ปุ่ม Export CSV */}
      <div className="card space-y-2.5 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setTab("LEDGER")}
              className={clsx(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition",
                tab === "LEDGER" ? "bg-navy-800 text-white shadow-xs" : "text-slate-600 hover:text-slate-900",
              )}
            >
              <BookOpen size={13} />
              <span>สมุดบัญชีแยกประเภท ({ledgerRowsWithBalance.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("JOURNAL")}
              className={clsx(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition",
                tab === "JOURNAL" ? "bg-navy-800 text-white shadow-xs" : "text-slate-600 hover:text-slate-900",
              )}
            >
              <FileText size={13} />
              <span>สมุดรายวันทั่วไป ({filteredVouchers.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("TRIAL_BALANCE")}
              className={clsx(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition",
                tab === "TRIAL_BALANCE"
                  ? "bg-navy-800 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900",
              )}
            >
              <FileSpreadsheet size={13} />
              <span>งบทดลอง</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs">
              <Calendar size={13} className="text-brand-600" />
              <span className="font-semibold text-slate-600">งวดเดือน:</span>
              <button
                type="button"
                onClick={() => onSelectMonth("")}
                className={clsx(
                  "rounded px-2 py-0.5 text-[11px] font-semibold transition",
                  !dateFrom && !dateTo ? "bg-navy-800 text-white" : "text-slate-600 hover:bg-white",
                )}
              >
                ทั้งหมด
              </button>
              {availableMonths.map((ym) => (
                <button
                  key={ym}
                  type="button"
                  onClick={() => onSelectMonth(ym)}
                  className={clsx(
                    "rounded px-2 py-0.5 text-[11px] font-semibold transition",
                    activeMonth === ym ? "bg-navy-800 text-white" : "text-slate-600 hover:bg-white",
                  )}
                >
                  {monthLabel(ym)}
                </button>
              ))}
            </div>

            <button type="button" onClick={exportCsv} className="btn-primary py-1.5 text-xs">
              <Download size={13} /> {exportLabel}
            </button>
          </div>
        </div>

        {/* ตัวกรอง: ค้นหา + หมวดบัญชี + เลือกผังบัญชี + ช่วงวันที่ */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-56 flex-1">
            <Search size={14} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ค้นหารหัสบัญชี, ชื่อบัญชี, PV/JV, เลขที่ Request, ผู้รับเงิน..."
              className="input py-1.5 pl-8 text-xs"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setSelectedAccount("ALL");
            }}
            className="input w-44 py-1.5 text-xs"
            aria-label="หมวดบัญชี"
          >
            <option value="ALL">ทุกหมวดผังบัญชี</option>
            <option value="ASSET">หมวด 1 — สินทรัพย์</option>
            <option value="LIABILITY">หมวด 2 — หนี้สิน</option>
            <option value="COST">หมวด 5 — ต้นทุน</option>
            <option value="EXPENSE">หมวด 6 — ค่าใช้จ่าย</option>
          </select>

          <select
            value={selectedAccount}
            onChange={(e) => setSelectedAccount(e.target.value)}
            className="input w-60 py-1.5 text-xs font-medium"
            aria-label="เลือกผังบัญชี"
          >
            <option value="ALL">ผังบัญชีทั้งหมด ({filteredAccounts.length} บัญชี)</option>
            {filteredAccounts.map((acc) => (
              <option key={acc.accountCode} value={acc.accountCode}>
                {acc.accountCode} · {acc.accountName} (฿{money(Math.abs(acc.netBalance), 0)})
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="input w-36 py-1.5 text-xs"
              aria-label="ตั้งแต่วันที่"
            />
            <span className="text-xs text-slate-400">ถึง</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="input w-36 py-1.5 text-xs"
              aria-label="ถึงวันที่"
            />
            {(q || categoryFilter !== "ALL" || dateFrom || dateTo || selectedAccount !== "ALL") && (
              <button
                type="button"
                onClick={() => {
                  setQ("");
                  setCategoryFilter("ALL");
                  setSelectedAccount("ALL");
                  setDateFrom("");
                  setDateTo("");
                }}
                className="btn-outline py-1.5 text-xs"
              >
                ล้างตัวกรอง
              </button>
            )}
          </div>
        </div>
      </div>

      {/* TAB 1: สมุดบัญชีแยกประเภท (กางเต็มจอ 100% + กางดูเฉพาะข้อมูลเกี่ยวกับบัญชีแยกประเภท) */}
      {tab === "LEDGER" && (
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-5 py-3">
            <div>
              {activeAccountObj ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-navy-800 px-2 py-0.5 font-mono text-xs font-bold text-white">
                    {activeAccountObj.accountCode}
                  </span>
                  <span className="text-sm font-bold text-slate-800">{activeAccountObj.accountName}</span>
                  <span
                    className={clsx(
                      "rounded border px-2 py-0.5 text-[11px] font-semibold",
                      CATEGORY_META[activeAccountObj.category].badgeClass,
                    )}
                  >
                    {CATEGORY_META[activeAccountObj.category].label}
                  </span>
                  <span className="text-xs text-slate-500">
                    · ด้านปกติ <b>{activeAccountObj.normalBalance === "DEBIT" ? "Dr." : "Cr."}</b> · คงเหลือสุทธิ{" "}
                    <b className="text-brand-700">฿{money(Math.abs(activeAccountObj.netBalance))}</b>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedAccount("ALL")}
                    className="inline-flex items-center gap-1 rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-300"
                  >
                    <X size={11} /> แสดงทุกบัญชีรวม
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-slate-800">
                    สมุดบัญชีแยกประเภท — แสดงทุกบัญชีรวม ({ledgerRowsWithBalance.length} รายการ)
                  </span>
                  <span className="text-xs text-slate-500">
                    · คลิกที่แถวรายการเพื่อกางดูคู่บัญชี (Dr./Cr.) ข้อมูลภาษี และสลิป/ใบเสร็จด้านล่าง
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/70">
                <tr>
                  <th className="th w-10">ลำดับ</th>
                  <th className="th">วันที่</th>
                  <th className="th">เลขที่ใบสำคัญ</th>
                  <th className="th">อ้างอิง Request</th>
                  {selectedAccount === "ALL" && <th className="th">รหัส / ชื่อบัญชี</th>}
                  <th className="th">คำอธิบายรายการ / ผู้รับเงิน</th>
                  <th className="th text-right">เดบิต (Dr.)</th>
                  <th className="th text-right">เครดิต (Cr.)</th>
                  <th className="th text-right">คงเหลือสะสม</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ledgerRowsWithBalance.length === 0 ? (
                  <tr>
                    <td colSpan={colCount} className="p-10 text-center text-slate-400">
                      ไม่พบรายการบัญชีแยกประเภทตามเงื่อนไขที่เลือก
                    </td>
                  </tr>
                ) : (
                  ledgerRowsWithBalance.map((r, i) => {
                    const isOpen = openLineId === r.id;
                    const src = drilldowns[r.requestId];
                    const voucher = voucherMap[r.voucherNo];
                    return (
                      <Fragment key={r.id}>
                        <tr
                          onClick={() => setOpenLineId(isOpen ? null : r.id)}
                          className={clsx(
                            "cursor-pointer transition hover:bg-slate-50",
                            isOpen && "bg-brand-50/50",
                          )}
                        >
                          <td className="td text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                              {i + 1}
                            </span>
                          </td>
                          <td className="td text-slate-600">{thDate(r.postingDate)}</td>
                          <td className="td">
                            <span
                              className={clsx(
                                "inline-flex items-center rounded px-1.5 py-0.5 font-mono text-[11px] font-bold",
                                r.voucherType === "PV"
                                  ? "bg-blue-50 text-brand-700"
                                  : "bg-amber-50 text-amber-800",
                              )}
                            >
                              {r.voucherNo}
                            </span>
                          </td>
                          <td className="td">
                            <span className="font-bold text-brand-700">{r.requestNo}</span>
                            <div className="text-[11px] text-slate-400">{r.sourceName}</div>
                          </td>
                          {selectedAccount === "ALL" && (
                            <td className="td" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                onClick={() => setSelectedAccount(r.accountCode)}
                                className="font-mono font-bold text-brand-700 hover:underline"
                                title="คลิกเพื่อกรองเฉพาะรหัสบัญชีนี้"
                              >
                                {r.accountCode}
                              </button>
                              <div className="text-[11px] text-slate-600">{r.accountName}</div>
                            </td>
                          )}
                          <td className="td">
                            <div className="font-medium text-slate-800">{r.description}</div>
                            <div className="text-[11px] text-slate-400">
                              {r.beneficiaryName} · แผนก{r.departmentName}
                            </div>
                          </td>
                          <td className="td text-right font-semibold tabular-nums text-brand-700">
                            {r.debit > 0 ? `฿${money(r.debit)}` : "-"}
                          </td>
                          <td className="td text-right font-semibold tabular-nums text-emerald-700">
                            {r.credit > 0 ? `฿${money(r.credit)}` : "-"}
                          </td>
                          <td className="td text-right font-bold tabular-nums text-slate-800">
                            ฿{money(Math.abs(r.runningBalance))}{" "}
                            <span className="text-[10px] font-normal text-slate-400">
                              ({r.runningBalance >= 0
                                ? r.normalBalance === "DEBIT"
                                  ? "Dr"
                                  : "Cr"
                                : r.normalBalance === "DEBIT"
                                  ? "Cr"
                                  : "Dr"})
                            </span>
                          </td>
                        </tr>
                        {isOpen && src && (
                          <tr className="bg-slate-50/70">
                            <td colSpan={colCount} className="p-4">
                              <GlInlineDetailCard
                                voucher={voucher}
                                src={src}
                                activeLineId={r.id}
                                onSelectAccount={(code) => setSelectedAccount(code)}
                                onPreviewImg={setPreviewImg}
                              />
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })
                )}
              </tbody>
              {ledgerRowsWithBalance.length > 0 && (
                <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-bold text-slate-800">
                  <tr>
                    <td colSpan={selectedAccount === "ALL" ? 6 : 5} className="td text-right">
                      รวมยอดตามตาราง ({ledgerRowsWithBalance.length} รายการ):
                    </td>
                    <td className="td text-right tabular-nums text-brand-700">฿{money(visibleDebit)}</td>
                    <td className="td text-right tabular-nums text-emerald-700">฿{money(visibleCredit)}</td>
                    <td className="td text-right tabular-nums">
                      {selectedAccount !== "ALL" && activeAccountObj
                        ? `฿${money(Math.abs(visibleDebit - visibleCredit))}`
                        : "✓ สมดุล"}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: สมุดรายวันทั่วไป (Journal Entries) */}
      {tab === "JOURNAL" && (
        <div className="space-y-4">
          {filteredVouchers.length === 0 ? (
            <div className="card p-10 text-center text-xs text-slate-400">
              ไม่พบใบสำคัญลงบัญชีตามเงื่อนไขที่เลือก
            </div>
          ) : (
            filteredVouchers.map((v) => {
              const src = drilldowns[v.requestId];
              const isOpen = openVoucherNo === v.voucherNo;
              return (
                <div key={v.voucherNo} className="card overflow-hidden border border-slate-200">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-5 py-3">
                    <div className="flex flex-wrap items-center gap-2.5 text-xs">
                      <span
                        className={clsx(
                          "rounded-lg px-2.5 py-1 font-mono font-bold text-white",
                          v.voucherType === "PV" ? "bg-navy-800" : "bg-amber-700",
                        )}
                      >
                        {v.voucherNo}
                      </span>
                      <span className="font-bold text-slate-800">{v.summary}</span>
                      <span className="text-slate-400">· วันที่ลงบัญชี {thDate(v.postingDate)}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setOpenVoucherNo(isOpen ? null : v.voucherNo)}
                        className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-700 hover:bg-brand-100"
                      >
                        {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                        <span>{v.requestNo} · ดูข้อมูลภาษี/สลิป/บิลต้นทาง</span>
                      </button>
                      <Link
                        href={`/requests/${v.requestId}/voucher`}
                        className="btn-outline py-1 text-[11px]"
                      >
                        <Printer size={12} /> พิมพ์ใบสำคัญจ่าย
                      </Link>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-100 bg-white">
                        <tr>
                          <th className="th w-36">รหัสบัญชี</th>
                          <th className="th">ชื่อบัญชีแยกประเภท</th>
                          <th className="th">คำอธิบายรายการ</th>
                          <th className="th w-36 text-right">เดบิต (Dr.)</th>
                          <th className="th w-36 text-right">เครดิต (Cr.)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {v.lines.map((l) => (
                          <tr key={l.id} className="hover:bg-slate-50/70">
                            <td className="td font-mono font-bold text-brand-700">{l.accountCode}</td>
                            <td className="td">
                              <span className={clsx("font-semibold", l.credit > 0 && "pl-5 text-slate-700")}>
                                {l.credit > 0 ? `Cr. ${l.accountName}` : `Dr. ${l.accountName}`}
                              </span>
                            </td>
                            <td className="td text-slate-600">{l.description}</td>
                            <td className="td text-right font-semibold tabular-nums text-brand-700">
                              {l.debit > 0 ? `฿${money(l.debit)}` : "-"}
                            </td>
                            <td className="td text-right font-semibold tabular-nums text-emerald-700">
                              {l.credit > 0 ? `฿${money(l.credit)}` : "-"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="border-t border-slate-200 bg-slate-50/70 font-bold">
                        <tr>
                          <td colSpan={3} className="td text-right text-slate-600">
                            รวมใบสำคัญ {v.voucherNo} ({v.beneficiaryName}):
                          </td>
                          <td className="td text-right tabular-nums text-brand-700">฿{money(v.totalDebit)}</td>
                          <td className="td text-right tabular-nums text-emerald-700">฿{money(v.totalCredit)}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  {isOpen && src && (
                    <div className="border-t border-slate-200 bg-slate-50/70 p-4">
                      <GlInlineDetailCard
                        src={src}
                        onSelectAccount={(code) => {
                          setSelectedAccount(code);
                          setTab("LEDGER");
                        }}
                        onPreviewImg={setPreviewImg}
                      />
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 3: งบทดลอง (Trial Balance) */}
      {tab === "TRIAL_BALANCE" && (
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-5 py-3.5">
            <div>
              <h2 className="text-sm font-bold text-slate-800">
                งบทดลอง (Trial Balance)
                {(dateFrom || dateTo) && (
                  <span className="ml-2 text-xs font-normal text-brand-700">
                    ({dateFrom ? thDate(dateFrom) : "..."} – {dateTo ? thDate(dateTo) : "..."})
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-500">
                สรุปยอดเดบิต-เครดิตสะสมและยอดคงเหลือสุทธิแยกตามรหัสผังบัญชี (คลิกรหัสบัญชีเพื่อดูแยกประเภท)
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              ✓ ยอดรวมเดบิต เท่ากับ เครดิต (฿{money(periodTotalDebit)})
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th className="th">รหัสบัญชี</th>
                  <th className="th">ชื่อบัญชีแยกประเภท</th>
                  <th className="th">หมวดบัญชี</th>
                  <th className="th text-center">รายการ</th>
                  <th className="th text-right">เดบิตสะสม (Dr.)</th>
                  <th className="th text-right">เครดิตสะสม (Cr.)</th>
                  <th className="th text-right">คงเหลือเดบิต</th>
                  <th className="th text-right">คงเหลือเครดิต</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAccounts.map((acc) => {
                  const meta = CATEGORY_META[acc.category];
                  return (
                    <tr key={acc.accountCode} className="hover:bg-slate-50">
                      <td className="td font-mono font-bold text-brand-700">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAccount(acc.accountCode);
                            setTab("LEDGER");
                          }}
                          className="hover:underline"
                        >
                          {acc.accountCode}
                        </button>
                      </td>
                      <td className="td font-medium text-slate-800">{acc.accountName}</td>
                      <td className="td">
                        <span className={clsx("rounded border px-2 py-0.5 text-[11px] font-semibold", meta.badgeClass)}>
                          {meta.label}
                        </span>
                      </td>
                      <td className="td text-center tabular-nums text-slate-500">{acc.entryCount}</td>
                      <td className="td text-right tabular-nums">
                        {acc.totalDebit > 0 ? `฿${money(acc.totalDebit)}` : "-"}
                      </td>
                      <td className="td text-right tabular-nums">
                        {acc.totalCredit > 0 ? `฿${money(acc.totalCredit)}` : "-"}
                      </td>
                      <td className="td text-right font-bold tabular-nums text-brand-700">
                        {acc.endingDebit > 0 ? `฿${money(acc.endingDebit)}` : "-"}
                      </td>
                      <td className="td text-right font-bold tabular-nums text-emerald-700">
                        {acc.endingCredit > 0 ? `฿${money(acc.endingCredit)}` : "-"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-bold text-slate-800">
                <tr>
                  <td colSpan={4} className="td text-right">
                    รวมทั้งหมด ({filteredAccounts.length} ผังบัญชี):
                  </td>
                  <td className="td text-right tabular-nums">
                    ฿{money(filteredAccounts.reduce((s, a) => s + a.totalDebit, 0))}
                  </td>
                  <td className="td text-right tabular-nums">
                    ฿{money(filteredAccounts.reduce((s, a) => s + a.totalCredit, 0))}
                  </td>
                  <td className="td text-right tabular-nums text-brand-700">
                    ฿{money(filteredAccounts.reduce((s, a) => s + a.endingDebit, 0))}
                  </td>
                  <td className="td text-right tabular-nums text-emerald-700">
                    ฿{money(filteredAccounts.reduce((s, a) => s + a.endingCredit, 0))}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* Modal Preview ภาพสลิป / ใบเสร็จ */}
      {previewImg && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/70 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="truncate text-xs font-bold text-slate-800">{previewImg.title}</h4>
              <button type="button" onClick={() => setPreviewImg(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-center">
              <img
                src={previewImg.url}
                alt={previewImg.title}
                className="mx-auto max-h-96 rounded-lg border border-slate-200 object-contain"
              />
              <button type="button" onClick={() => setPreviewImg(null)} className="btn-primary w-full py-1.5 text-xs">
                ปิดภาพ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
