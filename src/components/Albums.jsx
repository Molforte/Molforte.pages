import { NavLink, useLocation, useParams } from 'react-router-dom'
import { groupByProject, volumes } from '../lib/content'

const groups = [
  ...volumes.filter(v => v.notes.length).map(v => ({
    title: v.title, base: '/notes/' + v.slug + '/', items: v.notes,
  })),
  ...groupByProject().map(g => ({
    title: g.name === '未分类' ? '独立文章' : g.name, base: '/post/', items: g.items,
  })),
]

export default function Albums() {
  const { volume, note, slug } = useParams()
  const { pathname } = useLocation()
  if (!note && !pathname.startsWith('/post/') && pathname !== '/reading-preview') return null
  const current = groups.find(g => volume ? g.base === '/notes/' + volume + '/' :
    g.base === '/post/' && g.items.some(p => p.slug === slug))
  const ordered = current ? [current, ...groups.filter(g => g !== current)] : groups
  return <nav className="albums" aria-label="合集总览">
    <details open={window.matchMedia('(min-width: 1221px)').matches}>
      <summary>合集总览</summary>
      {ordered.map(g => (
        <details key={g.base + g.title} open={g === current || (!current && g === ordered[0])}>
          <summary>
            <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M2 5Q2 4 3 4H8L10 6H17Q18 6 18 7V15Q18 16 17 16H3Q2 16 2 15Z" fill="currentColor" fillOpacity=".13" stroke="currentColor"/>
            </svg>
            {g.title}
          </summary>
          {g.items.map(p => <NavLink key={p.slug} to={g.base + p.slug}>{p.title}</NavLink>)}
        </details>
      ))}
    </details>
  </nav>
}
