import express from 'express';
import pool from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.get('/pond/:pondId', authenticateToken, async (req, res) => {
  try {
    const [samples] = await pool.query(
      'SELECT * FROM sampling_sheets WHERE pond_id = ? ORDER BY sampling_date DESC',
      [req.params.pondId]
    );
    res.json(samples);
  } catch (error) {
    console.error('Get sampling error:', error);
    res.status(500).json({ error: 'Failed to fetch sampling data' });
  }
});

router.post('/', authenticateToken, async (req, res) => {
  const { pond_id, sampling_date, doc, sample_size, total_weight, average_body_weight, survival_count, survival_rate, feed_adjustment, notes } = req.body;

  try {
    const id = crypto.randomUUID();
    await pool.query(
      'INSERT INTO sampling_sheets (id, pond_id, sampling_date, doc, sample_size, total_weight, average_body_weight, survival_count, survival_rate, feed_adjustment, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, pond_id, sampling_date, doc, sample_size, total_weight, average_body_weight || null, survival_count || null, survival_rate || null, feed_adjustment || null, notes || null]
    );

    const [newSample] = await pool.query('SELECT * FROM sampling_sheets WHERE id = ?', [id]);
    res.status(201).json(newSample[0]);
  } catch (error) {
    console.error('Create sampling error:', error);
    res.status(500).json({ error: 'Failed to create sampling record' });
  }
});

router.put('/:id', authenticateToken, async (req, res) => {
  const { sampling_date, doc, sample_size, total_weight, average_body_weight, survival_count, survival_rate, feed_adjustment, notes } = req.body;

  try {
    await pool.query(
      'UPDATE sampling_sheets SET sampling_date = ?, doc = ?, sample_size = ?, total_weight = ?, average_body_weight = ?, survival_count = ?, survival_rate = ?, feed_adjustment = ?, notes = ? WHERE id = ?',
      [sampling_date, doc, sample_size, total_weight, average_body_weight, survival_count, survival_rate, feed_adjustment, notes, req.params.id]
    );

    const [updated] = await pool.query('SELECT * FROM sampling_sheets WHERE id = ?', [req.params.id]);
    res.json(updated[0]);
  } catch (error) {
    console.error('Update sampling error:', error);
    res.status(500).json({ error: 'Failed to update sampling record' });
  }
});

router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    await pool.query('DELETE FROM sampling_sheets WHERE id = ?', [req.params.id]);
    res.json({ message: 'Sampling record deleted successfully' });
  } catch (error) {
    console.error('Delete sampling error:', error);
    res.status(500).json({ error: 'Failed to delete sampling record' });
  }
});

export default router;
