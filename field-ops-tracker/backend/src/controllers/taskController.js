const { query, getClient } = require('../../config/database');
const { deleteCache } = require('../../config/redis');
const logger = require('../utils/logger');
const { paginate } = require('../utils/pagination');

async function getTasks(req, res, next) {
  try {
    const { visitId, status, page = 1, limit = 20 } = req.query;
    const { offset, limitNum } = paginate(page, limit);

    let whereConditions = [];
    let params = [];
    let paramIndex = 1;

    if (visitId) {
      whereConditions.push(`t.visit_id = $${paramIndex++}`);
      params.push(visitId);
    }
    if (status) {
      whereConditions.push(`t.status = $${paramIndex++}`);
      params.push(status);
    }
    if (req.user.role === 'agent') {
      whereConditions.push(`v.agent_id = $${paramIndex++}`);
      params.push(req.user.id);
    }

    const whereClause = whereConditions.length
      ? `WHERE ${whereConditions.join(' AND ')}`
      : '';

    const countResult = await query(
      `SELECT COUNT(*) FROM visit_tasks t
       LEFT JOIN store_visits v ON t.visit_id = v.id
       ${whereClause}`,
      params
    );

    const dataResult = await query(
      `SELECT t.*, v.store_id, s.name as store_name, u.name as agent_name
       FROM visit_tasks t
       LEFT JOIN store_visits v ON t.visit_id = v.id
       LEFT JOIN stores s ON v.store_id = s.id
       LEFT JOIN users u ON v.agent_id = u.id
       ${whereClause}
       ORDER BY t.created_at DESC
       LIMIT $${paramIndex++} OFFSET $${paramIndex}`,
      [...params, limitNum, offset]
    );

    res.json({
      tasks: dataResult.rows,
      total: parseInt(countResult.rows[0].count),
      page: parseInt(page),
      limit: limitNum,
    });
  } catch (err) {
    next(err);
  }
}

async function createTask(req, res, next) {
  try {
    const { visitId, title, description, priority = 'medium' } = req.body;

    const visitCheck = await query(
      'SELECT id FROM store_visits WHERE id = $1 AND status = $2',
      [visitId, 'checked_in']
    );

    if (!visitCheck.rows.length) {
      return res.status(404).json({ error: 'Active visit not found' });
    }

    const result = await query(
      `INSERT INTO visit_tasks (visit_id, title, description, priority, status, created_by)
       VALUES ($1, $2, $3, $4, 'pending', $5)
       RETURNING *`,
      [visitId, title, description, priority, req.user.id]
    );

    res.status(201).json({ task: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

async function updateTaskStatus(req, res, next) {
  const client = await getClient();
  try {
    const { taskId } = req.params;
    const { status, completionNotes } = req.body;

    const validStatuses = ['pending', 'in_progress', 'completed', 'skipped'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }

    const taskResult = await client.query(
      `SELECT t.*, v.agent_id 
       FROM visit_tasks t 
       JOIN store_visits v ON t.visit_id = v.id
       WHERE t.id = $1`,
      [taskId]
    );

    if (!taskResult.rows.length) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const task = taskResult.rows[0];
    if (req.user.role === 'agent' && task.agent_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await client.query('BEGIN');

    const updated = await client.query(
      `UPDATE visit_tasks
       SET status = $1, 
           completion_notes = $2, 
           completed_at = ${status === 'completed' ? 'NOW()' : 'NULL'},
           updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [status, completionNotes, taskId]
    );

    await client.query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, metadata)
       VALUES ($1, 'TASK_STATUS_UPDATE', 'visit_task', $2, $3)`,
      [req.user.id, taskId, JSON.stringify({ previousStatus: task.status, newStatus: status })]
    );

    await client.query('COMMIT');
    await deleteCache('dashboard:overview');

    res.json({ task: updated.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

module.exports = { getTasks, createTask, updateTaskStatus };
