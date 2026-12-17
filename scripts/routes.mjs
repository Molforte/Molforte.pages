import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const escape = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')

export function publishRoutes(out, base, index) {
  if (!base.startsWith('/')) return
  const origin = 'https://molforte.github.io' + base
  const pages = [
    ['', 'Molforte', '电子信息工程、编程与 Minecraft 技术笔记、项目和交互实验。'],
    ['archive', '归档', '浏览文章、笔记与系列，按标题或标签搜索。'],
    ['reading-preview', '用正弦波拼出方波', '通过交互图观察傅里叶级数和采样混叠。'],
    ['friends', '友链', 'Molforte 的友链。'],
    ...index.articles.map((p) => ['post/' + p.slug, p.title, p.summary]),
    ...index.fragments.map((p) => ['fragment/' + p.slug, p.title, p.summary]),
    ...index.volumes.flatMap((v) => [
      ['notes/' + v.slug, v.title, v.title + ' · 系列目录'],
      ...v.notes.map((n) => ['notes/' + v.slug + '/' + n.slug, n.title, n.summary]),
    ]),
  ]
  const template = readFileSync(join(out, 'index.html'), 'utf8')
  const urls = []
  for (const [route, name, summary] of pages) {
    if (route.split('/').some((s) => s === '.' || s === '..' || /[\\?#]/.test(s)))
      throw Error('Invalid route ' + route)
    const url = origin + route.split('/').map(encodeURIComponent).join('/')
    if (urls.includes(url)) throw Error('Duplicate ' + url)
    urls.push(url)
    const title = escape(name + (route ? ' · Molforte' : ''))
    const desc = escape(summary || name)
    const html = template.replace(
      /<title>[\s\S]*?(?=<meta name="color-scheme")/,
      () => `<title>${title}</title>
 <meta name="description" content="${desc}">
 <link rel="canonical" href="${url}">
 <meta property="og:url" content="${url}">
 <meta property="og:type" content="${route.includes('/') ? 'article' : 'website'}">
 <meta property="og:title" content="${title}">
 <meta property="og:description" content="${desc}">
 `,
    )
    mkdirSync(join(out, route), { recursive: true })
    writeFileSync(join(out, route, 'index.html'), html)
  }
  writeFileSync(
    join(out, 'sitemap.xml'),
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      urls.map((url) => '<url><loc>' + escape(url) + '</loc></url>').join('\n') +
      '</urlset>',
  )
  writeFileSync(
    join(out, '404.html'),
    template
      .replace('<head>', '<head><meta name="robots" content="noindex">')
      .replace('<title>Molforte</title>', '<title>页面不存在 · Molforte</title>'),
  )
}
