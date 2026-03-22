import { Router } from 'express'
import { prisma } from '../index'

const router = Router()

router.get('/', async (_req, res) => {
  const settings = await prisma.setting.findMany()
  const obj = Object.fromEntries(settings.map((s) => [s.key, s.value]))
  // mask token
  if (obj.jiraToken) obj.jiraToken = '••••••••'
  res.json(obj)
})

router.post('/', async (req, res) => {
  const entries = Object.entries(req.body as Record<string, string>)
  for (const [key, value] of entries) {
    await prisma.setting.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    })
  }
  res.json({ ok: true })
})

export default router
