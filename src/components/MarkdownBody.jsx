import Sampling from './Sampling'
import Reader from './Reader'
import { createPortal } from 'react-dom'
import Wave from './Wave'
import { renderDiagrams } from '../lib/diagrams.js'
import { useEffect, useRef, useState } from 'react'
import { highlightCodeBlock } from '../lib/highlight.js'
import { renderMathIn } from '../lib/math.js'
import ImageZoom from './ImageZoom.jsx'

/**
 * 渲染 Markdown 出来的 HTML：代码块做语法高亮、公式按需加载 KaTeX，
 * 另外接管两件交互（都用事件委托，因为那部分 DOM 是 dangerouslySetInnerHTML 来的）：
 *   · 代码块右上角的「复制」按钮（按钮本身由 markdown.js 写进 HTML）
 *   · 点正文图片放大预览（见 ImageZoom）
 */
export default function MarkdownBody({ html, className = 'post-body' }) {
  const ref = useRef(null)
  const [zoom, setZoom] = useState(null)

  useEffect(() => {
    if (!ref.current) return
    renderDiagrams(ref.current).catch(console.warn)
    ref.current
      .querySelectorAll('pre code:not(.language-mermaid,.language-interactive)')
      .forEach((el) => highlightCodeBlock(el))

    // 代码块左侧的行号：按**真实行数**生成，插在卡片**外面**（页面上是
    // 「行号 | 代码卡片」两列）。行号不参与代码的横向滚动，代码滑走时它留着。
    // 在 DOM 上数行数最准（高亮之后 spans 可能跨行，切字符串会切坏 HTML）。
    ref.current.querySelectorAll('.code-block').forEach((block) => {
      const pre = block.querySelector('pre')
      if (!pre || block.querySelector('.code-nums')) return
      const lines = pre.textContent.replace(/\n$/, '').split('\n').length
      const fold = block.querySelector('.fold-code')
      if (fold) {
        fold.textContent += ' · ' + lines + ' 行'
        fold.title = '收起代码'
      }
      const nums = document.createElement('div')
      nums.className = 'code-nums'
      nums.setAttribute('aria-hidden', 'true') // 读屏不必念一遍行号
      nums.textContent = Array.from({ length: lines }, (_, i) => i + 1).join('\n')
      block.insertBefore(nums, pre)
    })

    renderMathIn(ref.current)
  }, [html])

  /** 复制纯文本：优先用剪贴板 API，不行就退回临时 textarea + execCommand */
  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.setAttribute('readonly', '')
      ta.style.cssText = 'position:fixed;top:-1000px;opacity:0'
      document.body.appendChild(ta)
      ta.select()
      let ok = false
      try {
        ok = document.execCommand('copy')
      } catch {
        /* 有些环境禁用了 execCommand：保持 ok = false */
      }
      ta.remove()
      return ok
    }
  }

  const onClick = async (e) => {
    const fold = e.target.closest('.fold-code')
    if (fold) {
      const collapsed = fold.closest('.code-block').classList.toggle('is-folded')
      fold.setAttribute('aria-expanded', String(!collapsed))
      fold.title = collapsed ? '展开代码' : '收起代码'
      return
    }
    const btn = e.target.closest('.code-copy')
    if (btn && ref.current?.contains(btn)) {
      const sheet = btn.closest('.formula-sheet, .code-block')
      const math = sheet?.querySelector('.math-tex')
      const text = math ? decodeURIComponent(math.dataset.tex)
        : sheet?.querySelector('pre code')?.textContent.replace(/\n$/, '')
      if (text == null) return
      const ok = await copyText(text)
      function feedback(label) {
        btn.title = label
        btn.setAttribute('aria-label', label)
      }
      btn.dataset.status = ok ? 'ok' : 'failed'
      feedback(ok ? '已复制' : '复制失败')
      clearTimeout(btn._copyTimer)
      btn._copyTimer = setTimeout(() => {
        delete btn.dataset.status
        feedback(btn.dataset.label)
      }, 1500)
      return
    }

    const img = e.target.closest('img')
    if (img && ref.current?.contains(img)) {
      setZoom({ src: img.currentSrc || img.src, alt: img.alt })
    }
  }

  return (
    <>
      <Reader body={ref} html={html} />
      <div
        ref={ref}
        className={className}
        onClick={onClick}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      <Widgets body={ref} html={html} />
      {zoom && <ImageZoom src={zoom.src} alt={zoom.alt} onClose={() => setZoom(null)} />}
    </>
  )
}

const demos = new Map([
  ['fourier', {Component: Wave, min:1, max:20}],
  ['sampling', {Component: Sampling, min:3, max:30}],
])

function Widgets({ body, html }) {
  const [slots, setSlots] = useState([])
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const hosts = []
      for (const code of body.current.querySelectorAll('code.language-interactive')) {
        const match = /^(?:type: +)?([a-z]+)(?:\s+initial: +(\d+))?$/.exec(code.textContent.trim())
        const demo = match && demos.get(match[1])
        if (!demo || !code.closest('.code-block')) continue
        const initial = match[2] ? Number(match[2]) : undefined
        if (initial < demo.min || initial > demo.max) continue
        const host = document.createElement('div')
        code.closest('.code-block').replaceWith(host)
        hosts.push({host, Component:demo.Component, initial})
      }
      setSlots(hosts)
    })
    return () => cancelAnimationFrame(frame)
  }, [body, html])
  return slots.map(({host,Component,initial},i) => createPortal(<Component initial={initial} />, host, String(i)))
}
