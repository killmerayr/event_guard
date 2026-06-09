const pool = require('../config/database');

// Get all events
const getAllEvents = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT e.*, et.name as event_type_name, sit.name as incident_status_name, v.name as venue_name, ea.surname, ea.name 
       FROM events e 
       LEFT JOIN event_types et ON e.event_type_id = et.event_type_id 
       LEFT JOIN incident_statuses sit ON e.incident_status_id = sit.status_id 
       LEFT JOIN venues v ON e.venue_id = v.venue_id
       LEFT JOIN employee_accounts ea ON e.responsible_id = ea.account_id`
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
      message: 'Failed to fetch events',
      error: error.message
    });
  }
};

// Get event by ID
const getEventById = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query(
      `SELECT e.*, et.name as event_type_name, sit.name as incident_status_name, v.name as venue_name, ea.surname, ea.name 
       FROM events e 
       LEFT JOIN event_types et ON e.event_type_id = et.event_type_id 
       LEFT JOIN incident_statuses sit ON e.incident_status_id = sit.status_id 
       LEFT JOIN venues v ON e.venue_id = v.venue_id
       LEFT JOIN employee_accounts ea ON e.responsible_id = ea.account_id 
       WHERE e.event_id = ?`,
      [id]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'Event not found'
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
      message: 'Failed to fetch event',
      error: error.message
    });
  }
};

// Create new event
const createEvent = async (req, res) => {
  try {
    const { title, event_type_id, venue_id, incident_name, incident_status_id, responsible_id, map_x, map_y, start_date, end_date, ticket_price, description } = req.body;

    // Проверяем ticket_price строго на существование (чтобы 0 не падал в ошибку)
    if (!title || !event_type_id || !start_date || ticket_price === undefined || ticket_price === null || ticket_price === '') {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'title, event_type_id, start_date, and ticket_price fields are required'
      });
    }
    
    // Принудительно кастим в число и проверяем диапазон только если это НЕ 0
    const price = Number(ticket_price);
    if (price !== 0 && (price < 500 || price > 10000)) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'Ticket price must be 0 or between 500 and 10000'
      });
    }
    
    // Check if event_type exists
    const [eventType] = await pool.query('SELECT * FROM event_types WHERE event_type_id = ?', [event_type_id]);
    if (eventType.length === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'Event type not found'
      });
    }
    
    // If incident_status_id provided, check it exists; otherwise default to 'Scheduled' (1)
    let finalIncidentStatusId = incident_status_id ? parseInt(incident_status_id) : 1;
    if (incident_status_id) {
      const [incidentStatus] = await pool.query('SELECT * FROM incident_statuses WHERE status_id = ?', [finalIncidentStatusId]);
      if (incidentStatus.length === 0) {
        return res.status(404).json({
          success: false,
          status: 404,
          message: 'Incident status not found'
        });
      }
    }
    
    // Check if responsible employee exists (optional)
    if (responsible_id) {
      const [employee] = await pool.query('SELECT * FROM employee_accounts WHERE account_id = ?', [responsible_id]);
      if (employee.length === 0) {
        return res.status(404).json({
          success: false,
          status: 404,
          message: 'Responsible employee not found'
        });
      }
    }
    
    // If venue_id provided, validate
    if (venue_id) {
      const [venueRows] = await pool.query('SELECT * FROM venues WHERE venue_id = ?', [venue_id]);
      if (venueRows.length === 0) {
        return res.status(404).json({ success: false, status: 404, message: 'Venue not found' });
      }
    }

    const [result] = await pool.query(
      'INSERT INTO events (title, event_type_id, venue_id, incident_status_id, responsible_id, incident_name, map_x, map_y, start_date, end_date, ticket_price, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [title, event_type_id, venue_id || null, finalIncidentStatusId, responsible_id || null, incident_name || null, map_x || null, map_y || null, start_date, end_date || null, price, description || null]
    );
    
    res.status(201).json({
      success: true,
      status: 201,
      message: 'Event created successfully',
      data: {
        event_id: result.insertId,
        event_type_id,
        incident_status_id: finalIncidentStatusId,
        responsible_id,
        start_date,
        end_date,
        ticket_price: price,
        description
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      status: 500,
      message: 'Failed to create event',
      error: error.message
    });
  }
};

// Update event
const updateEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, event_type_id, venue_id, incident_name, incident_status_id, responsible_id, map_x, map_y, start_date, end_date, ticket_price, description } = req.body;

    // Проверяем ticket_price строго на существование (чтобы 0 не падал в ошибку)
    if (!title || !event_type_id || !start_date || ticket_price === undefined || ticket_price === null || ticket_price === '') {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'title, event_type_id, start_date, and ticket_price fields are required'
      });
    }
    
    // Принудительно кастим в число и проверяем диапазон только если это НЕ 0
    const price = Number(ticket_price);
    if (price !== 0 && (price < 500 || price > 10000)) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: 'Ticket price must be 0 or between 500 and 10000'
      });
    }
    
    // Check if event_type exists
    const [eventType] = await pool.query('SELECT * FROM event_types WHERE event_type_id = ?', [event_type_id]);
    if (eventType.length === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'Event type not found'
      });
    }
    
    // If incident_status provided, validate; otherwise default to 1
    let finalIncidentStatus = incident_status_id ? parseInt(incident_status_id) : 1;
    if (incident_status_id) {
      const [incidentStatus] = await pool.query('SELECT * FROM incident_statuses WHERE status_id = ?', [finalIncidentStatus]);
      if (incidentStatus.length === 0) {
        return res.status(404).json({ success: false, status: 404, message: 'Incident status not found' });
      }
    }

    // If venue_id provided, validate
    if (venue_id) {
      const [venueRows] = await pool.query('SELECT * FROM venues WHERE venue_id = ?', [venue_id]);
      if (venueRows.length === 0) {
        return res.status(404).json({ success: false, status: 404, message: 'Venue not found' });
      }
    }
    
    // Check if responsible employee exists (optional)
    if (responsible_id) {
      const [employee] = await pool.query('SELECT * FROM employee_accounts WHERE account_id = ?', [responsible_id]);
      if (employee.length === 0) {
        return res.status(404).json({
          success: false,
          status: 404,
          message: 'Responsible employee not found'
        });
      }
    }
    
    const [result] = await pool.query(
      'UPDATE events SET title = ?, event_type_id = ?, venue_id = ?, incident_status_id = ?, responsible_id = ?, incident_name = ?, map_x = ?, map_y = ?, start_date = ?, end_date = ?, ticket_price = ?, description = ? WHERE event_id = ?',
      [title, event_type_id, venue_id || null, finalIncidentStatus, responsible_id || null, incident_name || null, map_x || null, map_y || null, start_date, end_date || null, price, description || null, id]
    );
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'Event not found'
      });
    }
    
    res.status(200).json({
      success: true,
      status: 200,
      message: 'Event updated successfully'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      status: 500,
      message: 'Failed to update event',
      error: error.message
    });
  }
};

// Delete event
const deleteEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await pool.query('DELETE FROM events WHERE event_id = ?', [id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: 'Event not found'
      });
    }
    
    res.status(200).json({
      success: true,
      status: 200,
      message: 'Event deleted successfully'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      status: 500,
      message: 'Failed to delete event',
      error: error.message
    });
  }
};

// Update only position (map_x, map_y)
const updateEventPosition = async (req, res) => {
  try {
    const { id } = req.params;
    const { map_x, map_y } = req.body;

    const [result] = await pool.query('UPDATE events SET map_x = ?, map_y = ? WHERE event_id = ?', [map_x || null, map_y || null, id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, status: 404, message: 'Event not found' });
    }

    res.status(200).json({ success: true, status: 200, message: 'Event position updated successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, status: 500, message: 'Failed to update event position', error: error.message });
  }
};

module.exports = {
  getAllEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  updateEventPosition
};