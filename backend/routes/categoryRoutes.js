const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/categoryController');
const { requireAdmin } = require('../middleware/authMiddleware');

router.get('/', ctrl.list);
router.post('/', requireAdmin, ctrl.create);
router.put('/:id', requireAdmin, ctrl.update);
router.delete('/:id', requireAdmin, ctrl.remove);

module.exports = router;