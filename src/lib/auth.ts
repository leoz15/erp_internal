/**
 * ผู้ใช้งานปัจจุบัน (Phase 1)
 * TODO: เชื่อมต่อ SSO / ระบบ Login กลางของ ERP แล้วแทนที่ฟังก์ชันนี้
 */
export type CurrentUser = { name: string; role: string; title: string };

export async function getCurrentUser(): Promise<CurrentUser> {
  return { name: "Somchai W.", role: "ACCOUNTING", title: "เจ้าหน้าที่บัญชี" };
}

