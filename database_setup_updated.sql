-- =============================================
-- Family Website Database Setup (Updated)
-- =============================================

-- Drop existing tables if they exist (in correct order due to foreign keys)
DROP TABLE IF EXISTS delivery_history CASCADE;
DROP TABLE IF EXISTS delivery_status CASCADE;
DROP TABLE IF EXISTS weekly_items CASCADE;
DROP TABLE IF EXISTS weekly_announcements CASCADE;
DROP TABLE IF EXISTS items CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS system_settings CASCADE;

-- =============================================
-- Create Tables
-- =============================================

-- Users table (simplified - only for delivery tracking)
CREATE TABLE users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT,
    avatar TEXT,
    status TEXT DEFAULT 'available' CHECK (status IN ('available', 'not_sent', 'sent')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Weekly announcements table
CREATE TABLE weekly_announcements (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Items table (for managing items to be sent)
CREATE TABLE items (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    image_path TEXT NOT NULL,
    amount DECIMAL(10,2) DEFAULT 0,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Weekly items table (items selected for current week)
CREATE TABLE weekly_items (
    id SERIAL PRIMARY KEY,
    announcement_id INTEGER REFERENCES weekly_announcements(id) ON DELETE CASCADE,
    item_id INTEGER REFERENCES items(id) ON DELETE CASCADE,
    quantity INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Delivery status table (tracking who sent what)
CREATE TABLE delivery_status (
    id SERIAL PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    announcement_id INTEGER REFERENCES weekly_announcements(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'not_sent' CHECK (status IN ('not_sent', 'sent', 'partial')),
    items_sent TEXT[], -- Array of item names sent
    money_sent DECIMAL(10,2) DEFAULT 0,
    notes TEXT,
    sent_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, announcement_id)
);

-- =============================================
-- Create Indexes
-- =============================================

CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_weekly_announcements_active ON weekly_announcements(is_active);
CREATE INDEX idx_weekly_announcements_dates ON weekly_announcements(start_date, end_date);
CREATE INDEX idx_items_active ON items(is_active);
CREATE INDEX idx_delivery_status_user ON delivery_status(user_id);
CREATE INDEX idx_delivery_status_announcement ON delivery_status(announcement_id);
CREATE INDEX idx_delivery_status_status ON delivery_status(status);

-- =============================================
-- Create Functions
-- =============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Function to get current active announcement
CREATE OR REPLACE FUNCTION get_current_announcement()
RETURNS TABLE (
    id INTEGER,
    title TEXT,
    description TEXT,
    start_date DATE,
    end_date DATE
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        wa.id,
        wa.title,
        wa.description,
        wa.start_date,
        wa.end_date
    FROM weekly_announcements wa
    WHERE wa.is_active = true
    AND wa.start_date <= CURRENT_DATE
    AND wa.end_date >= CURRENT_DATE
    ORDER BY wa.created_at DESC
    LIMIT 1;
END;
$$ LANGUAGE plpgsql;

-- Function to get delivery statistics
CREATE OR REPLACE FUNCTION get_delivery_stats()
RETURNS TABLE (
    total_users INTEGER,
    sent_count INTEGER,
    not_sent_count INTEGER,
    partial_count INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COUNT(DISTINCT u.id)::INTEGER as total_users,
        COUNT(CASE WHEN ds.status = 'sent' THEN 1 END)::INTEGER as sent_count,
        COUNT(CASE WHEN ds.status = 'not_sent' THEN 1 END)::INTEGER as not_sent_count,
        COUNT(CASE WHEN ds.status = 'partial' THEN 1 END)::INTEGER as partial_count
    FROM users u
    LEFT JOIN delivery_status ds ON u.id = ds.user_id
    LEFT JOIN weekly_announcements wa ON ds.announcement_id = wa.id
    WHERE wa.is_active = true;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- Create Triggers
-- =============================================

-- Update triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_weekly_announcements_updated_at BEFORE UPDATE ON weekly_announcements
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_items_updated_at BEFORE UPDATE ON items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_delivery_status_updated_at BEFORE UPDATE ON delivery_status
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- Enable Row Level Security (RLS)
-- =============================================

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE items ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_status ENABLE ROW LEVEL SECURITY;

-- Create policies (allow all for now - adjust based on your auth needs)
CREATE POLICY "Allow all operations on users" ON users FOR ALL USING (true);
CREATE POLICY "Allow all operations on weekly_announcements" ON weekly_announcements FOR ALL USING (true);
CREATE POLICY "Allow all operations on items" ON items FOR ALL USING (true);
CREATE POLICY "Allow all operations on weekly_items" ON weekly_items FOR ALL USING (true);
CREATE POLICY "Allow all operations on delivery_status" ON delivery_status FOR ALL USING (true);

-- =============================================
-- Insert Sample Data
-- =============================================

-- Insert sample users (from data.json)
INSERT INTO users (id, name, phone, avatar, status) VALUES
('1', 'คนนิครับ', '119557', '/default-avatar.svg', 'available'),
('2', 'รัต', '248591', '/default-avatar.svg', 'available'),
('3', 'John Doe', '123456', 'https://cdn.discordapp.com/avatars/123456789/avatar1.png', 'available'),
('4', 'Jane Smith', '789012', 'https://cdn.discordapp.com/avatars/987654321/avatar2.png', 'available'),
('5', 'Bob Johnson', '345678', 'https://cdn.discordapp.com/avatars/456789123/avatar3.png', 'available');

-- Insert sample items
INSERT INTO items (name, image_path, amount, description) VALUES
('ข้าวสาร', '/items/rice.png', 50.00, 'ข้าวสารหอมมะลิ 5 กิโลกรัม'),
('น้ำมันพืช', '/items/money.png', 80.00, 'น้ำมันพืชตราแม่ประนอม 1 ลิตร'),
('ไข่ไก่', '/items/money.png', 120.00, 'ไข่ไก่สด 30 ฟอง'),
('ผักสด', '/items/money.png', 100.00, 'ผักสดหลากหลายชนิด'),
('ผลไม้', '/items/money.png', 150.00, 'ผลไม้ตามฤดูกาล'),
('เนื้อหมู', '/items/money.png', 200.00, 'เนื้อหมูสับ 1 กิโลกรัม'),
('ไก่', '/items/money.png', 180.00, 'ไก่สด 1 ตัว'),
('ปลา', '/items/money.png', 160.00, 'ปลาสด 1 กิโลกรัม'),
('นม', '/items/money.png', 60.00, 'นมสด 1 ลิตร'),
('ขนมปัง', '/items/money.png', 40.00, 'ขนมปังสด 1 แถว');

-- Insert sample weekly announcement
INSERT INTO weekly_announcements (title, description, start_date, end_date) VALUES
('สัปดาห์นี้ส่งของ', 'สัปดาห์นี้ให้ส่งของและเงินตามรายการที่กำหนด', CURRENT_DATE, CURRENT_DATE + INTERVAL '7 days');

-- Insert sample weekly items
INSERT INTO weekly_items (announcement_id, item_id, quantity) VALUES
(1, 1, 2), -- ข้าวสาร 2 ถุง
(1, 2, 1), -- น้ำมันพืช 1 ขวด
(1, 3, 1), -- ไข่ไก่ 1 แพ็ค
(1, 4, 1), -- ผักสด 1 ชุด
(1, 5, 1); -- ผลไม้ 1 ชุด

-- Insert sample delivery status
INSERT INTO delivery_status (user_id, announcement_id, status, items_sent, money_sent, notes) VALUES
('1', 1, 'sent', ARRAY['ข้าวสาร', 'น้ำมันพืช'], 130.00, 'ส่งเรียบร้อยแล้ว'),
('2', 1, 'not_sent', ARRAY[]::TEXT[], 0.00, 'ยังไม่ได้ส่ง'),
('3', 1, 'partial', ARRAY['ข้าวสาร'], 50.00, 'ส่งบางส่วน'),
('4', 1, 'not_sent', ARRAY[]::TEXT[], 0.00, 'รอการส่ง'),
('5', 1, 'not_sent', ARRAY[]::TEXT[], 0.00, 'รอการส่ง');

-- =============================================
-- Create Views
-- =============================================

-- View for current week items with details
CREATE VIEW current_week_items AS
SELECT 
    wi.id,
    i.name,
    i.image_path,
    i.amount,
    wi.quantity,
    (i.amount * wi.quantity) as total_amount,
    i.description
FROM weekly_items wi
JOIN items i ON wi.item_id = i.id
JOIN weekly_announcements wa ON wi.announcement_id = wa.id
WHERE wa.is_active = true;

-- View for delivery status with user details
CREATE VIEW delivery_status_with_users AS
SELECT 
    ds.id,
    u.name as user_name,
    u.phone,
    u.avatar,
    ds.status,
    ds.items_sent,
    ds.money_sent,
    ds.notes,
    ds.sent_at,
    wa.title as announcement_title
FROM delivery_status ds
JOIN users u ON ds.user_id = u.id
JOIN weekly_announcements wa ON ds.announcement_id = wa.id
WHERE wa.is_active = true;

-- =============================================
-- Grant Permissions
-- =============================================

-- Grant necessary permissions (adjust based on your Supabase setup)
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO postgres;

-- =============================================
-- Enable Real-time
-- =============================================

-- Enable real-time for tables that need live updates
ALTER PUBLICATION supabase_realtime ADD TABLE users;
ALTER PUBLICATION supabase_realtime ADD TABLE weekly_announcements;
ALTER PUBLICATION supabase_realtime ADD TABLE delivery_status;

-- =============================================
-- Final Notes
-- =============================================

/*
This database setup includes:

1. **Users Table**: Stores family members from data.json
2. **Weekly Announcements**: Manages weekly delivery announcements
3. **Items Table**: Stores available items (should be populated from public/items)
4. **Weekly Items**: Items selected for current week
5. **Delivery Status**: Tracks who sent what

Key Features:
- Real-time updates for live data
- Proper indexing for performance
- RLS policies for security
- Helper functions for common queries
- Sample data for testing

To use this:
1. Run this SQL in your Supabase SQL editor
2. Update your app to fetch items from the database instead of hardcoded list
3. The items table should be populated with actual items from public/items directory
*/

