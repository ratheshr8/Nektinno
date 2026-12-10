import express from 'express';
import pool from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.get('/pond/:pondId', authenticateToken, async (req, res) => {
  try {
    const [recommendations] = await pool.query(
      'SELECT * FROM recommendations WHERE pond_id = ? ORDER BY created_at DESC',
      [req.params.pondId]
    );
    res.json(recommendations);
  } catch (error) {
    console.error('Get recommendations error:', error);
    res.status(500).json({ error: 'Failed to fetch recommendations' });
  }
});

router.post('/', authenticateToken, async (req, res) => {
  const { pond_id, type, priority, title, description, status, deadline, user_id } = req.body;

  try {
    const id = crypto.randomUUID();
    await pool.query(
      'INSERT INTO recommendations (id, pond_id, type, priority, title, description, status, deadline, user_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, pond_id, type, priority || 'medium', title, description, status || 'pending', deadline || null, user_id || null]
    );

    const [newRecommendation] = await pool.query('SELECT * FROM recommendations WHERE id = ?', [id]);
    res.status(201).json(newRecommendation[0]);
  } catch (error) {
    console.error('Create recommendation error:', error);
    res.status(500).json({ error: 'Failed to create recommendation' });
  }
});

router.put('/:id', authenticateToken, async (req, res) => {
  const { type, priority, title, description, status, deadline } = req.body;

  try {
    await pool.query(
      'UPDATE recommendations SET type = ?, priority = ?, title = ?, description = ?, status = ?, deadline = ? WHERE id = ?',
      [type, priority, title, description, status, deadline, req.params.id]
    );

    const [updated] = await pool.query('SELECT * FROM recommendations WHERE id = ?', [req.params.id]);
    res.json(updated[0]);
  } catch (error) {
    console.error('Update recommendation error:', error);
    res.status(500).json({ error: 'Failed to update recommendation' });
  }
});

router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    await pool.query('DELETE FROM recommendations WHERE id = ?', [req.params.id]);
    res.json({ message: 'Recommendation deleted successfully' });
  } catch (error) {
    console.error('Delete recommendation error:', error);
    res.status(500).json({ error: 'Failed to delete recommendation' });
  }
});

export default router;
