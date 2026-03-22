import { Router } from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { prisma } from '../index'
import { UPLOAD_DIR } from '../config'
import { broadcast } from '../ws/handler'
import { ItemType } from '@prisma/client'

const router = Router()

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true })
}

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`
    cb(null, `${unique}${path.extname(file.originalname)}`)
  },
})

const upload = multer({ storage, limits: { fileSize: 100 * 1024 * 1024 } })

router.post('/text', async (req, res) => {
  const { topicId, content, type, author } = req.body
  if (!topicId || !content) return res.status(400).json({ error: 'topicId and content required' })
  const item = await prisma.item.create({
    data: {
      topicId,
      type: (type as ItemType) || ItemType.TEXT,
      content,
      author: author || 'anonymous',
    },
  })
  broadcast({ type: 'ITEM_CREATED', payload: item })
  res.status(201).json(item)
})

router.post('/file', upload.single('file'), async (req, res) => {
  const { topicId, author } = req.body
  const file = req.file
  if (!topicId || !file) return res.status(400).json({ error: 'topicId and file required' })
  const item = await prisma.item.create({
    data: {
      topicId,
      type: ItemType.FILE,
      filename: Buffer.from(file.originalname, 'latin1').toString('utf8'),
      filepath: file.filename,
      filesize: file.size,
      mimetype: file.mimetype,
      author: author || 'anonymous',
    },
  })
  broadcast({ type: 'ITEM_CREATED', payload: item })
  res.status(201).json(item)
})

router.patch('/:id/title', async (req, res) => {
  const { title } = req.body
  const item = await prisma.item.findUnique({ where: { id: req.params.id } })
  if (!item) return res.status(404).json({ error: 'Not found' })
  const updated = await prisma.item.update({
    where: { id: req.params.id },
    data: { title: title?.trim() || null },
  })
  broadcast({ type: 'ITEM_UPDATED', payload: updated })
  res.json(updated)
})

router.patch('/:id/rename', async (req, res) => {
  const { filename } = req.body
  if (!filename?.trim()) return res.status(400).json({ error: 'filename required' })
  const item = await prisma.item.findUnique({ where: { id: req.params.id } })
  if (!item) return res.status(404).json({ error: 'Not found' })
  const updated = await prisma.item.update({
    where: { id: req.params.id },
    data: { filename: filename.trim() },
  })
  broadcast({ type: 'ITEM_UPDATED', payload: updated })
  res.json(updated)
})

router.patch('/:id/pin', async (req, res) => {
  const item = await prisma.item.findUnique({ where: { id: req.params.id } })
  if (!item) return res.status(404).json({ error: 'Not found' })
  const updated = await prisma.item.update({
    where: { id: req.params.id },
    data: { pinned: !item.pinned },
  })
  broadcast({ type: 'ITEM_UPDATED', payload: updated })
  res.json(updated)
})

router.delete('/:id', async (req, res) => {
  const item = await prisma.item.findUnique({ where: { id: req.params.id } })
  if (!item) return res.status(404).json({ error: 'Not found' })
  if (item.filepath) {
    const fullPath = path.join(UPLOAD_DIR, item.filepath)
    if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath)
  }
  await prisma.item.delete({ where: { id: req.params.id } })
  broadcast({ type: 'ITEM_DELETED', payload: { id: item.id, topicId: item.topicId } })
  res.json({ ok: true })
})

export default router
