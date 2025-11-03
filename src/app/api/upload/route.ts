import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabaseAdmin'
import { randomUUID } from 'crypto'

export const runtime = 'nodejs' // Garante Blob/file APIs

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData()
    const file = form.get('file') as File | null
    const userId = form.get('userId') as string | null
    if (!file || !userId) {
      return NextResponse.json({ error: 'missing file or userId' }, { status: 400 })
    }

    const bucket = process.env.SUPABASE_STORAGE_BUCKET!
    const ext = file.name.split('.').pop() || 'bin'
    const path = `${userId}/${randomUUID()}.${ext}`
    const arrayBuffer = await file.arrayBuffer()

    // 1) Upload para Storage
    const { error: upErr } = await supabaseAdmin.storage
      .from(bucket)
      .upload(path, Buffer.from(arrayBuffer), {
        contentType: file.type || 'application/octet-stream',
        upsert: false
      })
    if (upErr) throw upErr

    // 2) Metadados no Postgres
    const { error: dbErr } = await supabaseAdmin
      .from('files')
      .insert({
        user_id: userId,
        name: file.name,
        path,
        size_bytes: file.size,
        mime: file.type || 'application/octet-stream'
      })
    if (dbErr) throw dbErr

    return NextResponse.json({ ok: true })
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Erro desconhecido'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}