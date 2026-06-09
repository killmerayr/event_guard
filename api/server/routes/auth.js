const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { verifyToken } = require('../middleware/authMiddleware');

// Public routes
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/refresh-token', authController.refreshToken);
router.post('/logout', authController.logout);
router.post('/verify-email', authController.verifyEmail);

// ДОБАВЛЕНО: Эндпоинты для двухфакторной аутентификации и повторной отправки кодов
router.post('/verify-login', authController.verifyLogin); 
router.post('/resend-code', authController.resendCode);

// Protected routes (Доступны любому вошедшему сотруднику)
router.get('/profile', verifyToken, authController.getProfile);
router.put('/profile', verifyToken, authController.updateProfile);
router.post('/change-password', verifyToken, authController.changePassword);

module.exports = router;