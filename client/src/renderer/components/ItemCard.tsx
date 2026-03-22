import React, { useState, useMemo, useEffect, useRef } from 'react'
import type { Item } from '../types'
import { formatDistanceToNow } from 'date-fns'
import { ko } from 'date-fns/locale'
import hljs from 'highlight.js'

interface Props {
  item: Item
  onDelete: () => void
  onPin: () => void
  onRename?: (filename: string) => void
  onTitle?: (title: string) => void
}

const BASE = 'http://localhost:4000'

const NEUTRAL_TILE = 'bg-white/[0.04] border-white/[0.08] hover:bg-white/[0.07] hover:border-white/[0.13]'
const NEUTRAL_CODE_TEXT = 'text-white/60'

const LANG_META: Record<string, { label: string; color: string }> = {
  javascript: { label: 'JavaScript', color: '#f7df1e' },
  typescript: { label: 'TypeScript', color: '#6b9fd4' },
  python:     { label: 'Python',     color: '#7daecc' },
  go:         { label: 'Go',         color: '#5bc4e0' },
  rust:       { label: 'Rust',       color: '#c8a882' },
  java:       { label: 'Java',       color: '#c49a3c' },
  kotlin:     { label: 'Kotlin',     color: '#9b7fd4' },
  swift:      { label: 'Swift',      color: '#d4735a' },
  cpp:        { label: 'C++',        color: '#6b9fd4' },
  c:          { label: 'C',          color: '#8a8a8a' },
  csharp:     { label: 'C#',         color: '#5a9e5a' },
  ruby:       { label: 'Ruby',       color: '#c45a5a' },
  php:        { label: 'PHP',        color: '#7b82c4' },
  html:       { label: 'HTML',       color: '#c47a4a' },
  css:        { label: 'CSS',        color: '#8f7ab5' },
  sql:        { label: 'SQL',        color: '#b89a3a' },
  shell:      { label: 'Shell',      color: '#7ab57a' },
  bash:       { label: 'Bash',       color: '#7ab57a' },
  json:       { label: 'JSON',       color: '#b0ad5a' },
  yaml:       { label: 'YAML',       color: '#b07a7a' },
  xml:        { label: 'XML',        color: '#c4844a' },
  markdown:   { label: 'Markdown',   color: '#6a7ab5' },
  dockerfile: { label: 'Dockerfile', color: '#7a8a94' },
}
const DEFAULT_LANG_META = { label: '코드', color: '#9a9a9a' }

