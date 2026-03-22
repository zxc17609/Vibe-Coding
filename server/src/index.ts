import express from 'express'
import cors from 'cors'
import http from 'http'
import { PrismaClient } from '@prisma/client'
import { setupWebSocket } from './ws/handler'
import { UPLOAD_DIR } from './config'
import topicsRouter from './routes/topics'
import itemsRouter from './routes/items'
import settingsRouter from './routes/settings'
import jiraRouter from './routes/jira'
import previewRouter from './routes/preview'

const app = express()
const server = http.createServer(app)
export const prisma = new PrismaClient()
export const wss = setupWebSocket(server)

const PORT = process.env.PORT || 4000

app.use(cors())
app.use(express.json())
app.use('/uploads', express.static(UPLOAD_DIR))

app.use('/api/topics', topicsRouter)
app.use('/api/items', itemsRouter)
app.use('/api/settings', settingsRouter)
app.use('/api/jira', jiraRouter)
app.use('/api/preview', previewRouter)

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' })
})

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})
