import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { marked } from 'marked'
import { getPage } from '../lib/content'
import './Friends.css'

const tokens = marked.lexer(getPage('friends').content)
const lists = tokens.filter((t) => t.type === 'list')
const headings = tokens.filter((t) => t.type === 'heading')

function Ribbon({ offset }) {
  return (
    <svg viewBox="0 0 96 72" aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => {
        const angle = i * 0.31 + offset
        return (
          <rect
            key={i}
            width="18"
            height="30"
            rx="1.5"
            transform={`translate(${8 + i * 5.6} ${20 + 11 * Math.sin(angle)}) rotate(${32 * Math.cos(angle)} 9 15)`}
            fill={
              i === 6
                ? 'var(--orange)'
                : `color-mix(in srgb,var(--deep) ${90 - i * 7}%,var(--paper))`
            }
            stroke="var(--wash)"
            strokeWidth=".7"
          />
        )
      })}
    </svg>
  )
}

export default function Friends() {
  useEffect(() => {
    document.title = '友链 · Molforte'
  }, [])
  return (
    <div className="folio library catalog friends">
      <Link className="homeword" to="/">
        ← Molforte
      </Link>
      {lists.map((list, k) => (
        <section key={k}>
          {k === 0 ? <h1>友链</h1> : <h2>{headings[k]?.text}</h2>}
          <div className="friend-list">
            {list.items.map((item, i) => {
              const link = item.tokens
                .flatMap((t) => t.tokens || [t])
                .find((t) => t.type === 'link')
              if (!link || !/^https?:\/\//i.test(link.href)) return null
              const description = item.text
                .split(/\s+—\s+/)
                .slice(1)
                .join(' — ')
              return (
                <a href={link.href} key={link.href} target="_blank" rel="noopener noreferrer">
                  <Ribbon offset={i * 1.3 + k} />
                  <span>
                    <strong>{link.text}</strong>
                    <small>{description || new URL(link.href).hostname}</small>
                  </span>
                  <i aria-hidden="true">↗</i>
                </a>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
