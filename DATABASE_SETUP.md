# การตั้งค่าฐานข้อมูล Supabase

## วิธีตั้งค่าฐานข้อมูลเพื่อให้ประกาศแสดงเหมือนกันทุกคน

### 1. สร้างโปรเจค Supabase
1. ไปที่ [supabase.com](https://supabase.com)
2. สร้างบัญชีและโปรเจคใหม่
3. ไปที่ Settings > API
4. คัดลอก URL และ anon key

### 2. สร้างไฟล์ .env.local
สร้างไฟล์ `.env.local` ในโฟลเดอร์หลักของโปรเจค:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

### 3. รัน SQL Script
1. ไปที่ Supabase Dashboard > SQL Editor
2. คัดลอกโค้ดจากไฟล์ `database_setup_updated.sql`
3. รัน SQL script

### 4. เริ่มต้นเซิร์ฟเวอร์ใหม่
```bash
npm run dev
```

## ข้อดีของการใช้ฐานข้อมูล
- ✅ ประกาศแสดงเหมือนกันทุกคน
- ✅ ข้อมูลไม่หายเมื่อปิดเบราว์เซอร์
- ✅ สามารถจัดการข้อมูลได้จากทุกที่
- ✅ รองรับการใช้งานหลายคนพร้อมกัน

## หากไม่ต้องการใช้ฐานข้อมูล
หากต้องการใช้ localStorage แทน ให้แก้ไขโค้ดใน:
- `src/app/delivery/page.js` - เพิ่ม localStorage fallback
- `src/app/manager/page.js` - เพิ่ม localStorage backup
