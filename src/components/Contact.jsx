import { useEffect, useRef } from 'react'
import { SITE } from '../site'
export default function Contact() {
  const box = useRef(null)
  useEffect(() => {
    const close = (e) => {
      if (!box.current.contains(e.target)) box.current.open = false
    }
    function key(e) {
      if (e.key === 'Escape' && box.current.open) {
        box.current.open = false
        box.current.querySelector('summary').focus()
      }
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('focusin', close)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('focusin', close)
      document.removeEventListener('keydown', key)
    }
  }, [])
  return (
    <details ref={box} className="contact">
      <summary>
        联系 <span>⌄</span>
      </summary>
      <div>
        <small>CONTACT</small>
        {SITE.social
          .filter((s) => s.href)
          .map((s) => (
            <a key={s.key} href={s.href} target="_blank" rel="noreferrer">
              {s.key === 'github'
                ? 'GitHub · Molforte'
                : s.key === 'email'
                  ? s.href.slice(7)
                  : s.label}
              <span>↗</span>
            </a>
          ))}
        <a
          href="https://github.com/Molforte/Molforte.pages/issues"
          target="_blank"
          rel="noreferrer"
        >
          网站反馈（公开）<span>↗</span>
        </a>
      </div>
    </details>
  )
}
