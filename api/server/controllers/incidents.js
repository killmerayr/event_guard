const pool = require('../config/database');

// Get all incidents (across all events)
const getAllIncidents = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT i.*, s.name as status_name, ea.surname as reporter_surname, ea.name as reporter_name, 
              v.name as venue_name, e.title as event_title, et.name as event_type
       FROM incidents i
       LEFT JOIN incident_statuses s ON i.status_id = s.status_id
       LEFT JOIN employee_accounts ea ON i.reported_by = ea.account_id
       LEFT JOIN events e ON i.event_id = e.event_id
       LEFT JOIN venues v ON e.venue_id = v.venue_id -- ОБНОВЛЕНО: связываем через таблицу events
       LEFT JOIN event_types et ON e.event_type_id = et.event_type_id
       ORDER BY i.reported_at DESC`
    );

    res.status(200).json({ success: true, status: 200, data: rows, count: rows.length });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, status: 500, message: 'Failed to fetch incidents', error: error.message });
  }
};

// Get incidents by specific Event ID
const getIncidentsByEvent = async (req, res) => {
  try {
    const { id } = req.params; // event id
    const [rows] = await pool.query(
      `SELECT i.*, s.name as status_name, ea.surname as reporter_surname, ea.name as reporter_name, 
              v.name as venue_name
       FROM incidents i
       LEFT JOIN incident_statuses s ON i.status_id = s.status_id
       LEFT JOIN employee_accounts ea ON i.reported_by = ea.account_id
       LEFT JOIN events e ON i.event_id = e.event_id -- Добавили JOIN, чтобы дотянуться до площадки
       LEFT JOIN venues v ON e.venue_id = v.venue_id -- ОБНОВЛЕНО: вытаскиваем имя площадки ивента
       WHERE i.event_id = ? 
       ORDER BY i.reported_at DESC`,
      [id]
    );

    res.status(200).json({ success: true, status: 200, data: rows, count: rows.length });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, status: 500, message: 'Failed to fetch incidents', error: error.message });
  }
};

// Create new incident for an event
const createIncident = async (req, res) => {
  try {
    const { id } = req.params; // event id
    const { name, status_id, reported_by, description } = req.body; // ОБНОВЛЕНО: убрали venue_id

    if (!name) {
      return res.status(400).json({ success: false, status: 400, message: 'Incident name is required' });
    }

    // validate event exists
    const [ev] = await pool.query('SELECT * FROM events WHERE event_id = ?', [id]);
    if (ev.length === 0) {
      return res.status(404).json({ success: false, status: 404, message: 'Event not found' });
    }

    const finalStatus = status_id ? parseInt(status_id) : 1;
    if (status_id) {
      const [srows] = await pool.query('SELECT * FROM incident_statuses WHERE status_id = ?', [finalStatus]);
      if (srows.length === 0) return res.status(404).json({ success: false, status: 404, message: 'Incident status not found' });
    }

    // ОБНОВЛЕНО: Из инсерта полностью убрано поле venue_id
    const [result] = await pool.query(
      'INSERT INTO incidents (event_id, name, status_id, reported_by, description) VALUES (?, ?, ?, ?, ?)',
      [id, name, finalStatus, reported_by || null, description || null]
    );

    res.status(201).json({ success: true, status: 201, message: 'Incident created', data: { incident_id: result.insertId } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, status: 500, message: 'Failed to create incident', error: error.message });
  }
};

// Update incident
const updateIncident = async (req, res) => {
  try {
    const { id } = req.params; // incident id
    const { name, status_id, description } = req.body; // ОБНОВЛЕНО: убрали venue_id

    if (!name && !status_id && !description) {
      return res.status(400).json({ success: false, status: 400, message: 'Nothing to update' });
    }

    if (status_id) {
      const [srows] = await pool.query('SELECT * FROM incident_statuses WHERE status_id = ?', [status_id]);
      if (srows.length === 0) return res.status(404).json({ success: false, status: 404, message: 'Incident status not found' });
    }

    // ОБНОВЛЕНО: Из апдейта убрано обновление поля venue_id
    const [result] = await pool.query(
      'UPDATE incidents SET name = COALESCE(?, name), status_id = COALESCE(?, status_id), description = COALESCE(?, description) WHERE incident_id = ?',
      [name || null, status_id || null, description || null, id]
    );

    if (result.affectedRows === 0) return res.status(404).json({ success: false, status: 404, message: 'Incident not found' });

    res.status(200).json({ success: true, status: 200, message: 'Incident updated' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, status: 500, message: 'Failed to update incident', error: error.message });
  }
};

const deleteIncident = async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await pool.query('DELETE FROM incidents WHERE incident_id = ?', [id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, status: 404, message: 'Incident not found' });
    res.status(200).json({ success: true, status: 200, message: 'Incident deleted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, status: 500, message: 'Failed to delete incident', error: error.message });
  }
};

module.exports = {
  getAllIncidents,
  getIncidentsByEvent,
  createIncident,
  updateIncident,
  deleteIncident
};