/** วันที่แบบไทย (พ.ศ.) เช่น 22/9/2569 */
export function thDate(d: Date | string | null | undefined): string {
  if (!d) return "-";
  const date = typeof d === "string" ? new Date(d) : d;
  return `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear() + 543}`;
}

export function thDateTime(d: Date | string | null | undefined): string {
  if (!d) return "-";
  const date = typeof d === "string" ? new Date(d) : d;
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${thDate(date)} ${hh}:${mm} น.`;
}

export function money(n: number | null | undefined, digits = 2): string {
  return (n ?? 0).toLocaleString("th-TH", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

/** จำนวนวันจากวันนี้ถึง due (ติดลบ = เกินกำหนด) */
export function daysUntil(d: Date | string): number {
  const date = typeof d === "string" ? new Date(d) : d;
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const due = new Date(date);
  due.setHours(0, 0, 0, 0);
  return Math.round((due.getTime() - start.getTime()) / 86_400_000);
}

export function maskAccount(no: string | null | undefined): string {
  if (!no) return "-";
  const digits = no.replace(/\D/g, "");
  if (digits.length < 4) return no;
  return `xxx-x-x${digits.slice(-4, -1)}-${digits.slice(-1)}`;
}

/** input type=date value (yyyy-mm-dd) */
export function isoDate(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** รวมเลขที่เอกสารย่อยเป็นช่วง เช่น ["BGS6911015","BGS6911016","BGS6911017"] -> "BGS6911015-BGS6911017" */
export function docNoRange(docNos: string[], fallback = ""): string {
  const clean = docNos.map((d) => d.trim()).filter((d) => d && d !== "-");
  if (clean.length === 0) return fallback;
  if (clean.length === 1 || clean[0] === clean[clean.length - 1]) return clean[0];
  return `${clean[0]}-${clean[clean.length - 1]}`;
}

