import { WebSocketServer, WebSocket } from 'ws'
import http from 'http'

export type WSMessage =
  | { type: 'TOPIC_CREATED'; payload: any }
  | { type: 'TOPIC_DELETED'; payload: { id: string } }
  | { type: 'TOPIC_UPDATED'; payload: any }
  | { type: 'TOPICS_SYNCED'; payload: any[] }
  | { type: 'ITEM_CREATED'; payload: any }
  | { type: 'ITEM_UPDATED'; payload: any }
  | { type: 'ITEM_DELETED'; payload: { id: string; topicId: string } }

const clients = new Set<WebSocket>()

export function setupWebSocket(server: http.Server) {
  const wss = new WebSocketServer({ server })
  wss.on('connection', (ws) => {
    clients.add(ws)
    ws.on('close', () => clients.delete(ws))
    ws.on('error', () => clients.delete(ws))
  })
  return wss
}

export function broadcast(message: WSMessage) {
  const data = JSON.stringify(message)
  clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) client.send(data)
  })
}
