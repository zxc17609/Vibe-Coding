import { Router } from 'express'
import https from 'https'
import http from 'http'
import * as cheerio from 'cheerio'

const router = Router()

function fetchUrl(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const mod = url.startsWith('https') ? https : http
    const req = mod.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CacheBoard/1.0)' } }, (res) => {
      if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return fetchUrl(res.headers.location).then(resolve).catch(reject)
      }
      let data = ''
      res.setEncoding('utf8')
      res.on('data', (chunk) => { data += chunk })
      res.on('end', () => resolve(data))
    })
    req.setTimeout(5000, () => { req.destroy(); reject(new Error('timeout')) })
    req.on('error', reject)
  })
}

router.get('/', async (req, res) => {
  const url = req.query.url as string
  if (!url) return res.status(400).json({ error: 'url required' })

  try {
    const html = await fetchUrl(url)
    const $ = cheerio.load(html)

    const og = (prop: string) =>
      $(`meta[property="og:${prop}"]`).attr('content') ||
      $(`meta[name="og:${prop}"]`).attr('content') || ''

    const title =
      og('title') ||
      $('meta[name="twitter:title"]').attr('content') ||
      $('title').text() || ''

    const description =
      og('description') ||
      $('meta[name="description"]').attr('content') ||
      $('meta[name="twitter:description"]').attr('content') || ''

    const image =
      og('image') ||
      $('meta[name="twitter:image"]').attr('content') || ''

    const origin = new URL(url).origin
    const faviconHref =
      $('link[rel="icon"]').attr('href') ||
      $('link[rel="shortcut icon"]').attr('href') ||
      '/favicon.ico'

    const faviconUrl = faviconHref.startsWith('http')
      ? faviconHref
      : `${origin}${faviconHref.startsWith('/') ? '' : '/'}${faviconHref}`

    res.json({ title: title.trim(), description: description.trim(), image, favicon: faviconUrl, url })
  } catch {
    res.json({ title: '', description: '', image: '', favicon: '', url })
  }
})

export default router
