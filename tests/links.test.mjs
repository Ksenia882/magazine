import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

test('Относительные ссылки Markdown ведут к существующим материалам', () => {
  function check(dir) {
    for (const item of readdirSync(dir, { withFileTypes: true })) {
      if (item.name.startsWith('.') || item.name === 'node_modules') continue
      const path = join(dir, item.name)
      if (item.isDirectory()) check(path)
      else if (path.endsWith('.md')) {
        const source = readFileSync(path, 'utf8')
        for (const [, ref] of source.matchAll(/\]\(([^)]+)\)/g)) {
          if (/^(https?:|#)/.test(ref)) continue
          const file = resolve(dirname(path), decodeURIComponent(ref.split('#')[0]))
          assert.ok(existsSync(file), path + ' → ' + ref)
        }
      }
    }
  }
  check('.')
})
