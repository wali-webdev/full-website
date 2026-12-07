const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/productController');
const { requireAdmin } = require('../middleware/authMiddleware');
const { upload } = require('../utils/upload');

// Public
router.get('/', ctrl.list);
router.get('/admin', requireAdmin, ctrl.adminList);
router.get('/admin/:id', requireAdmin, ctrl.adminDetail);
router.get('/:id', ctrl.detail);

// Admin
router.post('/', requireAdmin, ctrl.create);
router.put('/:id', requireAdmin, ctrl.update);
router.delete('/:id', requireAdmin, ctrl.remove);
router.post('/:id/images', requireAdmin, upload.single('image'), ctrl.uploadImage);
router.delete('/images/:imageId', requireAdmin, ctrl.removeImage);

module.exports = router;