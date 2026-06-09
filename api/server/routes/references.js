const express = require('express');
const router = express.Router();
const refController = require('../controllers/referenceController');
const { verifyToken, checkRole } = require('../middleware/authMiddleware');

// Изменение справочников доступно Менеджерам и Админам (2+)
const referenceGuard = [verifyToken, checkRole(2)];

// Event Types
router.get('/event-types', refController.getAll('event_types', 'event_type_id'));
router.get('/event-types/:id', refController.getById('event_types', 'event_type_id'));
router.post('/event-types', referenceGuard, refController.create('event_types', 'event_type_id'));
router.put('/event-types/:id', referenceGuard, refController.update('event_types', 'event_type_id'));
router.delete('/event-types/:id', referenceGuard, refController.deleteEntry('event_types', 'event_type_id'));

// Incident Statuses
router.get('/incident-statuses', refController.getAll('incident_statuses', 'status_id'));
router.get('/incident-statuses/:id', refController.getById('incident_statuses', 'status_id'));
router.post('/incident-statuses', referenceGuard, refController.create('incident_statuses', 'status_id'));
router.put('/incident-statuses/:id', referenceGuard, refController.update('incident_statuses', 'status_id'));
router.delete('/incident-statuses/:id', referenceGuard, refController.deleteEntry('incident_statuses', 'status_id'));

// Threat Levels
router.get('/threat-levels', refController.getAll('threat_levels', 'threat_level_id'));
router.get('/threat-levels/:id', refController.getById('threat_levels', 'threat_level_id'));
router.post('/threat-levels', referenceGuard, refController.create('threat_levels', 'threat_level_id'));
router.put('/threat-levels/:id', referenceGuard, refController.update('threat_levels', 'threat_level_id'));
router.delete('/threat-levels/:id', referenceGuard, refController.deleteEntry('threat_levels', 'threat_level_id'));

// Access Levels
router.get('/access-levels', refController.getAll('access_levels', 'access_level_id'));
router.get('/access-levels/:id', refController.getById('access_levels', 'access_level_id'));
router.post('/access-levels', referenceGuard, refController.create('access_levels', 'access_level_id'));
router.put('/access-levels/:id', referenceGuard, refController.update('access_levels', 'access_level_id'));
router.delete('/access-levels/:id', referenceGuard, refController.deleteEntry('access_levels', 'access_level_id'));

// Positions
router.get('/positions', refController.getAll('positions', 'position_id'));
router.get('/positions/:id', refController.getById('positions', 'position_id'));
router.post('/positions', referenceGuard, refController.create('positions', 'position_id'));
router.put('/positions/:id', referenceGuard, refController.update('positions', 'position_id'));
router.delete('/positions/:id', referenceGuard, refController.deleteEntry('positions', 'position_id'));

// Visitor Statuses
router.get('/visitor-statuses', refController.getAll('visitor_statuses', 'visitor_status_id'));
router.get('/visitor-statuses/:id', refController.getById('visitor_statuses', 'visitor_status_id'));
router.post('/visitor-statuses', referenceGuard, refController.create('visitor_statuses', 'visitor_status_id'));
router.put('/visitor-statuses/:id', referenceGuard, refController.update('visitor_statuses', 'visitor_status_id'));
router.delete('/visitor-statuses/:id', referenceGuard, refController.deleteEntry('visitor_statuses', 'visitor_status_id'));

// Ticket Statuses
router.get('/ticket-statuses', refController.getAll('ticket_statuses', 'ticket_status_id'));
router.get('/ticket-statuses/:id', refController.getById('ticket_statuses', 'ticket_status_id'));
router.post('/ticket-statuses', referenceGuard, refController.create('ticket_statuses', 'ticket_status_id'));
router.put('/ticket-statuses/:id', referenceGuard, refController.update('ticket_statuses', 'ticket_status_id'));
router.delete('/ticket-statuses/:id', referenceGuard, refController.deleteEntry('ticket_statuses', 'ticket_status_id'));

module.exports = router;