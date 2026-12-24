import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { personal } from './index.mjs'

const db = new DatabaseSync(':memory:')
const api = personal(db)

test('Личный проект виден владельцу, удаление требует подтверждения', () => {
  const { id } = api.create('А', { title: ' Курс ' })
  assert.equal(api.list('А')[0].title, 'Курс')
  assert.deepEqual(api.list('Б'), [])
  assert.throws(() => api.update('Б', id, { title: 'X' }))
  assert.equal(api.update('А', id, { title: 'Курс 2' }).title, 'Курс 2')
  assert.equal(api.remove('А', id, false), false)
  assert.equal(api.remove('А', id, true), true)
  assert.deepEqual(api.list('А'), [])
})
test('Пустое название', () => assert.throws(() => api.create('А', { title: ' ' }), /название/))
