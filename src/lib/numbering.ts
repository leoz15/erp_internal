import type { Prisma } from "@prisma/client";

type Tx = Prisma.TransactionClient;

/** ปี พ.ศ. 2 หลัก + เดือน เช่น 2569-08 → "6908" */
export function periodKey(d: Date = new Date()): string {
  const yy = String((d.getFullYear() + 543) % 100).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${yy}${mm}`;
}

async function next(tx: Tx, key: string): Promise<number> {
  const c = await tx.counter.upsert({
    where: { key },
    create: { key, value: 1 },
    update: { value: { increment: 1 } },
  });
  return c.value;
}

export async function nextRequestNo(tx: Tx, d = new Date()) {
  const p = periodKey(d);
  const n = await next(tx, `REQ-${p}`);
  return `REQ-${p}-${String(n).padStart(3, "0")}`;
}

export async function nextPaymentNo(tx: Tx, d = new Date()) {
  const p = periodKey(d);
  const n = await next(tx, `PAY-${p}`);
  return `PAY-${p}-${String(n).padStart(4, "0")}`;
}

export async function nextBatchNo(tx: Tx, d = new Date()) {
  const p = periodKey(d);
  const n = await next(tx, `BATCH-${p}`);
  return `BATCH-${p}-${String(n).padStart(2, "0")}`;
}

