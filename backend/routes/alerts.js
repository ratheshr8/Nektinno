import express from 'express';
import pool from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.get('/', authenticateToken, async (req, res) => {
  try {
    const [alerts] = await pool.query(
      'SELECT a.*, p.name as pond_name FROM alerts a LEFT JOIN ponds p ON a.pond_id = p.id WHERE a.user_id = ? ORDER BY a.created_at DESC',
      [req.user.id]
    );
    res.json(alerts);
  } catch (error) {
    console.error('Get alerts error:', error);
    res.status(500).json({ error: 'Failed to fetch alerts' });
  }
});

router.get('/count', authenticateToken, async (req, res) => {
  try {
    const [result] = await pool.query(
      "SELECT COUNT(*) as count FROM alerts WHERE user_id = ? AND status = 'new'",
      [req.user.id]
    );
    res.json({ count: result[0].count });
  } catch (error) {
    console.error('Get alert count error:', error);
    res.status(500).json({ error: 'Failed to fetch alert count' });
  }
});

router.put('/:id/status', authenticateToken, async (req, res) => {
  const { status } = req.body;

  try {
    await pool.query(
      'UPDATE alerts SET status = ? WHERE id = ? AND user_id = ?',
      [status, req.params.id, req.user.id]
    );

    const [updated] = await pool.query('SELECT * FROM alerts WHERE id = ?', [req.params.id]);
    res.json(updated[0]);
  } catch (error) {
    console.error('Update alert error:', error);
    res.status(500).json({ error: 'Failed to update alert' });
  }
});

router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    await pool.query('DELETE FROM alerts WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ message: 'Alert deleted successfully' });
  } catch (error) {
    console.error('Delete alert error:', error);
    res.status(500).json({ error: 'Failed to delete alert' });
  }
});

export default router;
