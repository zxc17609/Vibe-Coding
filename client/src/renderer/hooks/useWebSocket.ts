import { useEffect, useRef } from 'react'

interface WSHandlers {
  onTopicCreated: (topic: any) => void
  onTopicDeleted: (payload: { id: string }) => void
  onItemCreated: (item: any) => void
  onItemDeleted: (payload: { id: string; topicId: string }) => void
  onTopicsSynced: (topics: any[]) => void
  refetch: () => void
}

export function useWebSocket(handlers: WSHandlers) {
  const wsRef = useRef<WebSocket | null>(null)

  useEffect(() => {
    const connect = () => {
      const ws = new WebSocket('ws://localhost:4000')
      wsRef.current = ws

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data)
          switch (msg.type) {
            case 'TOPIC_CREATED': handlers.onTopicCreated(msg.payload); break
            case 'TOPIC_DELETED': handlers.onTopicDeleted(msg.payload); break
            case 'TOPIC_UPDATED': handlers.refetch(); break
            case 'TOPICS_SYNCED': handlers.onTopicsSynced(msg.payload); break
            case 'ITEM_CREATED': handlers.onItemCreated(msg.payload); break
            case 'ITEM_DELETED': handlers.onItemDeleted(msg.payload); break
          }
        } catch (e) {
          console.error('WS parse error', e)
        }
      }

      ws.onclose = () => setTimeout(connect, 3000)
      ws.onerror = () => ws.close()
    }

    connect()
    return () => wsRef.current?.close()
  }, [])
}
