const image = /\.(png|jpe?g|gif|webp|avif|bmp)$/i
export const resource =
  /\.(png|jpe?g|gif|webp|avif|bmp|pdf|docx?|xlsx?|pptx?|csv|txt|zip|litematic|schem|schematic|mp4|mp3|wav)$/i
const clean = (s) => s.normalize('NFC').toLowerCase()
function resolve(base, ref) {
  const stack = base ? base.split('/') : []
  for (const part of ref.split('/')) {
    if (!part || part === '.') continue
    if (part === '..') {
      if (!stack.length) return null
      stack.pop()
    } else stack.push(part)
  }
  return stack.join('/')
}
function lookup(note, ref, assets, wiki) {
  const dir = note.path.split('/').slice(0, -1).join('/')
  const rel = resolve(dir, ref)
  if (!rel || ref.startsWith('/') || ref.includes(':')) return []
  const matches = assets.filter(
    (a) => clean(a.path.split('/').pop()) === clean(ref.split('/').pop()),
  )
  const local = matches.filter((a) => clean(a.path) === clean(rel))
  if (!wiki || ref.startsWith('.')) return local
  if (ref.includes('/')) {
    const exact = matches.filter((a) => clean(a.path) === clean(ref) || local.includes(a))
    return exact.length ? exact : matches.filter((a) => clean(a.path).endsWith('/' + clean(ref)))
  }
  const groups = ['img', '附件', 'attachments', 'files', 'assets']
  const same = matches.filter((a) =>
    groups.some((g) => clean(a.path).startsWith(clean(resolve(dir, g) + '/'))),
  )
  const own = same.filter((a) =>
    [note.name, note.name + 'img', note.name + '附件', note.name + '的图片'].some(
      (s) => clean(a.path.split('/').at(-2)) === clean(s),
    ),
  )
  const direct = same.filter((a) =>
    groups.some((g) => clean(a.path) === clean(resolve(dir, g + '/' + ref))),
  )
  return [own, local, direct, same, matches].find((x) => x.length) || []
}
export function convertAssets(text, note, assets) {
  return text.replace(
    /(!?)\[\[([^\]\n|]+)(?:\|([^\]\n]*))?\]\]|(!?)\[([^\]\n]*)\]\((<[^>\n]+>|(?:[^()\n]|\([^()\n]*\))+)\)/g,
    (full, bang, wiki, alias, mdBang, alt, dest) => {
      let ref = (wiki || dest).replace(/^<|>$/g, '')
      if (/^(?:[a-z]+:|\/\/|#)/i.test(ref)) return full
      const [raw, fragment] = ref.split('#')
      try {
        ref = decodeURIComponent(raw)
      } catch {
        return full
      }
      if (!resource.test(ref)) return full
      const found = lookup(note, ref, assets, !!wiki)
      if (found.length !== 1) {
        note.errors.push(
          found.length
            ? '附件同名，请写完整路径：' + found.map((f) => f.path).join('、')
            : '找不到附件：' + ref,
        )
        return full
      }
      const file = found[0]
      let link = note.assets.find((a) => a.path === file.path)
      if (!link) {
        const suffix = ref.split('.').pop().toLowerCase()
        const name =
          (image.test(ref) ? 'img/' : 'files/') +
          note.slug +
          '-' +
          (note.assets.length + 1) +
          '.' +
          suffix
        link = { ...file, name }
        note.assets.push(link)
      }
      const label = (wiki ? alias : alt) || ref.split('/').pop()
      const embed = image.test(ref) && (bang || mdBang)
      const title = embed && /^\d+(x\d+)?$/.test(label) ? ref.split('/').pop() : label
      return (
        (embed ? '!' : '') +
        '[' +
        title.replace(/[[\]]/g, '') +
        '](./' +
        link.name +
        (fragment ? '#' + encodeURI(fragment) : '') +
        ')'
      )
    },
  )
}

