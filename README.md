# Accounting Center (Request ERP)

ระบบบัญชีกลาง (**Accounting Center**) สำหรับรวบรวมคำขอเบิก ตรวจสอบ อนุมัติ และจ่ายเงินจากทุกระบบ ERP ในองค์กร (เงินสดย่อย, Budget Site, Budget Trip, ค่าใช้จ่ายทั่วไป, ค่าโทรศัพท์, Easy Pass, ค่าน้ำ/ค่าไฟ, จัดซื้อ AP) โดยใช้ CI เดิมของ Request ERP

## การรันระบบ

```bash
npm install
npm run db:push      # สร้างตาราง SQLite (prisma/dev.db)
npm run db:seed      # สร้างข้อมูลตัวอย่าง 27 รายการครบทุกสถานะ
npm run dev          # เปิดที่ http://localhost:3000
```

รีเซ็ตข้อมูลตัวอย่างใหม่ทั้งหมด:

```bash
npm run db:reset
```

## โครงสร้างเมนู (8 โมดูล)

1. **Dashboard (`/`)** — KPI 6 การ์ด, กราฟแยกตามระบบต้นทาง, รายการเกินกำหนด/ใกล้ครบกำหนด และรายการล่าสุด
2. **Request Inbox (`/inbox`)** — ศูนย์รวมคำขอจากทุกระบบ พร้อมตัวกรอง, KPI สถานะ และตารางที่คลิกกางดูรายละเอียด + รายการค่าใช้จ่าย (Line Items) ได้เหมือน CI เดิม
3. **Accounting Review (`/review`)** — แยกแท็บรอตรวจสอบเอกสาร / รออนุมัติขั้นสุดท้าย / ส่งกลับแก้ไข พร้อม Checklist ตรวจสอบ 7 ข้อ (หากข้อมูลผิดส่งกลับให้ต้นทางแก้ไข ไม่แก้ไขข้อมูลต้นทางเอง)
4. **Payment Center (`/payments`)** — แยกเป็น 5 แท็บ (`รอจ่ายเงิน`, `เตรียมจ่าย`, `รอยืนยันการจ่าย`, `จ่ายสำเร็จ`, `จ่ายไม่สำเร็จ`) รองรับทั้งจ่ายรายรายการและ **Payment Batch** (`/payments/batches`) และกรณีโอนไม่สำเร็จสามารถกดส่งกลับเข้าคิวจ่ายได้โดยไม่ต้องขออนุมัติใหม่
5. **Payment History (`/payments/history`)** — ประวัติการจ่ายเงินย้อนหลังพร้อมเลขที่อ้างอิงธนาคารและหลักฐานการโอน
6. **บันทึกบัญชี / เคลียร์เงินทดรอง (`/clearing`)** — รองรับกรณีเบิกล่วงหน้า (`Budget Site`) ที่จ่ายเงินแล้วต้องอยู่ในสถานะ `รอเคลียร์เงิน` จนกว่าจะนำใบเสร็จมาเคลียร์จึงปิดรายการ (`COMPLETED`)
7. **Accounts Payable (`/ap`)** และ **Accounting Reports (`/reports`)**
8. **Settings (`/settings`)** — ผังบัญชี, บัญชีธนาคาร, API Key / Webhook ของระบบต้นทาง และ **API Simulator** สำหรับจำลองยิง Request จากระบบต้นทางเข้ามายัง Inbox ทันที

## Central Request API

### `POST /api/v1/requests`
ส่งคำขอที่ผ่านการอนุมัติจากระบบต้นทางเข้ามายัง Accounting Inbox (ถ้ารายการเดิมอยู่ในสถานะ `RETURNED` การส่งซ้ำด้วย `source_request_id` เดิมจะอัปเดตข้อมูลและเปลี่ยนสถานะกลับเป็น `PENDING_REVIEW`):

```json
{
  "source_module": "PETTY_CASH",
  "source_request_id": "PC-6908-099",
  "source_doc_no": "BG56901-BG56903",
  "requester": "กันต์ กันตพล",
  "department": "SYSTEM",
  "expense_type": "ค่าใช้จ่ายเงินสดย่อย",
  "project": "ดำเนินการศึกษาดูงาน ณ รพ.แกลง จ.ระยอง",
  "purpose": "ประชุมกับฝ่ายบริหาร",
  "payment_due_date": "2026-11-15",
  "priority": "NORMAL",
  "is_advance": false,
  "total_amount": 800,
  "beneficiary": "นาย กฤษดา ท่านองค์ (ตั้ม)",
  "bank_account": {
    "bank_name": "กสิกรไทย",
    "account_no": "123-4-56789-0",
    "account_name": "นาย กฤษดา ท่านองค์"
  },
  "items": [
    {
      "doc_no": "PCP6908-015",
      "description": "ค่าน้ำมัน - ค่าแก๊ส",
      "expense_code": "6200-01-09",
      "expense_account_name": "ค่าใช้จ่ายเบ็ดเตล็ดอื่น",
      "amount": 800
    }
  ],
  "attachments": [{ "file_name": "receipt.pdf", "file_type": "RECEIPT" }],
  "approval_history": [
    { "stage": "DEPARTMENT", "actor_name": "คุณสมพร ใจดี", "actor_role": "ผู้จัดการแผนก" }
  ]
}
```

### `GET /api/v1/requests` และ `GET /api/v1/requests/:id`
ตรวจสอบสถานะคำขอและประวัติการจ่ายเงินจากระบบต้นทาง

