"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { actionUpdateSourceCallback } from "@/app/actions";
import { isoDate } from "@/lib/format";

type Source = { id: string; code: string; name: string; apiKey: string; callbackUrl: string | null };

export function ApiSimulator({ sources }: { sources: Source[] }) {
  const router = useRouter();
  const [sourceCode, setSourceCode] = useState(sources[0]?.code ?? "PETTY_CASH");
  const [requester, setRequester] = useState("กันต์ กันตพล");
  const [dept, setDept] = useState("SYSTEM");
  const [beneficiary, setBeneficiary] = useState("นาย กฤษดา ท่านองค์ (ตั้ม)");
  const [amount, setAmount] = useState("1500");
  const [desc, setDesc] = useState("ค่าเดินทางติดต่อราชการ");
  const [result, setResult] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const sendTestRequest = async () => {
    setResult(null);
    const res = await fetch("/api/v1/requests", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        source_module: sourceCode,
        source_request_id: `${sourceCode}-${Date.now().toString().slice(-5)}`,
        requester,
        department: dept,
        expense_type: sources.find((s) => s.code === sourceCode)?.name ?? sourceCode,
        project: "ทดสอบส่งคำขอจากระบบต้นทางผ่าน Central Request API",
        purpose: "จำลองการส่งคำขอที่ผ่านการอนุมัติจากหัวหน้าแผนกเข้ามายัง Accounting Inbox",
        payment_due_date: isoDate(new Date(Date.now() + 3 * 86_400_000)),
        is_advance: sourceCode === "BUDGET_SITE",
        total_amount: Number(amount) || 1000,
        beneficiary,
        bank_account: { bank_name: "กสิกรไทย", account_no: "123-4-56789-0", account_name: beneficiary },
        items: [
          {
            doc_no: `DOC-${Date.now().toString().slice(-4)}`,
            description: desc,
            expense_code: "6200-01-09",
            expense_account_name: "ค่าใช้จ่ายเบ็ดเตล็ดอื่น",
            amount: Number(amount) || 1000,
          },
        ],
        attachments: [{ file_name: "receipt.pdf", file_type: "RECEIPT" }],
        approval_history: [{ stage: "DEPARTMENT", actor_name: "คุณสมพร ใจดี", actor_role: "ผู้จัดการแผนก" }],
      }),
    });
    const json = await res.json();
    setResult(JSON.stringify(json, null, 2));
    router.refresh();
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <div className="card p-5 lg:col-span-7">
        <h2 className="text-sm font-bold text-slate-800">ระบบต้นทางที่เชื่อมต่อ (Central Request API)</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Endpoint: <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono">POST /api/v1/requests</code> · ส่ง{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono">x-api-key</code> ตามระบบต้นทาง
        </p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className="th">รหัสโมดูล</th>
                <th className="th">ชื่อระบบต้นทาง</th>
                <th className="th">API Key</th>
                <th className="th">Webhook Callback URL</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sources.map((s) => (
                <tr key={s.id}>
                  <td className="td font-mono font-semibold">{s.code}</td>
                  <td className="td">{s.name}</td>
                  <td className="td font-mono text-slate-500">{s.apiKey}</td>
                  <td className="td">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const fd = new FormData(e.currentTarget);
                        startTransition(async () => {
                          await actionUpdateSourceCallback(s.id, String(fd.get("cb") ?? ""));
                        });
                      }}
                      className="flex gap-1.5"
                    >
                      <input
                        name="cb"
                        defaultValue={s.callbackUrl ?? ""}
                        placeholder="https://source-erp/api/webhook"
                        className="input py-1 text-xs"
                      />
                      <button type="submit" disabled={pending} className="btn-outline py-1 text-xs">
                        บันทึก
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Simulator ยิง Request เข้า Inbox ทันที */}
      <div className="card p-5 lg:col-span-5">
        <h2 className="text-sm font-bold text-slate-800">จำลองส่งคำขอจากระบบต้นทาง (API Simulator)</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          ทดสอบยิง <code className="font-mono">POST /api/v1/requests</code> แล้วไปดูรายการใหม่ใน Request Inbox ได้ทันที
        </p>
        <div className="mt-3 space-y-2.5 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block font-semibold">ระบบต้นทาง</label>
              <select value={sourceCode} onChange={(e) => setSourceCode(e.target.value)} className="input">
                {sources.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">ยอดเงิน (บาท)</label>
              <input value={amount} onChange={(e) => setAmount(e.target.value)} className="input" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block font-semibold">ผู้ขอเบิก</label>
              <input value={requester} onChange={(e) => setRequester(e.target.value)} className="input" />
            </div>
            <div>
              <label className="mb-1 block font-semibold">แผนก</label>
              <input value={dept} onChange={(e) => setDept(e.target.value)} className="input" />
            </div>
          </div>
          <div>
            <label className="mb-1 block font-semibold">จ่ายให้ใคร (ผู้รับเงิน)</label>
            <input value={beneficiary} onChange={(e) => setBeneficiary(e.target.value)} className="input" />
          </div>
          <div>
            <label className="mb-1 block font-semibold">รายการค่าใช้จ่าย</label>
            <input value={desc} onChange={(e) => setDesc(e.target.value)} className="input" />
          </div>
          <button type="button" onClick={sendTestRequest} className="btn-primary w-full">
            <Send size={14} /> ส่งคำขอเข้าสู่ Accounting Inbox
          </button>
          {result && (
            <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 font-mono text-[11px] text-emerald-300">
              {result}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}

