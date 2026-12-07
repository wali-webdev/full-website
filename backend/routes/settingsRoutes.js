const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/settingsController');
const { requireAdmin } = require('../middleware/authMiddleware');

router.get('/', ctrl.get);
router.put('/', requireAdmin, ctrl.update);

module.exports = router;