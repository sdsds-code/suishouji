const pool = require('../db/pool');

async function listCategories(req, res) {
  try {
    const [rows] = await pool.query(
      'SELECT id, category_name, sort_no, created_at FROM note_categories WHERE user_id = ? ORDER BY sort_no ASC, id ASC',
      [req.user.userId],
    );
    return res.json(rows);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: '获取分类失败' });
  }
}

async function createCategory(req, res) {
  const { categoryName, sortNo } = req.body;
  if (!categoryName) {
    return res.status(400).json({ message: '分类名称不能为空' });
  }

  try {
    const [result] = await pool.query(
      'INSERT INTO note_categories (user_id, category_name, sort_no) VALUES (?, ?, ?)',
      [req.user.userId, categoryName, sortNo || 0],
    );
    return res.json({ id: result.insertId, message: '分类创建成功' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: '分类创建失败（可能名称重复）' });
  }
}

async function updateCategory(req, res) {
  const { id } = req.params;
  const { categoryName, sortNo } = req.body;

  if (!categoryName) {
    return res.status(400).json({ message: '分类名称不能为空' });
  }

  try {
    const [result] = await pool.query(
      'UPDATE note_categories SET category_name = ?, sort_no = ? WHERE id = ? AND user_id = ?',
      [categoryName, Number(sortNo || 0), id, req.user.userId],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: '分类不存在' });
    }

    return res.json({ message: '分类更新成功' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: '分类更新失败（可能名称重复）' });
  }
}

async function deleteCategory(req, res) {
  const { id } = req.params;
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [rows] = await conn.query('SELECT id FROM note_categories WHERE id = ? AND user_id = ?', [
      id,
      req.user.userId,
    ]);
    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: '分类不存在' });
    }

    // 删除分类前，把该分类下的便签设为未分类
    await conn.query('UPDATE notes SET category_id = NULL WHERE user_id = ? AND category_id = ?', [
      req.user.userId,
      id,
    ]);

    await conn.query('DELETE FROM note_categories WHERE id = ? AND user_id = ?', [id, req.user.userId]);

    await conn.commit();
    return res.json({ message: '分类删除成功' });
  } catch (error) {
    await conn.rollback();
    console.error(error);
    return res.status(500).json({ message: '分类删除失败' });
  } finally {
    conn.release();
  }
}

module.exports = {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
