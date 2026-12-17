import { build } from 'esbuild'
import fs from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const dest = '../../../publisher'
const plugin = dest + '/molforte-publisher'
await fs.mkdir(plugin, { recursive: true })
await build({
  absWorkingDir: process.cwd(),
  entryPoints: ['plugin.mjs'],
  platform: 'node',
  external: ['obsidian'],
  bundle: true,
  format: 'cjs',
  footer: { js: 'module.exports = module.exports.default;' },
  outfile: plugin + '/main.js',
})
await fs.writeFile(
  plugin + '/manifest.json',
  (await fs.readFile('manifest.json', 'utf8')).replace(/^\uFEFF/, ''),
)
const demoFiles = await Promise.all(
  ['信号.md', '采样.md', '草稿.md', '私人.md'].map(async (path) => ({
    path,
    raw: await fs.readFile('example/' + path, 'utf8'),
  })),
)
const bundle = await build({
  absWorkingDir: process.cwd(),
  entryPoints: ['studio.mjs'],
  bundle: true,
  write: false,
  define: { demoFiles: JSON.stringify(demoFiles) },
})
await fs.writeFile(
  dest + '/Studio.html',
  (await fs.readFile('studio.html', 'utf8')).replace('/*bundle*/', () =>
    bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'),
  ),
)
