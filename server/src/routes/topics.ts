import { Router } from 'express'
import { prisma } from '../index'
import { broadcast } from '../ws/handler'

const router = Router()

router.get('/', async (req, res) => {
  const includeArchived = req.query.archived === 'true'
  const topics = await prisma.topic.findMany({
    where: includeArchived ? {} : { archived: false },
    include: { items: { orderBy: { createdAt: 'desc' } } },
    orderBy: { createdAt: 'desc' },
  })
  res.json(topics)
})

router.get('/:id', async (req, res) => {
  const topic = await prisma.topic.findUnique({
    where: { id: req.params.id },
    include: { items: { orderBy: { createdAt: 'desc' } } },
  })
  if (!topic) return res.status(404).json({ error: 'Not found' })
  res.json(topic)
})

router.post('/', async (req, res) => {
  const { name, color, group } = req.body
  if (!name) return res.status(400).json({ error: 'name required' })
  const topic = await prisma.topic.create({
    data: { name, color: color || '#6366f1', group: group || null },
    include: { items: true },
  })
  broadcast({ type: 'TOPIC_CREATED', payload: topic })
  res.status(201).json(topic)
})

router.patch('/:id', async (req, res) => {
  const { name, tags, group } = req.body
  const data: any = {}
  if (name !== undefined) data.name = name
  if (tags !== undefined) data.tags = tags
  if (group !== undefined) data.group = group || null
  if (!Object.keys(data).length) return res.status(400).json({ error: 'nothing to update' })
  const topic = await prisma.topic.update({
    where: { id: req.params.id },
    data,
    include: { items: { orderBy: { createdAt: 'desc' } } },
  })
  broadcast({ type: 'TOPIC_UPDATED', payload: topic })
  res.json(topic)
})

router.patch('/:id/archive', async (req, res) => {
  await prisma.topic.update({ where: { id: req.params.id }, data: { archived: true } })
  broadcast({ type: 'TOPIC_DELETED', payload: { id: req.params.id } })
  res.json({ ok: true })
})

router.patch('/:id/restore', async (req, res) => {
  const topic = await prisma.topic.update({
    where: { id: req.params.id },
    data: { archived: false },
    include: { items: { orderBy: { createdAt: 'desc' } } },
  })
  broadcast({ type: 'TOPIC_CREATED', payload: topic })
  res.json(topic)
})

router.delete('/:id', async (req, res) => {
  await prisma.topic.delete({ where: { id: req.params.id } })
  broadcast({ type: 'TOPIC_DELETED', payload: { id: req.params.id } })
  res.json({ ok: true })
})

export default router
