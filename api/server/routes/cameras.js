const express = require('express');
const router = express.Router();
const { randomCamera, byId } = require('../controllers/cameraController');

// GET /api/v1/camera/random
router.get('/camera/random', randomCamera);

// GET /api/v1/camera/:id
router.get('/camera/:id', byId);

module.exports = router;
