import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { deleteHoliday } from "@/lib/hr";

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ ok: false, error: "ไม่พบรหัสวันหยุดที่ต้องการลบ" }, { status: 400 });
    }
    const result = await deleteHoliday(id);
    if (result.count === 0) {
      return NextResponse.json({ ok: false, error: "ไม่พบรายการวันหยุดนี้ในระบบ (อาจถูกลบไปแล้ว)" }, { status: 404 });
    }
    revalidatePath("/");
    revalidatePath("/hr");
    revalidatePath("/hr/holidays");
    return NextResponse.json({ ok: true, deletedCount: result.count });
  } catch (e) {
    const message = e instanceof Error ? e.message : "เกิดข้อผิดพลาดในการลบวันหยุด";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
