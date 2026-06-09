const pool = require('../config/database');

// Get all visitors
const getAllVisitors = async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT v.*, vs.name as status_name FROM visitors v LEFT JOIN visitor_statuses vs ON v.visitor_status_id = vs.visitor_status_id'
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
      message: 'Failed to fetch visitors',
      error: error.message
    });
  }
};

// Get visitor by ID
const getVisitorById = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query(
      'SELECT v.*, vs.name as status_name FROM visitors v LEFT JOIN visitor_statuses vs ON v.visitor_status_id = vs.visitor_status_id WHERE v.visitor_id = ?',
      [id]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'Visitor not found'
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
      message: 'Failed to fetch visitor',
      error: error.message
    });
  }
};

// Create new visitor
const createVisitor = async (req, res) => {
  try {
    const { surname, name, patronymic, phone, passport_data, visitor_status_id } = req.body;
    
    if (!surname || !name || !visitor_status_id) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'surname, name, and visitor_status_id fields are required'
      });
    }
    
    // Check if visitor_status_id exists
    const [status] = await pool.query('SELECT * FROM visitor_statuses WHERE visitor_status_id = ?', [visitor_status_id]);
    if (status.length === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'Visitor status not found'
      });
    }
    
    const [result] = await pool.query(
      'INSERT INTO visitors (surname, name, patronymic, phone, passport_data, visitor_status_id) VALUES (?, ?, ?, ?, ?, ?)',
      [surname, name, patronymic || null, phone || null, passport_data || null, visitor_status_id]
    );
    
    res.status(201).json({
      success: true,
      status: 201,
      message: 'Visitor created successfully',
      data: {
        visitor_id: result.insertId,
        surname,
        name,
        patronymic,
        phone,
        passport_data,
        visitor_status_id
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      status: 500,
      message: 'Failed to create visitor',
      error: error.message
    });
  }
};

// Update visitor
const updateVisitor = async (req, res) => {
  try {
    const { id } = req.params;
    const { surname, name, patronymic, phone, passport_data, visitor_status_id } = req.body;
    
    if (!surname || !name || !visitor_status_id) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'surname, name, and visitor_status_id fields are required'
      });
    }
    
    // Check if visitor_status_id exists
    const [status] = await pool.query('SELECT * FROM visitor_statuses WHERE visitor_status_id = ?', [visitor_status_id]);
    if (status.length === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'Visitor status not found'
      });
    }
    
    const [result] = await pool.query(
      'UPDATE visitors SET surname = ?, name = ?, patronymic = ?, phone = ?, passport_data = ?, visitor_status_id = ? WHERE visitor_id = ?',
      [surname, name, patronymic || null, phone || null, passport_data || null, visitor_status_id, id]
    );
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'Visitor not found'
      });
    }
    
    res.status(200).json({
      success: true,
      status: 200,
      message: 'Visitor updated successfully'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      status: 500,
      message: 'Failed to update visitor',
      error: error.message
    });
  }
};

// Delete visitor
const deleteVisitor = async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await pool.query('DELETE FROM visitors WHERE visitor_id = ?', [id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'Visitor not found'
      });
    }
    
    res.status(200).json({
      success: true,
      status: 200,
      message: 'Visitor deleted successfully'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      status: 500,
      message: 'Failed to delete visitor',
      error: error.message
    });
  }
};

module.exports = {
  getAllVisitors,
  getVisitorById,
  createVisitor,
  updateVisitor,
  deleteVisitor
};
