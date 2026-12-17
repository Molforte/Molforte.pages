import { setPublication } from './mark.mjs'
import { Plugin, Modal, Notice } from 'obsidian'
import path from 'node:path'
import os from 'node:os'
import { scan, write } from './io.mjs'
import { plan } from './core.mjs'
class Review extends Modal {
  constructor(app, rows, active, current) {
    super(app)
    this.rows = rows
    this.active = active
    this.current = current
  }
  onOpen() {
    const el = this.contentEl
    el.createEl('h2', { text: 'Molforte · 发布检查' })
    el.createEl('p', { text: '仅导出已标记公开的笔记到用户目录。不会上传或修改原稿。' })
    const reload = el.createEl('button', { text: '重新检查' })
    reload.onclick = async () => {
      reload.disabled = true
      try {
        const rows = await scan(this.app.vault.adapter.getBasePath())
        const next = new Review(this.app, rows, this.active, this.current)
        this.close()
        next.open()
      } catch (e) {
        reload.disabled = false
        new Notice(e.message)
      }
    }
    const chosen = new Set()
    for (const r of this.rows.filter(
      (r) => r.path === this.current || (r.reason !== '未公开' && r.reason !== '缺少文件头'),
    )) {
      const label = el.createDiv().createEl('label')
      if (r.reason) {
        label.createSpan({ text: r.path + ' · ' + r.reason })
        continue
      }
      if (r.assets.length)
        el.createEl('small', { text: '随文导出：' + r.assets.map((a) => a.path).join('、') })
      const input = label.createEl('input', { type: 'checkbox' })
      const reason = r.reason || r.errors.join('；')
      input.disabled = !!reason
      input.checked = !reason && (!this.active || r.path === this.active)
      if (input.checked) chosen.add(r.path)
      input.onchange = () => {
        if (input.checked) chosen.add(r.path)
        else chosen.delete(r.path)
        refresh()
      }
      label.createSpan({ text: r.path + ' · ' + (reason || r.slug + '.md') })
    }
    const info = el.createEl('p')
    const button = el.createEl('button', { text: '导出所选 Markdown', cls: 'mod-cta' })
    const refresh = () => {
      button.disabled = !chosen.size
      info.textContent = chosen.size
        ? '已选 ' + chosen.size + ' 篇'
        : '尚未选择。请勾选有效笔记，或检查并保存以下文件头后重新打开。'
    }
    refresh()
    el.createEl('pre', {
      text: '---\npublish: " true"\ndate: ' + new Date().toLocaleDateString('sv-SE') + '\n---',
    })
    button.onclick = async () => {
      if (button.disabled) return
      button.disabled = true
      try {
        const batch = plan(this.rows, chosen)
        const folder = await write(path.join(os.homedir(), 'Molforte-' + Date.now()), batch)
        new Notice(folder, 12000)
        this.close()
      } catch (e) {
        refresh()
        new Notice(e.message)
      }
    }
  }
}
export default class Publisher extends Plugin {
  onload() {
    const mark = async (file, enabled) => {
      if (file?.extension !== 'md') return new Notice('请先打开 Markdown 笔记')
      try {
        const today = new Date().toLocaleDateString('sv-SE')
        await this.app.vault.process(file, (raw) => setPublication(file.path, raw, enabled, today))
        new Notice(
          file.basename +
            (enabled ? ' · 已标记为公开，尚未上传' : ' · 已取消公开标记，已发布内容不会自动撤回'),
        )
      } catch (e) {
        new Notice(e.message)
      }
    }
    const actions = [
      [true, '标记为公开', 'book-open'],
      [false, '取消公开标记', 'lock'],
    ]
    this.registerEvent(
      this.app.workspace.on('file-menu', (menu, file) => {
        if (file.extension !== 'md') return
        for (const [enabled, name, icon] of actions) {
          menu.addItem((item) =>
            item
              .setTitle('Molforte · ' + name)
              .setIcon(icon)
              .onClick(() => mark(file, enabled)),
          )
        }
      }),
    )
    for (const [enabled, name] of actions) {
      this.addCommand({
        id: enabled ? 'mark-public' : 'mark-private',
        name,
        callback: () => mark(this.app.workspace.getActiveFile(), enabled),
      })
    }
    const review = async (single) => {
      try {
        const current = this.app.workspace.getActiveFile()?.path
        const active = single && current
        if (single && !active) return new Notice('请先打开笔记')
        new Review(
          this.app,
          await scan(this.app.vault.adapter.getBasePath()),
          active,
          current,
        ).open()
      } catch (e) {
        new Notice(e.message)
      }
    }
    this.addCommand({ id: 'check', name: '检查并导出公开笔记', callback: () => review(false) })
    this.addCommand({ id: 'current', name: '导出当前笔记', callback: () => review(true) })
    this.addRibbonIcon('book-open', 'Molforte Studio', () => review(false))
  }
}
