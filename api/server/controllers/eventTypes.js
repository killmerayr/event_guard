const pool = require('../config/database');

// Get all event types
const getAllEventTypes = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM event_types');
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
      message: 'Failed to fetch event types',
      error: error.message
    });
  }
};

// Get event type by ID
const getEventTypeById = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT * FROM event_types WHERE event_type_id = ?', [id]);
    
    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'Event type not found'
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
      message: 'Failed to fetch event type',
      error: error.message
    });
  }
};

// Create new event type
const createEventType = async (req, res) => {
  try {
    const { name } = req.body;
    
    if (!name) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'Name field is required'
      });
    }
    
    const [result] = await pool.query('INSERT INTO event_types (name) VALUES (?)', [name]);
    
    res.status(201).json({
      success: true,
      status: 201,
      message: 'Event type created successfully',
      data: {
        event_type_id: result.insertId,
        name: name
      }
    });
  } catch (error) {
    console.error(error);
    
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        status: 409,
        message: 'Event type with this name already exists'
      });
    }
    
    res.status(500).json({
      success: false,
      status: 500,
      message: 'Failed to create event type',
      error: error.message
    });
  }
};

// Update event type
const updateEventType = async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
    
    if (!name) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'Name field is required'
      });
    }
    
    const [result] = await pool.query('UPDATE event_types SET name = ? WHERE event_type_id = ?', [name, id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'Event type not found'
      });
    }
    
    res.status(200).json({
      success: true,
      status: 200,
      message: 'Event type updated successfully'
    });
  } catch (error) {
    console.error(error);
    
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        status: 409,
        message: 'Event type with this name already exists'
      });
    }
    
    res.status(500).json({
      success: false,
      status: 500,
      message: 'Failed to update event type',
      error: error.message
    });
  }
};

// Delete event type
const deleteEventType = async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await pool.query('DELETE FROM event_types WHERE event_type_id = ?', [id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'Event type not found'
      });
    }
    
    res.status(200).json({
      success: true,
      status: 200,
      message: 'Event type deleted successfully'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      status: 500,
      message: 'Failed to delete event type',
      error: error.message
    });
  }
};

module.exports = {
  getAllEventTypes,
  getEventTypeById,
  createEventType,
  updateEventType,
  deleteEventType
};
