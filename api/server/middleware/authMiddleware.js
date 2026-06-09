const jwt = require('jsonwebtoken');

// 1. Проверяем только подлинность токена (Заголовки ИЛИ Куки)
const verifyToken = (req, res, next) => {
  try {
    let token;

    const authHeader = req.headers['authorization'];
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7);
    } else if (req.cookies && req.cookies.accessToken) {
      token = req.cookies.accessToken;
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        status: 401,
        message: 'No token provided',
        error: 'Authorization header or cookie is required'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // Сюда падает объект из токена: { account_id, access_level_id, ... }
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        status: 401,
        message: 'Token expired',
        error: 'Please refresh your token or login again'
      });
    }
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        status: 401,
        message: 'Invalid token',
        error: 'Token is invalid or malformed'
      });
    }

    res.status(500).json({
      success: false,
      status: 500,
      message: 'Token verification failed',
      error: error.message
    });
  }
};

// 2. Проверяем ТОЛЬКО уровень доступа (работает в цепочке после verifyToken)
const checkRole = (requiredAccessLevel) => {
  return (req, res, next) => {
    // Если по какой-то причине забыли вызвать verifyToken перед этим
    if (!req.user) {
      return res.status(401).json({
        success: false,
        status: 401,
        message: 'Authentication required'
      });
    }

    // Сравниваем уровень доступа из токена с требуемым
    if (req.user.access_level_id < requiredAccessLevel) {
      return res.status(403).json({
        success: false,
        status: 403,
        message: 'Insufficient permissions',
        error: 'Your access level does not allow this operation'
      });
    }

    next();
  };
};

module.exports = {
  verifyToken,
  checkRole
};