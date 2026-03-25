const pool = require('../db/pool');

function normalizeDateTime(input) {
  if (!input) return null;
  const str = String(input).trim();
  if (!str) return null;

  // 支持: 2026-03-25 14:30 / 2026-03-25 14:30:00 / 2026-03-25T14:30
  const normalized = str.replace('T', ' ');
  const match = normalized.match(/^(\d{4}-\d{2}-\d{2})\s(\d{2}:\d{2})(:\d{2})?$/);
  if (!match) return null;
  return `${match[1]} ${match[2]}:00`;
}

async function listTodos(req, res) {
  const { status } = req.query;

  // 到达提醒时间后，自动把“未开始(0)”更新为“开始(1)”
  await pool.query(
    `UPDATE todos t
     JOIN (
       SELECT todo_id, MIN(remind_time) AS remind_time
       FROM todo_reminders
       GROUP BY todo_id
     ) tr ON tr.todo_id = t.id
     SET t.status = 1, t.updated_at = NOW()
     WHERE t.user_id = ?
       AND t.is_deleted = 0
       AND t.status = 0
       AND tr.remind_time <= NOW()`,
    [req.user.userId],
  );

  // 提醒时间超过24小时仍未完成，自动转为已逾期(3)
  await pool.query(
    `UPDATE todos t
     JOIN (
       SELECT todo_id, MIN(remind_time) AS remind_time
       FROM todo_reminders
       GROUP BY todo_id
     ) tr ON tr.todo_id = t.id
     SET t.status = 3, t.updated_at = NOW()
     WHERE t.user_id = ?
       AND t.is_deleted = 0
       AND t.status IN (0, 1)
       AND tr.remind_time < DATE_SUB(NOW(), INTERVAL 24 HOUR)`,
    [req.user.userId],
  );

  let sql = `
    SELECT t.id, t.title, t.detail, t.status, t.priority, t.due_time, t.completed_at, t.updated_at,
           tr.remind_time
    FROM todos t
    LEFT JOIN (
      SELECT todo_id, MAX(remind_time) AS remind_time
      FROM todo_reminders
      GROUP BY todo_id
    ) tr ON tr.todo_id = t.id
    WHERE t.user_id = ? AND t.is_deleted = 0
  `;
  const params = [req.user.userId];

  if (status !== undefined && status !== '') {
    sql += ' AND t.status = ?';
    params.push(Number(status));
  }

  sql += ' ORDER BY t.due_time IS NULL, t.due_time ASC, t.updated_at DESC';

  try {
    const [rows] = await pool.query(sql, params);
    return res.json(rows);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: '获取待办失败' });
  }
}

async function createTodo(req, res) {
  const { title, detail, priority, dueTime, reminderTime, sourceNoteId } = req.body;
  if (!title) {
    return res.status(400).json({ message: '待办标题不能为空' });
  }

  const normalizedDueTime = normalizeDateTime(dueTime);
  const normalizedReminderTime = normalizeDateTime(reminderTime);

  if (dueTime && !normalizedDueTime) {
    return res.status(400).json({ message: '截止时间格式错误' });
  }

  if (reminderTime && !normalizedReminderTime) {
    return res.status(400).json({ message: '提醒时间格式错误' });
  }

  if (normalizedDueTime && normalizedReminderTime) {
    const due = new Date(normalizedDueTime.replace(' ', 'T'));
    const reminder = new Date(normalizedReminderTime.replace(' ', 'T'));
    if (reminder > due) {
      return res.status(400).json({ message: '提醒时间不能晚于截止时间' });
    }
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [result] = await conn.query(
      'INSERT INTO todos (user_id, title, detail, priority, due_time) VALUES (?, ?, ?, ?, ?)',
      [req.user.userId, title, detail || '', priority || 2, normalizedDueTime],
    );

    if (normalizedReminderTime) {
      await conn.query('INSERT INTO todo_reminders (todo_id, remind_time) VALUES (?, ?)', [
        result.insertId,
        normalizedReminderTime,
      ]);
    }

    if (sourceNoteId) {
      await conn.query(
        'INSERT IGNORE INTO note_todo_rel (note_id, todo_id, relation_type) VALUES (?, ?, 1)',
        [sourceNoteId, result.insertId],
      );
    }

    await conn.commit();
    return res.json({ id: result.insertId, message: '待办创建成功' });
  } catch (error) {
    await conn.rollback();
    console.error(error);
    return res.status(500).json({ message: '待办创建失败' });
  } finally {
    conn.release();
  }
}

