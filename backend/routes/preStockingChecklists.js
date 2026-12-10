import express from 'express';
import pool from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.get('/pond/:pondId', authenticateToken, async (req, res) => {
  try {
    const [checklists] = await pool.query(
      'SELECT * FROM pre_stocking_checklists WHERE pond_id = ?',
      [req.params.pondId]
    );
    res.json(checklists.length > 0 ? checklists[0] : null);
  } catch (error) {
    console.error('Get pre-stocking checklist error:', error);
    res.status(500).json({ error: 'Failed to fetch pre-stocking checklist' });
  }
});

router.post('/', authenticateToken, async (req, res) => {
  try {
    const id = crypto.randomUUID();
    const data = { id, ...req.body };
    await pool.query('INSERT INTO pre_stocking_checklists SET ?', [data]);
    const [rows] = await pool.query('SELECT * FROM pre_stocking_checklists WHERE id = ?', [id]);
    res.status(201).json(rows[0]);
  } catch (error) {
    console.error('Create pre-stocking checklist error:', error);
    res.status(500).json({ error: 'Failed to create pre-stocking checklist' });
  }
});

router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const data = { ...req.body };
    delete data.id;
    await pool.query('UPDATE pre_stocking_checklists SET ? WHERE id = ?', [data, id]);
    const [rows] = await pool.query('SELECT * FROM pre_stocking_checklists WHERE id = ?', [id]);
    res.json(rows[0]);
  } catch (error) {
    console.error('Update pre-stocking checklist error:', error);
    res.status(500).json({ error: 'Failed to update pre-stocking checklist' });
  }
});

router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    await pool.query('DELETE FROM pre_stocking_checklists WHERE id = ?', [req.params.id]);
    res.json({ message: 'Pre-stocking checklist deleted successfully' });
  } catch (error) {
    console.error('Delete pre-stocking checklist error:', error);
    res.status(500).json({ error: 'Failed to delete pre-stocking checklist' });
  }
});

export default router;
