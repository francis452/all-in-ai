// 从周教程的完整文件块生成一份独立工程。只写新目录，不执行教程代码。
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'

const [, , target, out] = process.argv
const day = /^D\d{1,2}$/i.test(target) ? Number(target.slice(1)) : undefined
const week = day === undefined ? Number(target) : Math.ceil(day / 7)
if (!out || !Number.isInteger(week) || week < 1 || week > 13 || day > 90)
  throw new Error('用法：node Tutorials/from-markdown.mjs <周次 1～13 或 D01～D90> <不存在的新目录>')

const files = new Map()
for (let i = 1; i <= week; i++) {
  const name = 'week-' + String(i).padStart(2, '0')
  const md = (await readFile(new URL('./' + name + '/README.md', import.meta.url), 'utf8')).replaceAll('\r\n', '\n')
  const before = files.size
  let found = false
  for (const section of md.split(/(?=<a id="d\d+"><\/a>)/)) {
    const n = Number(section.match(/^<a id="d(\d+)"/)?.[1] ?? 0)
    if (day !== undefined && n > day) break
    for (const [, path, code] of section.matchAll(/^#### 写入 `([^`\n]+)`\n\n~~~[\w-]+\n([\s\S]*?)\n~~~$/gm)) {
      if (!path.split('/').every(s => /^[\w.-]+$/.test(s) && !/^\.+$/.test(s)))
        throw new Error('不合法的文件名 ' + path)
      files.set(path, code + '\n')
      found = true
    }
  }
  if (!found && (day === undefined || i < week)) throw new Error(name + ' 找不到完整源码，请核对教程版本')
  console.log(name, '新增', files.size - before, '累计', files.size)
}
if (!files.has('package.json')) throw new Error('缺少根 package.json')
// 带锁文件附录时使用课程验证过的依赖树。手写路线可交给 npm install 生成。
const manifests = [...files.keys()].filter(path => /(^|\/)package\.json$/.test(path))
for (const path of manifests) {
  const dir = dirname(path)
  const label = dir === '.' ? (week === 1 ? 'base' : 'database') : dir.split(/[\\/]/).at(-1)
  const source = new URL('./locks/' + label + '.md', import.meta.url)
  const raw = await readFile(source, 'utf8').catch((err) => {
    if (err.code === 'ENOENT') return ''
    throw err
  })
  if (!raw) continue
  const lock = raw.replaceAll('\r\n', '\n').match(/^~~~json\n([\s\S]*?)\n~~~$/m)?.[1]
  if (!lock || !JSON.parse(lock).packages?.['']) throw new Error('请检查 ' + label + '.md')
  files.set(path.replace(/package\.json$/, 'package-lock.json'), lock + '\n')
}
const root = resolve(out)
await mkdir(root)
for (const [path, code] of files) {
  const file = join(root, path)
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, code, { flag: 'wx' })
}
console.log('已生成', root, '。进入该目录运行', files.has('package-lock.json') ? 'npm ci' : 'npm install')
