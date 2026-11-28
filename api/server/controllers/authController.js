const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');
const logger = require('../utils/logger');
const crypto = require('crypto');
const { sendVerificationEmail } = require('../utils/mailer');

const clearAuthCookies = (res) => {
  const options = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'Lax',
    path: '/'
  };
  res.clearCookie('accessToken', options);
  res.clearCookie('refreshToken', options);
};

// Register new user (employee)
const register = async (req, res) => {
  try {
    const { surname, name, login, password, email, position_id } = req.body;

    // Server-side toggle to disable public registration
    if (process.env.DISABLE_REGISTRATION === 'true' || process.env.DISABLE_REGISTRATION === '1') {
      return res.status(403).json({
        success: false,
        status: 403,
        message: 'Registration is disabled'
      });
    }

    // Validate required fields
    if (!surname || !name || !login || !password || !email) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'Missing required fields',
        error: 'surname, name, login, password, and email are required'
      });
    }

    if (typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'Password too short',
        error: 'Password must be at least 8 characters long'
      });
    }

    // Check both confirmed accounts and pending registrations.
    const [existingLogin] = await pool.query(
      `SELECT login FROM employee_accounts WHERE login = ?
       UNION ALL
       SELECT login FROM pending_registrations WHERE login = ?`,
      [login, login]
    );

    if (existingLogin.length > 0) {
      return res.status(409).json({
        success: false,
        status: 409,
        message: 'Login already exists'
      });
    }

    // Check if email already exists
    const [existingEmail] = await pool.query(
      `SELECT email FROM employee_accounts WHERE email = ?
       UNION ALL
       SELECT email FROM pending_registrations WHERE email = ?`,
      [email, email]
    );

    if (existingEmail.length > 0) {
      return res.status(409).json({
        success: false,
        status: 409,
        message: 'Email already exists'
      });
    }
    
    let finalPositionId = position_id;
    if (!finalPositionId) {
      const [defaultPos] = await pool.query(
        "SELECT position_id FROM positions WHERE name = 'Security Guard' OR name = 'Охранник' LIMIT 1"
      );
      finalPositionId = defaultPos.length > 0 ? defaultPos[0].position_id : 1; 
    }

    // Public registration must never be able to assign a privileged role.
    const [defaultLevelRows] = await pool.query(
      "SELECT access_level_id FROM access_levels WHERE name = 'Security Guard' OR name = 'Охранник' LIMIT 1"
    );
    const finalAccessLevelId = defaultLevelRows.length > 0 ? defaultLevelRows[0].access_level_id : 1;

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    const verificationCode = crypto.randomInt(100000, 999999).toString();
    const expires_at = new Date(Date.now() + 10 * 60 * 1000);

    // Keep unverified data outside employee_accounts.
    const [result] = await pool.query(
      `INSERT INTO pending_registrations
       (surname, name, login, password_hash, email, position_id, access_level_id, code, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [surname, name, login, password_hash, email, finalPositionId, finalAccessLevelId, verificationCode, expires_at]
    );

    try {
      await sendVerificationEmail(email, verificationCode);
    } catch (error) {
      await pool.query('DELETE FROM pending_registrations WHERE registration_id = ?', [result.insertId]);
      throw error;
    }

    res.status(201).json({
      success: true,
      status: 201,
      message: 'User registered. Verification code sent to email.',
      data: {
        account_id: result.insertId,
        email,
        surname,
        name,
        login,
        position_id: finalPositionId,
        access_level_id: finalAccessLevelId
      }
    });
  } catch (error) {
    logger.error(`Registration error: ${error.message}`);
    res.status(500).json({
      success: false,
      status: 500,
      message: 'Registration failed',
      error: error.message
    });
  }
};

// Verify email code
const verifyEmail = async (req, res) => {
  try {
    const { account_id, code } = req.body;

    if (!account_id || !code) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'Missing required fields',
        error: 'account_id and code are required'
      });
    }

    const [rows] = await pool.query(
      'SELECT * FROM pending_registrations WHERE registration_id = ? AND code = ? AND expires_at > NOW()',
      [account_id, code]
    );

    if (rows.length === 0) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'Invalid or expired verification code'
      });
    }

    const pending = rows[0];
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [result] = await connection.query(
        `INSERT INTO employee_accounts
         (surname, name, login, password_hash, email, position_id, access_level_id, is_verified)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
        [pending.surname, pending.name, pending.login, pending.password_hash,
          pending.email, pending.position_id, pending.access_level_id]
      );
      await connection.query(
        'DELETE FROM pending_registrations WHERE registration_id = ?',
        [account_id]
      );
      await connection.commit();
      logger.info(`Registration ${account_id} verified as account ${result.insertId}`);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

    res.status(200).json({
      success: true,
      status: 200,
      message: 'Email successfully verified. You can now login.'
    });
  } catch (error) {
    logger.error(`Verification error: ${error.message}`);
    res.status(500).json({
      success: false,
      status: 500,
      message: 'Verification failed',
      error: error.message
    });
  }
};

