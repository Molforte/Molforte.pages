import assert from 'node:assert/strict'
import { test } from 'node:test'
import { prepare, plan } from './core.mjs'
const file = (name, header = 'publish: true', body = '正文') => ({
  path: name + '.md',
  raw: '---\ndate: 2026-12-17\n' + header + '\n---\n' + body,
})
test('reject invalid and private flags', () => {
  for (const flag of [
    '',
    'publish: " false"',
    'publish: "trueish"',
    'publish: " true',
    'publish: " true"\ndraft: true',
    'publish: false',
    'publish: true\ndraft: true',
    'publish: true\npublish: false',
    'nested:\n  publish: true',
    'publish: true\nslug: ../private',
  ]) {
    assert.ok(prepare([file('test', flag)])[0].reason)
  }
})
test('preserve source examples, remove comments, export relative links', () => {
  const notes = prepare([
    file(
      'A',
      'publish: true\nprivate: secret',
      '[[B|alias]] %%hidden%% `[[test]]` $x$\n~~~mermaid\n[[example]]\n~~~',
    ),
    file('B'),
  ])
  assert.throws(() => plan(notes, new Set(['A.md'])))
  const [a] = plan(notes, new Set(['A.md', 'B.md']))
  assert.ok(a.text.includes('[alias](./B.md)'))
  assert.ok(a.text.includes('`[[test]]` $x$'))
  assert.ok(a.text.includes('[[example]]'))
  assert.doesNotMatch(a.text, /hidden|secret/)
})
test('block private targets and collisions', () => {
  for (const files of [
    [file('A', undefined, '[[B]]'), file('B', 'publish: false')],
    [file('A'), file('a')],
    [file('A', undefined, '![[file.pdf]]')],
  ]) {
    assert.throws(() => plan(prepare(files), new Set(files.map((f) => f.path))))
  }
})

test('show header errors without opting in', () => {
  assert.match(prepare([file('未命名123', 'publsih: true')])[0].reason, /拼写/)
  const note = file('未命名123')
  assert.equal(prepare([note])[0].slug, '未命名123')
  note.raw = '\n' + note.raw
  assert.match(prepare([note])[0].reason, /第一行/)
})

test('empty properties before real header stay private', () => {
  const note = file('未命名123')
  note.raw = '---\n---\n' + note.raw
  assert.match(prepare([note])[0].reason, /空属性区/)
})

import { setPublication } from './mark.mjs'
test('mark and unmark while retaining original text', () => {
  const mark = (s, b = true) => setPublication('未命名123.md', s, b, '2026-12-17')
  for (const s of [
    '正文',
    '---\n---\n正文',
    '\uFEFF---\r\ntags:\r\n  - FPGA\r\n  - DSP\r\n---\r\n正文',
  ]) {
    const result = mark(s)
    assert.equal(mark(result), result)
    assert.ok(result.endsWith('正文'))
    assert.equal(prepare([{ path: 'x.md', raw: mark(result, false) }])[0].reason, '未公开')
  }
  assert.deepEqual(
    prepare([{ path: 'x.md', raw: mark('---\ntags:\n  - FPGA\n  - DSP\n---\n正文') }])[0].meta.tags,
    ['FPGA', 'DSP'],
  )
  assert.equal(
    mark('---\ndate: 2020-01-01\npublish: false\n---\nabc'),
    '---\ndate: 2020-01-01\npublish: true\n---\nabc',
  )
  for (const bad of [
    '---\n---\n---\npublish: true\n---',
    '---\nabc',
    '---\ndraft: true\n---',
    '---\npublish: false\npublish: true\n---',
  ])
    assert.throws(() => mark(bad))
})

test('quoted Obsidian strings and legacy booleans round trip', () => {
  const mark = (raw, on) => setPublication('example.md', raw, on, '2026-12-17')
  assert.equal(mark('正文', true), '---\npublish: " true"\ndate: 2026-12-17\n---\n\n正文')
  for (const value of ['" true"', '"true"', "' true '", 'true']) {
    const note = file('sample', 'publish: ' + value)
    assert.equal(prepare([note])[0].slug, 'sample')
    const off = mark(note.raw, false)
    assert.equal(prepare([{ ...note, raw: off }])[0].reason, '未公开')
    assert.equal(mark(off, true), note.raw)
  }
})

test('book and standalone asset selection', () => {
  const asset = (path) => ({ path, read: async () => new Uint8Array([0, 255]) })
  const a = {
    path: '册/第一篇.md',
    raw: file('A', 'publish: true', '![[图.png|400]] [资料](附件/第一篇/A.pdf) `![[私密.png]]`')
      .raw,
  }
  const b = {
    path: '单页/B.md',
    raw: file('B', 'publish: true', '![示例](img/图.png) [[旧附件.docx]]').raw,
  }
  const files = [
    a,
    b,
    ...[
      '册/img/第一篇/图.png',
      '册/img/第二篇/图.png',
      '册/附件/第一篇/A.pdf',
      '单页/img/图.png',
      '其他/旧附件.docx',
      '册/img/私密.png',
    ].map(asset),
  ]
  const rows = prepare(files)
  const batch = plan(rows, new Set([a.path, b.path]))
  assert.deepEqual(
    batch.filter((x) => x.read).map((x) => x.path),
    ['册/img/第一篇/图.png', '册/附件/第一篇/A.pdf', '单页/img/图.png', '其他/旧附件.docx'],
  )
  assert.ok(rows[0].output.includes('](./img/第一篇-1.png)'))
  assert.ok(rows[0].output.includes('](./files/第一篇-2.pdf)'))
  assert.ok(
    prepare([a, ...['a', 'b'].map((x) => asset(x + '/图.png'))])[0].errors.some((x) =>
      x.includes('同名'),
    ),
  )
})
