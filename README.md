# Garage Management System v1.0

ระบบจัดการอู่ซ่อมรถสำหรับติดตามงานเคลม อะไหล่ การซ่อม การเงิน รายงาน และการประเมินความพึงพอใจในระบบเดียว พัฒนาด้วย Next.js, Prisma, PostgreSQL, NextAuth และ tRPC

## ภาพรวมระบบ

Garage Management System (GMS) ออกแบบมาเพื่อรองรับ workflow ของอู่ซ่อมรถตั้งแต่เปิดใบเคลม ไปจนถึงสรุปรายได้และปิดงาน โดยแยกส่วนการทำงานออกเป็นโมดูลหลักดังนี้

- รับเคลมและจัดเก็บข้อมูลรถ ลูกค้า ประกัน และช่างผู้รับผิดชอบ
- บันทึกรายการอะไหล่ ค่าแรง ค่าใช้จ่ายอื่น และสถานะการสั่งซื้อ
- ติดตามสถานะงานซ่อมแบบเป็นลำดับขั้น
- ประเมินคุณภาพงานจากหัวหน้างานและเปิดลิงก์ประเมินให้ลูกค้า
- ออกใบแจ้งหนี้ บันทึกการรับชำระ และติดตามลูกหนี้คงค้าง
- แสดงรายงานรายได้ กำไร งานซ่อม ประสิทธิภาพช่าง และความพึงพอใจ
- จัดการผู้ใช้งานตามสิทธิ์ `ADMIN`, `SUPERVISOR`, `MECHANIC`

## ฟีเจอร์หลักในเวอร์ชัน 1.0

### 1. Dashboard

- สรุปจำนวนใบเคลมทั้งหมด
- สถานะงานที่กำลังซ่อม งานเสร็จ และงานรอดำเนินการ

### 2. Claims Management

- สร้าง แก้ไข และค้นหาใบเคลม
- เก็บข้อมูลรถ เช่น ยี่ห้อ รุ่น ประเภท ทะเบียน
- รองรับประเภทการชำระเงินและข้อมูลบริษัทประกัน
- ระบุช่างผู้รับผิดชอบและติดตามสถานะงานได้

### 3. Parts Purchase

- บันทึกประเภทงานซ่อม
- จัดการรายการอะไหล่พร้อมจำนวน ราคา ช่องทางสั่งซื้อ และสถานะการมาถึง
- บันทึกค่าแรงและค่าใช้จ่ายอื่นที่เกี่ยวข้อง

### 4. Repair Tracking

- อัปเดตสถานะงานตามลำดับ เช่น `OPENED`, `PURCHASING`, `PARTS_ARRIVED`, `IN_REPAIR`, `COMPLETED`
- เก็บประวัติการอัปเดตโดยผู้ใช้งานในระบบ

### 5. Evaluation

- แบบประเมินคุณภาพงานโดยหัวหน้างาน
- แบบประเมินความพึงพอใจลูกค้าผ่านลิงก์ `evaluate/[token]`

### 6. Finance

- สมุดรายรับ-รายจ่าย
- รายการใบแจ้งหนี้
- ติดตามลูกหนี้ค้างชำระจากบริษัทประกัน
- บันทึกการชำระเงินและอัปเดตสถานะใบแจ้งหนี้อัตโนมัติ

### 7. Reports

- รายงานรายได้
- รายงานกำไร/ขาดทุน
- รายงานงานซ่อม
- รายงานประสิทธิภาพช่าง
- รายงานความพึงพอใจ

### 8. User Management

- เพิ่มและจัดการผู้ใช้งานในระบบ
- จำกัดสิทธิ์ตามบทบาท

## Tech Stack

- Frontend: Next.js 16, React 19, Tailwind CSS 4, shadcn/ui
- Backend: tRPC 11, Next.js App Router
- Authentication: NextAuth v5 with Credentials Provider
- Database ORM: Prisma
- Database: PostgreSQL (Neon serverless ใน production)
- Charts/Reports: Recharts
- Validation: Zod + React Hook Form
- Testing: Vitest
- Hosting: Vercel

## โครงสร้างโมดูล

```text
src/app
|- (auth)/login
|- (dashboard)/
|  |- dashboard
|  |- claims
|  |- finance
|  |- reports
|  `- users
`- evaluate/[token]

src/server/trpc/routers
|- claim.router.ts
|- parts.router.ts
|- tracking.router.ts
|- evaluation.router.ts
|- finance.router.ts
|- ledger.router.ts
|- reports.router.ts
`- user.router.ts
```

## สิทธิ์ผู้ใช้งาน

- `ADMIN`: เข้าถึงทุกเมนู รวมถึงการเงิน รายงาน และจัดการผู้ใช้งาน
- `SUPERVISOR`: เข้าถึง dashboard, claims, finance, reports
- `MECHANIC`: เข้าถึง dashboard และ claims ตาม workflow งานซ่อม

## การ Deploy บน Vercel + Neon

โปรเจคนี้ configured สำหรับ deploy บน Vercel โดยใช้ [Neon](https://neon.tech) เป็น PostgreSQL serverless database

### 1. สร้าง Neon Project

ไปที่ [neon.tech](https://neon.tech) → สร้าง project ใหม่ → Copy **Pooled connection string** และ **Direct connection string**

### 2. ตั้งค่า Environment Variables ใน Vercel

| Key | Value |
|-----|-------|
| `DATABASE_URL` | Pooled URL จาก Neon (มี `-pooler` ใน hostname) |
| `DIRECT_URL` | Direct URL จาก Neon (ไม่มี `-pooler`) |
| `AUTH_SECRET` | รัน `openssl rand -base64 32` |
| `NEXTAUTH_URL` | `https://your-project.vercel.app` |

