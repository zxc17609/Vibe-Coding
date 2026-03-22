import React from 'react'
import type { Topic } from '../types'

interface Props {
  topic: Topic
  active: boolean
  onClick: () => void
  onClose: () => void
}

const STATUS_COLOR: Record<string, string> = {
  'To Do': '#9ca3af',
  'In Progress': '#60a5fa',
  'In Review': '#fbbf24',
  'Done': '#4ade80',
  'Blocked': '#f87171',
}

const TYPE_ICONS: Record<string, string> = {
  TEXT: '📝', FILE: '📁', LINK: '🔗', CODE: '</>',
}

function hexToRgb(hex: string) {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return { r, g, b }
}

function rgba(hex: string, a: number) {
  const { r, g, b } = hexToRgb(hex)
  return `rgba(${r},${g},${b},${a})`
}

export default function WorkCard({ topic, active, onClick, onClose }: Props) {
  const typeCounts = topic.items.reduce<Record<string, number>>((acc, item) => {
    acc[item.type] = (acc[item.type] || 0) + 1
    return acc
  }, {})
  const pinnedCount = topic.items.filter((i) => i.pinned).length
  const c = topic.color

  const cardStyle: React.CSSProperties = active ? {
    background: `linear-gradient(135deg, ${rgba(c, 0.22)} 0%, ${rgba(c, 0.08)} 60%, rgba(255,255,255,0.05) 100%)`,
    borderColor: rgba(c, 0.5),
    boxShadow: `0 8px 32px ${rgba(c, 0.25)}, 0 2px 8px rgba(0,0,0,0.4), inset 0 1px 0 ${rgba(c, 0.3)}, inset 0 -1px 0 rgba(0,0,0,0.2)`,
  } : {
    background: `linear-gradient(135deg, ${rgba(c, 0.12)} 0%, ${rgba(c, 0.04)} 60%, rgba(255,255,255,0.02) 100%)`,
    borderColor: rgba(c, 0.25),
    boxShadow: `0 4px 16px rgba(0,0,0,0.3), inset 0 1px 0 ${rgba(c, 0.2)}, inset 0 -1px 0 rgba(0,0,0,0.15)`,
  }

  return (
    <div
      onClick={onClick}
      className="relative flex-shrink-0 w-52 cursor-pointer rounded-2xl p-4 transition-all duration-200 backdrop-blur-xl border"
      style={cardStyle}
    >
      {/* Glint overlay */}
      <div
        className="absolute inset-0 rounded-2xl pointer-events-none"
        style={{
          background: `linear-gradient(135deg, ${rgba(c, active ? 0.15 : 0.08)} 0%, transparent 50%)`,
        }}
      />

      {/* Close button */}
      <button
        onClick={(e) => { e.stopPropagation(); onClose() }}
        className="absolute top-3 right-3 z-10 w-5 h-5 rounded-full flex items-center justify-center text-white/35 hover:text-white transition-all text-[10px]"
        style={{ background: rgba(c, 0.15), border: `1px solid ${rgba(c, 0.25)}` }}
      >
        ✕
      </button>

      {/* Color dot + Jira key + source badge */}
      <div className="relative flex items-center gap-1.5 mb-2.5">
        <div
          className="w-2.5 h-2.5 rounded-full flex-shrink-0"
          style={{ backgroundColor: c, boxShadow: `0 0 6px ${rgba(c, 0.7)}` }}
        />
        {topic.jiraKey ? (
          <>
            <span className="text-[9px] font-bold px-1 py-0.5 rounded bg-blue-500/15 border border-blue-400/20 text-blue-400/70">J</span>
            <span className="text-[10px] font-mono font-semibold" style={{ color: rgba(c, 0.7) }}>
              {topic.jiraKey}
            </span>
          </>
        ) : (
          <span className="text-[9px] font-bold px-1 py-0.5 rounded bg-white/8 border border-white/12 text-white/30">수동</span>
        )}
      </div>

      {/* Title */}
      <h3 className="relative text-sm font-semibold text-white/90 leading-snug mb-3 pr-4 line-clamp-2">
        {topic.name}
      </h3>

      {/* Status */}
      {topic.jiraStatus && (
        <div className="relative flex items-center gap-1.5 mb-3">
          <span
            className="w-1.5 h-1.5 rounded-full flex-shrink-0"
            style={{ backgroundColor: STATUS_COLOR[topic.jiraStatus] || '#9ca3af' }}
          />
          <span className="text-[10px] text-white/40">{topic.jiraStatus}</span>
        </div>
      )}

      {/* Tags */}
      {(topic.tags?.length ?? 0) > 0 && (
        <div className="relative flex flex-wrap gap-1 mb-2.5">
          {topic.tags.map((tag) => (
            <span
              key={tag}
              className="text-[9px] px-1.5 py-0.5 rounded-full"
              style={{ background: rgba(c, 0.1), border: `1px solid ${rgba(c, 0.2)}`, color: rgba(c, 0.6) }}
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      {/* Item counts */}
      <div className="relative">
        {topic.items.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(typeCounts).map(([type, count]) => (
              <span
                key={type}
                className="text-[10px] rounded-md px-1.5 py-0.5"
                style={{
                  background: rgba(c, 0.12),
                  border: `1px solid ${rgba(c, 0.2)}`,
                  color: rgba(c, 0.85),
                }}
              >
                {TYPE_ICONS[type]} {count}
              </span>
            ))}
            {pinnedCount > 0 && (
              <span className="text-[10px] bg-yellow-500/15 border border-yellow-500/25 rounded-md px-1.5 py-0.5 text-yellow-400/70">
                📌 {pinnedCount}
              </span>
            )}
          </div>
        ) : (
          <div className="text-[10px]" style={{ color: rgba(c, 0.4) }}>아직 내용 없음</div>
        )}
      </div>

      {/* Active bottom dot */}
      {active && (
        <div
          className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 w-2 h-2 rounded-full border-2 border-black/60"
          style={{ backgroundColor: c, boxShadow: `0 0 8px ${rgba(c, 0.8)}` }}
        />
      )}
    </div>
  )
}
