import express from 'express';
import pool from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.get('/pond/:pondId', authenticateToken, async (req, res) => {
  try {
    const [preps] = await pool.query(
      'SELECT * FROM pond_preparation WHERE pond_id = ? ORDER BY preparation_date DESC',
      [req.params.pondId]
    );
    res.json(preps);
  } catch (error) {
    console.error('Get pond prep error:', error);
    res.status(500).json({ error: 'Failed to fetch pond preparation data' });
  }
});

router.post('/', authenticateToken, async (req, res) => {
  const { pond_id, preparation_date, cleaning_done, liming_done, fertilization_done, water_filling_done, biosecurity_done, done, notes } = req.body;

  try {
    const id = crypto.randomUUID();
    await pool.query(
      'INSERT INTO pond_preparation (id, pond_id, preparation_date, cleaning_done, liming_done, fertilization_done, water_filling_done, biosecurity_done, done, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, pond_id, preparation_date, cleaning_done || false, liming_done || false, fertilization_done || false, water_filling_done || false, biosecurity_done || false, done || false, notes || null]
    );

    const [newPrep] = await pool.query('SELECT * FROM pond_preparation WHERE id = ?', [id]);
    res.status(201).json(newPrep[0]);
  } catch (error) {
    console.error('Create pond prep error:', error);
    res.status(500).json({ error: 'Failed to create pond preparation record' });
  }
});

router.put('/:id', authenticateToken, async (req, res) => {
  const { preparation_date, cleaning_done, liming_done, fertilization_done, water_filling_done, biosecurity_done, done, notes } = req.body;

  try {
    await pool.query(
      'UPDATE pond_preparation SET preparation_date = ?, cleaning_done = ?, liming_done = ?, fertilization_done = ?, water_filling_done = ?, biosecurity_done = ?, done = ?, notes = ? WHERE id = ?',
      [preparation_date, cleaning_done, liming_done, fertilization_done, water_filling_done, biosecurity_done, done, notes, req.params.id]
    );

    const [updated] = await pool.query('SELECT * FROM pond_preparation WHERE id = ?', [req.params.id]);
    res.json(updated[0]);
  } catch (error) {
    console.error('Update pond prep error:', error);
    res.status(500).json({ error: 'Failed to update pond preparation record' });
  }
});

router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    await pool.query('DELETE FROM pond_preparation WHERE id = ?', [req.params.id]);
    res.json({ message: 'Pond preparation record deleted successfully' });
  } catch (error) {
    console.error('Delete pond prep error:', error);
    res.status(500).json({ error: 'Failed to delete pond preparation record' });
  }
});

export default router;
