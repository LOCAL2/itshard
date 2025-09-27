import { NextResponse } from 'next/server';
import { supabase } from '../../../lib/supabase';

// GET - ดึงรายการ weekly items สำหรับ announcement ปัจจุบัน
export async function GET() {
  try {
    const { searchParams } = new URL(request.url);
    const announcementId = searchParams.get('announcementId');

    let query = supabase
      .from('weekly_items')
      .select(`
        *,
        items (name, image_path, amount, description)
      `);

    if (announcementId) {
      query = query.eq('announcement_id', announcementId);
    } else {
      // Get current active announcement
      const { data: announcement } = await supabase
        .from('weekly_announcements')
        .select('id')
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (announcement) {
        query = query.eq('announcement_id', announcement.id);
      }
    }

    const { data, error } = await query.order('created_at');

    if (error) throw error;

    return NextResponse.json({ data, error: null });
  } catch (error) {
    console.error('Error fetching weekly items:', error);
    return NextResponse.json({ data: null, error: error.message }, { status: 500 });
  }
}

// POST - สร้าง weekly item ใหม่
export async function POST(request) {
  try {
    const { announcementId, itemId, quantity } = await request.json();

    const { data, error } = await supabase
      .from('weekly_items')
      .insert({
        announcement_id: announcementId,
        item_id: itemId,
        quantity: quantity || 0
      })
      .select(`
        *,
        items (name, image_path, amount, description)
      `)
      .single();

    if (error) throw error;

    return NextResponse.json({ data, error: null });
  } catch (error) {
    console.error('Error creating weekly item:', error);
    return NextResponse.json({ data: null, error: error.message }, { status: 500 });
  }
}

// PUT - อัปเดต weekly item
export async function PUT(request) {
  try {
    const { id, quantity } = await request.json();

    const { data, error } = await supabase
      .from('weekly_items')
      .update({
        quantity: quantity || 0
      })
      .eq('id', id)
      .select(`
        *,
        items (name, image_path, amount, description)
      `)
      .single();

    if (error) throw error;

    return NextResponse.json({ data, error: null });
  } catch (error) {
    console.error('Error updating weekly item:', error);
    return NextResponse.json({ data: null, error: error.message }, { status: 500 });
  }
}

// DELETE - ลบ weekly item
export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ data: null, error: 'ID is required' }, { status: 400 });
    }

    const { error } = await supabase
      .from('weekly_items')
      .delete()
      .eq('id', id);

    if (error) throw error;

    return NextResponse.json({ data: { success: true }, error: null });
  } catch (error) {
    console.error('Error deleting weekly item:', error);
    return NextResponse.json({ data: null, error: error.message }, { status: 500 });
  }
}
