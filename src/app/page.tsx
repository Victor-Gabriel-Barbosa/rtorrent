'use client'
import { useState, useRef, useEffect, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { RotaProtegida } from '@/components/RotaProtegida'

interface FileInfo {
  id: string
  name: string
  size_bytes: number
  mime: string
  path: string
  user_id: string
  created_at?: string
}

export default function Home() {
  const { user, signOut } = useAuth()
  const [progress, setProgress] = useState<number>(0)
  const [files, setFiles] = useState<FileInfo[]>([])
  const inputRef = useRef<HTMLInputElement>(null)

  const fetchFiles = useCallback(async () => {
    if (!user) return
    const res = await fetch(`/api/files?userId=${user.id}`)
    const json = await res.json()
    setFiles(json.files ?? [])
  }, [user])

  useEffect(() => {
    fetchFiles()
  }, [fetchFiles])

  async function upload(file: File) {
    if (!user) return
    
    const form = new FormData()
    form.append('file', file)
    form.append('userId', user.id)

    // Usando XHR p/ acompanharmos o progresso
    await new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      xhr.open('POST', '/api/upload')
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100))
      }
      xhr.onload = () => xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(xhr.responseText)
      xhr.onerror = () => reject(xhr.responseText)
      xhr.send(form)
    })

    setProgress(0)
    await fetchFiles()
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault()
    const f = e.dataTransfer.files?.[0]
    if (f) upload(f)
  }

  return (
    <RotaProtegida>
      <main className="min-h-dvh p-6 mx-auto max-w-3xl">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-bold">Compartilhamento de Arquivos</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">
              Olá, {user?.email}
            </span>
            <button
              onClick={signOut}
              className="px-4 py-2 text-sm rounded-lg border hover:bg-gray-50"
            >
              Sair
            </button>
          </div>
        </div>

        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={onDrop}
          className="border-2 border-dashed rounded-2xl p-8 text-center mb-4"
        >
          Arraste e solte um arquivo aqui
          <div className="my-2">ou</div>
          <button
            className="px-4 py-2 rounded-xl shadow"
            onClick={() => inputRef.current?.click()}
          >
            Selecionar arquivo
          </button>
          <input
            ref={inputRef}
            type="file"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
          />
        </div>

        {progress > 0 && (
          <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
            <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${progress}%` }} />
            <p className="text-sm mt-1">{progress}%</p>
          </div>
        )}

        <h2 className="text-xl font-semibold mt-6 mb-2">Meus arquivos</h2>
        <ul className="space-y-2">
          {files.map((f) => (
            <li key={f.id} className="p-3 border rounded-xl flex items-center justify-between">
              <div className="truncate">
                <div className="font-medium truncate">{f.name}</div>
                <div className="text-sm opacity-70">
                  {(Number(f.size_bytes) / 1024).toFixed(1)} KB • {f.mime}
                </div>
              </div>
              <div className="flex gap-2">
                <a
                  className="px-3 py-1 rounded-lg border"
                  href={`/api/files/${f.id}/url`}
                  onClick={async (e) => {
                    e.preventDefault()
                    const r = await fetch(`/api/files/${f.id}/url`)
                    const j = await r.json()
                    if (j.url) window.open(j.url, '_blank')
                  }}
                >
                  Baixar
                </a>
                <button
                  className="px-3 py-1 rounded-lg border"
                  onClick={async () => {
                    await fetch(`/api/files/${f.id}`, { method: 'DELETE' })
                    await fetchFiles()
                  }}
                >
                  Excluir
                </button>
              </div>
            </li>
          ))}
        </ul>
      </main>
    </RotaProtegida>
  )
}