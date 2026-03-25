const jwt = require('jsonwebtoken');

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: '未登录或token缺失' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'suishouji_secret_key');
    req.user = payload;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'token无效或已过期' });
  }
}

module.exports = authMiddleware;
