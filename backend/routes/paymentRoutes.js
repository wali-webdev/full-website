const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/paymentController');
const { requireAdmin } = require('../middleware/authMiddleware');
const { upload } = require('../utils/upload');

// Public — customer uploads receipt after order creation
router.post('/:orderId/upload', upload.single('receipt'), ctrl.uploadProof);

// Admin — generate signed URL for viewing
router.get('/:proofId/signed-url', requireAdmin, ctrl.signedUrl);

module.exports = router;