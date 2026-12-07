const express = require('express');
const router = express.Router();
const auth = require('../controllers/authController');
const { requireAdmin } = require('../middleware/authMiddleware');

router.post('/login', auth.login);
router.get('/me', requireAdmin, auth.me);

module.exports = router;