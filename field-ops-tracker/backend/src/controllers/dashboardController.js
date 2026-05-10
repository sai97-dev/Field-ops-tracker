const { query } = require('../../config/database');
const { getCache, setCache } = require('../../config/redis');

async function getOverview(req, res, next) {
  try {
    const cacheKey = 'dashboard:overview';
    const cached = await getCache(cacheKey);
    if (cached) return res.json(cached);

    const today = new Date().toISOString().split('T')[0];

    const [
      activeVisits,
      todayVisits,
      taskCompletion,
      topStores,
      agentActivity,
    ] = await Promise.all([
      query(`SELECT COUNT(*) FROM store_visits WHERE status = 'checked_in'`),
      query(`SELECT COUNT(*) FROM store_visits WHERE DATE(check_in_time) = $1`, [today]),
      query(`
        SELECT 
          COUNT(*) FILTER (WHERE status = 'completed') as completed,
          COUNT(*) FILTER (WHERE status = 'pending') as pending,
          COUNT(*) FILTER (WHERE status = 'in_progress') as in_progress,
          COUNT(*) FILTER (WHERE status = 'skipped') as skipped
        FROM visit_tasks
        WHERE DATE(created_at) = $1
      `, [today]),
      query(`
        SELECT s.name, s.id, COUNT(v.id) as visit_count
        FROM stores s
        LEFT JOIN store_visits v ON s.id = v.store_id AND DATE(v.check_in_time) >= NOW() - INTERVAL '7 days'
        GROUP BY s.id, s.name
        ORDER BY visit_count DESC
        LIMIT 5
      `),
      query(`
        SELECT u.name, u.id,
               COUNT(v.id) as visits_today,
               ROUND(AVG(v.duration_minutes)) as avg_duration
        FROM users u
        LEFT JOIN store_visits v ON u.id = v.agent_id AND DATE(v.check_in_time) = $1
        WHERE u.role = 'agent' AND u.is_active = true
        GROUP BY u.id, u.name
        ORDER BY visits_today DESC
        LIMIT 10
      `, [today]),
    ]);

    const overview = {
      activeVisits: parseInt(activeVisits.rows[0].count),
      todayVisits: parseInt(todayVisits.rows[0].count),
      tasks: taskCompletion.rows[0],
      topStores: topStores.rows,
      agentActivity: agentActivity.rows,
      generatedAt: new Date().toISOString(),
    };

    await setCache(cacheKey, overview, 60);
    res.json(overview);
  } catch (err) {
    next(err);
  }
}

async function getVisitTrend(req, res, next) {
  try {
    const { days = 30 } = req.query;

    const result = await query(`
      SELECT 
        DATE(check_in_time) as date,
        COUNT(*) as total_visits,
        COUNT(*) FILTER (WHERE status = 'completed') as completed,
        ROUND(AVG(duration_minutes)) as avg_duration
      FROM store_visits
      WHERE check_in_time >= NOW() - INTERVAL '${parseInt(days)} days'
      GROUP BY DATE(check_in_time)
      ORDER BY date ASC
    `);

    res.json({ trend: result.rows });
  } catch (err) {
    next(err);
  }
}

async function getComplianceReport(req, res, next) {
  try {
    const { startDate, endDate } = req.query;

    const result = await query(`
      SELECT 
        u.name as agent_name,
        u.id as agent_id,
        COUNT(v.id) as total_visits,
        COUNT(v.id) FILTER (WHERE v.status = 'completed') as completed_visits,
        ROUND(
          100.0 * COUNT(v.id) FILTER (WHERE v.status = 'completed') / NULLIF(COUNT(v.id), 0), 1
        ) as completion_rate,
        ROUND(AVG(v.duration_minutes)) as avg_visit_duration
      FROM users u
      LEFT JOIN store_visits v ON u.id = v.agent_id
        AND v.check_in_time BETWEEN $1 AND $2
      WHERE u.role = 'agent' AND u.is_active = true
      GROUP BY u.id, u.name
      ORDER BY completion_rate DESC
    `, [startDate, endDate]);

    res.json({ report: result.rows });
  } catch (err) {
    next(err);
  }
}

module.exports = { getOverview, getVisitTrend, getComplianceReport };
