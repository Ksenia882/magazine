export function personal(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS personal (
    id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT NOT NULL,
    title TEXT NOT NULL, description TEXT NOT NULL)`)
  function fields({ title, description = '' }) {
    if (typeof title !== 'string' || !title.trim()) throw Error('Укажите название')
    if (typeof description !== 'string') throw Error('Проверьте описание')
    return [title.trim(), description.trim()]
  }
  function get(user, id) {
    const row = db.prepare('SELECT * FROM personal WHERE owner=? AND id=?').get(user, id)
    if (!row) throw Error('Проект недоступен')
    return row
  }
  return {
    list: user => db.prepare('SELECT * FROM personal WHERE owner=? ORDER BY id DESC').all(user),
    create(user, data) {
      const row = db.prepare('INSERT INTO personal(owner,title,description) VALUES(?,?,?)')
        .run(user, ...fields(data))
      return get(user, row.lastInsertRowid)
    },
    update(user, id, data) {
      get(user, id)
      db.prepare('UPDATE personal SET title=?,description=? WHERE owner=? AND id=?')
        .run(...fields(data), user, id)
      return get(user, id)
    },
    remove(user, id, confirmed) {
      get(user, id)
      if (confirmed !== true) return false
      return !!db.prepare('DELETE FROM personal WHERE owner=? AND id=?').run(user, id).changes
    }
  }
}
