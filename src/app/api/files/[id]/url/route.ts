// app/api/files/[id]/url/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  // Busca path do arquivo e valida dono
  const { data, error } = await supabaseAdmin
    .from('files')
    .select('path')
    .eq('id', params.id)
    .single()
  if (error || !data) return NextResponse.json({ error: 'not found' }, { status: 404 })

  const bucket = process.env.SUPABASE_STORAGE_BUCKET!
  const { data: signed, error: urlErr } = await supabaseAdmin.storage
    .from(bucket)
    .createSignedUrl(data.path, 60 * 10) // 10 minutos
  if (urlErr || !signed) return NextResponse.json({ error: 'url error' }, { status: 500 })

  return NextResponse.json({ url: signed.signedUrl })
}