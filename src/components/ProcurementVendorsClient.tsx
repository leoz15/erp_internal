"use client";

import { useState, useTransition } from "react";
import { Plus, X } from "lucide-react";
import { actionCreateVendor } from "@/app/procurement/actions";

export type VendorRow = {
  id: string;
  code: string;
  name: string;
  taxId: string | null;
  contactName: string | null;
  phone: string | null;
  email: string | null;
  creditDays: number;
  bankName: string | null;
  bankAccountNo: string | null;
  _count: { purchaseOrders: number; quotations: number };
};

export function ProcurementVendorsClient({ rows }: { rows: VendorRow[] }) {
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [taxId, setTaxId] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [creditDays, setCreditDays] = useState("30");
  const [bankName, setBankName] = useState("กสิกรไทย");
  const [bankAccountNo, setBankAccountNo] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const onSave = () => {
    setError(null);
    startTransition(async () => {
      const res = await actionCreateVendor({
        name,
        taxId,
        contactName,
        phone,
        email,
        creditDays: Number(creditDays) || 30,
        bankName,
        bankAccountNo,
      });
      if (!res.ok) setError(res.error);
      else {
        setShowAdd(false);
        setName("");
        setTaxId("");
        setContactName("");
        setPhone("");
        setEmail("");
        setBankAccountNo("");
        setFeedback(res.message || "เพิ่มผู้ขายเรียบร้อย");
      }
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-xs text-slate-500">ทั้งหมด {rows.length} ราย</div>
        <button type="button" onClick={() => setShowAdd(true)} className="btn-primary py-1.5 text-xs">
          <Plus size={14} /> เพิ่มผู้ขายใหม่ (Vendor)
        </button>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr>
              <th className="th">รหัสผู้ขาย</th>
              <th className="th">ชื่อผู้ขาย / บริษัท</th>
              <th className="th">เลขผู้เสียภาษี</th>
              <th className="th">ผู้ติดต่อ / โทรศัพท์</th>
              <th className="th text-center">เครดิต (วัน)</th>
              <th className="th">ธนาคาร / เลขบัญชีรับโอน</th>
              <th className="th text-center">ประวัติ PO</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((v) => (
              <tr key={v.id} className="hover:bg-slate-50">
                <td className="td font-mono font-bold text-brand-700">{v.code}</td>
                <td className="td font-medium text-slate-800">{v.name}</td>
                <td className="td font-mono text-slate-500">{v.taxId || "-"}</td>
                <td className="td">
                  <div>{v.contactName || "-"}</div>
                  <div className="text-[11px] text-slate-400">{v.phone || v.email || ""}</div>
                </td>
                <td className="td text-center tabular-nums">{v.creditDays}</td>
                <td className="td">
                  <div>{v.bankName || "-"}</div>
                  <div className="font-mono text-[11px] text-slate-500">{v.bankAccountNo || "-"}</div>
                </td>
                <td className="td text-center tabular-nums">{v._count.purchaseOrders} ใบ</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-800">เพิ่มทะเบียนผู้ขายใหม่ (Vendor)</h3>
              <button type="button" onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block font-semibold text-slate-700">ชื่อบริษัท / ผู้ขาย *</label>
                <input value={name} onChange={(e) => setName(e.target.value)} className="input text-xs" />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">เลขประจำตัวผู้เสียภาษี</label>
                <input value={taxId} onChange={(e) => setTaxId(e.target.value)} className="input text-xs" />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">เครดิตเทอม (วัน)</label>
                <input type="number" min="0" value={creditDays} onChange={(e) => setCreditDays(e.target.value)} className="input text-xs" />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">ชื่อผู้ติดต่อ</label>
                <input value={contactName} onChange={(e) => setContactName(e.target.value)} className="input text-xs" />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">เบอร์โทรศัพท์</label>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} className="input text-xs" />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">ธนาคารรับโอน</label>
                <input value={bankName} onChange={(e) => setBankName(e.target.value)} className="input text-xs" />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">เลขที่บัญชี</label>
                <input value={bankAccountNo} onChange={(e) => setBankAccountNo(e.target.value)} className="input text-xs" />
              </div>
              <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
                <button type="button" onClick={() => setShowAdd(false)} className="btn-outline">
                  ยกเลิก
                </button>
                <button type="button" disabled={pending || !name.trim()} onClick={onSave} className="btn-primary">
                  บันทึกผู้ขาย
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
