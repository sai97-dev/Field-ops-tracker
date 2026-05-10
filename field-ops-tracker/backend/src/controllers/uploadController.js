const multer = require('multer');
const { uploadToBlob } = require('../../config/azureStorage');
const { query } = require('../../config/database');
const logger = require('../utils/logger');

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG, PNG, and WebP images are allowed'));
    }
  },
});

async function uploadVisitPhoto(req, res, next) {
  try {
    const { visitId } = req.params;
    const { caption, shelfSection } = req.body;

    const visitCheck = await query(
      `SELECT v.id FROM store_visits v 
       WHERE v.id = $1 AND v.agent_id = $2 AND v.status = 'checked_in'`,
      [visitId, req.user.id]
    );

    if (!visitCheck.rows.length) {
      return res.status(404).json({ error: 'Active visit not found or access denied' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const { blobName, url } = await uploadToBlob(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype
    );

    const result = await query(
      `INSERT INTO visit_photos (visit_id, blob_name, url, caption, shelf_section, uploaded_by, file_size, mime_type)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [visitId, blobName, url, caption, shelfSection, req.user.id, req.file.size, req.file.mimetype]
    );

    logger.info(`Photo uploaded for visit ${visitId} by agent ${req.user.id}`);
    res.status(201).json({ photo: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

module.exports = { upload, uploadVisitPhoto };
