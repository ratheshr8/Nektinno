import express from 'express';
import pool from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.get('/pond/:pondId', authenticateToken, async (req, res) => {
  try {
    const [survival] = await pool.query(
      'SELECT * FROM pl_survival WHERE pond_id = ? ORDER BY check_date DESC',
      [req.params.pondId]
    );
    res.json(survival);
  } catch (error) {
    console.error('Get PL survival error:', error);
    res.status(500).json({ error: 'Failed to fetch PL survival data' });
  }
});

router.post('/', authenticateToken, async (req, res) => {
  const { pond_id, check_date, hatchery_name, sample_size, surviving_count, survival_percentage, notes } = req.body;

  try {
    const id = crypto.randomUUID();
    await pool.query(
      'INSERT INTO pl_survival (id, pond_id, check_date, hatchery_name, sample_size, surviving_count, survival_percentage, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [id, pond_id, check_date, hatchery_name || null, sample_size || null, surviving_count || null, survival_percentage || null, notes || null]
    );

    const [newRecord] = await pool.query('SELECT * FROM pl_survival WHERE id = ?', [id]);
    res.status(201).json(newRecord[0]);
  } catch (error) {
    console.error('Create PL survival error:', error);
    res.status(500).json({ error: 'Failed to create PL survival record' });
  }
});

router.put('/:id', authenticateToken, async (req, res) => {
  const { check_date, hatchery_name, sample_size, surviving_count, survival_percentage, notes } = req.body;

  try {
    await pool.query(
      'UPDATE pl_survival SET check_date = ?, hatchery_name = ?, sample_size = ?, surviving_count = ?, survival_percentage = ?, notes = ? WHERE id = ?',
      [check_date, hatchery_name, sample_size, surviving_count, survival_percentage, notes, req.params.id]
    );

    const [updated] = await pool.query('SELECT * FROM pl_survival WHERE id = ?', [req.params.id]);
    res.json(updated[0]);
  } catch (error) {
    console.error('Update PL survival error:', error);
    res.status(500).json({ error: 'Failed to update PL survival record' });
  }
});

router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    await pool.query('DELETE FROM pl_survival WHERE id = ?', [req.params.id]);
    res.json({ message: 'PL survival record deleted successfully' });
  } catch (error) {
    console.error('Delete PL survival error:', error);
    res.status(500).json({ error: 'Failed to delete PL survival record' });
  }
});

export default router;
