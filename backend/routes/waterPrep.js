import express from 'express';
import pool from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.get('/pond/:pondId', authenticateToken, async (req, res) => {
  try {
    const [preps] = await pool.query(
      'SELECT * FROM water_preparation WHERE pond_id = ? ORDER BY preparation_date DESC',
      [req.params.pondId]
    );
    res.json(preps);
  } catch (error) {
    console.error('Get water prep error:', error);
    res.status(500).json({ error: 'Failed to fetch water preparation data' });
  }
});

router.post('/', authenticateToken, async (req, res) => {
  const { pond_id, preparation_date, chlorination_done, ph_adjustment_done, salinity_adjustment_done, probiotics_done, done, notes } = req.body;

  try {
    const id = crypto.randomUUID();
    await pool.query(
      'INSERT INTO water_preparation (id, pond_id, preparation_date, chlorination_done, ph_adjustment_done, salinity_adjustment_done, probiotics_done, done, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, pond_id, preparation_date, chlorination_done || false, ph_adjustment_done || false, salinity_adjustment_done || false, probiotics_done || false, done || false, notes || null]
    );

    const [newPrep] = await pool.query('SELECT * FROM water_preparation WHERE id = ?', [id]);
    res.status(201).json(newPrep[0]);
  } catch (error) {
    console.error('Create water prep error:', error);
    res.status(500).json({ error: 'Failed to create water preparation record' });
  }
});

router.put('/:id', authenticateToken, async (req, res) => {
  const { preparation_date, chlorination_done, ph_adjustment_done, salinity_adjustment_done, probiotics_done, done, notes } = req.body;

  try {
    await pool.query(
      'UPDATE water_preparation SET preparation_date = ?, chlorination_done = ?, ph_adjustment_done = ?, salinity_adjustment_done = ?, probiotics_done = ?, done = ?, notes = ? WHERE id = ?',
      [preparation_date, chlorination_done, ph_adjustment_done, salinity_adjustment_done, probiotics_done, done, notes, req.params.id]
    );

    const [updated] = await pool.query('SELECT * FROM water_preparation WHERE id = ?', [req.params.id]);
    res.json(updated[0]);
  } catch (error) {
    console.error('Update water prep error:', error);
    res.status(500).json({ error: 'Failed to update water preparation record' });
  }
});

router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    await pool.query('DELETE FROM water_preparation WHERE id = ?', [req.params.id]);
    res.json({ message: 'Water preparation record deleted successfully' });
  } catch (error) {
    console.error('Delete water prep error:', error);
    res.status(500).json({ error: 'Failed to delete water preparation record' });
  }
});

export default router;
