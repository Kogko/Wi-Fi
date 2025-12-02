# Wi-Fi Credential Generator API

API endpoint สำหรับ generate Wi-Fi credentials 20 รายการ (10 ซ้าย 10 ขวา) พร้อมบันทึกไฟล์ JSON/CSV/PDF และส่งคืน PDF

## คุณสมบัติใหม่ด้านความปลอดภัย

- **API Key Authentication**: ต้องระบุ `x-api-key` ใน Header เพื่อเข้าถึง API
- **Secure Headers**: ใช้ Helmet เพื่อเพิ่ม HTTP security headers
- **Rate Limiting**: จำกัดการเรียก API จาก IP เดียวกัน (100 ครั้งใน 15 นาที)
- **Secure Password Generation**: ใช้ `crypto` module เพื่อสร้างรหัสผ่านที่ปลอดภัยยิ่งขึ้น

## การติดตั้ง

1. ติดตั้ง dependencies:
```bash
npm install
```

2. ตั้งค่าไฟล์ `.env`:
   - คัดลอกไฟล์ `.env.example` เป็น `.env`
   - กำหนดค่า `API_KEY` ที่ต้องการ (หรือใช้ค่าที่ generate มาให้แล้ว)

## การใช้งาน

### เริ่มต้น server

```bash
npm start
```

### การเรียกใช้ API (พร้อม API Key)

ต้องแนบ Header `x-api-key` ไปด้วยทุกครั้ง

**Curl Example:**
```bash
curl -H "x-api-key: YOUR_API_KEY" http://localhost:3000/api/generate --output wifi-credentials.pdf
```

### การใช้งานกับ n8n

1. **Authentication**:
   - ใน HTTP Request node, เลือก **Authentication** เป็น `Header Auth`
   - สร้าง Credential ใหม่:
     - **Name**: `x-api-key`
     - **Value**: (ค่า API Key จากไฟล์ `.env`)
   - หรือใส่ใน **Headers** โดยตรง:
     - **Name**: `x-api-key`
     - **Value**: `YOUR_API_KEY`

2. **Error Handling**:
   - ถ้า API Key ไม่ถูกต้อง Server จะตอบกลับ `401 Unauthorized`
   - ถ้าเรียกถี่เกินไป Server จะตอบกลับ `429 Too Many Requests`

## Print Service

(ส่วนนี้เหมือนเดิม ดูรายละเอียดในเวอร์ชันเก่า หรือ README ต้นฉบับ)

## โครงสร้างโปรเจกต์

```
WIFI-GENER/
├── server.js              # Express server และ API endpoint
├── middleware/            # Middleware (Auth, etc.)
├── generators/            # Logic สำหรับ generate credentials
├── utils/                 # Utilities
├── templates/             # PDF Templates
├── output/                # Output folders
├── .env                   # Environment variables (ไม่ควร commit ขึ้น git)
└── .env.example           # ตัวอย่างไฟล์ Environment variables
```

## Environment Variables

- `PORT`: Port ที่ server จะรัน (default: 3000)
- `API_KEY`: คีย์สำหรับยืนยันตัวตน (Required)

## License

ISC