// Login — Шаг 1: Проверка пароля и отправка кода 2FA на почту
const login = async (req, res) => {
  try {
    const { login, password } = req.body;

    if (!login || !password) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'Missing credentials',
        error: 'login and password are required'
      });
    }

    const [users] = await pool.query(
      `SELECT ea.*, al.name as access_level_name, p.name as position_name 
       FROM employee_accounts ea
       LEFT JOIN access_levels al ON ea.access_level_id = al.access_level_id
       LEFT JOIN positions p ON ea.position_id = p.position_id
       WHERE ea.login = ?`,
      [login]
    );

    if (users.length === 0) {
      return res.status(401).json({ success: false, status: 401, message: 'Invalid credentials' });
    }

    const user = users[0];

    const passwordMatch = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatch) {
      return res.status(401).json({ success: false, status: 401, message: 'Invalid credentials' });
    }

    if (user.is_verified === 0) {
      return res.status(403).json({
        success: false,
        status: 403,
        message: 'Account not verified. Please verify your email.',
        data: { account_id: user.account_id, email: user.email }
      });
    }

    // --- ГЕНЕРАЦИЯ КОДА ДЛЯ 2FA ---
    const verificationCode = crypto.randomInt(100000, 999999).toString();
    const expires_at = new Date(Date.now() + 5 * 60 * 1000); // Код живет 5 минут

    // Сносим старые коды сессий входа, если завалялись, и пишем свежий
    await pool.query('DELETE FROM email_verification_codes WHERE account_id = ?', [user.account_id]);
    await pool.query(
      'INSERT INTO email_verification_codes (account_id, code, expires_at) VALUES (?, ?, ?)',
      [user.account_id, verificationCode, expires_at]
    );

    // Отправляем 2FA код
    await sendVerificationEmail(user.email, verificationCode);

    res.status(200).json({
      success: true,
      status: 200,
      requires2FA: true,
      message: 'Verification code sent to your email.',
      data: { account_id: user.account_id }
    });
  } catch (error) {
    logger.error(`Login initial error: ${error.message}`);
    const status = error.status || 500;
    res.status(status).json({
      success: false,
      status,
      message: status === 503 ? 'Verification email service unavailable' : 'Login failed',
      error: error.message
    });
  }
};

// Login — Шаг 2: Проверка 2FA-кода и окончательная авторизация с выдачей JWT
const verifyLogin = async (req, res) => {
  try {
    const { account_id, code } = req.body;

    if (!account_id || !code) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'Missing account_id or verification code'
      });
    }

    // Ищем код в базе
    const [rows] = await pool.query(
      'SELECT * FROM email_verification_codes WHERE account_id = ? AND code = ? AND expires_at > NOW()',
      [account_id, code]
    );

    if (rows.length === 0) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'Invalid or expired 2FA code'
      });
    }

    // Достаем полные данные сотрудника для запекания в токен
    const [users] = await pool.query(
      `SELECT ea.*, al.name as access_level_name, p.name as position_name 
       FROM employee_accounts ea
       LEFT JOIN access_levels al ON ea.access_level_id = al.access_level_id
       LEFT JOIN positions p ON ea.position_id = p.position_id
       WHERE ea.account_id = ?`,
       [account_id]
    );

    const user = users[0];

    // Удаляем использованный код
    await pool.query('DELETE FROM email_verification_codes WHERE account_id = ?', [account_id]);

    // Подготовка JWT
    const token = jwt.sign(
      {
        account_id: user.account_id,
        login: user.login,
        email: user.email,
        access_level_id: user.access_level_id,
        access_level_name: user.access_level_name,
        role: user.access_level_name, 
        position_id: user.position_id,
        position_name: user.position_name
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    const refreshToken = jwt.sign(
      { account_id: user.account_id, type: 'refresh' },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
    );

    const accessTokenExpires = 24 * 60 * 60 * 1000;
    const refreshTokenExpires = 7 * 24 * 60 * 60 * 1000;

    res.cookie('accessToken', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'Lax',
      maxAge: accessTokenExpires,
      path: '/'
    });

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'Lax',
      maxAge: refreshTokenExpires,
      path: '/'
    });

    res.status(200).json({
      success: true,
      status: 200,
      message: 'Login successful',
      data: {
        account_id: user.account_id,
        login: user.login,
        email: user.email,
        surname: user.surname,
        name: user.name,
        access_level_name: user.access_level_name,
        expiresIn: process.env.JWT_EXPIRES_IN || '24h'
      }
    });
  } catch (error) {
    logger.error(`2FA Login verification error: ${error.message}`);
    res.status(500).json({ success: false, status: 500, message: 'Verification failed', error: error.message });
  }
};

