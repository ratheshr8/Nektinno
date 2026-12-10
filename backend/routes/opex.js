import express from 'express';
import pool from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.get('/pond/:pondId', authenticateToken, async (req, res) => {
  try {
    const [opex] = await pool.query(
      'SELECT * FROM opex WHERE pond_id = ? ORDER BY date DESC',
      [req.params.pondId]
    );
    res.json(opex);
  } catch (error) {
    console.error('Get OPEX error:', error);
    res.status(500).json({ error: 'Failed to fetch OPEX data' });
  }
});

router.post('/', authenticateToken, async (req, res) => {
  const { pond_id, date, category, description, amount } = req.body;

  try {
    const id = crypto.randomUUID();
    await pool.query(
      'INSERT INTO opex (id, pond_id, date, category, description, amount) VALUES (?, ?, ?, ?, ?, ?)',
      [id, pond_id, date, category, description || null, amount]
    );

    const [newOpex] = await pool.query('SELECT * FROM opex WHERE id = ?', [id]);
    res.status(201).json(newOpex[0]);
  } catch (error) {
    console.error('Create OPEX error:', error);
    res.status(500).json({ error: 'Failed to create OPEX record' });
  }
});

router.put('/:id', authenticateToken, async (req, res) => {
  const { date, category, description, amount } = req.body;

  try {
    await pool.query(
      'UPDATE opex SET date = ?, category = ?, description = ?, amount = ? WHERE id = ?',
      [date, category, description, amount, req.params.id]
    );

    const [updated] = await pool.query('SELECT * FROM opex WHERE id = ?', [req.params.id]);
    res.json(updated[0]);
  } catch (error) {
    console.error('Update OPEX error:', error);
    res.status(500).json({ error: 'Failed to update OPEX record' });
  }
});

router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    await pool.query('DELETE FROM opex WHERE id = ?', [req.params.id]);
    res.json({ message: 'OPEX record deleted successfully' });
  } catch (error) {
    console.error('Delete OPEX error:', error);
    res.status(500).json({ error: 'Failed to delete OPEX record' });
  }
});

export default router;
