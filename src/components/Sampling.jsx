import { useState } from 'react'

export default function Sampling({ initial = 8 }) {
  const [rate, setRate] = useState(initial)
  const alias = 5 - Math.round(5 / rate) * rate
  const y = (t, f) => 100 - 72 * Math.sin(2 * Math.PI * f * t)
  const curve = f => Array.from({length:601}, (_,x)=>x+','+y(x/600,f)).join(' ')
  return <figure className="wave-demo">
    <svg viewBox="-6 0 612 200" role="img" aria-label="一秒内的五赫兹正弦波、采样点与低频候选波形">
      <path d="M0 100H600" stroke="currentColor" opacity=".25"/>
      <polyline points={curve(5)} fill="none" stroke="currentColor" strokeWidth="2.5"/>
      {rate<10 && <polyline points={curve(alias)} fill="none" stroke="#ed8046" strokeWidth="3" strokeDasharray="6 4"/>}
      {Array.from({length:rate+1},(_,i)=><circle key={i} cx={600*i/rate} cy={y(i/rate,5)} r="5" fill="#ed8046"/>)}
    </svg>
    <label>采样率 · {rate} Hz
      <input type="range" min="3" max="30" value={rate} onChange={e=>setRate(Number(e.target.value))}/>
    </label>
    <figcaption aria-live="polite">{rate>10?'采样率超过信号频率的两倍。':rate===10?'恰好采在过零点，所有样本都是零。':alias===0?'每次都采到相同的相位，样本全为零。':'橙色虚线为 '+Math.abs(alias)+' Hz 的混叠波形，与原波形经过相同的采样点。'}</figcaption>
  </figure>
}
