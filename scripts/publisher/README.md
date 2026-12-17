# Molforte Publisher 0.2 · 本地导出预览版

先用 example 中的四篇笔记测试。默认不会上传、修改原稿或删除已发布文章。请勿将整个私人 Vault 放进公开仓库。

## 文章属性

每篇 .md 从第一行开始写以下内容，第二个分隔符之后接正文。

~~~markdown
---
publish: true
title: FPGA 时序分析
date: 2026-12-17
slug: fpga-timing
project: FPGA
tags: [Vivado, Verilog]
---

正文
~~~

支持单行属性和简单的多行 tags 列表。新建属性写入 publish: " true"。带引号的 true 和旧布尔值 true 均视为公开，导出前请核对勾选范围，date 必须是有效日期。draft: true 跳过。slug 可省略，默认用文件名，允许字母、数字、下划线和连字符。建议固定英文 slug，便于改标题后保持链接。project 用作文章合集，也接受 album 或 series。标签暂用行内列表。Obsidian 属性编辑器可能将列表改写为多行，遇到提示请查看源码。导出时只保留标题、日期、slug、project 和标签。

## C · Obsidian 桌面版

解压后将整个 molforte-publisher 目录复制到测试库的 .obsidian/plugins/ 下，确认 main.js 和 manifest.json 就在该目录内。重启 Obsidian，在社区插件里启用 Molforte Publisher。在文件列表右键笔记，选择 Molforte · 标记为公开。此操作会修改原稿的 publish 属性，并在缺少 date 时补上当天日期。取消公开标记不会撤回已上线内容。导出操作本身不修改原稿。保存笔记后，从命令面板选“导出当前笔记”或“检查并导出公开笔记”。在窗口核对勾选后导出。输出在用户主目录的 Molforte-时间戳/Articles 下。插件扫描磁盘上已保存的 .md。测试环境仅模拟了 Obsidian 接口。

## B · Studio

用桌面 Edge 或 Chrome 打开 Studio.html。点击文件名检查转换结果，勾选文章，再点导出所选。示例库中信号引用了采样，需一起勾选。选择本地笔记库时浏览器可能显示上传提示，文件在本地读取，页面不向服务器发送内容。阅读预览仅展示基础 Markdown，不加载外部资源，也不运行公式、Mermaid 或交互组件。

## A · CLI

在网站源码根目录执行，使用 Node.js 22 或更新版本。第一条只检查，第二条创建新目录。目标目录已存在时拒绝写入。

~~~sh
npm run publish:notes -- scripts/publisher/example
npm run publish:notes -- scripts/publisher/example ../release-01
node --test scripts/publisher/core.test.mjs
npm run studio
~~~

最后一条在已安装站点依赖时重新打包，使用 Vite 依赖的 esbuild。转换和 CLI 自身无需安装额外库。共用逻辑在 scripts/publisher/core.mjs，插件、Studio、CLI 是三个入口。

## 发布边界

支持普通双链、别名、常见提示框、高亮转粗体，保留常用公式、围栏代码和 Mermaid。图片、PDF 等附件不打包，Obsidian 嵌入、缺失目标和歧义双链会阻止导出。标准 Markdown 链接、HTML、正文中的私人信息和复杂语法需要人工检查。仅预览和发布可信内容。当前不会自动撤稿，修改 publish 只影响下一次导出。

核对输出后，把 Articles 中需要的文件合并到站点 articles/Articles，检查同名文件再覆盖。不要替换整个目录。通过 npm run dev 预览，npm run build 构建。本工具不执行 Git 提交、推送或部署。


## 0.3.0 · 随文附件

图片和文件支持 Obsidian 双链、普通 Markdown 行内相对链接。按笔记同名子目录、同目录、img 或附件目录、历史库唯一文件名查找。路径有歧义时请写完整相对路径。导出前核对列出的附件，引用文件不需要单独的 publish 标记。CLI 先不传输出目录即可检查清单。

输出 Articles/img 和 Articles/files 的文件以文章 slug 和序号命名。更新时请一起同步正文和附件，旧文件不会自动移除。目录.md 仍按普通笔记处理。暂不保留图片尺寸，不解析引用式链接和 HTML 附件。PDF、Office、投影以链接导出。Studio 预览不加载本地图片，压缩包中包含已解析的资源。