### 3. Deploy

Vercel จะรัน `pnpm prisma generate && pnpm build` อัตโนมัติตาม `vercel.json`

### 4. Run Migration

```bash
# ตั้งค่า .env ให้ชี้ไป Neon ก่อน แล้วรัน
pnpm db:migrate:prod
pnpm db:seed
```

---

## การติดตั้งสำหรับ Local Development

### 1. ติดตั้ง dependencies

```bash
pnpm install
```

### 2. เตรียมตัวแปรแวดล้อม

สร้างไฟล์ `.env` ตัวอย่าง:

```env
DATABASE_URL="postgresql://gms:gms_dev_password@localhost:5432/gms?schema=public"
NEXTAUTH_SECRET="replace-with-a-random-secret"
NEXTAUTH_URL="http://localhost:3000"
```

### 3. เปิด PostgreSQL สำหรับเครื่อง local

ใช้ Docker compose สำหรับ dev:

```bash
docker compose -f docker/docker-compose.dev.yml up -d
```

### 4. รัน migration และ seed ข้อมูลตั้งต้น

```bash
pnpm db:migrate
pnpm db:seed
```

### 5. เริ่มระบบ

```bash
pnpm dev
```

จากนั้นเปิดใช้งานที่ `http://localhost:3000`

## บัญชีเริ่มต้นจาก Seed

หลังรัน `pnpm db:seed` ระบบจะสร้างผู้ใช้งานเริ่มต้นดังนี้

- Email: `admin@gms.local`
- Password: `Admin@1234`

ควรเปลี่ยนรหัสผ่านทันทีเมื่อใช้งานจริง

## คำสั่งที่ใช้บ่อย

```bash
pnpm dev
pnpm build
pnpm start
pnpm lint
pnpm type-check
pnpm test
pnpm db:generate
pnpm db:migrate
pnpm db:migrate:prod
pnpm db:push
pnpm db:studio
pnpm db:seed
```

## การใช้งานผ่าน Docker

ไฟล์ในโฟลเดอร์ `docker/` รองรับทั้ง development และ production

### Development database only

```bash
docker compose -f docker/docker-compose.dev.yml up -d
```

### Production stack

ต้องกำหนด environment variables ให้ครบก่อน เช่น

```env
DATABASE_URL=postgresql://gms:your_password@postgres:5432/gms?schema=public
NEXTAUTH_SECRET=your-production-secret
NEXTAUTH_URL=https://your-domain.com
POSTGRES_USER=gms
POSTGRES_PASSWORD=your_password
POSTGRES_DB=gms
```

จากนั้นรัน:

```bash
docker compose -f docker/docker-compose.yml up -d
```

## Workflow หลักของระบบ

1. สร้างใบเคลมใหม่และระบุข้อมูลรถ/ลูกค้า/ประกัน
2. กำหนดช่างผู้รับผิดชอบ
3. บันทึกอะไหล่ ค่าแรง และค่าใช้จ่ายอื่น
4. อัปเดตสถานะงานซ่อมจนเสร็จ
5. บันทึกการประเมินจากหัวหน้างาน
6. ส่งลิงก์ให้ลูกค้าประเมินความพึงพอใจ
7. ออกใบแจ้งหนี้และบันทึกการชำระเงิน
8. ตรวจสอบข้อมูลผ่านรายงานและโมดูลการเงิน

## Database Notes

- ใช้ Prisma schema เดียวสำหรับ business domain ทั้งระบบ
- มี seed สำหรับยี่ห้อรถ รุ่นรถ บริษัทประกัน และ admin เริ่มต้น
- รองรับข้อมูลทางการเงินทั้ง `Invoice`, `Payment` และ `LedgerEntry`

## Testing

รัน unit tests ด้วย:

```bash
pnpm test
```

ไฟล์ทดสอบปัจจุบันอยู่ใน `src/__tests__`

## สถานะเวอร์ชัน

เอกสารฉบับนี้เป็น `README Version 1.0` สำหรับ baseline ของระบบใน repository นี้ ณ ปัจจุบัน และเหมาะสำหรับใช้เป็นเอกสารเริ่มต้นของโปรเจกต์
