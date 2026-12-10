import express from 'express';
import pool from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.get('/pond/:pondId', authenticateToken, async (req, res) => {
  try {
    const [feeds] = await pool.query(
      'SELECT * FROM feed_management WHERE pond_id = ? ORDER BY feeding_date DESC',
      [req.params.pondId]
    );
    res.json(feeds);
  } catch (error) {
    console.error('Get feed management error:', error);
    res.status(500).json({ error: 'Failed to fetch feed management data' });
  }
});

router.post('/', authenticateToken, async (req, res) => {
  const { pond_id, feeding_date, doc, feed_type, quantity_kg, feeding_times, check_tray, notes } = req.body;

  try {
    const id = crypto.randomUUID();
    await pool.query(
      'INSERT INTO feed_management (id, pond_id, feeding_date, doc, feed_type, quantity_kg, feeding_times, check_tray, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, pond_id, feeding_date, doc, feed_type || null, quantity_kg, feeding_times || 4, check_tray || false, notes || null]
    );

    const [newFeed] = await pool.query('SELECT * FROM feed_management WHERE id = ?', [id]);
    res.status(201).json(newFeed[0]);
  } catch (error) {
    console.error('Create feed management error:', error);
    res.status(500).json({ error: 'Failed to create feed management record' });
  }
});

router.put('/:id', authenticateToken, async (req, res) => {
  const { feeding_date, doc, feed_type, quantity_kg, feeding_times, check_tray, notes } = req.body;

  try {
    await pool.query(
      'UPDATE feed_management SET feeding_date = ?, doc = ?, feed_type = ?, quantity_kg = ?, feeding_times = ?, check_tray = ?, notes = ? WHERE id = ?',
      [feeding_date, doc, feed_type, quantity_kg, feeding_times, check_tray, notes, req.params.id]
    );

    const [updated] = await pool.query('SELECT * FROM feed_management WHERE id = ?', [req.params.id]);
    res.json(updated[0]);
  } catch (error) {
    console.error('Update feed management error:', error);
    res.status(500).json({ error: 'Failed to update feed management record' });
  }
});

router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    await pool.query('DELETE FROM feed_management WHERE id = ?', [req.params.id]);
    res.json({ message: 'Feed management record deleted successfully' });
  } catch (error) {
    console.error('Delete feed management error:', error);
    res.status(500).json({ error: 'Failed to delete feed management record' });
  }
});

export default router;
