import Flow from '../components/Flow'
import { library } from '../lib/library'
import { IndexContent } from './Archive'
import { featured, collections } from '../homepage'
import Portal from '../components/Portal'
import Contact from '../components/Contact.jsx'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { getPage, volumes } from '../lib/content'
import { renderMarkdown } from '../lib/markdown'
import WhoamiTabs from '../components/WhoamiTabs'
import SocialLinks from '../components/SocialLinks'
import './Flight.css'

const signature =
  'M 0 149 Q 56 130 86 16 Q 66 80 69 147 Q 111 42 150 10 Q 68 228 183 104 C 156 193 258 70 203 88 C 179 95 218 144 280 54 C 338 -42 267 0 247 113 Q 233 183 327 58 C 373 -18 346 -24 316 73 C 262 281 329 245 304 123 C 351 148 388 66 351 92 C 305 168 391 147 375 95 Q 406 114 424 85 Q 414 139 397 147 Q 437 71 458 99 Q 436 180 498 104 L 533 25 Q 430 197 550 120 C 609 67 543 70 538 125 Q 533 179 627 97 Q 590 70 456 78 Q 570 76 664 59'
const route =
  signature +
  ' C 717 53 757 9 734 -4 C 706 -19 688 53 776 18 L 834 -12 L 797 -17 L 901 -59 L 849 11 L 834 -12 L 901 -59 L 843 4 L 825 16 L 834 -12'

