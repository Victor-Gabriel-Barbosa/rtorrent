import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { data: row, error } = await supabaseAdmin
    .from('files')
    .select('path')
    .eq('id', params.id)
    .single()
  if (error || !row) return NextResponse.json({ error: 'not found' }, { status: 404 })

  const bucket = process.env.SUPABASE_STORAGE_BUCKET!
  const { error: delErr } = await supabaseAdmin.storage.from(bucket).remove([row.path])
  if (delErr) return NextResponse.json({ error: delErr.message }, { status: 500 })

  await supabaseAdmin.from('files').delete().eq('id', params.id)
  return NextResponse.json({ ok: true })
}