function detectLang(code: string) {
  if (!code?.trim()) return { name: 'plaintext', meta: DEFAULT_LANG_META, highlighted: '' }
  try {
    const result = hljs.highlightAuto(code.slice(0, 2000))
    const name = result.language || 'plaintext'
    return { name, meta: LANG_META[name] || DEFAULT_LANG_META, highlighted: result.value }
  } catch {
    return { name: 'plaintext', meta: DEFAULT_LANG_META, highlighted: '' }
  }
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function timeAgo(dateStr: string) {
  return formatDistanceToNow(new Date(dateStr), { addSuffix: true, locale: ko })
}

function fileIcon(ext: string) {
  if (['png','jpg','jpeg','gif','webp','svg'].includes(ext)) return '🖼️'
  if (['pdf'].includes(ext)) return '📄'
  if (['zip','tar','gz','rar'].includes(ext)) return '🗜️'
  if (['mp4','mov','avi'].includes(ext)) return '🎬'
  if (['mp3','wav','flac'].includes(ext)) return '🎵'
  if (['js','ts','jsx','tsx','py','go','rs'].includes(ext)) return '📋'
  return '📎'
}

// ─── Compact Tile ───────────────────────────────────────────────────────────────
function CompactTile({ item, onClick, onTitle }: { item: Item; onClick: () => void; onTitle?: (t: string) => void }) {
  const [editingTitle, setEditingTitle] = useState(false)
  const [titleDraft, setTitleDraft] = useState(item.title ?? '')
  const titleInputRef = useRef<HTMLInputElement>(null)

  const codeMeta = useMemo(
    () => item.type === 'CODE' ? detectLang(item.content || '') : null,
    [item.type, item.content]
  )

  let hostname = ''
  try { hostname = new URL(item.content || '').hostname } catch {}

  const ext = item.filename?.split('.').pop()?.toLowerCase() ?? ''

  const commitTitle = () => {
    onTitle?.(titleDraft.trim())
    setEditingTitle(false)
  }

  const startTitleEdit = (e: React.MouseEvent) => {
    e.stopPropagation()
    setTitleDraft(item.title ?? '')
    setEditingTitle(true)
    setTimeout(() => titleInputRef.current?.focus(), 0)
  }

  const tileStyle = item.pinned
    ? 'bg-yellow-950/15 border-yellow-500/15 hover:border-yellow-400/25'
    : NEUTRAL_TILE

  return (
    <div
      onClick={onClick}
      className={`relative group cursor-pointer rounded-xl border p-3 transition-all duration-150 overflow-hidden ${tileStyle}`}
    >
      {item.pinned && (
        <span className="absolute top-2 right-2 text-[10px] opacity-70">📌</span>
      )}

      {/* Custom title */}
      {editingTitle ? (
        <input
          ref={titleInputRef}
          value={titleDraft}
          onChange={(e) => setTitleDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') commitTitle(); if (e.key === 'Escape') setEditingTitle(false) }}
          onBlur={commitTitle}
          onClick={(e) => e.stopPropagation()}
          placeholder="이름 입력..."
          className="w-full bg-transparent border-b border-white/30 px-0 py-0.5 text-xs text-white outline-none mb-2 placeholder-white/25"
        />
      ) : item.title ? (
        <div
          className="text-xs font-semibold text-white/75 mb-1.5 truncate cursor-text"
          onDoubleClick={startTitleEdit}
          title="더블클릭으로 이름 변경"
        >
          {item.title}
        </div>
      ) : (
        <div
          className="text-[10px] text-white/15 mb-1.5 truncate cursor-text hover:text-white/30 transition-colors"
          onDoubleClick={startTitleEdit}
          title="더블클릭으로 이름 지정"
        >
          이름 없음
        </div>
      )}

      {item.type === 'TEXT' && (
        <>
          <div className="text-[10px] font-semibold text-white/30 mb-1.5">📝 텍스트</div>
          <p className="text-xs text-white/60 line-clamp-3 leading-relaxed break-words">{item.content}</p>
        </>
      )}

      {item.type === 'LINK' && (
        <>
          <div className="flex items-center gap-1.5 mb-1.5">
            <img
              src={`https://www.google.com/s2/favicons?domain=${hostname}&sz=16`}
              className="w-3.5 h-3.5 rounded-sm opacity-50 flex-shrink-0"
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
            />
            <span className="text-[10px] font-semibold text-white/30">관련 링크</span>
          </div>
          <div className="text-xs text-white/60 truncate font-medium">{hostname}</div>
          <div className="text-[10px] text-white/25 truncate mt-0.5">{item.content}</div>
        </>
      )}

      {item.type === 'CODE' && codeMeta && (
        <>
          <div className="mb-1.5">
            <span
              className="text-[9px] font-bold px-1.5 py-0.5 rounded font-mono"
              style={{ color: codeMeta.meta.color, background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}
            >
              {codeMeta.meta.label}
            </span>
          </div>
          <pre className={`text-[10px] font-mono leading-relaxed line-clamp-3 overflow-hidden ${NEUTRAL_CODE_TEXT}`}>
            {item.content?.split('\n').slice(0, 3).join('\n')}
          </pre>
        </>
      )}

      {item.type === 'FILE' && (
        <>
          <div className="text-[10px] font-semibold text-white/30 mb-1.5">📁 파일</div>
          <div className="flex items-center gap-2">
            <span className="text-xl flex-shrink-0">{fileIcon(ext)}</span>
            <div className="min-w-0">
              <div className="text-xs text-white/60 truncate font-medium">{item.filename}</div>
              {item.filesize != null && (
                <div className="text-[10px] text-white/25 mt-0.5">{formatBytes(item.filesize)}</div>
              )}
            </div>
          </div>
        </>
      )}

      <div className="mt-2 text-[9px] text-white/20 truncate">{item.author} · {timeAgo(item.createdAt)}</div>
    </div>
  )
}

// ─── Expanded Modal ─────────────────────────────────────────────────────────────
function ExpandedModal({ item, onClose, onDelete, onPin, onRename, onTitle }: Props & { onClose: () => void }) {
  const backdropRef = useRef<HTMLDivElement>(null)
  const codeMeta = useMemo(
    () => item.type === 'CODE' ? detectLang(item.content || '') : null,
    [item.type, item.content]
  )
  const [copied, setCopied] = useState(false)
  const [editingName, setEditingName] = useState(false)
  const [editName, setEditName] = useState(item.filename ?? '')
  const [editingTitle, setEditingModalTitle] = useState(false)
  const [titleDraft, setTitleDraft] = useState(item.title ?? '')
  const [og, setOg] = useState<{ title: string; description: string; image: string } | null>(null)

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  useEffect(() => {
    if (item.type !== 'LINK') return
    let hostname = ''
    try { hostname = new URL(item.content || '').hostname } catch {}
    if (!hostname) return
    fetch(`${BASE}/api/preview?url=${encodeURIComponent(item.content || '')}`)
      .then((r) => r.json()).then(setOg).catch(() => {})
  }, [item])

  const handleCopy = () => {
    navigator.clipboard.writeText(item.content || '')
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const commitRename = () => {
    const trimmed = editName.trim()
    if (trimmed && trimmed !== item.filename) onRename?.(trimmed)
    setEditingName(false)
  }

  const ext = item.filename?.split('.').pop()?.toLowerCase() ?? ''
  let hostname = ''
  try { hostname = new URL(item.content || '').hostname } catch {}

  return (
    <div
      ref={backdropRef}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={(e) => { if (e.target === backdropRef.current) onClose() }}
    >
      <div className="relative w-full max-w-lg mx-4 max-h-[80vh] flex flex-col rounded-2xl border border-white/15 shadow-2xl overflow-hidden bg-gray-900/95">
        {/* Modal header */}
        <div className="flex flex-col px-4 pt-3 pb-2 border-b border-white/10 flex-shrink-0 gap-1.5">
          {/* Title row */}
          <div className="flex items-center justify-between">
            {editingTitle ? (
              <input
                autoFocus
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') { onTitle?.(titleDraft.trim()); setEditingModalTitle(false) }
                  if (e.key === 'Escape') setEditingModalTitle(false)
                }}
                onBlur={() => { onTitle?.(titleDraft.trim()); setEditingModalTitle(false) }}
                placeholder="이름 입력..."
                className="flex-1 bg-transparent border-b border-white/30 px-0 py-1 text-sm text-white outline-none mr-2 placeholder-white/25"
              />
            ) : (
              <div
                className="flex-1 text-sm font-semibold text-white/80 cursor-text truncate hover:text-white transition-colors"
                onDoubleClick={() => { setTitleDraft(item.title ?? ''); setEditingModalTitle(true) }}
                title="더블클릭으로 이름 변경"
              >
                {item.title || <span className="text-white/25 font-normal">이름 없음 (더블클릭으로 지정)</span>}
              </div>
            )}
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                onClick={onPin}
                title={item.pinned ? '고정 해제' : '고정'}
                className={`text-sm transition-all ${item.pinned ? 'text-yellow-400' : 'text-white/25 hover:text-yellow-400'}`}
              >📌</button>
              <button onClick={() => { onDelete(); onClose() }} className="text-white/25 hover:text-red-400 transition text-xs">✕</button>
              <button onClick={onClose} className="text-white/40 hover:text-white transition ml-1">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                  <path d="M6 18L18 6M6 6l12 12" strokeLinecap="round"/>
                </svg>
              </button>
            </div>
          </div>
          {/* Meta row */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-white/30">
              {item.type === 'TEXT' && '📝 텍스트'}
              {item.type === 'LINK' && '🔗 관련 링크'}
              {item.type === 'CODE' && codeMeta && (
                <span style={{ color: codeMeta.meta.color }}>{codeMeta.meta.label}</span>
              )}
              {item.type === 'FILE' && '📁 파일'}
            </span>
            <span className="text-white/15">·</span>
            <span className="text-xs text-white/25">{item.author}</span>
            <span className="text-white/15">·</span>
            <span className="text-xs text-white/20">{timeAgo(item.createdAt)}</span>
          </div>
        </div>

        {/* Modal content */}
        <div className="flex-1 overflow-y-auto">
          {item.type === 'TEXT' && (
            <div className="p-4">
              <p className="text-sm text-white/85 whitespace-pre-wrap break-words leading-relaxed">{item.content}</p>
            </div>
          )}

          {item.type === 'LINK' && (
            <div className="p-4 space-y-3">
              {og?.image && (
                <img src={og.image} alt="" className="w-full rounded-xl object-cover max-h-48"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
              )}
              {og?.title && <div className="text-base font-semibold text-white/90">{og.title}</div>}
              {og?.description && <div className="text-sm text-white/50 leading-relaxed">{og.description}</div>}
              <a
                href={item.content} target="_blank" rel="noreferrer"
                className="flex items-center gap-2 text-sm text-white/50 hover:text-white/80 transition break-all"
              >
                <img src={`https://www.google.com/s2/favicons?domain=${hostname}&sz=16`}
                  className="w-4 h-4 rounded-sm flex-shrink-0"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
                {item.content}
              </a>
            </div>
          )}

          {item.type === 'CODE' && codeMeta && (
            <div>
              <div className="flex items-center justify-end px-4 py-2 border-b border-white/8">
                <button
                  onClick={handleCopy}
                  className="text-xs text-white/50 hover:text-white transition px-2.5 py-1 rounded-lg bg-white/8 hover:bg-white/15"
                >
                  {copied ? '복사됨 ✓' : '복사'}
                </button>
              </div>
              {codeMeta.highlighted ? (
                <pre
                  className="text-xs px-4 py-4 overflow-x-auto font-mono whitespace-pre-wrap leading-relaxed text-white/65 hljs"
                  dangerouslySetInnerHTML={{ __html: codeMeta.highlighted }}
                />
              ) : (
                <pre className="text-xs px-4 py-4 overflow-x-auto font-mono whitespace-pre-wrap leading-relaxed text-white/65">
                  {item.content}
                </pre>
              )}
            </div>
          )}

          {item.type === 'FILE' && (
            <div className="p-4">
              <div className="flex items-center gap-4 p-4 bg-white/4 rounded-xl border border-white/8">
                <span className="text-4xl">{fileIcon(ext)}</span>
                <div className="flex-1 min-w-0">
                  {editingName ? (
                    <input
                      autoFocus
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') commitRename(); if (e.key === 'Escape') setEditingName(false) }}
                      onBlur={commitRename}
                      className="w-full bg-white/10 border border-purple-400/40 rounded-md px-2 py-1 text-sm text-white outline-none"
                    />
                  ) : (
                    <div
                      className="text-sm font-semibold text-white/85 break-words cursor-text"
                      onDoubleClick={() => { setEditName(item.filename ?? ''); setEditingName(true) }}
                    >
                      {item.filename}
                    </div>
                  )}
                  {item.filesize != null && (
                    <div className="text-xs text-white/35 mt-1">{formatBytes(item.filesize)}</div>
                  )}
                </div>
              </div>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => { setEditName(item.filename ?? ''); setEditingName(true) }}
                  className="flex-1 py-2 rounded-lg bg-white/6 hover:bg-white/10 transition text-xs text-white/50 border border-white/8"
                >
                  ✏️ 이름 변경
                </button>
                <a
                  href={`${BASE}/uploads/${item.filepath}`}
                  download={item.filename}
                  className="flex-1 py-2 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/25 text-purple-300 hover:text-purple-200 transition text-xs font-medium text-center"
                >
                  ↓ 다운로드
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Main ───────────────────────────────────────────────────────────────────────
export default function ItemCard({ item, onDelete, onPin, onRename, onTitle }: Props) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <CompactTile item={item} onClick={() => setOpen(true)} onTitle={onTitle} />
      {open && (
        <ExpandedModal
          item={item}
          onClose={() => setOpen(false)}
          onDelete={onDelete}
          onPin={onPin}
          onRename={onRename}
          onTitle={onTitle}
        />
      )}
    </>
  )
}
