import { run } from './io.mjs'
const [, , root, out] = process.argv
if (!root) throw Error('npm run publish:notes -- <笔记库路径> [新目录]')
await run(root, out)
