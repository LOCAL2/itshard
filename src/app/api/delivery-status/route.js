import { NextResponse } from 'next/server';
import { supabase } from '../../../lib/supabase';

// GET - ดึงสถานะการส่งของ
export async function GET() {
  try {
    const { searchParams } = new URL(request.url);
    const announcementId = searchParams.get('announcementId');
    const userId = searchParams.get('userId');

    let query = supabase
      .from('delivery_status')
      .select(`
        *,
        users (name, avatar, phone),
        weekly_announcements (message, start_date, end_date)
      `);

    if (announcementId) {
      query = query.eq('announcement_id', announcementId);
    }

    if (userId) {
      query = query.eq('user_id', userId);
    }

    const { data, error } = await query.order('last_updated', { ascending: false });

    if (error) throw error;

    return NextResponse.json({ data, error: null });
  } catch (error) {
    console.error('Error fetching delivery status:', error);
    return NextResponse.json({ data: null, error: error.message }, { status: 500 });
  }
}

// POST - สร้างหรืออัปเดตสถานะการส่งของ
export async function POST(request) {
  try {
    const { userId, announcementId, status, itemsSent, amountSent, notes } = await request.json();

    const { data, error } = await supabase
      .from('delivery_status')
      .upsert({
        user_id: userId,
        announcement_id: announcementId,
        status: status || 'not-sent',
        items_sent: itemsSent || [],
        amount_sent: amountSent || 0,
        notes: notes || '',
        last_updated: new Date().toISOString()
      })
      .select(`
        *,
        users (name, avatar, phone),
        weekly_announcements (message, start_date, end_date)
      `)
      .single();

    if (error) throw error;

    return NextResponse.json({ data, error: null });
  } catch (error) {
    console.error('Error updating delivery status:', error);
    return NextResponse.json({ data: null, error: error.message }, { status: 500 });
  }
}

// PUT - อัปเดตสถานะการส่งของ
export async function PUT(request) {
  try {
    const { id, status, itemsSent, amountSent, notes } = await request.json();

    const { data, error } = await supabase
      .from('delivery_status')
      .update({
        status: status || 'not-sent',
        items_sent: itemsSent || [],
        amount_sent: amountSent || 0,
        notes: notes || '',
        last_updated: new Date().toISOString()
      })
      .eq('id', id)
      .select(`
        *,
        users (name, avatar, phone),
        weekly_announcements (message, start_date, end_date)
      `)
      .single();

    if (error) throw error;

    return NextResponse.json({ data, error: null });
  } catch (error) {
    console.error('Error updating delivery status:', error);
    return NextResponse.json({ data: null, error: error.message }, { status: 500 });
  }
}

// DELETE - ลบสถานะการส่งของ
export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ data: null, error: 'ID is required' }, { status: 400 });
    }

    const { error } = await supabase
      .from('delivery_status')
      .delete()
      .eq('id', id);

    if (error) throw error;

    return NextResponse.json({ data: { success: true }, error: null });
  } catch (error) {
    console.error('Error deleting delivery status:', error);
    return NextResponse.json({ data: null, error: error.message }, { status: 500 });
  }
}
