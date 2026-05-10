const express = require('express');
const router = express.Router();
const { getTasks, createTask, updateTaskStatus } = require('../controllers/taskController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

router.get('/', getTasks);
router.post('/', authorize('agent', 'manager', 'admin'), createTask);
router.patch('/:taskId/status', authorize('agent', 'manager', 'admin'), updateTaskStatus);

module.exports = router;
