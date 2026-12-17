import { resource } from './assets.mjs'
import fs from 'node:fs/promises'
import path from 'node:path'
import { prepare, plan } from './core.mjs'

export async function scan(root) {
  const files = []
  async function walk(dir) {
    for (const e of await fs.readdir(dir, { withFileTypes: true })) {
      if (e.name.startsWith('.') || e.name === 'node_modules' || e.isSymbolicLink()) continue
      const p = path.join(dir, e.name)
      if (e.isDirectory()) await walk(p)
      else if (e.isFile() && resource.test(e.name)) {
        files.push({
          path: path.relative(root, p).split(path.sep).join('/'),
          read: async () => {
            if ((await fs.realpath(p)) !== p) throw Error('附件路径已变化')
            return fs.readFile(p)
          },
        })
      } else if (e.isFile() && /\.md$/i.test(e.name))
        files.push({
          path: path.relative(root, p).split(path.sep).join('/'),
          raw: await fs.readFile(p, 'utf8'),
        })
    }
  }
  root = await fs.realpath(root)
  await walk(root)
  return prepare(files)
}
export async function write(out, files) {
  await fs.mkdir(out)
  const folder = path.join(out, 'Articles')
  await fs.mkdir(folder)
  for (const f of files) {
    const dest = path.join(folder, f.name)
    await fs.mkdir(path.dirname(dest), { recursive: true })
    await fs.writeFile(dest, f.read ? await f.read() : f.text, { flag: 'wx' })
  }
  return folder
}
export async function run(root, out) {
  const rows = await scan(root)
  for (const r of rows)
    console.log(r.path, r.reason || r.errors.join('; ') || '→ ' + r.slug + '.md')
  const batch = plan(rows, new Set(rows.map((r) => r.path)))
  for (const f of batch.filter((f) => f.read)) console.log(f.path, '→', f.name)
  if (out) console.log(await write(out, batch))
  else console.log('仅检查 · 可导出', batch.length)
}
