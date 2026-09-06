const express = require('express');
const router = express.Router();
const venuesController = require('../controllers/venues');
const visitorsController = require('../controllers/visitors');
const employeeAccountsController = require('../controllers/employeeAccounts');
const eventsController = require('../controllers/events');
const incidentsController = require('../controllers/incidents');
// Импортируем оба мидлвара
const { verifyToken, checkRole } = require('../middleware/authMiddleware');

// --- Venues routes ---
router.get('/venues', venuesController.getAllVenues);
router.get('/venues/:id', venuesController.getVenueById);
// Создавать, изменять и удалять площадки могут Менеджеры (2) и Админы (3)
router.post('/venues', verifyToken, checkRole(2), venuesController.createVenue);
router.put('/venues/:id', verifyToken, checkRole(2), venuesController.updateVenue);
router.delete('/venues/:id', verifyToken, checkRole(2), venuesController.deleteVenue);

// --- Visitors routes ---
router.get('/visitors', verifyToken, checkRole(1), visitorsController.getAllVisitors);
router.get('/visitors/:id', verifyToken, checkRole(1), visitorsController.getVisitorById);
// Работать со списками посетителей могут Менеджеры (2) и Админы (3)
router.post('/visitors', verifyToken, checkRole(2), visitorsController.createVisitor);
router.put('/visitors/:id', verifyToken, checkRole(2), visitorsController.updateVisitor);
router.delete('/visitors/:id', verifyToken, checkRole(2), visitorsController.deleteVisitor);

// --- Employee Accounts routes ---
router.get('/employee-accounts', verifyToken, checkRole(3), employeeAccountsController.getAllEmployeeAccounts);
router.get('/employee-accounts/:id', verifyToken, checkRole(3), employeeAccountsController.getEmployeeAccountById);
// Управление учетными записями сотрудников — СТРОГО только для Администратора (3)
router.post('/employee-accounts', verifyToken, checkRole(3), employeeAccountsController.createEmployeeAccount);
router.put('/employee-accounts/:id', verifyToken, checkRole(3), employeeAccountsController.updateEmployeeAccount);
router.delete('/employee-accounts/:id', verifyToken, checkRole(3), employeeAccountsController.deleteEmployeeAccount);

// --- Events routes ---
router.get('/events', eventsController.getAllEvents); // Просмотр карты / списка (Доступно всем)
router.get('/events/:id', eventsController.getEventById);
// Управление мероприятиями — Менеджеры (2) и Админы (3)
router.post('/events', verifyToken, checkRole(2), eventsController.createEvent);
router.put('/events/:id', verifyToken, checkRole(2), eventsController.updateEvent);
router.patch('/events/:id/position', verifyToken, checkRole(2), eventsController.updateEventPosition);
router.delete('/events/:id', verifyToken, checkRole(2), eventsController.deleteEvent);

// --- Incidents routes ---
// Просматривать, создавать и изменять инциденты могут абсолютно все роли (1, 2, 3)
router.get('/incidents', verifyToken, checkRole(1), incidentsController.getAllIncidents);
router.get('/events/:id/incidents', verifyToken, checkRole(1), incidentsController.getIncidentsByEvent);
router.post('/events/:id/incidents', verifyToken, checkRole(1), incidentsController.createIncident);
router.put('/incidents/:id', verifyToken, checkRole(1), incidentsController.updateIncident); // Включая резолв инцидента
// Удалять инциденты из базы могут только Менеджеры или Админы (2+)
router.delete('/incidents/:id', verifyToken, checkRole(2), incidentsController.deleteIncident);

module.exports = router;