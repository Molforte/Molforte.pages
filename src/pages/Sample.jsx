import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import MarkdownBody from '../components/MarkdownBody'
import { renderMarkdown } from '../lib/markdown'

const html = renderMarkdown(String.raw`## 从正弦波到方波

只用光滑的正弦波，能拼出有直角的方波吗？先看最简单的一项 $\sin x$。每次加上一条频率更高、振幅更小的波，曲线的顶部就会变得更平。

## 叠加奇次谐波

取前 $N$ 个奇次谐波，令基波的周期为 $2\pi$。方波的傅里叶部分和为

$$
S_N(x)=\frac{4}{\pi}\sum_{k=1}^{N}\frac{\sin((2k-1)x)}{2k-1}.
$$

拖动滑杆，把项数从 1 增加到 20。橙色虚线是目标方波，紫色曲线是部分和。注意观察跳变点两侧的小尖峰。

~~~interactive
fourier
~~~

## 尖峰会消失吗？

项数增加时，尖峰逐渐向跳变点靠拢，高度却没有趋近于零。这就是**吉布斯现象**。如果只看远离跳变点的一小段，近似效果会好得多。

在 $x=0$ 处，每一项都是零，因此无论取多少项，$S_N(0)=0$。这个值恰好等于左右极限的平均值。

## 采样时，哪些波会消失？

方波包含高次谐波。用有限的采样率记录它时，过高的频率可能被误读为低频。先单独观察其中一个 5 Hz 的正弦分量。图中横轴覆盖一秒，橙点表示采样值。

~~~interactive
type: sampling
initial: 8
~~~

先试试 8 Hz。两条曲线看起来很不一样，却穿过相同的橙点。再调到 10 Hz 和 11 Hz，观察采样点如何变化。

## 用 Python 验证方波部分和

~~~python
from math import pi, sin

def partial_sum(x, n):
    return 4 / pi * sum(sin(k * x) / k for k in range(1, 2 * n, 2))

print(partial_sum(0, 20))
~~~`)

export default function Sample() {
  useEffect(() => { document.title = '用正弦波拼出方波 · Molforte' }, [])
  return <article className="post">
    <Link className="post__back" to="/archive">归档</Link>
    <header>
      <h1 className="post__title">用正弦波拼出方波</h1>
      <p className="post__meta">交互实验 · 信号与系统</p>
    </header>
    <MarkdownBody html={html}/>
  </article>
}
