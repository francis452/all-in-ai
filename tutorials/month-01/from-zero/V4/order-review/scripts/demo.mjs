import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

function copy(source, target, edit) {
  const code = edit(readFileSync(source, 'utf8'))
  if (existsSync(target)) {
    if (readFileSync(target, 'utf8') !== code) {
      throw Error('目标文件已被改动，请先核对 ' + target)
    }
    return
  }
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, code, { flag: 'wx' })
}

const useDemo = s => s.replaceAll("'/api/", "'/api/demo/")
copy('app/pages/index.vue', 'app/pages/demo.vue', s =>
  useDemo(s).replaceAll('ReviewForm', 'DemoForm'))
copy('app/components/ReviewForm.vue', 'app/components/DemoForm.vue', useDemo)

for (const name of ['cases.get.ts', 'reviews.get.ts', 'reviews.post.ts']) {
  copy('server/api/' + name, 'server/api/demo/' + name, s =>
    s.replaceAll("from '../", "from '../../")
      .replaceAll('getDb()', "getDb('demo')"))
}
console.log('Demo files ready')
