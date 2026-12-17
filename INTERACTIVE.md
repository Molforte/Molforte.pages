# 交互文章

在 Markdown 正文插入以下围栏即可。每个实例单独保存滑杆状态。initial 可以省略。

~~~interactive
type: fourier
initial: 4
~~~

~~~interactive
type: sampling
initial: 8
~~~

fourier 支持 1 到 20 项，sampling 支持 3 到 30 Hz。保留原来的单行 fourier 写法。未注册组件或无效参数显示原代码。注册入口在 src/components/MarkdownBody.jsx 的 demos。

## 后续合集约定（尚未实现）

目录.md 的 album 提供同册默认值，单篇 album 覆盖。publish 始终逐篇判断，目录不会授权其他文章公开。
