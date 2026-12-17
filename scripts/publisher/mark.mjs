import { inspect, publicationValue } from './core.mjs'

// Only change the two properties we own. Obsidian may keep comments and custom keys.
export function setPublication(path, raw, enabled, today) {
  const bom = raw.startsWith('\uFEFF') ? '\uFEFF' : ''
  const text = raw.slice(bom.length)
  const nl = text.includes('\r\n') ? '\r\n' : '\n'
  const match = /^---\r?\n((?:(?!---[ \t]*\r?$).*\r?\n)*?)---[ \t]*(\r?\n|$)/m.exec(text)
  const fail = () => {
    throw Error('请先检查属性区的分隔符及重复字段，原文未改动')
  }
  let lines = [],
    tail = text,
    gap = nl + nl
  if (/^\s*---[ \t]*(?:\r?\n|$)/.test(text)) {
    if (!match || match.index !== 0) fail()
    tail = text.slice(match[0].length)
    if (/^\s*---[ \t]*(?:\r?\n|$)/.test(tail)) fail()
    lines = match[1] ? match[1].split(nl).slice(0, -1) : []
    gap = match[2]
  } else if (/^publish:/m.test(text.slice(0, 500))) fail()
  const indices = lines.flatMap((s, i) => (/^publish:/.test(s) ? [i] : []))
  if (
    indices.length > 1 ||
    lines.some((s) => /^\s*['"]?publish['"]?\s*:/i.test(s) && !/^publish:/.test(s))
  )
    fail()
  const i = indices[0]
  if (i === undefined) {
    if (!enabled) return raw
    lines.push('publish: " true"')
  } else {
    if (publicationValue(lines[i])) {
      lines[i] = lines[i].replace(/true|false/, String(enabled))
    } else if (/^publish: *(?:#.*)?$/.test(lines[i])) {
      lines[i] = 'publish: " ' + enabled + '"' + (lines[i].match(/ +#.*$/)?.[0] || '')
    } else fail()
  }
  if (enabled && !lines.some((s) => s.startsWith('date:'))) lines.push('date: ' + today)
  const result = bom + ['---', ...lines, '---'].join(nl) + gap + tail
  const check = inspect(path, result)
  if (enabled && check.reason) throw Error(check.reason + '，原文未改动')
  if (!enabled && check.reason !== '未公开') fail()
  return result
}
