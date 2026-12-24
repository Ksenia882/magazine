import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { pathToFileURL } from 'node:url'
import { personal } from '../../modules/personal/index.mjs'
import { team } from '../../modules/team/index.mjs'
import { files } from '../../modules/files/index.mjs'

const profiles = ['Ксения', 'Виктория', 'Олеся']
const enabled = ['personal', 'team', 'files']

export function application(path = ':memory:') {
  const db = new DatabaseSync(path)
  const mine = personal(db), teams = team(db), storage = files(db)
  const server = createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cache-Control', 'no-store')
    const send = value => {
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end(JSON.stringify(value))
    }
    try {
      const url = new URL(req.url, 'http://localhost')
      const q = url.searchParams
      if (url.pathname === '/') {
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        return res.end(readFileSync(new URL('./index.html', import.meta.url)))
      }
      if (url.pathname === '/status') return send({ profiles, enabled, teamOrder: 'deadline', maxFileNameLength: 120 })
      const route = url.pathname.slice(1)
      if (!enabled.includes(route)) {
        res.statusCode = 404
        return send({ error: 'Раздел не найден' })
      }
      if (req.headers['x-plan'] !== '1') throw Error('Откройте приложение')
      const user = q.get('user'), id = Number(q.get('id'))
      if (!profiles.includes(user)) throw Error('Выберите профиль')
      const chunks = []
      let length = 0
      for await (const chunk of req) {
        length += chunk.length
        if (length > 52428800) throw Error('Размер превышает 50 МиБ')
        chunks.push(chunk)
      }
      const bytes = Buffer.concat(chunks)
      const data = route !== 'files' && length ? JSON.parse(bytes.toString()) : {}
      const method = req.method
      if (route === 'personal') {
        if (method === 'GET') {
          const projects = mine.list(user)
          projects.sort((a, b) => a.title.localeCompare(b.title, 'ru'))
          return send(projects)
        }
        if (method === 'POST') return send(mine.create(user, data))
        if (method === 'PUT') return send(mine.update(user, id, data))
        if (method === 'DELETE') return send(mine.remove(user, id, data.confirmed))
      }
      if (route === 'team') {
        if (method === 'GET') {
          const projects = teams.list(user)
          projects.sort((a, b) => a.deadline.localeCompare(b.deadline))
          return send(projects)
        }
        if (method === 'POST') {
          if (data.members?.some(person => !profiles.includes(person))) throw Error('Неизвестный участник')
          return send(teams.create(user, data))
        }
      }
      if (route === 'files') {
        const project = teams.get(user, id)
        if (method === 'POST') {
          const name = q.get('name') || ''
          if (Array.from(name).length > 120) {
            throw Error('Имя файла длиннее 120 символов')
          }
          return send(storage.upload(project, user, name, bytes))
        }
        if (method === 'GET') {
          if (!q.has('file')) return send(storage.list(project, user))
          const item = storage.read(project, user, Number(q.get('file')))
          res.setHeader('Content-Type', 'application/octet-stream')
          res.end(item.content)
          return
        }
      }
      throw Error('Действие недоступно')
    } catch (error) {
      res.statusCode = 400
      send({ error: error.code || error instanceof TypeError || error instanceof SyntaxError
        ? 'Не удалось обработать данные. Проверьте ввод и повторите попытку.' : error.message })
    }
  })
  server.on('close', () => db.close())
  return server
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 3000)
  application(process.env.PLAN_DB || 'plan.sqlite').listen(port, '127.0.0.1',
    () => console.log('Журнал  http://127.0.0.1:' + port))
}