// Cosine series of the mirrored stroke. Each term is two counter-rotating vectors.
function trace(svg) {
  const path = svg.querySelector('path'),
    length = path.getTotalLength()
  const points = Array.from({ length: 1024 }, (_, j) =>
    path.getPointAtLength(((j + 0.5) * length) / 1024),
  )
  const coefficients = Array.from({ length: 15 }, (_, n) => {
    let u = 0,
      v = 0
    points.forEach(({ x, y }, j) => {
      const w = Math.cos((Math.PI * n * (j + 0.5)) / 1024) / 1024
      u += x * w
      v += y * w
    })
    return [u, v]
  })
  return (f) => {
    let [x, y] = coefficients[0],
      lines = '',
      circles = ''
    for (let i = 1; i < 15; i++) {
      const [u, v] = coefficients[i],
        a = i * Math.PI * f,
        A = Math.cos(a),
        B = Math.sin(a)
      for (const sign of [-1, 1]) {
        const X = x + u * A - sign * v * B,
          Y = y + v * A + sign * u * B
        if (i < 15) {
          let r = Math.hypot(u, v)
          circles +=
            'M' +
            (x - r) +
            ' ' +
            y +
            'a' +
            r +
            ' ' +
            r +
            ' 0 1 0 ' +
            2 * r +
            ' 0a' +
            r +
            ' ' +
            r +
            ' 0 1 0 ' +
            -2 * r +
            ' 0'
          lines += 'M' + x + ' ' + y + 'L' + X + ' ' + Y
        }
        x = X
        y = Y
      }
    }
    const pen = path.getPointAtLength(length * f)
    svg.children[1].style.strokeDashoffset = 1 - f
    svg.children[2].style.opacity = Math.min(1, (1 - f) * 16)
    svg.children[2].children[0].setAttribute('d', circles)
    svg.children[2].children[1].setAttribute('d', lines)
    svg.children[3].setAttribute('cx', pen.x)
    svg.children[3].setAttribute('cy', pen.y)
  }
}
function Flight() {
  const ref = useRef()
  useEffect(() => {
    const el = ref.current,
      svg = el.querySelector('svg'),
      slider = el.querySelector('input'),
      button = el.querySelector('button')
    const draw = trace(svg)
    let f = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0.04,
      playing = f < 1,
      frame,
      last = 0
    function paint() {
      draw(f)
      slider.value = f * 1000
      const icon = f === 1 ? '↻' : playing ? 'Ⅱ' : '▷'
      if (button.textContent === icon) return
      button.textContent = icon
      button.ariaLabel = f === 1 ? '重播' : playing ? '暂停' : '播放'
    }
    function tick(now) {
      f = Math.min(1, f + Math.min(50, now - last) / 4400)
      last = now
      if (f === 1) playing = false
      paint()
      if (playing) frame = requestAnimationFrame(tick)
    }
    button.onclick = () => {
      cancelAnimationFrame(frame)
      if (f === 1) f = 0
      playing = !playing
      paint()
      if (playing) frame = requestAnimationFrame(tick)
    }
    slider.oninput = () => {
      playing = false
      cancelAnimationFrame(frame)
      f = slider.value / 1000
      paint()
    }
    function seek(e) {
      let rect = svg.getBoundingClientRect()
      slider.value = (1000 * (e.clientX - rect.left)) / rect.width
      slider.oninput()
    }
    let start = null
    svg.onpointerdown = (e) => {
      svg.setPointerCapture(e.pointerId)
      start = e.clientX
    }
    svg.onpointermove = (e) => {
      if (
        svg.hasPointerCapture(e.pointerId) &&
        (start === null || Math.abs(start - e.clientX) > 5)
      ) {
        start = null
        seek(e)
      }
    }
    svg.onpointerup = () => {
      if (start !== null) button.click()
      start = null
    }
    paint()
    if (playing) frame = requestAnimationFrame(tick)
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame)
      if (entry.isIntersecting && playing) {
        last = performance.now()
        frame = requestAnimationFrame(tick)
      }
    })
    observer.observe(el)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [])
  return (
    <div className="flight" ref={ref}>
      <svg viewBox="-20 -111 940 370" role="img" aria-label="Molforte 签名与纸飞机">
        <path d={route} opacity=".19" />
        <path d={route} pathLength="1" strokeDasharray="1" />
        <g strokeWidth="1">
          <path opacity=".23" />
          <path stroke="var(--orange)" opacity=".52" />
        </g>
        <circle r="5" fill="var(--orange)" stroke="none" />
      </svg>
      <div>
        <button type="button">▷</button>
        <input type="range" max="1000" aria-label="签名绘制进度" />
      </div>
    </div>
  )
}
export default function Home() {
  const about = useRef(null)
  const items = library
  const [latest] = items
  const picks = featured.map((url) => items.find((item) => item.to === url)).filter(Boolean)
  const series = collections.map((id) => volumes.find((v) => v.slug === id)).filter(Boolean)
  useEffect(() => {
    document.title = 'Molforte'
  }, [])
  function jump(id) {
    document.getElementById(id).scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
  return (
    <div className="folio">
      <header className="air">
        <Flow />
        <Portal />
        <nav>
          <Link to="/archive">归档</Link>
          <Link to="/archive?type=series">系列</Link>
          <button onClick={() => jump('works')}>作品</button>
          <button className="intro" onClick={() => about.current.showModal()}>
            关于我
          </button>
          <Contact />
        </nav>

        <Flight />
        {latest && (
          <Link className="latest" to={latest.to}>
            <small>最近更新</small>
            <span>{latest.title}</span> →
          </Link>
        )}
      </header>
      <IndexContent picks={picks} series={series} />
      <dialog
        ref={about}
        aria-label="关于 Molforte"
        onClick={(e) => {
          if (e.target === e.currentTarget) about.current.close()
        }}
      >
        <div className="profile">
          <h2>
            <svg className="autograph" role="img" aria-label="Molforte" viewBox="-10 -12 688 232">
              <path
                d={signature}
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <button className="close" aria-label="关闭" onClick={() => about.current.close()}>
              ×
            </button>
          </h2>
          <WhoamiTabs html={renderMarkdown(getPage('whoami')?.content || '')} label="关于我" />
          <footer>
            <SocialLinks />
            <Link to="/friends">友链 ↗</Link>
          </footer>
        </div>
      </dialog>
    </div>
  )
}
