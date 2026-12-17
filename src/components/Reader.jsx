import Albums from './Albums'
import { useEffect, useRef, useState } from 'react'
import './Reader.css'

export default function Reader({ body, html }) {
  const bar = useRef(null)
  const menu = useRef(null)
  const [items, setItems] = useState([])
  const [active, setActive] = useState(-1)
  useEffect(() => {
    const root = body.current
    const headings = [...root.querySelectorAll('h1,h2,h3')]
    let frame
    function update() {
      const { bottom } = root.getBoundingClientRect()
      bar.current.style.transform = 'scaleX(' + Math.min(1, Math.max(0,
        scrollY / Math.max(bottom + scrollY - innerHeight, 1))) + ')'
      setActive(bottom <= innerHeight ? headings.length - 1 :
        Math.max(0, headings.findLastIndex(h => h.getBoundingClientRect().top <= 100)))
    }
    function schedule() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(update)
    }
    const initial = requestAnimationFrame(() => {
      setItems(headings.map(h => ({ node: h, label: h.textContent })))
      update()
    })
    const size = new ResizeObserver(update)
    size.observe(root)
    window.addEventListener('scroll', schedule)
    return () => {
      cancelAnimationFrame(initial)
      size.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
    }
  }, [body, html])
  const links = items.map(({node,label}, i) => (
    <button key={i} aria-current={active === i ? 'location' : undefined}
      onClick={() => {
        menu.current.open = false
        node.tabIndex = -1
        node.focus({preventScroll:true})
        node.scrollIntoView()
      }}>{label}</button>
  ))
  return <>
    <Albums />
    <div ref={bar} className="read-line" aria-hidden="true" />
    {items.length > 1 && <>
      <nav className="outline" aria-label="文章目录"><strong>目录</strong>{links}</nav>
      <details ref={menu} className="outline compact"><summary>文章目录</summary>{links}</details>
    </>}
  </>
}
