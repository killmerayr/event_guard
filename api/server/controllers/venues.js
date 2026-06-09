const pool = require('../config/database');

// Get all venues
const getAllVenues = async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT v.*, tl.name as threat_level_name FROM venues v LEFT JOIN threat_levels tl ON v.threat_level_id = tl.threat_level_id'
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
      message: 'Failed to fetch venues',
      error: error.message
    });
  }
};

// Get venue by ID
const getVenueById = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query(
      'SELECT v.*, tl.name as threat_level_name FROM venues v LEFT JOIN threat_levels tl ON v.threat_level_id = tl.threat_level_id WHERE v.venue_id = ?',
      [id]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'Venue not found'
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
      message: 'Failed to fetch venue',
      error: error.message
    });
  }
};

// Create new venue
const createVenue = async (req, res) => {
  try {
    const { name, capacity, area, is_open, threat_level_id, map_x, map_y, map_zone } = req.body;

    if (!name || !capacity || !area || !threat_level_id) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'name, capacity, area, and threat_level_id fields are required'
      });
    }

    // Check if threat_level_id exists
    const [threatLevel] = await pool.query('SELECT * FROM threat_levels WHERE threat_level_id = ?', [threat_level_id]);
    if (threatLevel.length === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'Threat level not found'
      });
    }

    const [result] = await pool.query(
      'INSERT INTO venues (name, capacity, area, is_open, threat_level_id, map_x, map_y, map_zone) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [name, capacity, area, is_open ? 1 : 0, threat_level_id, map_x || null, map_y || null, map_zone || null]
    );

    res.status(201).json({
      success: true,
      status: 201,
      message: 'Venue created successfully',
      data: {
        venue_id: result.insertId,
        name,
        capacity,
        area,
        threat_level_id
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      status: 500,
      message: 'Failed to create venue',
      error: error.message
    });
  }
};

// Update venue
const updateVenue = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, capacity, area, is_open, threat_level_id, map_x, map_y, map_zone } = req.body;

    if (!name || !capacity || !area || !threat_level_id) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'name, capacity, area, and threat_level_id fields are required'
      });
    }

    // Check if threat_level_id exists
    const [threatLevel] = await pool.query('SELECT * FROM threat_levels WHERE threat_level_id = ?', [threat_level_id]);
    if (threatLevel.length === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'Threat level not found'
      });
    }

    const [result] = await pool.query(
      'UPDATE venues SET name = ?, capacity = ?, area = ?, is_open = ?, threat_level_id = ?, map_x = ?, map_y = ?, map_zone = ? WHERE venue_id = ?',
      [name, capacity, area, is_open ? 1 : 0, threat_level_id, map_x || null, map_y || null, map_zone || null, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'Venue not found'
      });
    }

    res.status(200).json({
      success: true,
      status: 200,
      message: 'Venue updated successfully'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      status: 500,
      message: 'Failed to update venue',
      error: error.message
    });
  }
};

// Delete venue
const deleteVenue = async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await pool.query('DELETE FROM venues WHERE venue_id = ?', [id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'Venue not found'
      });
    }
    
    res.status(200).json({
      success: true,
      status: 200,
      message: 'Venue deleted successfully'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      status: 500,
      message: 'Failed to delete venue',
      error: error.message
    });
  }
};

module.exports = {
  getAllVenues,
  getVenueById,
  createVenue,
  updateVenue,
  deleteVenue
};
