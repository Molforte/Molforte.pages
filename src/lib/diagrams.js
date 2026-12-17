let id = 0
export async function renderDiagrams(root) {
  const blocks = root.querySelectorAll('code.language-mermaid')
  if (!blocks.length) return
  const { default: mermaid } = await import('mermaid')
  mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', suppressErrorRendering: true })
  for (const code of blocks) {
    const block = code.closest('.code-block')
    if (!block?.isConnected) continue
    try {
      const { svg } = await mermaid.render('diagram-' + ++id, code.textContent)
      const box = document.createElement('div')
      box.style.cssText =
        'overflow:auto;text-align:center;background:#fff;border-radius:12px;padding:1em'
      box.innerHTML = svg
      block.replaceWith(box)
    } catch {
      block.title = 'Mermaid 图表解析失败，已保留源码'
    }
  }
}
