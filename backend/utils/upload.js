const multer = require('multer');

const ALLOWED_MIMES = ['image/jpeg','image/png','image/webp','image/jpg'];
const MAX_SIZE = 5 * 1024 * 1024; // 5MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIMES.includes(file.mimetype)) {
      return cb(new Error('Only JPG, PNG, or WebP files are allowed'));
    }
    cb(null, true);
  }
});

module.exports = { upload, ALLOWED_MIMES, MAX_SIZE };