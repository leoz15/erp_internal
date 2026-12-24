export type AccountCategory = "ASSET" | "LIABILITY" | "EQUITY" | "REVENUE" | "COST" | "EXPENSE";

export type GlLine = {
  id: string;
  voucherNo: string;
  voucherType: "PV" | "JV";
  postingDate: string; // ISO string
  accountCode: string;
  accountName: string;
  category: AccountCategory;
  requestId: string;
  requestNo: string;
  sourceName: string;
  departmentName: string;
  beneficiaryName: string;
  docRef: string;
  description: string;
  debit: number;
  credit: number;
  paymentChannel: string | null;
};

export type GlVoucher = {
  voucherNo: string;
  voucherType: "PV" | "JV";
  postingDate: string;
  requestId: string;
  requestNo: string;
  sourceName: string;
  beneficiaryName: string;
  summary: string;
  totalDebit: number;
  totalCredit: number;
  lines: GlLine[];
};

export type GlAccountSummary = {
  accountCode: string;
  accountName: string;
  category: AccountCategory;
  normalBalance: "DEBIT" | "CREDIT";
  totalDebit: number;
  totalCredit: number;
  netBalance: number; // positive = in normal balance direction
  endingDebit: number;
  endingCredit: number;
  entryCount: number;
};

export type GlDrilldownSource = {
  requestId: string;
  requestNo: string;
  sourceDocNo: string | null;
  sourceName: string;
  expenseType: string;
  project: string | null;
  purpose: string | null;
  costCenter: string | null;
  requesterName: string;
  departmentName: string;
  beneficiaryName: string;
  bankName: string | null;
  bankAccountNo: string | null;
  totalAmount: number;
  vatAmount: number;
  whtAmount: number;
  isAdvance: boolean;
  actualSpent: number | null;
  refundAmount: number | null;
  refundMethod: string | null;
  status: string;
  items: {
    id: string;
    lineNo: number;
    docNo: string;
    description: string;
    expenseCode: string | null;
    expenseAccountName: string | null;
    preVatAmount: number;
    vatAmount: number;
    whtAmount: number;
    amount: number;
    attachmentName: string | null;
    attachmentUrl: string | null;
  }[];
  attachments: {
    id: string;
    fileName: string;
    fileType: string;
    url: string | null;
  }[];
  payments: {
    id: string;
    paymentNo: string;
    amount: number;
    method: string;
    paymentChannel: string | null;
    status: string;
    paidAt: string | null;
    bankRef: string | null;
    proofFileName: string | null;
  }[];
};

type LedgerSourceRequest = {
  id: string;
  requestNo: string;
  sourceDocNo: string | null;
  expenseType: string;
  project: string | null;
  purpose?: string | null;
  costCenter?: string | null;
  requesterName?: string;
  beneficiaryName: string;
  bankName: string | null;
  bankAccountNo?: string | null;
  departmentName: string;
  totalAmount: number;
  vatAmount: number;
  whtAmount: number;
  isAdvance: boolean;
  actualSpent: number | null;
  refundAmount: number | null;
  refundMethod: string | null;
  status: string;
  submittedAt: Date | string;
  updatedAt: Date | string;
  sourceSystem: { code: string; name: string };
  items: {
    id: string;
    lineNo: number;
    docNo: string;
    description: string;
    expenseCode: string | null;
    expenseAccountName: string | null;
    preVatAmount: number;
    vatAmount: number;
    whtAmount?: number;
    amount: number;
    attachmentName?: string | null;
    attachmentUrl?: string | null;
  }[];
  attachments?: {
    id: string;
    fileName: string;
    fileType: string;
    url: string | null;
  }[];
  payments: {
    id: string;
    paymentNo: string;
    amount: number;
    method: string;
    paymentChannel: string | null;
    status: string;
    paidAt: Date | string | null;
    bankRef: string | null;
    proofFileName?: string | null;
  }[];
};

