import { useEffect, useRef } from 'react'

export default function Flow() {
  const ref = useRef(null)
  useEffect(() => {
    const canvas = ref.current,
      ctx = canvas.getContext('2d'),
      hero = canvas.parentElement
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let frame,
      visible = false,
      last = 0,
      phase = 0,
      offset = 0,
      target = 0
    // Static deflection around the orbit. Only the travelling waves change per frame.
    const samples = Array.from({ length: 89 }, (_, j) => {
      const x = j * 14 - 10
      const dx = x - 600
      const bend = Math.exp(-Math.pow(dx / 428, 4))
      return { x, bend, base: 376 - dx * 0.19, y: 0, sin: 0, cos: 0 }
    })
    const lines = Array.from({ length: 129 }, (_, j) => {
      const i = j - 64
      const q = Math.abs(i) * 8.5
      const side = i < 0 ? -1 : 1
      return {
        color: i === -2 ? '#ee769d' : i === 2 ? '#f18847' : null,
        alpha: 0.48 * Math.exp(-q / 285),
        shift: side * q,
        curve: side * 225 * Math.exp(-q / 290),
        sin: Math.sin(i * 0.038),
        cos: Math.cos(i * 0.038),
      }
    })
    function paint() {
      const w = canvas.width,
        h = canvas.height
      ctx.setTransform(w / 1200, 0, 0, h / 800, 0, 0)
      ctx.clearRect(0, 0, 1200, 800)
      const dark = document.documentElement.dataset.theme === 'dark'
      const grad = ctx.createLinearGradient(0, 0, 1200, 800)
      const colors = dark
        ? ['#839cfa', '#c3a4f2', '#a492ed', '#e593bd']
        : ['#6876bd', '#8d5bb6', '#976ec8', '#cb6283']
      colors.forEach((color, i) => grad.addColorStop(i / 3, color))
      // Expand sin(a + b) so all lines reuse the same spatial samples.
      for (const p of samples) {
        const angle = p.x * 0.012 + phase
        p.sin = 13 * Math.sin(angle)
        p.cos = 13 * Math.cos(angle)
        p.y = p.base + Math.sin(p.x * 0.005 - phase) * 9 + offset * (1 - p.bend) * 46
      }
      for (const line of lines) {
        ctx.beginPath()
        for (const p of samples) {
          ctx.lineTo(p.x, p.y + line.shift + line.curve * p.bend + p.sin * line.cos + p.cos * line.sin)
        }
        ctx.strokeStyle = line.color || grad
        ctx.lineWidth = line.color ? 3 : 1
        ctx.globalAlpha = line.color ? 0.84 : line.alpha
        ctx.stroke()
      }
    }
    function loop(now) {
      if (now - last > 32) {
        phase += Math.min(60, now - last) * 0.0007
        last = now
        offset += (target - offset) * 0.09
        paint()
      }
      frame = requestAnimationFrame(loop)
    }
    function refresh() {
      cancelAnimationFrame(frame)
      paint()
      if (visible && !motion.matches) frame = requestAnimationFrame(loop)
    }
    function move(e) {
      target = e.clientY / innerHeight - 0.5
    }
    function reset() {
      target = 0
    }
    const size = new ResizeObserver(() => {
      const ratio = Math.min(window.devicePixelRatio, 2)
      canvas.width = Math.min(2400, Math.round(canvas.clientWidth * ratio))
      canvas.height = Math.min(1800, Math.round(canvas.clientHeight * ratio))
      refresh()
    })
    const view = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      refresh()
    })
    const theme = new MutationObserver(refresh)
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    size.observe(canvas)
    view.observe(canvas)
    motion.addEventListener('change', refresh)
    hero.addEventListener('pointermove', move)
    hero.addEventListener('pointerleave', reset)
    return () => {
      cancelAnimationFrame(frame)
      size.disconnect()
      view.disconnect()
      theme.disconnect()
      motion.removeEventListener('change', refresh)
      hero.removeEventListener('pointermove', move)
      hero.removeEventListener('pointerleave', reset)
    }
  }, [])
  return <canvas ref={ref} aria-hidden="true" className="flow" />
}
