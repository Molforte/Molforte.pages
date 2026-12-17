import { convertAssets } from './assets.mjs'
import { parseFrontMatter } from '../../src/lib/frontmatter.js'

export function publicationValue(line) {
  const match =
    /^publish:[ \t]+(?:(true|false)|(["'])[ \t]*(true|false)[ \t]*\2)(?:[ \t]+#.*)?[ \t]*$/.exec(
      line,
    )
  return match ? match[1] || match[3] : null
}

export function inspect(path, raw) {
  const reject = (reason) => ({ path, reason })
  if (/^\uFEFF?---\r?\n(?:[ \t]*\r?\n)*---[ \t]*\r?\n---\r?\n/.test(raw))
    return reject('开头存在多余的空属性区。请在源码模式删除前两行 ---，保留第三行及其后的属性。')
  const header = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(raw)
  const typo = /^pub(?!lish:)[a-z]{2,6}: *true *\r?$/im
  if (!header) {
    const start = raw.slice(0, 500)
    if (typo.test(start) || /^publish: *true *\r?$/m.test(start)) {
      return reject('文件头格式错误，请从第一行开始，用两行 --- 包住 publish: true 和 date')
    }
    return reject('缺少文件头')
  }
  if (typo.test(header[1])) return reject('请检查属性拼写，应为 publish: true')
  const normalized = header[1].replace(
    /^tags:[ \t]*((?:\r?\n[ \t]+- +[^\r\n,#[\]]+)+)/gm,
    (_, items) =>
      'tags: [' +
      items
        .trim()
        .split(/\r?\n/)
        .map((x) => x.trim().slice(1).trim())
        .join(', ') +
      ']',
  )
  const lines = normalized.split(/\r?\n/)
  if (!lines.some((l) => publicationValue(l) === 'true')) return reject('未公开')
  const keys = new Set()
  for (const l of lines) {
    if (!l.trim() || l.startsWith('#')) continue
    const m = /^([\w-]+):(?: +(.*))?$/.exec(l)
    if (
      !m ||
      ['__proto__', 'constructor', 'prototype'].includes(m[1]) ||
      keys.has(m[1]) ||
      /^[|>&*!{]/.test(m[2] || '')
    )
      return reject('属性需单行且不能重复')
    keys.add(m[1])
  }
  if (lines.some((l) => /^draft:/.test(l) && !/^draft: *false *$/.test(l))) return reject('草稿')
  const { data: d } = parseFrontMatter('---\n' + normalized + '\n---\n')
  const name = path.split('/').pop().slice(0, -3)
  const slug = String(d.slug || name)
  if (!/^[\p{L}\p{N}_-]+$/u.test(slug) || /^(readme|con|prn|aux|nul|com\d|lpt\d)$/i.test(slug))
    return reject('请指定有效 slug')
  if (
    !/^\d{4}-\d\d-\d\d$/.test(d.date) ||
    !Number.isFinite(Date.parse(d.date)) ||
    new Date(d.date).toISOString().slice(0, 10) !== d.date
  )
    return reject('需要有效日期 YYYY-MM-DD')
  const meta = {
    title: d.title || name,
    slug,
    date: d.date,
    project: d.project || d.album || d.series,
    tags: d.tags,
  }
  if (meta.tags && !Array.isArray(meta.tags)) return reject('标签请用 [A, B]')
  if (Object.values(meta).some((v) => v != null && !Array.isArray(v) && typeof v !== 'string'))
    return reject('属性类型错误')
  return { path, slug, name, meta, body: raw.slice(header[0].length) }
}

export function prepare(files) {
  const assets = files.filter((f) => f.read)
  const rows = files.filter((f) => !f.read).map((f) => inspect(f.path, f.raw))
  const notes = rows.filter((r) => r.slug)
  for (const n of notes) {
    n.errors = []
    n.assets = []
    if (notes.some((o) => o !== n && o.slug.toLowerCase() === n.slug.toLowerCase()))
      n.errors.push('重复 slug')
    const parts = n.body.split(
      /(^```[^\n]*\n[\s\S]*?^```[ \t]*\r?$|^~~~[^\n]*\n[\s\S]*?^~~~[ \t]*\r?$|`[^`\n]*`|\$\$[\s\S]*?\$\$|\$[^$\n]+\$)/gm,
    )
    n.deps = []
    const text = parts
      .map((str, i) => {
        if (i % 2) return str
        return convertAssets(str.replace(/%%[\s\S]*?%%/g, ''), n, assets)
          .replace(/!?\[\[([^\]\n]+)\]\]/g, (full, target) => {
            const [ref, label] = target.split('|')
            const key = ref.replace(/\.md$/i, '')
            const found = notes.filter((o) => o.name === key || o.path.slice(0, -3) === key)
            if (full.startsWith('!') || found.length !== 1) {
              n.errors.push('未公开、歧义或暂不支持的引用 ' + ref)
              return full
            }
            const to = found[0]
            n.deps.push(to.path)
            return '[' + (label || to.name) + '](./' + to.slug + '.md)'
          })
          .replace(/^> *\[!(\w+)\][+-]? *(.*)$/gm, (_, kind, title) => {
            const k = kind.toUpperCase()
            return (
              '> [!' +
              (['NOTE', 'TIP', 'WARNING', 'IMPORTANT', 'CAUTION'].includes(k) ? k : 'NOTE') +
              ']' +
              (title ? '\n> **' + title + '**' : '')
            )
          })
          .replace(/==([^=\n]+)==/g, '**$1**')
      })
      .join('')
    if (text.includes('%%')) n.errors.push('请检查未处理的 Obsidian 注释')
    const fields = Object.entries(n.meta)
      .filter(([, v]) => v != null)
      .map(([k, v]) => k + ': ' + JSON.stringify(v))
      .join('\n')
    n.output = '---\n' + fields + '\n---\n\n' + text.trim() + '\n'
  }
  return rows
}

export function plan(rows, selected) {
  const chosen = rows.filter((n) => n.slug && selected.has(n.path))
  if (!chosen.length) throw Error('没有已选的公开文章')
  for (const n of chosen) {
    if (n.errors.length) throw Error(n.path + ' · ' + n.errors.join('；'))
    if (n.deps.some((p) => !selected.has(p))) throw Error(n.path + ' · 请一并勾选引用的文章')
  }
  return chosen.flatMap((n) => [{ name: n.slug + '.md', text: n.output }, ...n.assets])
}
