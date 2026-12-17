import { library } from '../lib/library'
import { useEffect, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { volumes, formatDate } from '../lib/content'
import { works } from '../homepage'
import './Library.css'

const types = { all: '全部', post: '文章', note: '笔记', fragment: '碎片', series: '系列' }

function Current() {
  return (
    <svg aria-hidden="true" viewBox="0 0 160 120" preserveAspectRatio="none" fill="none">
      {Array.from({ length: 19 }, (_, i) => (
        <path
          key={i}
          d={`M-16 ${146-i*2} C75 ${132-i*6} 104 ${-30+i*6} 165 ${12+i*5}`}
          stroke={i === 7 ? 'var(--orange)' : 'currentColor'}
          opacity={i === 7 ? 0.85 : 0.38}
        />
      ))}
    </svg>
  )
}

function Print({ variant = 0 }) {
  return (
    <svg className="print" aria-hidden="true" viewBox="0 0 240 154">
      {Array.from({ length: 16 }, (_, i) => {
        const t = (i - 7.5) / 7.5,
          x = 120 + 71 * t,
          y = 81 + 14 * Math.sin(3 * t + variant)
        return (
          <rect
            key={i}
            x={x - 26}
            y={y - 43 - (i === 7 ? 17 : 0)}
            width="52"
            height="86"
            rx="1"
            fill={
              i === 7
                ? 'var(--orange)'
                : 'color-mix(in srgb,var(--paper) ' + (15 + i * 5) + '%,var(--deep))'
            }
            stroke="var(--wash)"
            strokeWidth=".65"
            transform={'rotate(' + (18 * Math.cos(t * 3 + variant) - 13) + ' ' + x + ' ' + y + ')'}
          />
        )
      })}
    </svg>
  )
}
export function Entries({ items }) {
  return items.map((item) => (
    <Link className="record" to={item.to} key={item.to}>
      <time>{item.date ? formatDate(item.date) : '—'}</time>
      <strong>{item.title}</strong>
      <small>{item.volumeTitle || types[item.kind]}</small>
      <i>↗</i>
    </Link>
  ))
}
export function Shelf({ list }) {
  return (
    <div className="shelf">
      {list.map((v, i) => (
        <Link key={v.slug} to={'/notes/' + v.slug}>
          <Print variant={i + 1} />
          <div>
            <small>
              {v.series} / {v.notes.length} 篇
            </small>
            <strong>{v.title} ↗</strong>
          </div>
        </Link>
      ))}
    </div>
  )
}
export function IndexContent({ picks, series }) {
  const [first, ...rest] = library.slice(0, 5)
  return (
    <div className="library">
      <section id="writing" tabIndex={-1}>
        <h2>
          最近更新<Link to="/archive">全部归档 ↗</Link>
        </h2>
        {first && (
          <Link className="lead" to={first.to}>
            <div>
              <small>
                {first.date} / {first.volumeTitle || types[first.kind]}
              </small>
              <h3>{first.title} ↗</h3>
              <p>{first.summary}</p>
            </div>
            <Print />
          </Link>
        )}
        <Entries items={rest} />
      </section>
      {picks.length > 0 && (
        <section>
          <h2>精选文章</h2>
          <Entries items={picks} />
        </section>
      )}
      {series.length > 0 && (
        <section id="series">
          <h2>
            系列笔记<Link to="/archive?type=series">所有系列 ↗</Link>
          </h2>
          <Shelf list={series} />
        </section>
      )}
      <section id="works">
        <h2>作品</h2>
        <Link className="record" to="/reading-preview">
          <small>交互实验</small><strong>用正弦波拼出方波</strong><small>信号与系统</small><i>↗</i>
        </Link>
        {works.map((w) => (
          <div className="project" key={w.title}>
            {w.preview && <a href={import.meta.env.BASE_URL + w.preview}>
              <img loading="lazy" width="150" alt={w.title + '预览'} src={import.meta.env.BASE_URL + w.preview} />
            </a>}
            <strong>{w.title}</strong>
            {w.schematic && <a download href={import.meta.env.BASE_URL + w.schematic}>下载投影</a>}
            {w.links?.map((l) => (
              <a key={l.url} href={l.url}>
                {l.label} ↗
              </a>
            ))}
          </div>
        ))}
        <div className="channels">
          <a href="https://github.com/Molforte?tab=repositories">
            <Current />
            <small>GitHub</small>开源项目 ↗
          </a>
          <a href="https://space.bilibili.com/353561345">
            <Current />
            <small>Bilibili</small>视频作品 ↗
          </a>
        </div>
      </section>
    </div>
  )
}
export default function Archive() {
  const search = useRef(null)
  const [params, set] = useSearchParams()
  const type = params.get('type') || 'all',
    q = params.get('q') || ''
  function update(key, val) {
    const next = new URLSearchParams(params)
    if (val) next.set(key, val)
    else next.delete(key)
    set(next, { replace: key === 'q' })
  }
  const match = (x) =>
    q
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .every((w) =>
        [x.title, x.volumeTitle, x.series, x.summary, x.date, x.tags, x.project]
          .join(' ')
          .toLowerCase()
          .includes(w),
      )
  const results = library.filter((x) => (type === 'all' || x.kind === type) && match(x))
  const list = volumes.filter(match)
  useEffect(() => {
    document.title = '归档 · Molforte'
    function shortcut(e) {
      if (
        e.key === '/' &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !e.target.matches('input,textarea,[contenteditable]')
      ) {
        e.preventDefault()
        search.current.focus()
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])
  return (
    <div className="folio library catalog">
      <Link className="homeword" to="/">
        ← Molforte
      </Link>
      <h1>归档</h1>
      <div className="finder">
        <div className="query">
          <svg
            width="21"
            height="21"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            aria-hidden="true"
          >
            <circle cx="10" cy="10" r="7" />
            <path d="m15 15 6 6" />
          </svg>
          <input
            ref={search}
            type="search"
            aria-label="搜索归档"
            placeholder="搜索标题、标签、摘要或日期"
            value={q}
            onChange={(e) => update('q', e.target.value)}
          />
          {q ? (
            <button
              aria-label="清空搜索"
              onClick={() => {
                update('q', '')
                search.current.focus()
              }}
            >
              ×
            </button>
          ) : (
            <kbd>/</kbd>
          )}
        </div>
        <div className="filters">
          {Object.entries(types).map(([k, v]) => {
            const count =
              k === 'series'
                ? volumes.length
                : library.filter((x) => k === 'all' || x.kind === k).length
            return (
              count > 0 && (
                <button key={k} aria-pressed={type === k} onClick={() => update('type', k)}>
                  {v} <small>{count}</small>
                </button>
              )
            )
          })}
        </div>
      </div>
      {type === 'series' ? <Shelf list={list} /> : <Entries items={results} />}
      {!(type === 'series' ? list : results).length && (
        <p role="status">
          没有匹配的内容。 <button onClick={() => set({})}>清除筛选</button>
        </p>
      )}
    </div>
  )
}
