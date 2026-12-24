import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { files } from './index.mjs'

const db = new DatabaseSync(':memory:')
const api = files(db)

const project = { id: 1, members: ['А', 'Б'] }
test('Уведомление, чтение и разграничение доступа', () => {
  const id = api.upload(project, 'А', 'План.txt', Buffer.from('текст'))
  assert.match(api.list(project, 'Б')[0].message, /План/)
  assert.equal(Buffer.from(api.read(project, 'Б', id).content).toString(), 'текст')
  assert.throws(() => api.read({ ...project, id: 2 }, 'А', id))
  assert.throws(() => api.list(project, 'В'))
})
test('Отказ не создаёт уведомлений', () => {
  const count = api.list(project, 'А').length
  for (const [name, size] of [['a.EXE', 1], ['a.txt', 0], ['a.txt', 52428801]])
    assert.throws(() => api.upload(project, 'А', name, Buffer.alloc(size)))
  assert.equal(api.list(project, 'А').length, count)
})
test('Ровно 50 МиБ', () => {
  api.upload(project, 'А', 'a.txt', Buffer.alloc(52428800))
  assert.equal(api.list(project, 'А')[0].size, 52428800)
})
