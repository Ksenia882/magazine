import test from 'node:test'
import assert from 'node:assert/strict'
import { application } from '../projects/src/app.mjs'

test('Запуск сервера и маршруты подключённых модулей', async t => {
  const app = application().listen(0, '127.0.0.1')
  await new Promise(resolve => app.once('listening', resolve))
  t.after(() => app.close())
  const url = 'http://127.0.0.1:' + app.address().port
  const { enabled } = await (await fetch(url + '/status')).json()
  assert.deepEqual(enabled, ["personal", "team", "files"])
  async function call(route, data, user = 'Ксения') {
    const response = await fetch(url + '/' + route + '&user=' + encodeURIComponent(user), {
      headers: { 'X-Plan': '1' }, method: data ? 'POST' : 'GET',
      body: !data ? undefined : typeof data === 'string' ? data : JSON.stringify(data)
    })
    return response
  }
  if (enabled.includes('personal')) {
    assert.equal((await (await call('personal?', { title: 'Курс' })).json()).title, 'Курс')
    await call('personal?', { title: 'Алгебра' })
    await call('personal?', { title: 'Язык' })
    const projects = await (await call('personal?')).json()
    assert.deepEqual(projects.map(project => project.title), ['Алгебра', 'Курс', 'Язык'])
    assert.deepEqual(await (await call('personal?', null, 'Олеся')).json(), [])
  }
  if (enabled.includes('team')) {
    const p = await (await call('team?', { title: 'Демо', deadline: '2027-01-15', members: ['Олеся'] })).json()
    assert.equal(p.owner, 'Ксения')
    if (enabled.includes('files')) {
      const route = 'files?id=' + p.id
      const id = await (await call(route + '&name=a.txt', 'Привет')).json()
      assert.equal((await call(route, null, 'Виктория')).status, 400)
      assert.equal(await (await call(route + '&file=' + id, null, 'Олеся')).text(), 'Привет')
      assert.equal((await call(route + '&name=a.exe', 'x')).status, 400)
      assert.equal((await (await call(route, null, 'Олеся')).json()).length, 1)
    }
  }
})
