import React, { useState, useEffect } from 'react'
import TopicList from './components/TopicList'
import TopicDetail from './components/TopicDetail'
import WorkCard from './components/WorkCard'
import CreateTopicModal from './components/CreateTopicModal'
import SettingsModal from './components/SettingsModal'
import { useTopics } from './hooks/useTopics'
import { useWebSocket } from './hooks/useWebSocket'
import type { Topic } from './types'

export default function App() {
  const { topics, loading, syncing, createTopic, deleteTopic, archiveTopic, restoreTopic, fetchArchived, updateTopic, addItem, deleteItem, pinItem, renameItem, titleItem, syncJira, fetchTopics } = useTopics()
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [boardIds, setBoardIds] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('cb_board') || '[]') } catch { return [] }
  })
  const [activeId, setActiveId] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showSettings, setShowSettings] = useState(false)

  useEffect(() => {
    localStorage.setItem('cb_board', JSON.stringify(boardIds))
  }, [boardIds])

  useWebSocket({
    onTopicCreated: () => fetchTopics(),
    onTopicDeleted: ({ id }) => {
      setBoardIds((prev) => prev.filter((b) => b !== id))
      if (activeId === id) setActiveId(null)
      fetchTopics()
    },
    onItemCreated: () => fetchTopics(),
    onItemDeleted: () => fetchTopics(),
    onTopicsSynced: () => fetchTopics(),
    refetch: fetchTopics,
  })

  const addToBoard = (topic: Topic) => {
    if (!boardIds.includes(topic.id)) {
      setBoardIds((prev) => [...prev, topic.id])
    }
    setActiveId(topic.id)
  }

  const removeFromBoard = (id: string) => {
    setBoardIds((prev) => prev.filter((b) => b !== id))
    if (activeId === id) setActiveId(null)
  }

  const boardTopics = boardIds
    .map((id) => topics.find((t) => t.id === id))
    .filter(Boolean) as Topic[]

  const activeTopic = activeId ? topics.find((t) => t.id === activeId) || null : null

  return (
    <div className="w-full h-screen flex flex-col bg-black/80 backdrop-blur-xl rounded-2xl overflow-hidden border border-white/10 text-white select-none">
      {/* Title bar */}
      <div className="drag-region flex items-center justify-between px-4 py-3 border-b border-white/10 flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-red-500/80 no-drag cursor-pointer" />
          <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
          <div className="w-3 h-3 rounded-full bg-green-500/80" />
          <button
            onClick={() => setSidebarOpen((v) => !v)}
            title={sidebarOpen ? '사이드바 닫기' : '사이드바 열기'}
            className="no-drag ml-1 w-5 h-5 flex items-center justify-center rounded-md hover:bg-white/10 transition text-white/30 hover:text-white/70"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
              {sidebarOpen
                ? <path d="M11 19l-7-7 7-7M21 12H4" strokeLinecap="round" strokeLinejoin="round" />
                : <path d="M13 5l7 7-7 7M3 12h18" strokeLinecap="round" strokeLinejoin="round" />
              }
            </svg>
          </button>
        </div>
        <span className="text-sm font-semibold text-white/50 tracking-wide">CacheBoard</span>
        <button
          onClick={() => setShowCreateModal(true)}
          className="no-drag text-xs bg-white/8 hover:bg-white/15 border border-white/10 transition px-3 py-1.5 rounded-lg font-medium text-white/60 hover:text-white"
        >
          + 작업
        </button>
      </div>

      {/* Main layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <div className={`transition-all duration-300 overflow-hidden flex-shrink-0 ${sidebarOpen ? 'w-60' : 'w-0'}`}>
          <TopicList
            topics={topics}
            loading={loading}
            syncing={syncing}
            selected={activeTopic}
            onSelect={addToBoard}
            onDelete={(id) => { removeFromBoard(id); deleteTopic(id) }}
            onArchive={(id) => { removeFromBoard(id); archiveTopic(id) }}
            onRestore={restoreTopic}
            onFetchArchived={fetchArchived}
            onSyncJira={syncJira}
            onOpenSettings={() => setShowSettings(true)}
          />
        </div>

        {/* Board + Detail */}
        <div className="flex flex-1 overflow-hidden">
          {/* Board area */}
          <div className="flex flex-col flex-1 overflow-hidden">
            {/* Cards row */}
            <div className="flex-shrink-0 px-4 pt-4 pb-3 flex items-start gap-3 overflow-x-auto min-h-[140px]">
              {boardTopics.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-center h-20">
                  <div>
                    <div className="text-2xl opacity-20 mb-1">📋</div>
                    <div className="text-white/20 text-xs">왼쪽에서 작업을 선택하면 여기 나타나요</div>
                  </div>
                </div>
              ) : (
                boardTopics.map((topic) => (
                  <WorkCard
                    key={topic.id}
                    topic={topic}
                    active={activeId === topic.id}
                    onClick={() => setActiveId(topic.id)}
                    onClose={() => removeFromBoard(topic.id)}
                  />
                ))
              )}
            </div>

            {/* Divider */}
            {boardTopics.length > 0 && (
              <div className="flex-shrink-0 h-px bg-white/6 mx-4" />
            )}

            {/* Detail panel */}
            <div className="flex-1 overflow-hidden">
              {activeTopic ? (
                <TopicDetail
                  topic={activeTopic}
                  onAddItem={addItem}
                  onDeleteItem={deleteItem}
                  onPinItem={pinItem}
                  onRenameItem={renameItem}
                  onTitleItem={titleItem}
                  onUpdateTopic={updateTopic}
                />
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center gap-2 pb-8">
                  <div className="text-3xl opacity-15">⚡</div>
                  <div className="text-white/20 text-xs">
                    {boardTopics.length > 0 ? '카드를 클릭해서 내용을 열어보세요' : ''}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {showCreateModal && (
        <CreateTopicModal
          onClose={() => setShowCreateModal(false)}
          existingGroups={[...new Set(topics.filter((t) => !t.jiraKey && t.group).map((t) => t.group!))]}
          onCreate={async (name, color, group) => {
            await createTopic(name, color, group)
            setShowCreateModal(false)
          }}
        />
      )}

      {showSettings && (
        <SettingsModal onClose={() => setShowSettings(false)} />
      )}
    </div>
  )
}
