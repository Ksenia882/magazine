import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { application } from '../projects/src/app.mjs'

test('Сортировка командных проектов по сроку', async t => {
  const app = application().listen(0, '127.0.0.1')
  t.after(() => app.close())
  await once(app, 'listening')
  const url = 'http://127.0.0.1:' + app.address().port
  const headers = { 'X-Plan': '1' }
  const user = encodeURIComponent('Ксения')
  const team = url + '/team?user=' + user
  const status = await (await fetch(url + '/status')).json()
  assert.equal(status.teamOrder, 'deadline')
  for (const [title, deadline] of [['А', '2027-10-10'], ['Б', '2027-10-20'], ['В', '2027-10-10']]) {
    const response = await fetch(team, { headers, method: 'POST', body: JSON.stringify({ title, deadline }) })
    assert.equal(response.status, 200)
  }
  const rows = await (await fetch(team, { headers })).json()
  assert.deepEqual(rows.map(row => row.title), ['В', 'А', 'Б'])
})
