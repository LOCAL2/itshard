import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Database schema for the family website
export const createTables = async () => {
  // This would be run in Supabase SQL editor
  const schema = `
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
  `;
  
  console.log('Database schema created. Run this in Supabase SQL editor:', schema);
  return schema;
};

// Helper functions for common operations
export const getUsers = async () => {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .order('name');
  
  if (error) throw error;
  return data;
};

export const getCurrentAnnouncement = async () => {
  const { data, error } = await supabase
    .from('weekly_announcements')
    .select(`
      *,
      weekly_items (
        required_amount,
        items (name, image_path, default_amount)
      )
    `)
    .eq('is_active', true)
    .single();
  
  if (error && error.code !== 'PGRST116') throw error;
  return data;
};

export const getDeliveryStatus = async (announcementId) => {
  const { data, error } = await supabase
    .from('delivery_status')
    .select(`
      *,
      users (name, avatar, phone)
    `)
    .eq('announcement_id', announcementId);
  
  if (error) throw error;
  return data;
};

export const updateDeliveryStatus = async (userId, announcementId, status, itemsSent = [], amountSent = 0, notes = '') => {
  const { data, error } = await supabase
    .from('delivery_status')
    .upsert({
      user_id: userId,
      announcement_id: announcementId,
      status,
      items_sent: itemsSent,
      amount_sent: amountSent,
      notes,
      last_updated: new Date().toISOString()
    })
    .select();
  
  if (error) throw error;
  return data;
};

export const createWeeklyAnnouncement = async (message, startDate, endDate, items, createdBy) => {
  // First, deactivate current announcement
  await supabase
    .from('weekly_announcements')
    .update({ is_active: false })
    .eq('is_active', true);

  // Create new announcement
  const { data: announcement, error: announcementError } = await supabase
    .from('weekly_announcements')
    .insert({
      message,
      start_date: startDate,
      end_date: endDate,
      created_by: createdBy
    })
    .select()
    .single();

  if (announcementError) throw announcementError;

  // Add weekly items
  const weeklyItems = items.map(item => ({
    announcement_id: announcement.id,
    item_id: item.id,
    required_amount: item.amount || 0
  }));

  const { error: itemsError } = await supabase
    .from('weekly_items')
    .insert(weeklyItems);

  if (itemsError) throw itemsError;

  return announcement;
};

export const subscribeToDeliveryUpdates = (callback) => {
  return supabase
    .channel('delivery_updates')
    .on('postgres_changes', 
      { event: 'UPDATE', schema: 'public', table: 'delivery_status' },
      callback
    )
    .subscribe();
};

