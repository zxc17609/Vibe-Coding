import React, { useState } from 'react'

const COLORS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#ef4444',
  '#f97316', '#eab308', '#22c55e', '#06b6d4',
]

interface Props {
  onClose: () => void
  onCreate: (name: string, color: string, group?: string) => Promise<void>
  existingGroups?: string[]
}

export default function CreateTopicModal({ onClose, onCreate, existingGroups = [] }: Props) {
  const [name, setName] = useState('')
  const [color, setColor] = useState(COLORS[0])
  const [group, setGroup] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async () => {
    if (!name.trim()) return
    setLoading(true)
    try {
      await onCreate(name.trim(), color, group.trim() || undefined)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-gray-900 border border-white/15 rounded-2xl w-full max-w-sm mx-4 overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <h3 className="font-semibold">새 작업 만들기</h3>
          <button onClick={onClose} className="text-white/40 hover:text-white transition">✕</button>
        </div>

        <div className="p-5 space-y-4">
          <input
            type="text"
            placeholder="작업 이름"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            autoFocus
            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white placeholder-white/30 outline-none focus:border-white/30"
          />

          {/* Group */}
          <div>
            <div className="text-xs text-white/40 mb-2">그룹 <span className="text-white/20">(선택)</span></div>
            <input
              type="text"
              placeholder="그룹 이름 입력 또는 선택"
              value={group}
              onChange={(e) => setGroup(e.target.value)}
              list="group-list"
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white placeholder-white/30 outline-none focus:border-white/30"
            />
            {existingGroups.length > 0 && (
              <datalist id="group-list">
                {existingGroups.map((g) => <option key={g} value={g} />)}
              </datalist>
            )}
            {existingGroups.length > 0 && (
              <div className="flex gap-1.5 flex-wrap mt-2">
                {existingGroups.map((g) => (
                  <button
                    key={g}
                    onClick={() => setGroup(g === group ? '' : g)}
                    className={`text-[10px] px-2 py-0.5 rounded-full border transition-all ${
                      group === g
                        ? 'bg-indigo-500/25 border-indigo-400/35 text-indigo-300'
                        : 'bg-white/5 border-white/10 text-white/35 hover:border-white/20'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="text-xs text-white/40 mb-2">색상</div>
            <div className="flex gap-2 flex-wrap">
              {COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`w-7 h-7 rounded-full transition-all ${
                    color === c ? 'ring-2 ring-white ring-offset-1 ring-offset-gray-900 scale-110' : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-2 px-5 pb-5">
          <button onClick={onClose} className="flex-1 py-2 rounded-lg bg-white/5 hover:bg-white/10 transition text-sm">
            취소
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading || !name.trim()}
            className="flex-1 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed transition text-sm font-medium"
          >
            {loading ? '생성 중...' : '만들기'}
          </button>
        </div>
      </div>
    </div>
  )
}
