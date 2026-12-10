import express from 'express';
import pool from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.get('/', authenticateToken, async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 50;
  const offset = (page - 1) * limit;

  try {
    const [logs] = await pool.query(
      `SELECT al.*, u.full_name as changed_by_name
       FROM audit_log al
       LEFT JOIN user_profiles u ON al.changed_by = u.id
       ORDER BY al.changed_at DESC
       LIMIT ? OFFSET ?`,
      [limit, offset]
    );

    const [countResult] = await pool.query('SELECT COUNT(*) as total FROM audit_log');
    const total = countResult[0].total;

    logs.forEach(log => {
      if (log.old_values) log.old_values = JSON.parse(log.old_values);
      if (log.new_values) log.new_values = JSON.parse(log.new_values);
    });

    res.json({
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get audit log error:', error);
    res.status(500).json({ error: 'Failed to fetch audit log' });
  }
});

router.get('/table/:tableName', authenticateToken, async (req, res) => {
  try {
    const [logs] = await pool.query(
      `SELECT al.*, u.full_name as changed_by_name
       FROM audit_log al
       LEFT JOIN user_profiles u ON al.changed_by = u.id
       WHERE al.table_name = ?
       ORDER BY al.changed_at DESC
       LIMIT 100`,
      [req.params.tableName]
    );

    logs.forEach(log => {
      if (log.old_values) log.old_values = JSON.parse(log.old_values);
      if (log.new_values) log.new_values = JSON.parse(log.new_values);
    });

    res.json(logs);
  } catch (error) {
    console.error('Get table audit log error:', error);
    res.status(500).json({ error: 'Failed to fetch table audit log' });
  }
});

export default router;
