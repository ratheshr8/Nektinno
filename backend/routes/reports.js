import express from 'express';
import pool from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.get('/dashboard', authenticateToken, async (req, res) => {
  try {
    const [pondCount] = await pool.query('SELECT COUNT(*) as count FROM ponds');
    const [activeCount] = await pool.query("SELECT COUNT(*) as count FROM ponds WHERE status = 'active'");
    const [alertCount] = await pool.query("SELECT COUNT(*) as count FROM alerts WHERE user_id = ? AND status = 'new'", [req.user.id]);
    const [recentSampling] = await pool.query('SELECT * FROM sampling_sheets ORDER BY sampling_date DESC LIMIT 5');

    res.json({
      totalPonds: pondCount[0].count,
      activePonds: activeCount[0].count,
      newAlerts: alertCount[0].count,
      recentSampling: recentSampling
    });
  } catch (error) {
    console.error('Get dashboard error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

router.get('/pond/:pondId/summary', authenticateToken, async (req, res) => {
  try {
    const [pond] = await pool.query('SELECT * FROM ponds WHERE id = ?', [req.params.pondId]);
    const [waterQuality] = await pool.query('SELECT * FROM water_quality_tests WHERE pond_id = ? ORDER BY test_date DESC LIMIT 10', [req.params.pondId]);
    const [sampling] = await pool.query('SELECT * FROM sampling_sheets WHERE pond_id = ? ORDER BY sampling_date DESC LIMIT 10', [req.params.pondId]);
    const [feed] = await pool.query('SELECT * FROM feed_management WHERE pond_id = ? ORDER BY feeding_date DESC LIMIT 10', [req.params.pondId]);

    res.json({
      pond: pond[0],
      waterQuality,
      sampling,
      feed
    });
  } catch (error) {
    console.error('Get pond summary error:', error);
    res.status(500).json({ error: 'Failed to fetch pond summary' });
  }
});

export default router;