async function updateTodo(req, res) {
  const { id } = req.params;
  const { title, detail, priority, dueTime, reminderTime, status } = req.body;
  const hasStatus = status !== undefined && status !== null && status !== '';
  const hasReminderTime = Object.prototype.hasOwnProperty.call(req.body, 'reminderTime');
  const nextStatus = hasStatus ? Number(status) : 0;
  const completedAt = nextStatus === 2 ? new Date() : null;
  const normalizedDueTime = normalizeDateTime(dueTime);
  const normalizedReminderTime = normalizeDateTime(reminderTime);

  if (dueTime && !normalizedDueTime) {
    return res.status(400).json({ message: '截止时间格式错误' });
  }

  if (hasReminderTime && reminderTime && !normalizedReminderTime) {
    return res.status(400).json({ message: '提醒时间格式错误' });
  }

  if (normalizedDueTime && normalizedReminderTime) {
    const due = new Date(normalizedDueTime.replace(' ', 'T'));
    const reminder = new Date(normalizedReminderTime.replace(' ', 'T'));
    if (reminder > due) {
      return res.status(400).json({ message: '提醒时间不能晚于截止时间' });
    }
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    await conn.query(
      'UPDATE todos SET title = ?, detail = ?, priority = ?, due_time = ?, status = ?, completed_at = ? WHERE id = ? AND user_id = ?',
      [title, detail || '', priority || 2, normalizedDueTime, nextStatus, completedAt, id, req.user.userId],
    );

    if (hasReminderTime) {
      await conn.query('DELETE FROM todo_reminders WHERE todo_id = ?', [id]);
      if (normalizedReminderTime) {
        await conn.query('INSERT INTO todo_reminders (todo_id, remind_time) VALUES (?, ?)', [id, normalizedReminderTime]);
      }
    }

    await conn.commit();
    return res.json({ message: '待办更新成功' });
  } catch (error) {
    await conn.rollback();
    console.error(error);
    return res.status(500).json({ message: '待办更新失败' });
  } finally {
    conn.release();
  }
}

async function deleteTodo(req, res) {
  const { id } = req.params;
  try {
    await pool.query('UPDATE todos SET is_deleted = 1, deleted_at = NOW() WHERE id = ? AND user_id = ?', [
      id,
      req.user.userId,
    ]);
    return res.json({ message: '待办已删除' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: '待办删除失败' });
  }
}

async function addReminder(req, res) {
  const { id } = req.params;
  const { remindTime } = req.body;
  if (!remindTime) {
    return res.status(400).json({ message: '提醒时间不能为空' });
  }

  try {
    const [todoRows] = await pool.query('SELECT id FROM todos WHERE id = ? AND user_id = ? AND is_deleted = 0', [
      id,
      req.user.userId,
    ]);
    if (todoRows.length === 0) {
      return res.status(404).json({ message: '待办不存在' });
    }

    const [result] = await pool.query('INSERT INTO todo_reminders (todo_id, remind_time) VALUES (?, ?)', [
      id,
      remindTime,
    ]);
    return res.json({ id: result.insertId, message: '提醒添加成功' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: '提醒添加失败' });
  }
}

module.exports = {
  listTodos,
  createTodo,
  updateTodo,
  deleteTodo,
  addReminder,
};
