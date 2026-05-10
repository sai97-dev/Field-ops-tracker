const express = require('express');
const router = express.Router();
const { login, refreshToken, logout, getProfile } = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');

router.post('/login', login);
router.post('/refresh', refreshToken);
router.post('/logout', authenticate, logout);
router.get('/me', authenticate, getProfile);

module.exports = router;
