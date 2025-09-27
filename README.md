# ครอบครัวเรา - Family Website

เว็บไซต์ครอบครัวที่มีธีมสีแดง/ดำ พร้อมระบบจัดการสมาชิกและติดตามการส่งของ-เงิน

## ฟีเจอร์หลัก

### 🏠 หน้าหลัก
- แสดงสมาชิกครอบครัวทั้งหมด
- แสดงรูปภาพ, ชื่อ, และตำแหน่ง
- ระบบสถิติแบบ real-time
- ประกาศสัปดาห์

### 📞 Star 2.0 (เบอร์โทรศัพท์)
- ระบบค้นหาเบอร์โทรศัพท์
- แสดงข้อมูลสมาชิกพร้อมเบอร์โทร
- ฟังก์ชันโทรและคัดลอกเบอร์

### 📦 ส่งของ-เงิน
- ติดตามสถานะการส่งของ
- แสดงรายการที่ต้องส่ง
- ระบบอัพเดทสถานะแบบ real-time

### 🛠️ จัดการหลังบ้าน
- เข้าสู่ระบบด้วย Discord
- สร้างประกาศสัปดาห์
- จัดการรายการที่ต้องส่ง
- ควบคุมสถานะสมาชิก

## การติดตั้ง

### 1. ติดตั้ง Dependencies
```bash
npm install
```

### 2. ตั้งค่า Environment Variables
สร้างไฟล์ `.env.local` และเพิ่ม:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url_here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key_here

# Discord OAuth (สำหรับจัดการหลังบ้าน)
DISCORD_CLIENT_ID=your_discord_client_id_here
DISCORD_CLIENT_SECRET=your_discord_client_secret_here
DISCORD_REDIRECT_URI=http://localhost:3000/api/auth/callback/discord

# Authorized Manager Discord User IDs
AUTHORIZED_MANAGER_IDS=389294709014528001,848794291232702464
```

### 3. ตั้งค่า Supabase Database
รัน SQL ต่อไปนี้ใน Supabase SQL Editor:

```sql
-- Users table (extends family data)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT,
  avatar TEXT,
  discord_id TEXT UNIQUE,
  is_manager BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Weekly announcements
CREATE TABLE IF NOT EXISTS weekly_announcements (
  id SERIAL PRIMARY KEY,
  message TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  is_active BOOLEAN DEFAULT TRUE
);

-- Items that can be sent
CREATE TABLE IF NOT EXISTS items (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  image_path TEXT NOT NULL,
  default_amount DECIMAL(10,2) DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Weekly item requirements
CREATE TABLE IF NOT EXISTS weekly_items (
  id SERIAL PRIMARY KEY,
  announcement_id INTEGER REFERENCES weekly_announcements(id),
  item_id INTEGER REFERENCES items(id),
  required_amount DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Delivery status tracking
CREATE TABLE IF NOT EXISTS delivery_status (
  id SERIAL PRIMARY KEY,
  user_id TEXT REFERENCES users(id),
  announcement_id INTEGER REFERENCES weekly_announcements(id),
  status TEXT CHECK (status IN ('not-sent', 'pending', 'completed')) DEFAULT 'not-sent',
  items_sent JSONB DEFAULT '[]',
  amount_sent DECIMAL(10,2) DEFAULT 0,
  notes TEXT,
  last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, announcement_id)
);

-- Real-time subscriptions
CREATE OR REPLACE FUNCTION notify_delivery_update()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM pg_notify('delivery_update', json_build_object(
    'user_id', NEW.user_id,
    'status', NEW.status,
    'updated_at', NEW.last_updated
  )::text);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER delivery_update_trigger
  AFTER UPDATE ON delivery_status
  FOR EACH ROW
  EXECUTE FUNCTION notify_delivery_update();
```

### 4. เริ่มต้น Development Server
```bash
npm run dev
```

เปิด [http://localhost:3000](http://localhost:3000) เพื่อดูเว็บไซต์

## โครงสร้างไฟล์

```
src/
├── app/
│   ├── page.js              # หน้าหลัก
│   ├── phone/page.js        # หน้าเบอร์โทรศัพท์
│   ├── delivery/page.js     # หน้าส่งของ-เงิน
│   ├── manager/page.js      # หน้าจัดการหลังบ้าน
│   └── globals.css          # สไตล์หลัก
├── lib/
│   └── supabase.js          # การเชื่อมต่อ Supabase
├── config/
│   └── env.js               # การตั้งค่า Environment
└── public/
    ├── data.json            # ข้อมูลสมาชิกครอบครัว
    └── items/               # รูปภาพรายการต่างๆ
```

## ฟีเจอร์พิเศษ

- **Real-time Updates**: ข้อมูลอัพเดทแบบ real-time ผ่าน Supabase
- **Discord Authentication**: ระบบเข้าสู่ระบบสำหรับผู้จัดการ
- **Responsive Design**: รองรับทุกขนาดหน้าจอ
- **Red/Black Theme**: ธีมสีแดง/ดำตามที่ต้องการ

## การใช้งาน

1. **หน้าหลัก**: ดูสมาชิกครอบครัวและสถิติ
2. **เบอร์โทรศัพท์**: ค้นหาและโทรหาเพื่อน
3. **ส่งของ-เงิน**: ติดตามสถานะการส่ง
4. **จัดการหลังบ้าน**: สร้างประกาศและจัดการสมาชิก

## การพัฒนาเพิ่มเติม

- เพิ่มระบบแจ้งเตือน
- เพิ่มระบบรายงาน
- เพิ่มระบบการเงิน
- เพิ่มระบบแชท