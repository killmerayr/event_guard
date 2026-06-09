const express = require('express');
const router = express.Router();
const { proxyWebcams, proxyWebcamById } = require('../controllers/windyController');

// GET /api/v1/windy/webcams
router.get('/webcams', proxyWebcams);

// GET /api/v1/windy/webcams/:id
router.get('/webcams/:id', proxyWebcamById);

module.exports = router;
