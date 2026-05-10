const express = require('express');
const router = express.Router();
const { query } = require('../../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { paginate } = require('../utils/pagination');

router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const { offset, limitNum } = paginate(page, limit);

    let whereClause = 'WHERE is_active = true';
    let params = [];

    if (search) {
      whereClause += ` AND (name ILIKE $1 OR address ILIKE $1)`;
      params.push(`%${search}%`);
    }

    const countResult = await query(`SELECT COUNT(*) FROM stores ${whereClause}`, params);
    const dataResult = await query(
      `SELECT id, name, address, city, state, latitude, longitude, allowed_radius_meters, region
       FROM stores ${whereClause}
       ORDER BY name ASC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limitNum, offset]
    );

    res.json({
      stores: dataResult.rows,
      total: parseInt(countResult.rows[0].count),
      page: parseInt(page),
      limit: limitNum,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const result = await query('SELECT * FROM stores WHERE id = $1', [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Store not found' });
    res.json({ store: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.post('/', authorize('admin', 'manager'), async (req, res, next) => {
  try {
    const { name, address, city, state, latitude, longitude, allowedRadiusMeters = 100, region } = req.body;

    const result = await query(
      `INSERT INTO stores (name, address, city, state, latitude, longitude, allowed_radius_meters, region)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [name, address, city, state, latitude, longitude, allowedRadiusMeters, region]
    );

    res.status(201).json({ store: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