// ДОБАВЛЕНО: Повторная генерация и отправка кодов подтверждения
const resendCode = async (req, res) => {
  try {
    const { account_id } = req.body;

    if (!account_id) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'Missing account_id'
      });
    }

    // Pending registrations use the same client field for the registration ID.
    const [pendingRows] = await pool.query(
      'SELECT email FROM pending_registrations WHERE registration_id = ?',
      [account_id]
    );
    if (pendingRows.length > 0) {
      const verificationCode = crypto.randomInt(100000, 999999).toString();
      const expires_at = new Date(Date.now() + 10 * 60 * 1000);
      await pool.query(
        'UPDATE pending_registrations SET code = ?, expires_at = ? WHERE registration_id = ?',
        [verificationCode, expires_at, account_id]
      );
      await sendVerificationEmail(pendingRows[0].email, verificationCode);
      return res.status(200).json({
        success: true,
        status: 200,
        message: 'A new verification code has been sent to your email.'
      });
    }

    // Otherwise this is a login 2FA code for an existing account.
    const [users] = await pool.query(
      'SELECT email FROM employee_accounts WHERE account_id = ?',
      [account_id]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'Account not found'
      });
    }

    const user = users[0];
    const verificationCode = crypto.randomInt(100000, 999999).toString();
    const expires_at = new Date(Date.now() + 5 * 60 * 1000); // Срок жизни 5 минут

    // Очищаем предыдущие коды, чтобы база не забивалась мусором
    await pool.query('DELETE FROM email_verification_codes WHERE account_id = ?', [account_id]);

    // Пишем свежий код
    await pool.query(
      'INSERT INTO email_verification_codes (account_id, code, expires_at) VALUES (?, ?, ?)',
      [account_id, verificationCode, expires_at]
    );

    // Триггерим отправку письма
    await sendVerificationEmail(user.email, verificationCode);

    res.status(200).json({
      success: true,
      status: 200,
      message: 'A new verification code has been sent to your email.'
    });
  } catch (error) {
    logger.error(`Resend code verification error: ${error.message}`);
    res.status(500).json({
      success: false,
      status: 500,
      message: 'Failed to resend verification code',
      error: error.message
    });
  }
};

// Refresh token
const refreshToken = async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken || req.body?.refreshToken;

    if (!refreshToken) {
      clearAuthCookies(res);
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'Refresh token required'
      });
    }

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    if (decoded.type !== 'refresh' || !decoded.account_id) {
      clearAuthCookies(res);
      return res.status(401).json({
        success: false,
        status: 401,
        message: 'Invalid refresh token'
      });
    }

    const [users] = await pool.query(
      `SELECT ea.*, al.name as access_level_name, p.name as position_name 
       FROM employee_accounts ea
       LEFT JOIN access_levels al ON ea.access_level_id = al.access_level_id
       LEFT JOIN positions p ON ea.position_id = p.position_id
       WHERE ea.account_id = ?`,
      [decoded.account_id]
    );

    if (users.length === 0) {
      clearAuthCookies(res);
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'User not found'
      });
    }

    const user = users[0];

    const newToken = jwt.sign(
      {
        account_id: user.account_id,
        login: user.login,
        email: user.email,
        access_level_id: user.access_level_id,
        access_level_name: user.access_level_name,
        role: user.access_level_name,
        position_id: user.position_id,
        position_name: user.position_name
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    const accessTokenExpires = 24 * 60 * 60 * 1000;

    res.cookie('accessToken', newToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'Lax',
      maxAge: accessTokenExpires,
      path: '/'
    });

    res.status(200).json({
      success: true,
      status: 200,
      message: 'Token refreshed successfully',
      data: {
        expiresIn: process.env.JWT_EXPIRES_IN || '24h'
      }
    });
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      clearAuthCookies(res);
      return res.status(401).json({
        success: false,
        status: 401,
        message: 'Refresh token expired',
        error: 'Please login again'
      });
    }

    logger.error(`Refresh token error: ${error.message}`);
    clearAuthCookies(res);
    res.status(401).json({
      success: false,
      status: 401,
      message: 'Invalid refresh token'
    });
  }
};

