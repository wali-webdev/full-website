const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/orderController');
const { requireAdmin } = require('../middleware/authMiddleware');

// Public
router.post('/', ctrl.create);
router.post('/track', ctrl.track);

// Admin
router.get('/', requireAdmin, ctrl.adminList);
router.get('/stats/overview', requireAdmin, ctrl.stats);
router.get('/:id', requireAdmin, ctrl.adminDetail);
router.put('/:id/status', requireAdmin, ctrl.updateStatus);

module.exports = router;