import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { application } from '../projects/src/app.mjs'

test('Проверка длины имени файла при загрузке', async t => {
  const app = application().listen(0, '127.0.0.1')
  t.after(() => app.close())
  await once(app, 'listening')
  const url = 'http://127.0.0.1:' + app.address().port
  const headers = { 'X-Plan': '1' }
  const user = encodeURIComponent('Ксения')
  const team = url + '/team?user=' + user
  const status = await (await fetch(url + '/status')).json()
  assert.equal(status.maxFileNameLength, 120)
  const data = { title: 'Отчёт', deadline: '2027-01-15', members: ['Олеся'] }
  const project = await (await fetch(team, { headers, method: 'POST', body: JSON.stringify(data) })).json()
  const route = url + '/files?id=' + project.id + '&user='
  for (const n of [116, 117]) {
    const name = 'я'.repeat(n) + '.txt'
    const result = await fetch(route + user + '&name=' + encodeURIComponent(name),
      { method: 'POST', headers, body: 'Пример' })
    assert.equal(result.status, n === 116 ? 200 : 400)
    if (n === 117) assert.match((await result.json()).error, /120/)
  }
  const rows = await (await fetch(route + encodeURIComponent('Олеся'), { headers })).json()
  assert.equal(rows.length, 1)
  assert.equal(rows[0].name, 'я'.repeat(116) + '.txt')
})
