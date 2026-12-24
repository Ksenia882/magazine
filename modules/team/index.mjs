export function team(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS teams (
    id INTEGER PRIMARY KEY, title TEXT, description TEXT,
    deadline TEXT, owner TEXT, members TEXT)`)
  const list = user => db.prepare('SELECT * FROM teams ORDER BY id DESC').all()
    .map(row => ({ ...row, members: JSON.parse(row.members) }))
    .filter(row => row.members.includes(user))
  function get(user, id) {
    const project = list(user).find(row => row.id === id)
    if (!project) throw Error('Нет доступа к команде')
    return project
  }
  function create(user, { title, deadline, description = '', members = [] }) {
    if (typeof title !== 'string' || !title.trim()) throw Error('Укажите название')
    if (typeof deadline !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(deadline)
      || !Number.isFinite(Date.parse(deadline)) || new Date(deadline).toISOString().slice(0, 10) !== deadline)
      throw Error('Укажите корректный срок')
    if (typeof description !== 'string' || !Array.isArray(members)
      || members.some(name => typeof name !== 'string' || !name.trim()))
      throw Error('Проверьте описание и состав команды')
    const people = [...new Set([user, ...members])]
    const row = db.prepare('INSERT INTO teams(title,description,deadline,owner,members) VALUES(?,?,?,?,?)')
      .run(title.trim(), description.trim(), deadline, user, JSON.stringify(people))
    return get(user, row.lastInsertRowid)
  }
  return { create, list, get }
}
