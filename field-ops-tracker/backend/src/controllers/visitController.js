const { query, getClient } = require('../../config/database');
const { deleteCache } = require('../../config/redis');
const locationService = require('../services/locationService');
const logger = require('../utils/logger');
const { paginate } = require('../utils/pagination');

async function checkIn(req, res, next) {
  const client = await getClient();
  try {
    const { storeId, latitude, longitude, notes } = req.body;
    const agentId = req.user.id;

    const storeResult = await client.query(
      'SELECT id, name, latitude, longitude, allowed_radius_meters FROM stores WHERE id = $1 AND is_active = true',
      [storeId]
    );

    if (!storeResult.rows.length) {
      return res.status(404).json({ error: 'Store not found' });
    }

    const store = storeResult.rows[0];
    const distanceMeters = locationService.calculateDistance(
      { lat: latitude, lng: longitude },
      { lat: store.latitude, lng: store.longitude }
    );

    if (distanceMeters > store.allowed_radius_meters) {
      return res.status(400).json({
        error: 'Location validation failed',
        message: `You are ${Math.round(distanceMeters)}m from ${store.name}. Must be within ${store.allowed_radius_meters}m.`,
        distance: Math.round(distanceMeters),
      });
    }

    const existingVisit = await client.query(
      `SELECT id FROM store_visits 
       WHERE agent_id = $1 AND store_id = $2 AND status = 'checked_in'`,
      [agentId, storeId]
    );

    if (existingVisit.rows.length) {
      return res.status(409).json({ error: 'Already checked in to this store' });
    }

    await client.query('BEGIN');

    const visitResult = await client.query(
      `INSERT INTO store_visits (agent_id, store_id, check_in_time, check_in_lat, check_in_lng, status, notes)
       VALUES ($1, $2, NOW(), $3, $4, 'checked_in', $5)
       RETURNING *`,
      [agentId, storeId, latitude, longitude, notes]
    );

    await client.query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, metadata)
       VALUES ($1, 'CHECK_IN', 'store_visit', $2, $3)`,
      [agentId, visitResult.rows[0].id, JSON.stringify({ storeId, distanceMeters })]
    );

    await client.query('COMMIT');
    await deleteCache(`dashboard:overview`);

    logger.info(`Agent ${agentId} checked in to store ${storeId}`);
    res.status(201).json({ visit: visitResult.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

async function checkOut(req, res, next) {
  const client = await getClient();
  try {
    const { visitId } = req.params;
    const { latitude, longitude, notes } = req.body;
    const agentId = req.user.id;

    const visitResult = await client.query(
      `SELECT v.*, s.name as store_name 
       FROM store_visits v 
       JOIN stores s ON v.store_id = s.id
       WHERE v.id = $1 AND v.agent_id = $2 AND v.status = 'checked_in'`,
      [visitId, agentId]
    );

    if (!visitResult.rows.length) {
      return res.status(404).json({ error: 'Active visit not found' });
    }

    await client.query('BEGIN');

    const updatedVisit = await client.query(
      `UPDATE store_visits
       SET check_out_time = NOW(), check_out_lat = $1, check_out_lng = $2, 
           status = 'completed', checkout_notes = $3,
           duration_minutes = EXTRACT(EPOCH FROM (NOW() - check_in_time)) / 60
       WHERE id = $4
       RETURNING *`,
      [latitude, longitude, notes, visitId]
    );

    await client.query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, metadata)
       VALUES ($1, 'CHECK_OUT', 'store_visit', $2, $3)`,
      [agentId, visitId, JSON.stringify({ latitude, longitude })]
    );

    await client.query('COMMIT');
    await deleteCache(`dashboard:overview`);

    res.json({ visit: updatedVisit.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

async function getVisits(req, res, next) {
  try {
    const { storeId, agentId, status, startDate, endDate, page = 1, limit = 20 } = req.query;
    const { offset, limitNum } = paginate(page, limit);

    let whereConditions = [];
    let params = [];
    let paramIndex = 1;

    if (storeId) {
      whereConditions.push(`v.store_id = $${paramIndex++}`);
      params.push(storeId);
    }
    if (agentId) {
      whereConditions.push(`v.agent_id = $${paramIndex++}`);
      params.push(agentId);
    }
    if (status) {
      whereConditions.push(`v.status = $${paramIndex++}`);
      params.push(status);
    }
    if (startDate) {
      whereConditions.push(`v.check_in_time >= $${paramIndex++}`);
      params.push(startDate);
    }
    if (endDate) {
      whereConditions.push(`v.check_in_time <= $${paramIndex++}`);
      params.push(endDate);
    }

    if (req.user.role === 'agent') {
      whereConditions.push(`v.agent_id = $${paramIndex++}`);
      params.push(req.user.id);
    }

    const whereClause = whereConditions.length
      ? `WHERE ${whereConditions.join(' AND ')}`
      : '';

    const countResult = await query(
      `SELECT COUNT(*) FROM store_visits v ${whereClause}`,
      params
    );

    const dataResult = await query(
      `SELECT v.*, 
              u.name as agent_name, 
              s.name as store_name, s.address as store_address
       FROM store_visits v
       JOIN users u ON v.agent_id = u.id
       JOIN stores s ON v.store_id = s.id
       ${whereClause}
       ORDER BY v.check_in_time DESC
       LIMIT $${paramIndex++} OFFSET $${paramIndex}`,
      [...params, limitNum, offset]
    );

    res.json({
      visits: dataResult.rows,
      total: parseInt(countResult.rows[0].count),
      page: parseInt(page),
      limit: limitNum,
    });
  } catch (err) {
    next(err);
  }
}

async function getVisitById(req, res, next) {
  try {
    const result = await query(
      `SELECT v.*, 
              u.name as agent_name, u.email as agent_email,
              s.name as store_name, s.address as store_address
       FROM store_visits v
       JOIN users u ON v.agent_id = u.id
       JOIN stores s ON v.store_id = s.id
       WHERE v.id = $1`,
      [req.params.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ error: 'Visit not found' });
    }

    const visit = result.rows[0];
    if (req.user.role === 'agent' && visit.agent_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const photos = await query(
      'SELECT * FROM visit_photos WHERE visit_id = $1 ORDER BY uploaded_at ASC',
      [req.params.id]
    );

    const tasks = await query(
      'SELECT * FROM visit_tasks WHERE visit_id = $1 ORDER BY created_at ASC',
      [req.params.id]
    );

    res.json({ visit, photos: photos.rows, tasks: tasks.rows });
  } catch (err) {
    next(err);
  }
}

module.exports = { checkIn, checkOut, getVisits, getVisitById };
