import React, { useState, useEffect } from 'react'
import type { Topic } from '../types'

interface Props {
  topics: Topic[]
  loading: boolean
  syncing: boolean
  selected: Topic | null
  onSelect: (topic: Topic) => void
  onDelete: (id: string) => void
  onArchive: (id: string) => void
  onRestore: (id: string) => void
  onFetchArchived: () => Promise<Topic[]>
  onSyncJira: () => void
  onOpenSettings: () => void
}

const STATUS_COLOR: Record<string, string> = {
  'To Do': 'bg-gray-400',
  'In Progress': 'bg-blue-400',
  'In Review': 'bg-yellow-400',
  'Done': 'bg-green-400',
  'Blocked': 'bg-red-400',
}

interface ConfirmState {
  topicId: string
  topicName: string
  itemCount: number
  mode: 'delete' // only used for archive-view delete now
}

function TopicRow({ topic, selected, onSelect, onArchive }: {
  topic: Topic
  selected: boolean
  onSelect: () => void
  onArchive: () => void
}) {
  return (
    <div
      onClick={onSelect}
      className={`group flex items-start gap-2 px-2.5 py-2 rounded-lg cursor-pointer transition-all ${
        selected ? 'bg-white/12 text-white' : 'hover:bg-white/6 text-white/65'
      }`}
    >
      <div className="flex-shrink-0 mt-0.5 flex flex-col items-center gap-1">
        <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: topic.color }} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <div className="text-xs truncate leading-snug flex-1 min-w-0">{topic.name}</div>
          {topic.jiraKey ? (
            <span className="flex-shrink-0 text-[9px] font-bold px-1 py-0.5 rounded bg-blue-500/15 border border-blue-400/20 text-blue-400/60">J</span>
          ) : (
            <span className="flex-shrink-0 text-[9px] font-bold px-1 py-0.5 rounded bg-white/8 border border-white/10 text-white/25">+</span>
          )}
        </div>
        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
          {topic.jiraKey && (
            <span className="text-[10px] font-mono text-white/30 font-semibold">{topic.jiraKey}</span>
          )}
          {topic.jiraStatus && (
            <span className="flex items-center gap-1">
              <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${STATUS_COLOR[topic.jiraStatus] || 'bg-gray-400'}`} />
              <span className="text-[10px] text-white/25">{topic.jiraStatus}</span>
            </span>
          )}
          {!topic.jiraKey && topic.items.length > 0 && (
            <span className="text-[10px] text-white/20">{topic.items.length}개</span>
          )}
        </div>
      </div>
      {/* Archive button for all topics */}
      <button
        onClick={(e) => { e.stopPropagation(); onArchive() }}
        title="아카이브로 이동"
        className="opacity-0 group-hover:opacity-100 text-white/20 hover:text-yellow-400 transition text-xs flex-shrink-0 mt-0.5"
      >
        ▿
      </button>
    </div>
  )
}

export default function TopicList({
  topics, loading, syncing, selected,
  onSelect, onDelete, onArchive, onRestore, onFetchArchived, onSyncJira, onOpenSettings,
}: Props) {
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set(['__all_init__']))
  const [confirm, setConfirm] = useState<ConfirmState | null>(null)
  const [showArchive, setShowArchive] = useState(false)
  const [archivedTopics, setArchivedTopics] = useState<Topic[]>([])
  const [archiveLoading, setArchiveLoading] = useState(false)

  const toggleGroup = (key: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  }

  // Group: Jira topics by parent issue, manual topics by group field or '__custom__'
  const groups = topics.reduce<Record<string, { label: string; topics: Topic[]; isJira: boolean }>>((acc, t) => {
    let key: string
    let label: string
    let isJira: boolean
    if (!t.jiraKey) {
      key = t.group ? `__manual__${t.group}` : '__custom__'
      label = t.group || '직접 생성'
      isJira = false
    } else if (t.jiraParentKey) {
      key = t.jiraParentKey
      label = `${t.jiraParentKey}${t.jiraParentName ? ' · ' + t.jiraParentName : ''}`
      isJira = true
    } else {
      key = t.jiraProject || '__no_parent__'
      label = t.jiraProject || '상위 항목 없음'
      isJira = true
    }
    if (!acc[key]) acc[key] = { label, topics: [], isJira }
    acc[key].topics.push(t)
    return acc
  }, {})

  const groupKeys = Object.keys(groups).sort((a, b) => {
    if (a === '__custom__') return -1
    if (b === '__custom__') return 1
    if (a.startsWith('__manual__') && !b.startsWith('__manual__')) return -1
    if (!a.startsWith('__manual__') && b.startsWith('__manual__')) return 1
    if (a === '__no_parent__') return 1
    if (b === '__no_parent__') return -1
    return a.localeCompare(b)
  })

  const collapseAll = () => setCollapsed(new Set(groupKeys))
  const expandAll = () => setCollapsed(new Set())

  // 초기 로드 시 전체 접기
  const initializedRef = React.useRef(false)
  useEffect(() => {
    if (!initializedRef.current && groupKeys.length > 0) {
      initializedRef.current = true
      setCollapsed(new Set(groupKeys))
    }
  }, [groupKeys.length])

  // 선택된 항목의 그룹 자동 펼치기
  useEffect(() => {
    if (!selected) return
    const groupKey = groupKeys.find((k) => groups[k].topics.some((t) => t.id === selected.id))
    if (groupKey) {
      setCollapsed((prev) => {
        const next = new Set(prev)
        next.delete(groupKey)
        return next
      })
    }
  }, [selected?.id])

  const handleConfirmDelete = () => {
    if (confirm) {
      onDelete(confirm.topicId)
      setArchivedTopics((prev) => prev.filter((t) => t.id !== confirm.topicId))
      setConfirm(null)
    }
  }

  const handleToggleArchive = async () => {
    if (!showArchive) {
      setArchiveLoading(true)
      try {
        const data = await onFetchArchived()
        setArchivedTopics(data)
      } finally {
        setArchiveLoading(false)
      }
    }
    setShowArchive((v) => !v)
  }

  return (
    <div className="w-60 border-r border-white/10 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-3 border-b border-white/8 flex-shrink-0">
        <span className="text-xs font-semibold text-white/35 uppercase tracking-wider">
          {showArchive ? '아카이브' : `${topics.length}개 작업`}
        </span>
        <div className="flex items-center gap-1">
          {!showArchive && (
            <button
              onClick={collapsed.size === 0 ? collapseAll : expandAll}
              title={collapsed.size === 0 ? '전체 접기' : '전체 펼치기'}
              className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-white/10 transition text-white/35 hover:text-white/70"
            >
              {collapsed.size === 0 ? (
                <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                  <path d="M8 3v3a2 2 0 01-2 2H3M21 8h-3a2 2 0 01-2-2V3M3 16h3a2 2 0 012 2v3M16 21v-3a2 2 0 012-2h3" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              ) : (
                <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                  <path d="M8 3H5a2 2 0 00-2 2v3M21 8V5a2 2 0 00-2-2h-3M3 16v3a2 2 0 002 2h3M16 21h3a2 2 0 002-2v-3" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              )}
            </button>
          )}
          <button
            onClick={onSyncJira}
            disabled={syncing}
            title="Jira 동기화"
            className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-white/10 transition text-white/35 hover:text-white/70 disabled:opacity-30"
          >
            <svg className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
              <path d="M3 12a9 9 0 009 9 9 9 0 006.36-2.64M21 12a9 9 0 00-9-9 9 9 0 00-6.36 2.64" strokeLinecap="round"/>
              <path d="M21 3v5h-5M3 21v-5h5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <button
            onClick={onOpenSettings}
            title="설정"
            className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-white/10 transition text-white/35 hover:text-white/70"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto py-2">
        {showArchive ? (
          archiveLoading ? (
            <div className="text-white/25 text-xs text-center py-6">불러오는 중...</div>
          ) : archivedTopics.length === 0 ? (
            <div className="text-white/25 text-xs text-center py-6">아카이브가 비어있어요</div>
          ) : (
            <div className="px-2 space-y-0.5">
              {archivedTopics.map((topic) => (
                <div
                  key={topic.id}
                  className="group flex items-start gap-2 px-2.5 py-2 rounded-lg text-white/50 hover:bg-white/4 transition"
                >
                  <div className="flex-shrink-0 mt-0.5">
                    <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: topic.color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs truncate leading-snug">{topic.name}</div>
                    {topic.jiraKey && (
                      <div className="text-[10px] font-mono text-white/25 mt-0.5">{topic.jiraKey}</div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition">
                    <button
                      onClick={() => { onRestore(topic.id); setArchivedTopics((prev) => prev.filter((t) => t.id !== topic.id)) }}
                      title="복원"
                      className="text-white/25 hover:text-green-400 transition text-xs mt-0.5"
                    >
                      ↩
                    </button>
                    <button
                      onClick={() => setConfirm({ topicId: topic.id, topicName: topic.name, itemCount: topic.items.length, mode: 'delete' })}
                      title="영구 삭제"
                      className="text-white/25 hover:text-red-400 transition text-xs mt-0.5"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : loading ? (
          <div className="text-white/25 text-xs text-center py-6">불러오는 중...</div>
        ) : topics.length === 0 ? (
          <div className="text-white/25 text-xs text-center py-6 leading-relaxed px-4">
            작업이 없어요<br />
            <span className="text-white/15">Jira 동기화 버튼을 눌러보세요</span>
          </div>
        ) : (
          groupKeys.map((groupKey) => {
            const group = groups[groupKey]
            const isCollapsed = collapsed.has(groupKey)

            return (
              <div key={groupKey} className="mb-2">
                {/* Group header */}
                <button
                  onClick={() => toggleGroup(groupKey)}
                  className="w-full flex items-start gap-1.5 px-3 py-1.5 hover:bg-white/4 transition rounded-md"
                >
                  <svg
                    className={`w-2.5 h-2.5 text-white/25 transition-transform flex-shrink-0 mt-0.5 ${isCollapsed ? '-rotate-90' : ''}`}
                    viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3}
                  >
                    <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span className="text-[10px] font-semibold text-white/40 tracking-wide text-left leading-snug break-words flex-1">
                    {group.label}
                  </span>
                  <div className="flex items-center gap-1 flex-shrink-0 mt-0.5">
                    {group.isJira
                      ? <span className="text-[8px] font-bold px-1 py-0.5 rounded bg-blue-500/15 border border-blue-400/20 text-blue-400/50">J</span>
                      : <span className="text-[8px] font-bold px-1 py-0.5 rounded bg-white/6 border border-white/10 text-white/25">+</span>
                    }
                    <span className="text-[10px] text-white/20">{group.topics.length}</span>
                  </div>
                </button>

                {/* Topics in group */}
                {!isCollapsed && (
                  <div className="px-2 mt-0.5 space-y-0.5 border-l border-white/6 ml-4">
                    {group.topics.map((topic) => (
                      <TopicRow
                        key={topic.id}
                        topic={topic}
                        selected={selected?.id === topic.id}
                        onSelect={() => onSelect(topic)}
                        onArchive={() => { onArchive(topic.id) }}
                      />
                    ))}
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>

      {/* Archive toggle footer */}
      <button
        onClick={handleToggleArchive}
        className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-2 border-t border-white/8 hover:bg-white/4 transition text-[10px] font-medium tracking-wide ${showArchive ? 'text-amber-400/70 border-amber-400/15' : 'text-white/25 hover:text-white/45'}`}
      >
        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <rect x="2" y="7" width="20" height="14" rx="2" />
          <path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2M12 12v4M10 14h4" strokeLinecap="round" />
        </svg>
        {showArchive ? '← 작업으로 돌아가기' : '아카이브 보기'}
      </button>

      {/* Delete confirmation dialog */}
      {confirm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-gray-900 border border-white/15 rounded-2xl w-72 p-5 shadow-2xl">
            <p className="text-sm font-semibold text-white mb-2">영구 삭제</p>
            <p className="text-xs text-white/50 mb-1 break-words">
              <span className="text-white/80">"{confirm.topicName}"</span>을 완전히 삭제할까요?
            </p>
            <p className="text-xs text-red-400/70 mb-4">
              ⚠️ 되돌릴 수 없어요.{confirm.itemCount > 0 ? ` 안에 있는 아이템 ${confirm.itemCount}개도 함께 삭제돼요.` : ''}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirm(null)}
                className="flex-1 py-2 rounded-lg bg-white/8 hover:bg-white/12 transition text-xs text-white/70"
              >
                취소
              </button>
              <button
                onClick={handleConfirmDelete}
                className="flex-1 py-2 rounded-lg bg-red-600 hover:bg-red-500 transition text-xs font-semibold"
              >
                영구 삭제
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
