import { NextResponse } from 'next/server';
import { supabase } from '../../../lib/supabase';

// GET - ดึงรายการ items ทั้งหมด
export async function GET() {
  try {
    const { data, error } = await supabase
      .from('items')
      .select('*')
      .eq('is_active', true)
      .order('name');

    if (error) throw error;

    return NextResponse.json({ data, error: null });
  } catch (error) {
    console.error('Error fetching items:', error);
    return NextResponse.json({ data: null, error: error.message }, { status: 500 });
  }
}

// POST - สร้าง item ใหม่
export async function POST(request) {
  try {
    const { name, imagePath, amount, description } = await request.json();

    const { data, error } = await supabase
      .from('items')
      .insert({
        name,
        image_path: imagePath,
        amount: amount || 0,
        description
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ data, error: null });
  } catch (error) {
    console.error('Error creating item:', error);
    return NextResponse.json({ data: null, error: error.message }, { status: 500 });
  }
}

// PUT - อัปเดต item
export async function PUT(request) {
  try {
    const { id, name, imagePath, amount, description } = await request.json();

    const { data, error } = await supabase
      .from('items')
      .update({
        name,
        image_path: imagePath,
        amount: amount || 0,
        description,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ data, error: null });
  } catch (error) {
    console.error('Error updating item:', error);
    return NextResponse.json({ data: null, error: error.message }, { status: 500 });
  }
}

// DELETE - ลบ item
export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ data: null, error: 'ID is required' }, { status: 400 });
    }

    const { error } = await supabase
      .from('items')
      .update({ is_active: false })
      .eq('id', id);

    if (error) throw error;

    return NextResponse.json({ data: { success: true }, error: null });
  } catch (error) {
    console.error('Error deleting item:', error);
    return NextResponse.json({ data: null, error: error.message }, { status: 500 });
  }
}
