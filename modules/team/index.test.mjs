import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { team } from './index.mjs'

const db = new DatabaseSync(':memory:')
const api = team(db)

test('Создатель руководит, участник видит проект', () => {
  const p = api.create('А', { title: 'Макет', deadline: '2028-02-29', members: ['Б', 'Б'] })
  assert.equal(api.get('Б', p.id).owner, 'А')
  assert.equal(p.members.length, 2)
  assert.throws(() => api.get('В', p.id))
})
test('Невозможная дата и пустое название', () => {
  assert.throws(() => api.create('А', { title: 'Макет', deadline: '2027-02-29' }))
  assert.throws(() => api.create('А', { title: '', deadline: '2027-02-28' }))
})
