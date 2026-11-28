const pool = require('../config/database');
const bcrypt = require('bcryptjs');

// Get all employee accounts
const getAllEmployeeAccounts = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT ea.account_id, ea.access_level_id, ea.position_id, ea.surname, ea.name, ea.patronymic, ea.login, ea.email, al.name as access_level_name, p.name as position_name 
       FROM employee_accounts ea 
       LEFT JOIN access_levels al ON ea.access_level_id = al.access_level_id 
       LEFT JOIN positions p ON ea.position_id = p.position_id`
    );
    res.status(200).json({
      success: true,
      status: 200,
      data: rows,
      count: rows.length
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      status: 500,
      message: 'Failed to fetch employee accounts',
      error: error.message
    });
  }
};

// Get employee account by ID
const getEmployeeAccountById = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query(
      `SELECT ea.account_id, ea.access_level_id, ea.position_id, ea.surname, ea.name, ea.patronymic, ea.login, ea.email, al.name as access_level_name, p.name as position_name 
       FROM employee_accounts ea 
       LEFT JOIN access_levels al ON ea.access_level_id = al.access_level_id 
       LEFT JOIN positions p ON ea.position_id = p.position_id 
       WHERE ea.account_id = ?`,
      [id]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'Employee account not found'
      });
    }
    
    res.status(200).json({
      success: true,
      status: 200,
      data: rows[0]
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      status: 500,
      message: 'Failed to fetch employee account',
      error: error.message
    });
  }
};

// Create new employee account
const createEmployeeAccount = async (req, res) => {
  try {
    const { access_level_id, position_id, surname, name, patronymic, login, password, email } = req.body;
    
    if (!access_level_id || !position_id || !surname || !name || !login || typeof password !== 'string' || !email) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'access_level_id, position_id, surname, name, login, password, and email fields are required'
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'Password must be at least 8 characters long'
      });
    }
    
    // Check if access_level exists
    const [accessLevel] = await pool.query('SELECT * FROM access_levels WHERE access_level_id = ?', [access_level_id]);
    if (accessLevel.length === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'Access level not found'
      });
    }
    
    // Check if position exists
    const [position] = await pool.query('SELECT * FROM positions WHERE position_id = ?', [position_id]);
    if (position.length === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'Position not found'
      });
    }
    
    const password_hash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO employee_accounts (access_level_id, position_id, surname, name, patronymic, login, password_hash, email, is_verified) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)',
      [access_level_id, position_id, surname, name, patronymic || null, login, password_hash, email]
    );
    
    res.status(201).json({
      success: true,
      status: 201,
      message: 'Employee account created successfully',
      data: {
        account_id: result.insertId,
        access_level_id,
        position_id,
        surname,
        name,
        patronymic,
        login,
        email
      }
    });
  } catch (error) {
    console.error(error);
    
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        status: 409,
        message: 'Login or email already exists'
      });
    }
    
    res.status(500).json({
      success: false,
      status: 500,
      message: 'Failed to create employee account',
      error: error.message
    });
  }
};

// Update employee account (ИСПРАВЛЕНО: теперь поддерживает частичное обновление ролей)
const updateEmployeeAccount = async (req, res) => {
  try {
    const { id } = req.params;
    const { access_level_id, position_id, surname, name, patronymic, email } = req.body;
    
    // 1. Сначала вытаскиваем текущую запись из базы данных
    const [currentRows] = await pool.query('SELECT * FROM employee_accounts WHERE account_id = ?', [id]);
    
    if (currentRows.length === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'Employee account not found'
      });
    }
    
    const currentAccount = currentRows[0];
    
    // 2. Склеиваем пришедшие данные со старыми (если значение undefined — берем то, что уже лежало в БД)
    const final_access_level_id = access_level_id !== undefined ? access_level_id : currentAccount.access_level_id;
    const final_position_id = position_id !== undefined ? position_id : currentAccount.position_id;
    const final_surname = surname !== undefined ? surname : currentAccount.surname;
    const final_name = name !== undefined ? name : currentAccount.name;
    const final_patronymic = patronymic !== undefined ? patronymic : currentAccount.patronymic;
    const final_email = email !== undefined ? email : currentAccount.email;
    
    // 3. Валидация на то, чтобы критические поля не оказались пустыми в итоге
    if (!final_access_level_id || !final_position_id || !final_surname || !final_name || !final_email) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'Required fields cannot be empty'
      });
    }
    
    // 4. Валидация внешних ключей (проверяем только если они пришли в запросе)
    if (access_level_id !== undefined) {
      const [accessLevel] = await pool.query('SELECT * FROM access_levels WHERE access_level_id = ?', [final_access_level_id]);
      if (accessLevel.length === 0) {
        return res.status(404).json({ success: false, status: 404, message: 'Access level not found' });
      }
    }
    
    if (position_id !== undefined) {
      const [position] = await pool.query('SELECT * FROM positions WHERE position_id = ?', [final_position_id]);
      if (position.length === 0) {
        return res.status(404).json({ success: false, status: 404, message: 'Position not found' });
      }
    }
    
    // 5. Записываем обновленные (или объединенные) данные обратно в базу
    await pool.query(
      'UPDATE employee_accounts SET access_level_id = ?, position_id = ?, surname = ?, name = ?, patronymic = ?, email = ? WHERE account_id = ?',
      [final_access_level_id, final_position_id, final_surname, final_name, final_patronymic || null, final_email, id]
    );
    
    res.status(200).json({
      success: true,
      status: 200,
      message: 'Employee account updated successfully'
    });
  } catch (error) {
    console.error(error);
    
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        status: 409,
        message: 'Email already exists'
      });
    }
    
    res.status(500).json({
      success: false,
      status: 500,
      message: 'Failed to update employee account',
      error: error.message
    });
  }
};

// Delete employee account
const deleteEmployeeAccount = async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await pool.query('DELETE FROM employee_accounts WHERE account_id = ?', [id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'Employee account not found'
      });
    }
    
    res.status(200).json({
      success: true,
      status: 200,
      message: 'Employee account deleted successfully'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      status: 500,
      message: 'Failed to delete employee account',
      error: error.message
    });
  }
};

module.exports = {
  getAllEmployeeAccounts,
  getEmployeeAccountById,
  createEmployeeAccount,
  updateEmployeeAccount,
  deleteEmployeeAccount
};