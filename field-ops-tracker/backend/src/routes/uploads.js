const express = require('express');
const router = express.Router();
const { upload, uploadVisitPhoto } = require('../controllers/uploadController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

router.post(
  '/visits/:visitId/photos',
  authorize('agent', 'manager'),
  upload.single('photo'),
  uploadVisitPhoto
);

module.exports = router;
