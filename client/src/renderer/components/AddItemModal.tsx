import React, { useState, useRef } from 'react'

type TabType = 'CODE' | 'FILE'

interface Props {
  topicId: string
  author: string
  onClose: () => void
  onAdd: (payload: FormData | { topicId: string; content: string; type: string; author?: string }) => Promise<void>
}

export default function AddItemModal({ topicId, author, onClose, onAdd }: Props) {
  const [tab, setTab] = useState<TabType>('FILE')
  const [content, setContent] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const handleSubmit = async () => {
    setLoading(true)
    try {
      if (tab === 'FILE') {
        if (!file) return
        const fd = new FormData()
        fd.append('topicId', topicId)
        fd.append('file', file)
        fd.append('author', author || 'anonymous')
        await onAdd(fd)
      } else {
        if (!content.trim()) return
        await onAdd({ topicId, content: content.trim(), type: 'CODE', author: author || 'anonymous' })
      }
    } finally {
      setLoading(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const dropped = e.dataTransfer.files[0]
    if (dropped) { setFile(dropped); setTab('FILE') }
  }

  const canSubmit = tab === 'FILE' ? !!file : content.trim().length > 0

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 backdrop-blur-md">
      <div className="bg-gray-900/95 border border-white/15 rounded-2xl w-full max-w-lg mx-4 overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <h3 className="font-semibold text-sm text-white/90">파일 / 코드 추가</h3>
          <button onClick={onClose} className="text-white/30 hover:text-white transition text-lg leading-none">✕</button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-white/8">
          {(['FILE', 'CODE'] as TabType[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-3 text-sm font-medium transition-all border-b-2 ${
                tab === t
                  ? 'border-indigo-500 text-white'
                  : 'border-transparent text-white/35 hover:text-white/60'
              }`}
            >
              {t === 'FILE' ? '📁 파일 업로드' : '</> 코드 스니펫'}
            </button>
          ))}
        </div>

        <div className="p-5">
          {tab === 'FILE' ? (
            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all ${
                dragging
                  ? 'border-indigo-400 bg-indigo-500/10'
                  : file
                  ? 'border-purple-400/40 bg-purple-500/8'
                  : 'border-white/15 hover:border-white/30 hover:bg-white/3'
              }`}
            >
              {file ? (
                <div>
                  <div className="text-4xl mb-3">📎</div>
                  <div className="text-sm text-white/85 font-medium truncate px-4">{file.name}</div>
                  <div className="text-xs text-white/35 mt-1">
                    {file.size < 1024 * 1024
                      ? `${(file.size / 1024).toFixed(1)} KB`
                      : `${(file.size / 1024 / 1024).toFixed(1)} MB`}
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); setFile(null) }}
                    className="mt-3 text-xs text-white/30 hover:text-red-400 transition"
                  >
                    취소
                  </button>
                </div>
              ) : (
                <div>
                  <div className="text-4xl mb-3 opacity-40">📁</div>
                  <div className="text-sm text-white/45 font-medium">드래그하거나 클릭해서 파일 선택</div>
                  <div className="text-xs text-white/25 mt-1.5">최대 100MB</div>
                </div>
              )}
              <input
                ref={fileRef}
                type="file"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </div>
          ) : (
            <textarea
              autoFocus
              placeholder="코드를 붙여넣으세요..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={10}
              className="w-full bg-black/30 border border-orange-500/20 rounded-xl px-4 py-3 text-sm text-orange-100/80 placeholder-white/20 outline-none focus:border-orange-500/40 resize-none font-mono leading-relaxed"
            />
          )}
        </div>

        <div className="flex gap-2.5 px-5 pb-5">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 transition text-sm text-white/70"
          >
            취소
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading || !canSubmit}
            className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-30 disabled:cursor-not-allowed transition text-sm font-semibold"
          >
            {loading ? '업로드 중...' : '추가하기'}
          </button>
        </div>
      </div>
    </div>
  )
}
