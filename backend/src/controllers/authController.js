const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');

function isValidPhone(phone) {
  return /^1\d{10}$/.test(phone);
}

async function register(req, res) {
  const { username, password, nickname } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: '手机号和密码不能为空' });
  }

  if (!isValidPhone(username)) {
    return res.status(400).json({ message: '手机号格式不正确（需11位数字）' });
  }

  if (String(password).length < 6) {
    return res.status(400).json({ message: '密码长度不能少于6位' });
  }

  try {
    const [exists] = await pool.query('SELECT id FROM users WHERE username = ?', [username]);
    if (exists.length > 0) {
      return res.status(409).json({ message: '用户名已存在' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (username, password_hash, nickname) VALUES (?, ?, ?)',
      [username, passwordHash, nickname || username],
    );

    return res.json({ id: result.insertId, message: '注册成功' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: '注册失败' });
  }
}

async function login(req, res) {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ message: '手机号和密码不能为空' });
  }

  if (!isValidPhone(username)) {
    return res.status(400).json({ message: '手机号格式不正确（需11位数字）' });
  }

  if (String(password).length < 6) {
    return res.status(400).json({ message: '密码长度不能少于6位' });
  }

  try {
    const [rows] = await pool.query('SELECT id, username, password_hash, nickname FROM users WHERE username = ?', [username]);
    if (rows.length === 0) {
      return res.status(401).json({ message: '用户名或密码错误' });
    }

    const user = rows[0];
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) {
      return res.status(401).json({ message: '用户名或密码错误' });
    }

    const token = jwt.sign(
      { userId: user.id, username: user.username },
      process.env.JWT_SECRET || 'suishouji_secret_key',
      { expiresIn: '7d' },
    );

    return res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        nickname: user.nickname,
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: '登录失败' });
  }
}

module.exports = {
  register,
  login,
};
