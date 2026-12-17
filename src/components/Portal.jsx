import { useRef, useEffect } from 'react'
const sheets = Array.from({ length: 49 }, (_, i) => {
  const t = (i - 24) / 24,
    a = -0.55 + t * 2.84,
    x = 32 * Math.sin(a)
  return {
    '--depth': i,
    '--x': x + '%',
    '--y': -17 * Math.cos(a) - x * 0.16 + '%',
    '--angle': (a * 180) / Math.PI - 12 + 'deg',
    '--shade': 42 + 26 * Math.cos(Math.PI * t * 0.84 * 2.3 + 0.3) + '%',
  }
})
export default function Portal() {
  const deck = useRef(null),
    timer = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    const node = deck.current,
      hero = node.closest('header')
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0,
      pos = 0,
      target = 0,
      last = 0
    function update(now) {
      if (timer.current) {
        frame = 0
        return
      }
      const dt = Math.min(60, now - last)
      last = now
      pos += (target - pos) * (1 - Math.exp(-dt / 145))
      if (Math.abs(target - pos) < 0.001) pos = target
      node.style.setProperty('--turn', pos * 36 + 'deg')
      node.style.setProperty('--roll', pos * 11 + 'deg')
      frame = pos === target ? 0 : requestAnimationFrame(update)
    }
    function set(value) {
      target = reduced.matches ? 0 : value
      if (!frame) {
        last = performance.now()
        frame = requestAnimationFrame(update)
      }
    }
    function move(e) {
      if (timer.current || e.pointerType === 'touch' || e.target.closest('.sun')) return
      const rect = hero.getBoundingClientRect()
      const x = (e.clientX - rect.left) / rect.width
      const y = (e.clientY - rect.top) / rect.height
      set(Math.max(-1, Math.min(1, (x - 0.5) * 1.65 + (y - 0.5) * 0.55)))
    }
    function reset() {
      if (timer.current) return
      set(0)
    }
    hero.addEventListener('pointermove', move)
    hero.addEventListener('pointerleave', reset)
    hero.addEventListener('pointercancel', reset)
    reduced.addEventListener('change', reset)
    return () => {
      cancelAnimationFrame(frame)
      hero.removeEventListener('pointermove', move)
      hero.removeEventListener('pointerleave', reset)
      hero.removeEventListener('pointercancel', reset)
      reduced.removeEventListener('change', reset)
    }
  }, [])

  function select() {
    if (timer.current) return
    const header = deck.current.closest('header')
    const writing = document.getElementById('writing')
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const enter = () => {
      writing.focus({ preventScroll: true })
      writing.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth' })
    }
    if (reduced) return enter()
    header.classList.add('opening')
    timer.current = setTimeout(() => {
      enter()
      timer.current = setTimeout(() => {
        header.classList.remove('opening')
        timer.current = null
      }, 800)
    }, 490)
  }
  return (
    <div className="deck" ref={deck}>
      {sheets.map((style, i) =>
        i === 14 ? (
          <button
            key={i}
            className="sheet sun"
            style={style}
            onClick={select}
            aria-label="展开橙色纸片，查看最近更新"
            title="最近更新"
          />
        ) : (
          <span key={i} className="sheet" style={style} aria-hidden="true" />
        ),
      )}
    </div>
  )
}
