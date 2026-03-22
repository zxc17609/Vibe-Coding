import React, { useState, useRef, useEffect, useMemo } from 'react'
import type { Topic, Item } from '../types'
import ItemCard from './ItemCard'
import AddItemModal from './AddItemModal'

interface Props {
  topic: Topic
  onAddItem: (topicId: string, payload: any) => Promise<any>
  onDeleteItem: (itemId: string, topicId: string) => Promise<void>
  onPinItem: (itemId: string, topicId: string) => Promise<void>
  onRenameItem: (itemId: string, topicId: string, filename: string) => Promise<void>
  onTitleItem: (itemId: string, topicId: string, title: string) => Promise<void>
  onUpdateTopic: (id: string, patch: { name?: string; tags?: string[] }) => Promise<void>
}

function stringToColor(str: string) {
  let hash = 0
  for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash)
  const colors = ['#6366f1','#8b5cf6','#ec4899','#f97316','#22c55e','#06b6d4','#eab308','#ef4444']
  return colors[Math.abs(hash) % colors.length]
}

// ─── Chat Bubble ───────────────────────────────────────────────────────────────
function ChatBubble({ item, onDelete, onPin, myName }: {
  item: Item; onDelete: () => void; onPin: () => void; myName: string
}) {
  const isMine = item.author === myName
  const color = stringToColor(item.author)
  const timeStr = new Date(item.createdAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })

  return (
    <div className={`group flex gap-2 ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
      {/* Avatar */}
      <div
        className="w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center text-[10px] font-bold mt-1"
        style={{ backgroundColor: color }}
      >
        {item.author[0]?.toUpperCase()}
      </div>

      <div className={`max-w-[75%] flex flex-col gap-0.5 ${isMine ? 'items-end' : 'items-start'}`}>
        {/* Name + time */}
        <div className={`flex items-center gap-1.5 px-1 ${isMine ? 'flex-row-reverse' : ''}`}>
          <span className="text-[10px] font-semibold text-white/40">{item.author}</span>
          <span className="text-[9px] text-white/20">{timeStr}</span>
          {item.pinned && <span className="text-[9px]">📌</span>}
        </div>

        {/* Bubble */}
        <div
          className={`relative px-3 py-2 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
            item.pinned
              ? 'bg-yellow-950/30 border border-yellow-500/20 text-white/80'
              : isMine
              ? 'bg-white/10 border border-white/10 text-white/80'
              : 'bg-white/6 border border-white/8 text-white/70'
          }`}
        >
          {item.content}

          {/* Action buttons on hover */}
          <div className={`absolute -top-2 ${isMine ? 'left-1' : 'right-1'} hidden group-hover:flex items-center gap-0.5 bg-gray-900 border border-white/10 rounded-lg px-1 py-0.5`}>
            <button
              onClick={onPin}
              className={`text-xs px-1 transition-colors ${item.pinned ? 'text-yellow-400' : 'text-white/30 hover:text-yellow-400'}`}
            >📌</button>
            <button onClick={onDelete} className="text-xs px-1 text-white/25 hover:text-red-400 transition-colors">✕</button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Main ──────────────────────────────────────────────────────────────────────
export default function TopicDetail({ topic, onAddItem, onDeleteItem, onPinItem, onRenameItem, onTitleItem, onUpdateTopic }: Props) {
  const [showModal, setShowModal] = useState(false)
  const [input, setInput] = useState('')
  const [author, setAuthor] = useState(() => localStorage.getItem('cb_author') || '')
  const [sending, setSending] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const chatEndRef = useRef<HTMLDivElement>(null)

  // topic name editing
  const [editingName, setEditingName] = useState(false)
  const [editName, setEditName] = useState(topic.name)
  const nameInputRef = useRef<HTMLInputElement>(null)

  // tag editing
  const [tagInput, setTagInput] = useState('')
  const [showTagInput, setShowTagInput] = useState(false)
  const tagInputRef = useRef<HTMLInputElement>(null)

  // drag & drop
  const [dragOver, setDragOver] = useState(false)
  const [uploading, setUploading] = useState<string[]>([])
  const dragCounterRef = useRef(0)

  // Jira description
  const [descExpanded, setDescExpanded] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)

  useEffect(() => { setEditName(topic.name) }, [topic.id, topic.name])
  useEffect(() => { setInput('') }, [topic.id])

  // auto-scroll chat to bottom on new messages
  const textItems = useMemo(
    () => [...topic.items.filter((i) => i.type === 'TEXT')].reverse(),
    [topic.items]
  )
  const assetItems = useMemo(
    () => [...topic.items.filter((i) => i.type !== 'TEXT')].sort((a, b) => {
      if (a.pinned && !b.pinned) return -1
      if (!a.pinned && b.pinned) return 1
      return 0
    }),
    [topic.items]
  )

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [textItems.length])

  useEffect(() => {
    const ta = textareaRef.current
    if (!ta) return
    ta.style.height = 'auto'
    ta.style.height = Math.min(ta.scrollHeight, 120) + 'px'
  }, [input])

  const commitName = () => {
    const trimmed = editName.trim()
    if (trimmed && trimmed !== topic.name) onUpdateTopic(topic.id, { name: trimmed })
    setEditingName(false)
  }

  const addTag = () => {
    const tag = tagInput.trim().replace(/^#/, '')
    if (!tag) { setShowTagInput(false); setTagInput(''); return }
    const current = topic.tags || []
    if (!current.includes(tag)) onUpdateTopic(topic.id, { tags: [...current, tag] })
    setTagInput('')
    setShowTagInput(false)
  }

  const removeTag = (tag: string) => {
    onUpdateTopic(topic.id, { tags: (topic.tags || []).filter((t) => t !== tag) })
  }

  const handleSend = async () => {
    const text = input.trim()
    if (!text || sending) return
    setSending(true)
    try {
      await onAddItem(topic.id, {
        topicId: topic.id,
        content: text,
        type: 'TEXT',
        author: author || 'anonymous',
      })
      setInput('')
    } finally {
      setSending(false)
      textareaRef.current?.focus()
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() }
  }

  const saveAuthor = (v: string) => {
    setAuthor(v)
    localStorage.setItem('cb_author', v)
  }

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault()
    dragCounterRef.current++
    if (e.dataTransfer.types.includes('Files')) setDragOver(true)
  }
  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    dragCounterRef.current--
    if (dragCounterRef.current === 0) setDragOver(false)
  }
  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy' }
  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    dragCounterRef.current = 0
    setDragOver(false)
    const files = Array.from(e.dataTransfer.files)
    if (!files.length) return
    setUploading(files.map((f) => f.name))
    try {
      await Promise.all(files.map((file) => {
        const fd = new FormData()
        fd.append('topicId', topic.id)
        fd.append('file', file)
        fd.append('author', author || 'anonymous')
        return onAddItem(topic.id, fd)
      }))
    } finally { setUploading([]) }
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-white/10 flex-shrink-0 gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2.5">
            <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: topic.color }} />
            {editingName ? (
              <input
                ref={nameInputRef}
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') commitName(); if (e.key === 'Escape') setEditingName(false) }}
                onBlur={commitName}
                autoFocus
                className="font-semibold text-base bg-transparent border-b border-white/30 outline-none text-white flex-1 min-w-0 pb-0.5"
              />
            ) : (
              <h2
                className="font-semibold text-base cursor-text hover:text-white/80 transition-colors truncate"
                onDoubleClick={() => { setEditName(topic.name); setEditingName(true); setTimeout(() => nameInputRef.current?.select(), 0) }}
              >
                {topic.name}
              </h2>
            )}
            <span className="text-xs text-white/25 bg-white/5 px-2 py-0.5 rounded-full flex-shrink-0">
              {topic.items.length}
            </span>
          </div>
          <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
            {(topic.tags || []).map((tag) => (
              <span key={tag} className="group/tag flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-white/6 border border-white/10 text-white/40 hover:border-white/20 transition-all">
                #{tag}
                <button onClick={() => removeTag(tag)} className="opacity-0 group-hover/tag:opacity-100 text-white/25 hover:text-red-400 transition-all leading-none">×</button>
              </span>
            ))}
            {showTagInput ? (
              <input
                ref={tagInputRef}
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') addTag(); if (e.key === 'Escape') { setShowTagInput(false); setTagInput('') } }}
                onBlur={addTag}
                placeholder="태그..."
                className="text-[10px] px-2 py-0.5 rounded-full bg-white/8 border border-white/20 text-white outline-none w-20"
              />
            ) : (
              <button onClick={() => { setShowTagInput(true); setTimeout(() => tagInputRef.current?.focus(), 0) }}
                className="text-[10px] px-2 py-0.5 rounded-full bg-white/4 border border-dashed border-white/12 text-white/20 hover:text-white/40 hover:border-white/20 transition-all">
                + 태그
              </button>
            )}
          </div>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex-shrink-0 text-xs bg-white/6 hover:bg-white/12 border border-white/8 transition-all px-3 py-1.5 rounded-lg font-medium text-white/50 hover:text-white flex items-center gap-1.5"
        >
          <span>📎</span><span>파일 · 코드 추가</span>
        </button>
      </div>

      {/* Jira description */}
      {topic.description && (
        <div className="flex-shrink-0 mx-4 mt-2 bg-white/3 border border-white/6 rounded-xl overflow-hidden">
          <button onClick={() => setDescExpanded(!descExpanded)}
            className="w-full flex items-center justify-between px-3.5 py-2 text-left hover:bg-white/3 transition">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-white/30">📋 이슈 설명</span>
              {topic.jiraKey && <span className="text-[10px] font-mono text-white/20">{topic.jiraKey}</span>}
            </div>
            <svg className={`w-3 h-3 text-white/20 transition-transform ${descExpanded ? 'rotate-180' : ''}`}
              viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
              <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          {descExpanded && (
            <div className="px-3.5 pb-3 border-t border-white/6">
              <p className="text-xs text-white/45 whitespace-pre-wrap leading-relaxed mt-2">{topic.description}</p>
            </div>
          )}
        </div>
      )}

      {/* Split body */}
      <div className="flex flex-1 overflow-hidden">

        {/* ── Left: Asset tiles ── */}
        <div
          className={`relative flex flex-col overflow-hidden transition-all duration-300 ${chatOpen ? 'border-r border-white/8' : ''}`}
          style={{ width: chatOpen ? '55%' : '100%' }}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
        >
          <div className="flex-1 overflow-y-auto p-3">
            {assetItems.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center opacity-40 gap-2">
                <div className="text-3xl">📎</div>
                <div className="text-xs text-white/40">파일, 코드, 링크를 추가해보세요</div>
                <div className="text-[10px] text-white/25">드래그 앤 드롭도 가능해요</div>
              </div>
            ) : (() => {
              const pinned = assetItems.filter((i) => i.pinned)
              const rest = assetItems.filter((i) => !i.pinned)
              return (
                <div className="space-y-3">
                  {pinned.length > 0 && (
                    <div>
                      <div className="flex items-center gap-1.5 mb-2">
                        <span className="text-[10px] text-yellow-400/60">📌</span>
                        <span className="text-[10px] font-semibold text-yellow-400/50 uppercase tracking-wider">고정됨</span>
                        <div className="flex-1 h-px bg-yellow-400/10" />
                      </div>
                      <div className="grid gap-2 [grid-template-columns:repeat(auto-fill,minmax(150px,1fr))]">
                        {pinned.map((item) => (
                          <ItemCard key={item.id} item={item}
                            onDelete={() => onDeleteItem(item.id, topic.id)}
                            onPin={() => onPinItem(item.id, topic.id)}
                            onRename={(filename) => onRenameItem(item.id, topic.id, filename)}
                            onTitle={(title) => onTitleItem(item.id, topic.id, title)}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                  {rest.length > 0 && (
                    <div>
                      {pinned.length > 0 && (
                        <div className="flex items-center gap-1.5 mb-2">
                          <span className="text-[10px] font-semibold text-white/20 uppercase tracking-wider">나머지</span>
                          <div className="flex-1 h-px bg-white/6" />
                        </div>
                      )}
                      <div className="grid gap-2 [grid-template-columns:repeat(auto-fill,minmax(150px,1fr))]">
                        {rest.map((item) => (
                          <ItemCard key={item.id} item={item}
                            onDelete={() => onDeleteItem(item.id, topic.id)}
                            onPin={() => onPinItem(item.id, topic.id)}
                            onRename={(filename) => onRenameItem(item.id, topic.id, filename)}
                            onTitle={(title) => onTitleItem(item.id, topic.id, title)}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )
            })()}
          </div>

          {/* Drag overlay */}
          {dragOver && (
            <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-indigo-950/80 backdrop-blur-sm border-2 border-dashed border-indigo-400/50 pointer-events-none rounded-sm">
              <div className="text-4xl mb-2">📂</div>
              <div className="text-indigo-200 font-semibold text-sm">파일을 놓으세요</div>
            </div>
          )}

          {/* Upload progress */}
          {uploading.length > 0 && (
            <div className="absolute bottom-3 left-3 right-3 z-30 bg-gray-900/95 border border-white/12 rounded-xl p-3 shadow-xl">
              <div className="text-xs text-white/50 mb-2">업로드 중...</div>
              {uploading.map((name) => (
                <div key={name} className="flex items-center gap-2 py-0.5">
                  <div className="w-3 h-3 rounded-full border-2 border-indigo-400 border-t-transparent animate-spin flex-shrink-0" />
                  <span className="text-xs text-white/60 truncate">{name}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Divider ── */}
        <div
          className="group relative flex-shrink-0 w-1 hover:w-3 transition-all duration-200 cursor-pointer bg-white/6 hover:bg-white/12"
          onClick={() => setChatOpen((v) => !v)}
          title={chatOpen ? '채팅 닫기' : '채팅 열기'}
        >
          <div className="absolute inset-y-0 -left-1 -right-1" />
          {/* Always-visible tab when closed */}
          {!chatOpen && (
            <div className="absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 pointer-events-none">
              <div className="w-0.5 h-8 rounded-full bg-white/15" />
              <div className="bg-gray-800 border border-white/15 rounded-full w-4 h-4 flex items-center justify-center">
                <span className="text-[8px] text-white/40">💬</span>
              </div>
              <div className="w-0.5 h-8 rounded-full bg-white/15" />
            </div>
          )}

          {/* Arrow on hover */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-gray-800 border border-white/20 rounded-full w-5 h-5 flex items-center justify-center shadow-lg z-10">
            <svg className={`w-2.5 h-2.5 text-white/80 transition-transform duration-300 ${chatOpen ? 'rotate-180' : ''}`}
              viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
              <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>

        {/* ── Right: Chat panel ── */}
        <div className={`flex flex-col overflow-hidden transition-all duration-300 ${chatOpen ? 'w-[45%]' : 'w-0'}`}>
          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
            {textItems.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center opacity-40 gap-2">
                <div className="text-3xl">💬</div>
                <div className="text-xs text-white/40">메시지를 남겨보세요</div>
              </div>
            ) : (
              textItems.map((item) => (
                <ChatBubble
                  key={item.id}
                  item={item}
                  myName={author}
                  onDelete={() => onDeleteItem(item.id, topic.id)}
                  onPin={() => onPinItem(item.id, topic.id)}
                />
              ))
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Chat input */}
          <div className="flex-shrink-0 border-t border-white/8 p-3 bg-black/10">
            <div className="flex items-center gap-2 mb-2 px-0.5">
              <div className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                style={{ backgroundColor: author ? stringToColor(author) : '#374151' }}>
                {author ? author[0].toUpperCase() : '?'}
              </div>
              <input
                type="text"
                value={author}
                onChange={(e) => saveAuthor(e.target.value)}
                placeholder="이름"
                className="text-xs bg-transparent text-white/45 placeholder-white/20 outline-none w-16 border-b border-transparent focus:border-white/20 pb-0.5 transition"
              />
              <span className="text-white/15 text-[10px] ml-auto">Enter 전송 · Shift+Enter 줄바꿈</span>
            </div>
            <div className="flex items-end gap-2">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="메시지 입력..."
                rows={1}
                className="flex-1 bg-white/5 border border-white/8 focus:border-white/20 rounded-xl px-3 py-2 text-sm text-white placeholder-white/20 outline-none resize-none transition-all leading-relaxed"
              />
              <button
                onClick={handleSend}
                disabled={!input.trim() || sending}
                className="flex-shrink-0 w-8 h-8 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-25 disabled:cursor-not-allowed transition-all flex items-center justify-center"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                  <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      {showModal && (
        <AddItemModal
          topicId={topic.id}
          author={author}
          onClose={() => setShowModal(false)}
          onAdd={async (payload) => { await onAddItem(topic.id, payload); setShowModal(false) }}
        />
      )}
    </div>
  )
}
