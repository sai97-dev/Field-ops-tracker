const express = require('express');
const router = express.Router();
const { getOverview, getVisitTrend, getComplianceReport } = require('../controllers/dashboardController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate, authorize('admin', 'manager'));

router.get('/overview', getOverview);
router.get('/trend', getVisitTrend);
router.get('/compliance', getComplianceReport);

module.exports = router;
