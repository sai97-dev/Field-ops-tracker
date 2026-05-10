const express = require('express');
const router = express.Router();
const { checkIn, checkOut, getVisits, getVisitById } = require('../controllers/visitController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

router.post('/check-in', authorize('agent', 'manager'), checkIn);
router.put('/:visitId/check-out', authorize('agent', 'manager'), checkOut);
router.get('/', authorize('admin', 'manager', 'agent'), getVisits);
router.get('/:id', authorize('admin', 'manager', 'agent'), getVisitById);

module.exports = router;
