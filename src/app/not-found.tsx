import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
      <h1 className="text-2xl font-bold text-slate-800">ไม่พบหน้าที่ต้องการ (404)</h1>
      <p className="mt-1 text-xs text-slate-500">เอกสารหรือหน้าที่คุณค้นหาอาจถูกลบหรือย้ายไปแล้ว</p>
      <Link href="/inbox" className="btn-primary mt-4">
        กลับไปที่ Request Inbox
      </Link>
    </div>
  );
}