// Get current user profile
const getProfile = async (req, res) => {
  try {
    const account_id = req.user.account_id;

    const [users] = await pool.query(
      `SELECT ea.account_id, ea.surname, ea.name, ea.patronymic, ea.login, ea.email, 
              ea.access_level_id, ea.position_id, al.name as access_level_name, p.name as position_name
       FROM employee_accounts ea
       LEFT JOIN access_levels al ON ea.access_level_id = al.access_level_id
       LEFT JOIN positions p ON ea.position_id = p.position_id
       WHERE ea.account_id = ?`,
      [account_id]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      status: 200,
      data: users[0]
    });
  } catch (error) {
    logger.error(`Get profile error: ${error.message}`);
    res.status(500).json({
      success: false,
      status: 500,
      message: 'Failed to fetch profile',
      error: error.message
    });
  }
};

// Update user profile
const updateProfile = async (req, res) => {
  try {
    const account_id = req.user.account_id;
    const { surname, name, patronymic, email } = req.body;

    if (!surname || !name || !email) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'Missing required fields',
        error: 'surname, name, and email are required'
      });
    }

    const [existingEmail] = await pool.query(
      'SELECT * FROM employee_accounts WHERE email = ? AND account_id != ?',
      [email, account_id]
    );

    if (existingEmail.length > 0) {
      return res.status(409).json({
        success: false,
        status: 409,
        message: 'Email already exists'
      });
    }

    const [result] = await pool.query(
      'UPDATE employee_accounts SET surname = ?, name = ?, patronymic = ?, email = ? WHERE account_id = ?',
      [surname, name, patronymic || null, email, account_id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      status: 200,
      message: 'Profile updated successfully'
    });
  } catch (error) {
    logger.error(`Update profile error: ${error.message}`);
    res.status(500).json({
      success: false,
      status: 500,
      message: 'Failed to update profile',
      error: error.message
    });
  }
};

// Change password
const changePassword = async (req, res) => {
  try {
    const account_id = req.user.account_id;
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (
      typeof currentPassword !== 'string' ||
      typeof newPassword !== 'string' ||
      typeof confirmPassword !== 'string' ||
      !currentPassword ||
      !newPassword ||
      !confirmPassword
    ) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'Missing required fields',
        error: 'currentPassword, newPassword, and confirmPassword are required'
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'Passwords do not match'
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'New password too short',
        error: 'Password must be at least 8 characters long'
      });
    }

    const [users] = await pool.query(
      'SELECT * FROM employee_accounts WHERE account_id = ?',
      [account_id]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'User not found'
      });
    }

    const user = users[0];

    const passwordMatch = await bcrypt.compare(currentPassword, user.password_hash);
    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        status: 401,
        message: 'Current password is incorrect'
      });
    }

    const salt = await bcrypt.genSalt(10);
    const newPasswordHash = await bcrypt.hash(newPassword, salt);

    await pool.query(
      'UPDATE employee_accounts SET password_hash = ? WHERE account_id = ?',
      [newPasswordHash, account_id]
    );

    res.status(200).json({
      success: true,
      status: 200,
      message: 'Password changed successfully'
    });
  } catch (error) {
    logger.error(`Change password error: ${error.message}`);
    res.status(500).json({
      success: false,
      status: 500,
      message: 'Failed to change password',
      error: error.message
    });
  }
};

// Logout user
const logout = async (req, res) => {
  try {
    clearAuthCookies(res);

    res.status(200).json({
      success: true,
      status: 200,
      message: 'Logged out successfully'
    });
  } catch (error) {
    logger.error(`Logout error: ${error.message}`);
    res.status(500).json({
      success: false,
      status: 500,
      message: 'Logout failed',
      error: error.message
    });
  }
};

module.exports = {
  register,
  verifyEmail,
  login,
  verifyLogin,
  resendCode, 
  refreshToken,
  logout,
  getProfile,
  updateProfile,
  changePassword
};