require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const pool = require('./db/pool');

const authRoutes = require('./routes/authRoutes');
const noteRoutes = require('./routes/noteRoutes');
const todoRoutes = require('./routes/todoRoutes');
const categoryRoutes = require('./routes/categoryRoutes');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ message: '服务正常运行' });
});

app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/todos', todoRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: '服务器异常' });
});

async function ensureDevSeedUser() {
  const enableSeed = String(process.env.ENABLE_DEV_SEED || 'false').toLowerCase() === 'true';
  if (!enableSeed) return;

  const username = process.env.DEV_SEED_USERNAME || '13800000001';
  const password = process.env.DEV_SEED_PASSWORD || '123456';
  const nickname = process.env.DEV_SEED_NICKNAME || '演示用户';

  try {
    const [rows] = await pool.query('SELECT id FROM users WHERE username = ?', [username]);
    if (rows.length > 0) {
      console.log(`[DEV_SEED] 用户已存在: ${username}`);
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await pool.query('INSERT INTO users (username, password_hash, nickname) VALUES (?, ?, ?)', [
      username,
      passwordHash,
      nickname,
    ]);

    console.log(`[DEV_SEED] 已创建测试账号: ${username} / ${password}`);
  } catch (error) {
    console.error('[DEV_SEED] 初始化失败:', error.message);
  }
}

const port = Number(process.env.PORT || 3000);

async function bootstrap() {
  await ensureDevSeedUser();
  app.listen(port, () => {
    console.log(`Backend running at http://localhost:${port}`);
  });
}

bootstrap();
