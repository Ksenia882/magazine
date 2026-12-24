export function files(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS files (
    id INTEGER PRIMARY KEY, teamId INTEGER, author TEXT,
    name TEXT, content BLOB, message TEXT)`)
  function check(project, user) {
    if (!project.members?.includes(user)) throw Error('Нет доступа к файлам')
  }
  function upload(project, user, name, content) {
    check(project, user)
    if (typeof name !== 'string' || !/^[^/\\\x00-\x1f]+\.(pdf|png|jpe?g|txt|docx|xlsx|pptx)$/i.test(name))
      throw Error('Недопустимый формат или имя файла')
    if (!Buffer.isBuffer(content) || !content.length) throw Error('Выберите непустой файл')
    if (content.length > 50 * 1024 ** 2) throw Error('Размер превышает 50 МиБ')
    return db.prepare('INSERT INTO files(teamId,author,name,content,message) VALUES(?,?,?,?,?)')
      .run(project.id, user, name, content, user + ' добавляет файл «' + name + '»').lastInsertRowid
  }
  function list(project, user) {
    check(project, user)
    return db.prepare('SELECT id,name,author,message,length(content) AS size FROM files WHERE teamId=? ORDER BY id DESC')
      .all(project.id)
  }
  function read(project, user, id) {
    check(project, user)
    const file = db.prepare('SELECT name,content FROM files WHERE teamId=? AND id=?').get(project.id, id)
    if (!file) throw Error('Файл недоступен')
    return file
  }
  return { upload, list, read }
}
