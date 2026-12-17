import { resource } from './assets.mjs'
/* global demoFiles */
import { zip } from './zip.mjs'
import { prepare, plan } from './core.mjs'
import { marked } from 'marked'
const $ = (s) => document.querySelector(s)
const status = (t) => ($('#status').textContent = t)
let rows = [],
  chosen
function load(files) {
  rows = prepare(files)
  chosen = new Set()
  $('aside').replaceChildren()
  $('iframe').srcdoc = ''
  $('pre').textContent = ''
  for (const r of rows) {
    const item = document.createElement('div')
    const box = document.createElement('input')
    box.type = 'checkbox'
    box.setAttribute('aria-label', r.path)
    box.disabled = !!(r.reason || r.errors?.length)
    box.onchange = () => {
      if (box.checked) chosen.add(r.path)
      else chosen.delete(r.path)
      report()
    }
    const btn = document.createElement('button')
    btn.textContent = r.path
    const msg = document.createElement('small')
    msg.textContent = r.reason || r.errors.join('；')
    btn.append(msg)
    btn.onclick = () => {
      $('.active')?.classList.remove('active')
      item.className = 'active'
      $('pre').textContent = r.output || r.reason
      $('iframe').srcdoc =
        `<meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline';base-uri 'none'"><style>body{font:16px/1.9 system-ui;color:#33294a;margin:24px;overflow-wrap:anywhere}h1,h2{font-family:Georgia,SimSun,serif}pre,blockquote{background:#f5f3fc;padding:12px;margin:12px 0;overflow:auto}a{color:#66509c}body{pointer-events:none}</style>` +
        marked.parse(r.output?.split('\n---\n').slice(1).join('\n---\n') || '')
    }
    item.append(box, btn)
    $('aside').append(item)
  }
  $('aside button')?.click()
  report()
}
function report() {
  $('#count').textContent = '已选 ' + chosen.size + ' / ' + rows.length
  status('仅本地处理 · 只有 publish: true 且检查通过的笔记可勾选')
}
$('#vault').onchange = async (e) => {
  const files = [...e.target.files].filter(
    (f) =>
      (/\.md$/i.test(f.name) || resource.test(f.name)) &&
      !f.webkitRelativePath.split('/').some((x) => x.startsWith('.') || x === 'node_modules'),
  )
  load(
    await Promise.all(
      files.map(async (f) => ({
        path: f.webkitRelativePath.split('/').slice(1).join('/'),
        ...(resource.test(f.name)
          ? { read: async () => new Uint8Array(await f.arrayBuffer()) }
          : { raw: await f.text() }),
      })),
    ),
  )
}
$('#save').onclick = async () => {
  try {
    const batch = plan(rows, chosen)
    if (
      batch.some((f) => f.read) &&
      !window.confirm(
        '同时导出以下附件？\n' +
          batch
            .filter((f) => f.read)
            .map((f) => f.path)
            .join('\n'),
      )
    )
      return
    const a = document.createElement('a')
    a.download = 'Molforte-' + Date.now() + '.zip'
    a.href = URL.createObjectURL(await zip(batch))
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
    status('已请求下载 · ' + batch.length + ' 个文件 · ' + a.download)
  } catch (e) {
    status(e.message)
  }
}
$('#demo').onclick = () => load(demoFiles)
$('#demo').click()
