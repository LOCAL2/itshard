import { NextResponse } from 'next/server';
import { supabase } from '../../../lib/supabase';

// GET - ดึงประกาศปัจจุบัน
export async function GET() {
  try {
    // Check if Supabase is configured
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      return NextResponse.json({ 
        data: null, 
        error: 'Database not configured. Please set up Supabase environment variables.' 
      }, { status: 503 });
    }

    const { data, error } = await supabase
      .from('weekly_announcements')
      .select(`
        *,
        weekly_items (
          quantity,
          items (name, image_path, amount)
        )
      `)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw error;
    }

    // Transform data to match frontend expectations
    if (data) {
      data.message = data.description;
    }

    return NextResponse.json({ data, error: null });
  } catch (error) {
    console.error('Error fetching announcement:', error);
    return NextResponse.json({ data: null, error: error.message }, { status: 500 });
  }
}

// POST - สร้างประกาศใหม่
export async function POST(request) {
  try {
    const { message, startDate, endDate, items } = await request.json();

    // Check if Supabase is configured
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      return NextResponse.json({ 
        data: null, 
        error: 'Database not configured. Please set up Supabase environment variables.' 
      }, { status: 503 });
    }

    // Deactivate current announcement
    await supabase
      .from('weekly_announcements')
      .update({ is_active: false })
      .eq('is_active', true);

    // Create new announcement
    const { data: announcement, error: announcementError } = await supabase
      .from('weekly_announcements')
      .insert({
        title: 'ประกาศสัปดาห์นี้',
        description: message,
        start_date: startDate,
        end_date: endDate
      })
      .select()
      .single();

    if (announcementError) throw announcementError;

    // Transform data to match frontend expectations
    if (announcement) {
      announcement.message = announcement.description;
    }

    // Add weekly items if provided
    if (items && items.length > 0) {
      const weeklyItems = items.map(item => ({
        announcement_id: announcement.id,
        item_id: item.id,
        quantity: item.amount || 0
      }));

      const { error: itemsError } = await supabase
        .from('weekly_items')
        .insert(weeklyItems);

      if (itemsError) throw itemsError;
    }

    return NextResponse.json({ data: announcement, error: null });
  } catch (error) {
    console.error('Error creating announcement:', error);
    return NextResponse.json({ data: null, error: error.message }, { status: 500 });
  }
}

// PUT - อัปเดตประกาศ
export async function PUT(request) {
  try {
    const { id, message, startDate, endDate, items } = await request.json();

    // Update announcement
    const { data: announcement, error: announcementError } = await supabase
      .from('weekly_announcements')
      .update({
        description: message,
        start_date: startDate,
        end_date: endDate,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (announcementError) throw announcementError;

    // Transform data to match frontend expectations
    if (announcement) {
      announcement.message = announcement.description;
    }

    // Update weekly items if provided
    if (items && items.length > 0) {
      // Delete existing items
      await supabase
        .from('weekly_items')
        .delete()
        .eq('announcement_id', id);

      // Insert new items
      const weeklyItems = items.map(item => ({
        announcement_id: id,
        item_id: item.id,
        quantity: item.amount || 0
      }));

      const { error: itemsError } = await supabase
        .from('weekly_items')
        .insert(weeklyItems);

      if (itemsError) throw itemsError;
    }

    return NextResponse.json({ data: announcement, error: null });
  } catch (error) {
    console.error('Error updating announcement:', error);
    return NextResponse.json({ data: null, error: error.message }, { status: 500 });
  }
}

// DELETE - ลบประกาศ
export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ data: null, error: 'ID is required' }, { status: 400 });
    }

    // Delete announcement (cascade will handle weekly_items)
    const { error } = await supabase
      .from('weekly_announcements')
      .delete()
      .eq('id', id);

    if (error) throw error;

    return NextResponse.json({ data: { success: true }, error: null });
  } catch (error) {
    console.error('Error deleting announcement:', error);
    return NextResponse.json({ data: null, error: error.message }, { status: 500 });
  }
}
