const pool = require('../db/pool');

async function listNotes(req, res) {
  const { keyword = '', categoryId } = req.query;
  const params = [req.user.userId];
  let sql = `
    SELECT n.id, n.title, n.content, n.category_id, c.category_name, n.updated_at,
           CASE WHEN r.note_id IS NULL THEN 0 ELSE 1 END AS converted_to_todo
    FROM notes n
    LEFT JOIN note_categories c ON n.category_id = c.id
    LEFT JOIN (
      SELECT DISTINCT note_id FROM note_todo_rel
    ) r ON r.note_id = n.id
    WHERE n.user_id = ? AND n.is_deleted = 0
  `;

  if (keyword) {
    sql += ' AND (n.title LIKE ? OR n.content LIKE ?)';
    params.push(`%${keyword}%`, `%${keyword}%`);
  }

  if (categoryId) {
    sql += ' AND n.category_id = ?';
    params.push(categoryId);
  }

  sql += ' ORDER BY n.updated_at DESC';

  try {
    const [rows] = await pool.query(sql, params);
    return res.json(rows);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: '获取便签失败' });
  }
}

async function createNote(req, res) {
  const { title, content, categoryId } = req.body;
  if (!title) {
    return res.status(400).json({ message: '便签标题不能为空' });
  }

  try {
    const [result] = await pool.query(
      'INSERT INTO notes (user_id, title, content, category_id) VALUES (?, ?, ?, ?)',
      [req.user.userId, title, content || '', categoryId || null],
    );
    return res.json({ id: result.insertId, message: '便签创建成功' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: '便签创建失败' });
  }
}

async function updateNote(req, res) {
  const { id } = req.params;
  const { title, content, categoryId } = req.body;

  try {
    await pool.query(
      'UPDATE notes SET title = ?, content = ?, category_id = ? WHERE id = ? AND user_id = ?',
      [title, content || '', categoryId || null, id, req.user.userId],
    );
    return res.json({ message: '便签更新成功' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: '便签更新失败' });
  }
}

async function deleteNote(req, res) {
  const { id } = req.params;

  try {
    await pool.query('UPDATE notes SET is_deleted = 1, deleted_at = NOW() WHERE id = ? AND user_id = ?', [
      id,
      req.user.userId,
    ]);
    return res.json({ message: '便签已删除' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: '便签删除失败' });
  }
}

module.exports = {
  listNotes,
  createNote,
  updateNote,
  deleteNote,
};
