import { Router } from 'express'
import { prisma } from '../index'
import { broadcast } from '../ws/handler'

const router = Router()

// Convert Atlassian Document Format (ADF) to plain text
function adfToText(node: any): string {
  if (!node) return ''
  if (node.type === 'text') return node.text || ''
  if (node.type === 'hardBreak') return '\n'
  if (node.type === 'mention') return node.attrs?.text || ''
  if (node.type === 'inlineCard') return node.attrs?.url || ''
  const children = node.content ? node.content.map(adfToText).join('') : ''
  const block = ['paragraph', 'heading', 'bulletList', 'orderedList', 'blockquote', 'codeBlock', 'rule']
  return block.includes(node.type) ? children + '\n' : children
}

function projectColor(projectKey: string) {
  const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#ef4444', '#f97316', '#22c55e', '#06b6d4', '#eab308']
  let hash = 0
  for (let i = 0; i < projectKey.length; i++) hash = projectKey.charCodeAt(i) + ((hash << 5) - hash)
  return colors[Math.abs(hash) % colors.length]
}

router.post('/sync', async (_req, res) => {
  try {
    const settings = await prisma.setting.findMany()
    const s = Object.fromEntries(settings.map((s) => [s.key, s.value]))
    const { jiraDomain, jiraEmail, jiraToken } = s

    if (!jiraDomain || !jiraEmail || !jiraToken) {
      return res.status(400).json({ error: 'Jira credentials not configured' })
    }

    const auth = Buffer.from(`${jiraEmail}:${jiraToken}`).toString('base64')
    const url = `https://${jiraDomain}.atlassian.net/rest/api/3/search/jql`

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        jql: 'assignee = currentUser() AND resolution = Unresolved ORDER BY updated DESC',
        fields: ['id', 'key', 'summary', 'status', 'project', 'description', 'parent'],
        maxResults: 100,
      }),
    })

    if (!response.ok) {
      const text = await response.text()
      return res.status(400).json({ error: 'Jira API error', status: response.status, detail: text })
    }

    const data = await response.json() as any
    const issues: any[] = data.issues || []
    const syncedKeys = new Set<string>()

    for (const issue of issues) {
      const key: string = issue.key
      const name = `${issue.fields.summary}`
      const status: string = issue.fields.status.name
      const project: string = issue.fields.project.key
      const description = issue.fields.description
        ? adfToText(issue.fields.description).trim()
        : null
      const jiraParentKey: string | null = issue.fields.parent?.key ?? null
      const jiraParentName: string | null = issue.fields.parent?.fields?.summary ?? null
      syncedKeys.add(key)

      const existing = await prisma.topic.findUnique({ where: { jiraKey: key } })
      if (existing) {
        await prisma.topic.update({
          where: { jiraKey: key },
          data: { name, jiraStatus: status, description, jiraParentKey, jiraParentName, archived: false },
        })
      } else {
        const topic = await prisma.topic.create({
          data: {
            name,
            color: projectColor(project),
            jiraKey: key,
            jiraId: issue.id,
            jiraStatus: status,
            jiraProject: project,
            jiraParentKey,
            jiraParentName,
            description,
          },
          include: { items: true },
        })
        broadcast({ type: 'TOPIC_CREATED', payload: topic })
      }
    }

    // Archive topics no longer assigned
    const toArchive = await prisma.topic.findMany({
      where: {
        jiraKey: { not: null },
        archived: false,
        NOT: { jiraKey: { in: Array.from(syncedKeys) } },
      },
    })
    for (const t of toArchive) {
      await prisma.topic.update({ where: { id: t.id }, data: { archived: true } })
    }

    const allTopics = await prisma.topic.findMany({
      where: { archived: false },
      include: { items: { orderBy: { createdAt: 'desc' } } },
      orderBy: { createdAt: 'desc' },
    })

    broadcast({ type: 'TOPICS_SYNCED', payload: allTopics })
    res.json({ synced: syncedKeys.size, archived: toArchive.length })
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/test', async (_req, res) => {
  try {
    const settings = await prisma.setting.findMany()
    const s = Object.fromEntries(settings.map((s) => [s.key, s.value]))
    const { jiraDomain, jiraEmail, jiraToken } = s

    if (!jiraDomain || !jiraEmail || !jiraToken) {
      return res.status(400).json({ error: 'credentials missing' })
    }

    const auth = Buffer.from(`${jiraEmail}:${jiraToken}`).toString('base64')
    const response = await fetch(`https://${jiraDomain}.atlassian.net/rest/api/3/myself`, {
      headers: { Authorization: `Basic ${auth}`, Accept: 'application/json' },
    })

    if (!response.ok) return res.status(400).json({ error: 'auth failed' })
    const me = await response.json() as any
    res.json({ ok: true, displayName: me.displayName, email: me.emailAddress })
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
})

export default router
