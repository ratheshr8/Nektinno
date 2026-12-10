import express from 'express';
import pool from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.get('/pond/:pondId', authenticateToken, async (req, res) => {
  try {
    const [selections] = await pool.query(
      'SELECT * FROM seed_selections WHERE pond_id = ? ORDER BY date_of_stocking DESC',
      [req.params.pondId]
    );
    res.json(selections);
  } catch (error) {
    console.error('Get seed selections error:', error);
    res.status(500).json({ error: 'Failed to fetch seed selections' });
  }
});

router.post('/', authenticateToken, async (req, res) => {
  const { pond_id, supplier, seed_quality, date_of_stocking, quantity, price_per_thousand, total_cost, notes } = req.body;

  try {
    const id = crypto.randomUUID();
    await pool.query(
      'INSERT INTO seed_selections (id, pond_id, supplier, seed_quality, date_of_stocking, quantity, price_per_thousand, total_cost, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, pond_id, supplier, seed_quality || null, date_of_stocking || null, quantity || null, price_per_thousand || null, total_cost || null, notes || null]
    );

    const [newSelection] = await pool.query('SELECT * FROM seed_selections WHERE id = ?', [id]);
    res.status(201).json(newSelection[0]);
  } catch (error) {
    console.error('Create seed selection error:', error);
    res.status(500).json({ error: 'Failed to create seed selection record' });
  }
});

router.put('/:id', authenticateToken, async (req, res) => {
  const { supplier, seed_quality, date_of_stocking, quantity, price_per_thousand, total_cost, notes } = req.body;

  try {
    await pool.query(
      'UPDATE seed_selections SET supplier = ?, seed_quality = ?, date_of_stocking = ?, quantity = ?, price_per_thousand = ?, total_cost = ?, notes = ? WHERE id = ?',
      [supplier, seed_quality, date_of_stocking, quantity, price_per_thousand, total_cost, notes, req.params.id]
    );

    const [updated] = await pool.query('SELECT * FROM seed_selections WHERE id = ?', [req.params.id]);
    res.json(updated[0]);
  } catch (error) {
    console.error('Update seed selection error:', error);
    res.status(500).json({ error: 'Failed to update seed selection record' });
  }
});

router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    await pool.query('DELETE FROM seed_selections WHERE id = ?', [req.params.id]);
    res.json({ message: 'Seed selection record deleted successfully' });
  } catch (error) {
    console.error('Delete seed selection error:', error);
    res.status(500).json({ error: 'Failed to delete seed selection record' });
  }
});

export default router;
