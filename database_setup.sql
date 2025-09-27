-- =============================================
-- ครอบครัวเรา - Family Website Database Setup
-- =============================================

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- 1. Users Table (สมาชิกครอบครัว)
-- =============================================
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT,
    avatar TEXT,
    discord_id TEXT UNIQUE,
    is_manager BOOLEAN DEFAULT FALSE,
    position TEXT, -- ตำแหน่งในครอบครัว
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- 2. Weekly Announcements (ประกาศสัปดาห์)
-- =============================================
CREATE TABLE IF NOT EXISTS weekly_announcements (
    id SERIAL PRIMARY KEY,
    message TEXT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    created_by TEXT REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_active BOOLEAN DEFAULT TRUE
);

-- =============================================
-- 3. Items (รายการที่สามารถส่งได้)
-- =============================================
CREATE TABLE IF NOT EXISTS items (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    image_path TEXT NOT NULL,
    default_amount DECIMAL(10,2) DEFAULT 0,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- 4. Weekly Items (รายการที่ต้องส่งในสัปดาห์)
-- =============================================
CREATE TABLE IF NOT EXISTS weekly_items (
    id SERIAL PRIMARY KEY,
    announcement_id INTEGER REFERENCES weekly_announcements(id) ON DELETE CASCADE,
    item_id INTEGER REFERENCES items(id) ON DELETE CASCADE,
    required_amount DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- 5. Delivery Status (สถานะการส่งของ)
-- =============================================
CREATE TABLE IF NOT EXISTS delivery_status (
    id SERIAL PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    announcement_id INTEGER REFERENCES weekly_announcements(id) ON DELETE CASCADE,
    status TEXT CHECK (status IN ('not-sent', 'pending', 'completed')) DEFAULT 'not-sent',
    items_sent JSONB DEFAULT '[]',
    amount_sent DECIMAL(10,2) DEFAULT 0,
    notes TEXT,
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, announcement_id)
);

-- =============================================
-- 6. Delivery History (ประวัติการส่งของ)
-- =============================================
CREATE TABLE IF NOT EXISTS delivery_history (
    id SERIAL PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    announcement_id INTEGER REFERENCES weekly_announcements(id) ON DELETE CASCADE,
    action TEXT NOT NULL, -- 'created', 'updated', 'completed'
    old_status TEXT,
    new_status TEXT,
    items_sent JSONB,
    amount_sent DECIMAL(10,2),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- 7. System Settings (การตั้งค่าระบบ)
-- =============================================
CREATE TABLE IF NOT EXISTS system_settings (
    id SERIAL PRIMARY KEY,
    key TEXT UNIQUE NOT NULL,
    value JSONB NOT NULL,
    description TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- INDEXES สำหรับ Performance
-- =============================================

-- Users indexes
CREATE INDEX IF NOT EXISTS idx_users_discord_id ON users(discord_id);
CREATE INDEX IF NOT EXISTS idx_users_is_manager ON users(is_manager);

-- Weekly announcements indexes
CREATE INDEX IF NOT EXISTS idx_weekly_announcements_active ON weekly_announcements(is_active);
CREATE INDEX IF NOT EXISTS idx_weekly_announcements_dates ON weekly_announcements(start_date, end_date);

-- Delivery status indexes
CREATE INDEX IF NOT EXISTS idx_delivery_status_user ON delivery_status(user_id);
CREATE INDEX IF NOT EXISTS idx_delivery_status_announcement ON delivery_status(announcement_id);
CREATE INDEX IF NOT EXISTS idx_delivery_status_status ON delivery_status(status);

-- Weekly items indexes
CREATE INDEX IF NOT EXISTS idx_weekly_items_announcement ON weekly_items(announcement_id);
CREATE INDEX IF NOT EXISTS idx_weekly_items_item ON weekly_items(item_id);

-- =============================================
-- TRIGGERS สำหรับ Real-time Updates
-- =============================================

-- Function สำหรับ notify delivery updates
CREATE OR REPLACE FUNCTION notify_delivery_update()
RETURNS TRIGGER AS $$
BEGIN
    -- Notify delivery status changes
    PERFORM pg_notify('delivery_update', json_build_object(
        'user_id', NEW.user_id,
        'announcement_id', NEW.announcement_id,
        'status', NEW.status,
        'updated_at', NEW.last_updated,
        'action', 'update'
    )::text);
    
    -- Log to history
    INSERT INTO delivery_history (
        user_id, announcement_id, action, 
        old_status, new_status, items_sent, amount_sent, notes
    ) VALUES (
        NEW.user_id, NEW.announcement_id, 'updated',
        OLD.status, NEW.status, NEW.items_sent, NEW.amount_sent, NEW.notes
    );
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function สำหรับ notify new delivery status
CREATE OR REPLACE FUNCTION notify_delivery_create()
RETURNS TRIGGER AS $$
BEGIN
    -- Notify new delivery status
    PERFORM pg_notify('delivery_update', json_build_object(
        'user_id', NEW.user_id,
        'announcement_id', NEW.announcement_id,
        'status', NEW.status,
        'updated_at', NEW.last_updated,
        'action', 'create'
    )::text);
    
    -- Log to history
    INSERT INTO delivery_history (
        user_id, announcement_id, action, 
        new_status, items_sent, amount_sent, notes
    ) VALUES (
        NEW.user_id, NEW.announcement_id, 'created',
        NEW.status, NEW.items_sent, NEW.amount_sent, NEW.notes
    );
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function สำหรับ notify announcement changes
CREATE OR REPLACE FUNCTION notify_announcement_update()
RETURNS TRIGGER AS $$
BEGIN
    PERFORM pg_notify('announcement_update', json_build_object(
        'id', NEW.id,
        'message', NEW.message,
        'start_date', NEW.start_date,
        'end_date', NEW.end_date,
        'is_active', NEW.is_active,
        'action', 'update'
    )::text);
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- CREATE TRIGGERS
-- =============================================

-- Delivery status triggers
CREATE TRIGGER delivery_update_trigger
    AFTER UPDATE ON delivery_status
    FOR EACH ROW
    EXECUTE FUNCTION notify_delivery_update();

CREATE TRIGGER delivery_create_trigger
    AFTER INSERT ON delivery_status
    FOR EACH ROW
    EXECUTE FUNCTION notify_delivery_create();

-- Announcement triggers
CREATE TRIGGER announcement_update_trigger
    AFTER UPDATE ON weekly_announcements
    FOR EACH ROW
    EXECUTE FUNCTION notify_announcement_update();

-- =============================================
-- SAMPLE DATA (ข้อมูลตัวอย่าง)
-- =============================================

-- Insert sample users (จาก data.json)
INSERT INTO users (id, name, phone, avatar, is_manager) VALUES
('1', '杰达姆', '414463', 'https://cdn.discordapp.com/avatars/389294709014528001/72c0c589943323676b7cc92d03dc5696.png?size=1024', true),
('2', 'พ่อค้าขายฝัน ✔', '189004', 'https://cdn.discordapp.com/avatars/848794291232702464/b371987e558cc2b1dfb0b04245e53c6d.png?size=1024', true),
('3', 'panpis', '476883', 'https://cdn.discordapp.com/avatars/409606154977542155/d139ad81300d393b4021594e8e384a8f.png?size=1024', false),
('4', 'echo Hello World', '54014', 'https://cdn.discordapp.com/avatars/1416830028271845523/a824ca1f9cee86f32ff207c2190ab98b.png?size=1024', false),
('5', '𝖙!𝖒𝖊𝖑𝖊𝖘𝖘 21', '723140', 'https://cdn.discordapp.com/avatars/1348382733520470077/7f951b3e5844d9d41a74eb4e7c31192f.png?size=1024', false),
('6', 'คนนิครับ', '119557', 'https://cdn.discordapp.com/avatars/1340365102850773178/be291784286bd8c85c622d2028854a63.png?size=1024', false),
('7', 'wean', '63032', 'https://cdn.discordapp.com/avatars/504905406326243339/345d62b3689516d934528d58782ab8e3.webp?size=512', false),
('8', 'รัต', '248591', 'https://cdn.discordapp.com/avatars/920610505763225631/31a9daff3b88b4fd22aad84956d2efcc.webp?size=512', false),
('9', 'mike', '38623', 'https://cdn.discordapp.com/avatars/586851701189771284/70f504a05b5335bf7d9a5633db188e7f.webp?size=512', false),
('10', '!Kp', '278395', 'https://cdn.discordapp.com/avatars/839580183320592384/58fd21bc630db1fc61cb25abce3dae4c.webp?size=512', false)
ON CONFLICT (id) DO NOTHING;

-- Insert sample items
INSERT INTO items (name, image_path, default_amount, description) VALUES
('A', '/items/A.png', 100, 'Item A'),
('aed', '/items/aed.png', 50, 'AED Currency'),
('aed_EM', '/items/aed_EM.png', 75, 'AED EM Version'),
('aed_WZ', '/items/aed_WZ.png', 80, 'AED WZ Version'),
('afkbox', '/items/afkbox.png', 200, 'AFK Box'),
('afkbox_2', '/items/afkbox_2.png', 200, 'AFK Box Version 2'),
('afkbox_3', '/items/afkbox_3.png', 200, 'AFK Box Version 3'),
('afkocoin', '/items/afkocoin.png', 150, 'AFKO Coin'),
('afkocoin_2', '/items/afkocoin_2.png', 150, 'AFKO Coin Version 2'),
('CIVIC_box', '/items/300x300_CIVIC_box.png', 300, 'CIVIC Box')
ON CONFLICT DO NOTHING;

-- Insert sample system settings
INSERT INTO system_settings (key, value, description) VALUES
('app_name', '"ครอบครัวเรา"', 'ชื่อแอปพลิเคชัน'),
('theme', '{"primary": "#dc2626", "secondary": "#1a1a1a"}', 'ธีมสีของแอป'),
('max_items_per_week', '10', 'จำนวนรายการสูงสุดต่อสัปดาห์'),
('delivery_deadline_hours', '24', 'เวลาส่งของ (ชั่วโมง)')
ON CONFLICT (key) DO NOTHING;

-- =============================================
-- VIEWS สำหรับ Query ที่ซับซ้อน
-- =============================================

-- View สำหรับดูข้อมูลสมาชิกพร้อมสถานะล่าสุด
CREATE OR REPLACE VIEW user_delivery_status AS
SELECT 
    u.id,
    u.name,
    u.phone,
    u.avatar,
    u.is_manager,
    wa.id as current_announcement_id,
    wa.message as current_announcement,
    wa.start_date,
    wa.end_date,
    COALESCE(ds.status, 'not-sent') as delivery_status,
    COALESCE(ds.amount_sent, 0) as amount_sent,
    COALESCE(ds.items_sent, '[]'::jsonb) as items_sent,
    ds.last_updated
FROM users u
CROSS JOIN weekly_announcements wa
LEFT JOIN delivery_status ds ON u.id = ds.user_id AND wa.id = ds.announcement_id
WHERE wa.is_active = true;

-- View สำหรับสถิติการส่งของ
CREATE OR REPLACE VIEW delivery_stats AS
SELECT 
    wa.id as announcement_id,
    wa.message,
    wa.start_date,
    wa.end_date,
    COUNT(u.id) as total_users,
    COUNT(CASE WHEN ds.status = 'completed' THEN 1 END) as completed_count,
    COUNT(CASE WHEN ds.status = 'pending' THEN 1 END) as pending_count,
    COUNT(CASE WHEN ds.status = 'not-sent' OR ds.status IS NULL THEN 1 END) as not_sent_count,
    COALESCE(SUM(ds.amount_sent), 0) as total_amount
FROM weekly_announcements wa
CROSS JOIN users u
LEFT JOIN delivery_status ds ON u.id = ds.user_id AND wa.id = ds.announcement_id
WHERE wa.is_active = true
GROUP BY wa.id, wa.message, wa.start_date, wa.end_date;

-- =============================================
-- FUNCTIONS สำหรับ API
-- =============================================

-- Function สำหรับสร้าง announcement ใหม่
CREATE OR REPLACE FUNCTION create_weekly_announcement(
    p_message TEXT,
    p_start_date DATE,
    p_end_date DATE,
    p_created_by TEXT,
    p_items JSONB
) RETURNS INTEGER AS $$
DECLARE
    announcement_id INTEGER;
    item JSONB;
BEGIN
    -- Deactivate current announcements
    UPDATE weekly_announcements SET is_active = false WHERE is_active = true;
    
    -- Create new announcement
    INSERT INTO weekly_announcements (message, start_date, end_date, created_by)
    VALUES (p_message, p_start_date, p_end_date, p_created_by)
    RETURNING id INTO announcement_id;
    
    -- Add weekly items
    FOR item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        INSERT INTO weekly_items (announcement_id, item_id, required_amount)
        VALUES (
            announcement_id,
            (item->>'id')::INTEGER,
            (item->>'amount')::DECIMAL
        );
    END LOOP;
    
    RETURN announcement_id;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- RLS (Row Level Security) Policies
-- =============================================

-- Enable RLS on sensitive tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_announcements ENABLE ROW LEVEL SECURITY;

-- Policy: Users can read their own data
CREATE POLICY "Users can read own data" ON users
    FOR SELECT USING (true);

-- Policy: Anyone can read announcements
CREATE POLICY "Anyone can read announcements" ON weekly_announcements
    FOR SELECT USING (true);

-- Policy: Users can read delivery status
CREATE POLICY "Anyone can read delivery status" ON delivery_status
    FOR SELECT USING (true);

-- Policy: Only managers can update delivery status
CREATE POLICY "Managers can update delivery status" ON delivery_status
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = current_setting('request.jwt.claims', true)::json->>'sub'
            AND is_manager = true
        )
    );

-- =============================================
-- COMPLETION MESSAGE
-- =============================================

DO $$
BEGIN
    RAISE NOTICE '=============================================';
    RAISE NOTICE 'ครอบครัวเรา Database Setup Complete!';
    RAISE NOTICE '=============================================';
    RAISE NOTICE 'Tables created: users, weekly_announcements, items, weekly_items, delivery_status, delivery_history, system_settings';
    RAISE NOTICE 'Views created: user_delivery_status, delivery_stats';
    RAISE NOTICE 'Functions created: notify_delivery_update, notify_delivery_create, notify_announcement_update, create_weekly_announcement';
    RAISE NOTICE 'Triggers created: delivery_update_trigger, delivery_create_trigger, announcement_update_trigger';
    RAISE NOTICE 'Sample data inserted successfully!';
    RAISE NOTICE '=============================================';
END $$;
