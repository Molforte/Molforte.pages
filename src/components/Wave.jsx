import { useState } from 'react'

export default function Wave({ initial = 4 }) {
  const [terms, setTerms] = useState(initial)
  const points = Array.from({length:601}, (_, x) => {
    let y = 0
    for(let k=1; k<2*terms; k+=2) y += Math.sin(k*(x-300)*Math.PI/150)/k
    return x + ',' + (100-240*y/Math.PI)
  })
  return <figure className="wave-demo">
    <svg viewBox="0 0 600 200" role="img" aria-label="傅里叶级数逼近方波">
      <path d="M0 100 H600 M300 0 V200" stroke="currentColor" opacity=".22"/>
      <path d="M0 40 H150 V160 H300 V40 H450 V160 H600" fill="none" stroke="#e77c42" strokeDasharray="5 4" strokeWidth="2"/>
      <polyline points={points.join(' ')} fill="none" stroke="currentColor" strokeWidth="2.6"/>
    </svg>
    <label>叠加项数 · {terms}
      <input type="range" min="1" max="20" value={terms} onChange={e=>setTerms(Number(e.target.value))}/>
    </label>
  </figure>
}