type CategorySeed = {
  code: string;
  name: string;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

export function classifyAccount(code: string): {
  category: AccountCategory;
  normalBalance: "DEBIT" | "CREDIT";
  label: string;
} {
  const first = code.trim().charAt(0);
  switch (first) {
    case "1":
      return { category: "ASSET", normalBalance: "DEBIT", label: "สินทรัพย์" };
    case "2":
      return { category: "LIABILITY", normalBalance: "CREDIT", label: "หนี้สิน" };
    case "3":
      return { category: "EQUITY", normalBalance: "CREDIT", label: "ส่วนของเจ้าของ" };
    case "4":
      return { category: "REVENUE", normalBalance: "CREDIT", label: "รายได้" };
    case "5":
      return { category: "COST", normalBalance: "DEBIT", label: "ต้นทุน" };
    default:
      return { category: "EXPENSE", normalBalance: "DEBIT", label: "ค่าใช้จ่าย" };
  }
}

const SYSTEM_ACCOUNTS: Record<string, string> = {
  "1110-01-01": "เงินสด / เงินสดย่อย",
  "1112-01-01": "เงินฝากธนาคาร",
  "1112-02-01": "เช็คจ่ายรอนำขึ้นเงิน",
  "1130-01-01": "เงินทดรองจ่าย (Advance / Budget Site)",
  "1150-01-01": "ภาษีซื้อ (Input VAT)",
  "2140-01-01": "ภาษีเงินได้หัก ณ ที่จ่ายค้างนำส่ง (WHT)",
  "2190-01-01": "ค่าใช้จ่ายค้างจ่าย / ชดเชยผู้เบิก",
};

function resolveCashBankAccount(method?: string, channel?: string | null): { code: string; name: string } {
  if (method === "CASH") {
    return {
      code: "1110-01-01",
      name: SYSTEM_ACCOUNTS["1110-01-01"],
    };
  }
  if (method === "CHEQUE") {
    return {
      code: "1112-02-01",
      name: SYSTEM_ACCOUNTS["1112-02-01"],
    };
  }
  return {
    code: "1112-01-01",
    name: channel ? `เงินฝากธนาคาร (${channel.split("·")[0].trim()})` : SYSTEM_ACCOUNTS["1112-01-01"],
  };
}

function toIsoString(d: Date | string | null | undefined): string {
  if (!d) return new Date().toISOString();
  return typeof d === "string" ? new Date(d).toISOString() : d.toISOString();
}

export function summarizeAccountsFromLines(lines: GlLine[]): GlAccountSummary[] {
  const accMap = new Map<string, GlAccountSummary>();
  for (const line of lines) {
    const info = classifyAccount(line.accountCode);
    const existing = accMap.get(line.accountCode) ?? {
      accountCode: line.accountCode,
      accountName: line.accountName,
      category: info.category,
      normalBalance: info.normalBalance,
      totalDebit: 0,
      totalCredit: 0,
      netBalance: 0,
      endingDebit: 0,
      endingCredit: 0,
      entryCount: 0,
    };
    existing.totalDebit = round2(existing.totalDebit + line.debit);
    existing.totalCredit = round2(existing.totalCredit + line.credit);
    existing.entryCount += 1;
    accMap.set(line.accountCode, existing);
  }

  return Array.from(accMap.values())
    .map((acc) => {
      const signed = round2(acc.totalDebit - acc.totalCredit);
      const netBalance = acc.normalBalance === "DEBIT" ? signed : round2(-signed);
      return {
        ...acc,
        netBalance,
        endingDebit: signed > 0 ? signed : 0,
        endingCredit: signed < 0 ? Math.abs(signed) : 0,
      };
    })
    .sort((a, b) => a.accountCode.localeCompare(b.accountCode));
}

export function buildGeneralLedger(
  requests: LedgerSourceRequest[],
  categories: CategorySeed[],
): {
  lines: GlLine[];
  vouchers: GlVoucher[];
  accounts: GlAccountSummary[];
  drilldowns: Record<string, GlDrilldownSource>;
} {
  const categoryNameMap = new Map<string, string>();
  for (const [code, name] of Object.entries(SYSTEM_ACCOUNTS)) {
    categoryNameMap.set(code, name);
  }
  for (const c of categories) {
    categoryNameMap.set(c.code, c.name);
  }

  const allLines: GlLine[] = [];
  const vouchers: GlVoucher[] = [];
  const drilldowns: Record<string, GlDrilldownSource> = {};

  const postedStatuses = new Set(["PAID", "PENDING_CLEARING", "CLEARING_SUBMITTED", "COMPLETED"]);

  for (const r of requests) {
    const paidPayment = r.payments.find((p) => p.status === "PAID");
    if (!paidPayment && !postedStatuses.has(r.status)) continue;

    drilldowns[r.id] = {
      requestId: r.id,
      requestNo: r.requestNo,
      sourceDocNo: r.sourceDocNo,
      sourceName: r.sourceSystem.name,
      expenseType: r.expenseType,
      project: r.project,
      purpose: r.purpose ?? null,
      costCenter: r.costCenter ?? null,
      requesterName: r.requesterName ?? "-",
      departmentName: r.departmentName,
      beneficiaryName: r.beneficiaryName,
      bankName: r.bankName,
      bankAccountNo: r.bankAccountNo ?? null,
      totalAmount: r.totalAmount,
      vatAmount: r.vatAmount,
      whtAmount: r.whtAmount,
      isAdvance: r.isAdvance,
      actualSpent: r.actualSpent,
      refundAmount: r.refundAmount,
      refundMethod: r.refundMethod,
      status: r.status,
      items: r.items.map((it) => ({
        id: it.id,
        lineNo: it.lineNo,
        docNo: it.docNo,
        description: it.description,
        expenseCode: it.expenseCode,
        expenseAccountName: it.expenseAccountName,
        preVatAmount: it.preVatAmount,
        vatAmount: it.vatAmount,
        whtAmount: it.whtAmount ?? 0,
        amount: it.amount,
        attachmentName: it.attachmentName ?? null,
        attachmentUrl: it.attachmentUrl ?? null,
      })),
      attachments: (r.attachments ?? []).map((a) => ({
        id: a.id,
        fileName: a.fileName,
        fileType: a.fileType,
        url: a.url,
      })),
      payments: r.payments.map((p) => ({
        id: p.id,
        paymentNo: p.paymentNo,
        amount: p.amount,
        method: p.method,
        paymentChannel: p.paymentChannel,
        status: p.status,
        paidAt: p.paidAt ? toIsoString(p.paidAt) : null,
        bankRef: p.bankRef,
        proofFileName: p.proofFileName ?? null,
      })),
    };

    const suffix = r.requestNo.replace(/^REQ-/, "");
    const pvNo = `PV-${suffix}`;
    const pvDate = toIsoString(paidPayment?.paidAt ?? r.updatedAt ?? r.submittedAt);
    const channelLabel = paidPayment?.paymentChannel || r.bankName || null;
    const cashAcc = resolveCashBankAccount(paidPayment?.method, channelLabel);
    const netPaid = round2(Math.max(0, r.totalAmount - r.whtAmount));
    const docRef = r.sourceDocNo || paidPayment?.paymentNo || r.requestNo;

    if (!categoryNameMap.has(cashAcc.code)) {
      categoryNameMap.set(cashAcc.code, SYSTEM_ACCOUNTS[cashAcc.code] ?? cashAcc.name);
    }

    const pushLine = (
      target: GlLine[],
      voucherNo: string,
      voucherType: "PV" | "JV",
      postingDate: string,
      accountCode: string,
      accountName: string,
      description: string,
      debit: number,
      credit: number,
      idx: number,
    ) => {
      const dr = round2(debit);
      const cr = round2(credit);
      if (dr === 0 && cr === 0) return;
      if (!categoryNameMap.has(accountCode)) {
        categoryNameMap.set(accountCode, accountName);
      }
      const line: GlLine = {
        id: `${voucherNo}-${idx}`,
        voucherNo,
        voucherType,
        postingDate,
        accountCode,
        accountName: categoryNameMap.get(accountCode) ?? accountName,
        category: classifyAccount(accountCode).category,
        requestId: r.id,
        requestNo: r.requestNo,
        sourceName: r.sourceSystem.name,
        departmentName: r.departmentName,
        beneficiaryName: r.beneficiaryName,
        docRef,
        description,
        debit: dr,
        credit: cr,
        paymentChannel: channelLabel,
      };
      target.push(line);
      allLines.push(line);
    };

    const emitExpenseDebits = (
      target: GlLine[],
      voucherNo: string,
      voucherType: "PV" | "JV",
      postingDate: string,
      targetTotal: number,
    ) => {
      let lineIdx = 1;
      if (r.items.length === 0) {
        pushLine(
          target,
          voucherNo,
          voucherType,
          postingDate,
          "6200-01-09",
          "ค่าใช้จ่ายเบ็ดเตล็ดอื่น",
          `${r.expenseType} · ${r.beneficiaryName}`,
          targetTotal,
          0,
          lineIdx++,
        );
        return lineIdx;
      }

      const rawItemsSum = r.items.reduce((s, it) => s + it.amount, 0) || targetTotal;
      const ratio = rawItemsSum > 0 ? targetTotal / rawItemsSum : 1;
      let allocated = 0;

      r.items.forEach((it, i) => {
        const isLast = i === r.items.length - 1;
        const scaledTotal = isLast
          ? round2(targetTotal - allocated)
          : round2(it.amount * ratio);
        allocated = round2(allocated + scaledTotal);

        const code = it.expenseCode?.trim() || "6200-01-09";
        const name = it.expenseAccountName?.trim() || categoryNameMap.get(code) || it.description;

        if (ratio === 1 && it.vatAmount > 0 && it.preVatAmount > 0 && round2(it.preVatAmount + it.vatAmount) === round2(scaledTotal)) {
          pushLine(
            target,
            voucherNo,
            voucherType,
            postingDate,
            code,
            name,
            `${it.docNo} · ${it.description}`,
            it.preVatAmount,
            0,
            lineIdx++,
          );
          pushLine(
            target,
            voucherNo,
            voucherType,
            postingDate,
            "1150-01-01",
            SYSTEM_ACCOUNTS["1150-01-01"],
            `ภาษีซื้อ ${it.docNo} (${it.description})`,
            it.vatAmount,
            0,
            lineIdx++,
          );
        } else {
          pushLine(
            target,
            voucherNo,
            voucherType,
            postingDate,
            code,
            name,
            `${it.docNo} · ${it.description}`,
            scaledTotal,
            0,
            lineIdx++,
          );
        }
      });

      return lineIdx;
    };

    if (!r.isAdvance) {
      // ใบสำคัญจ่ายค่าใช้จ่ายทั่วไป (Dr. ค่าใช้จ่าย + ภาษีซื้อ / Cr. ธนาคาร-เงินสด + WHT)
      const pvLines: GlLine[] = [];
      let nextIdx = emitExpenseDebits(pvLines, pvNo, "PV", pvDate, r.totalAmount);

      if (r.whtAmount > 0) {
        pushLine(
          pvLines,
          pvNo,
          "PV",
          pvDate,
          "2140-01-01",
          SYSTEM_ACCOUNTS["2140-01-01"],
          `หัก ณ ที่จ่าย ${r.requestNo} (${r.beneficiaryName})`,
          0,
          r.whtAmount,
          nextIdx++,
        );
      }

      pushLine(
        pvLines,
        pvNo,
        "PV",
        pvDate,
        cashAcc.code,
        SYSTEM_ACCOUNTS[cashAcc.code] ?? cashAcc.name,
        `จ่าย${paidPayment?.bankRef ? ` Ref ${paidPayment.bankRef}` : ""} · ${r.beneficiaryName}`,
        0,
        netPaid,
        nextIdx++,
      );

      vouchers.push({
        voucherNo: pvNo,
        voucherType: "PV",
        postingDate: pvDate,
        requestId: r.id,
        requestNo: r.requestNo,
        sourceName: r.sourceSystem.name,
        beneficiaryName: r.beneficiaryName,
        summary: `${r.expenseType}${r.project ? ` · ${r.project}` : ""}`,
        totalDebit: round2(pvLines.reduce((s, l) => s + l.debit, 0)),
        totalCredit: round2(pvLines.reduce((s, l) => s + l.credit, 0)),
        lines: pvLines,
      });
    } else {
      // กรณีเงินทดรอง: 1) PV ตั้งยอดเงินทดรองเมื่อจ่ายออก
      const pvLines: GlLine[] = [];
      let idx = 1;
      pushLine(
        pvLines,
        pvNo,
        "PV",
        pvDate,
        "1130-01-01",
        SYSTEM_ACCOUNTS["1130-01-01"],
        `จ่ายเงินทดรอง ${r.sourceSystem.name} · ${r.beneficiaryName}`,
        r.totalAmount,
        0,
        idx++,
      );
      if (r.whtAmount > 0) {
        pushLine(
          pvLines,
          pvNo,
          "PV",
          pvDate,
          "2140-01-01",
          SYSTEM_ACCOUNTS["2140-01-01"],
          `หัก ณ ที่จ่าย ${r.requestNo}`,
          0,
          r.whtAmount,
          idx++,
        );
      }
      pushLine(
        pvLines,
        pvNo,
        "PV",
        pvDate,
        cashAcc.code,
        SYSTEM_ACCOUNTS[cashAcc.code] ?? cashAcc.name,
        `โอนเงินทดรอง${paidPayment?.bankRef ? ` Ref ${paidPayment.bankRef}` : ""} · ${r.beneficiaryName}`,
        0,
        netPaid,
        idx++,
      );

      vouchers.push({
        voucherNo: pvNo,
        voucherType: "PV",
        postingDate: pvDate,
        requestId: r.id,
        requestNo: r.requestNo,
        sourceName: r.sourceSystem.name,
        beneficiaryName: r.beneficiaryName,
        summary: `จ่ายเงินทดรอง (${r.expenseType})`,
        totalDebit: round2(pvLines.reduce((s, l) => s + l.debit, 0)),
        totalCredit: round2(pvLines.reduce((s, l) => s + l.credit, 0)),
        lines: pvLines,
      });

      // 2) JV เคลียร์เงินทดรอง & รับรู้ค่าใช้จ่ายเมื่อปิดรายการ COMPLETED
      if (r.status === "COMPLETED") {
        const jvNo = `JV-${suffix}`;
        const jvDate = toIsoString(r.updatedAt);
        const spent = round2(r.actualSpent ?? r.totalAmount);
        const refund = round2(r.refundAmount ?? r.totalAmount - spent);
        const jvLines: GlLine[] = [];

        let jvIdx = emitExpenseDebits(jvLines, jvNo, "JV", jvDate, spent);

        if (refund > 0) {
          const refundAcc = r.refundMethod === "CASH" ? "1110-01-01" : "1112-01-01";
          pushLine(
            jvLines,
            jvNo,
            "JV",
            jvDate,
            refundAcc,
            SYSTEM_ACCOUNTS[refundAcc],
            `รับคืนเงินทดรองคงเหลือ (${r.refundMethod === "CASH" ? "เงินสด" : "โอนคืนบัญชี"})`,
            refund,
            0,
            jvIdx++,
          );
        }

        pushLine(
          jvLines,
          jvNo,
          "JV",
          jvDate,
          "1130-01-01",
          SYSTEM_ACCOUNTS["1130-01-01"],
          `ล้างบัญชีเงินทดรองจ่าย (${r.requestNo})`,
          0,
          r.totalAmount,
          jvIdx++,
        );

        if (refund < 0) {
          pushLine(
            jvLines,
            jvNo,
            "JV",
            jvDate,
            "2190-01-01",
            SYSTEM_ACCOUNTS["2190-01-01"],
            `ใช้เกินวงเงินทดรอง (${r.beneficiaryName})`,
            0,
            Math.abs(refund),
            jvIdx++,
          );
        }

        vouchers.push({
          voucherNo: jvNo,
          voucherType: "JV",
          postingDate: jvDate,
          requestId: r.id,
          requestNo: r.requestNo,
          sourceName: r.sourceSystem.name,
          beneficiaryName: r.beneficiaryName,
          summary: `ปิดเคลียร์เงินทดรอง (ใช้จริง ฿${spent.toLocaleString("th-TH")})`,
          totalDebit: round2(jvLines.reduce((s, l) => s + l.debit, 0)),
          totalCredit: round2(jvLines.reduce((s, l) => s + l.credit, 0)),
          lines: jvLines,
        });
      }
    }
  }

  // เรียงรายการตามวันที่ (ล่าสุด -> เก่าสุดสำหรับ Journal, เก่า -> ใหม่ค่อยทำใน Client สำหรับ Running Balance)
  allLines.sort((a, b) => new Date(a.postingDate).getTime() - new Date(b.postingDate).getTime());
  vouchers.sort((a, b) => new Date(b.postingDate).getTime() - new Date(a.postingDate).getTime());

  const accounts = summarizeAccountsFromLines(allLines);

  return { lines: allLines, vouchers, accounts, drilldowns };
}

