import express from 'express';
import pool from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.get('/', authenticateToken, async (req, res) => {
  try {
    const [ponds] = await pool.query(
      `SELECT p.*,
              i.name AS investor_name,
              e.full_name AS executive_name
       FROM ponds p
       LEFT JOIN investors i ON p.investor_id = i.id
       LEFT JOIN user_profiles e ON p.executive_id = e.id
       ORDER BY p.created_at DESC`
    );
    res.json(ponds);
  } catch (error) {
    console.error('Get ponds error:', error);
    res.status(500).json({ error: 'Failed to fetch ponds' });
  }
});

router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const [ponds] = await pool.query(
      `SELECT p.*,
              i.name AS investor_name,
              e.full_name AS executive_name
       FROM ponds p
       LEFT JOIN investors i ON p.investor_id = i.id
       LEFT JOIN user_profiles e ON p.executive_id = e.id
       WHERE p.id = ?`,
      [req.params.id]
    );

    if (ponds.length === 0) {
      return res.status(404).json({ error: 'Pond not found' });
    }

    res.json(ponds[0]);
  } catch (error) {
    console.error('Get pond error:', error);
    res.status(500).json({ error: 'Failed to fetch pond' });
  }
});

router.post('/', authenticateToken, async (req, res) => {
  const { name, area_hectares, location, status, user_id, investor_id, executive_id } = req.body;

  if (!name || area_hectares === undefined) {
    return res.status(400).json({ error: 'name and area_hectares are required' });
  }

  try {
    const id = crypto.randomUUID();
    await pool.query(
      `INSERT INTO ponds (id, name, area_hectares, location, status, user_id, investor_id, executive_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        name,
        area_hectares,
        location || null,
        status || 'active',
        user_id || req.user?.id || null,
        investor_id || null,
        executive_id || null
      ]
    );

    const [ponds] = await pool.query('SELECT * FROM ponds WHERE id = ?', [id]);
    res.status(201).json(ponds[0]);
  } catch (error) {
    console.error('Create pond error:', error);
    res.status(500).json({ error: 'Failed to create pond' });
  }
});

router.put('/:id', authenticateToken, async (req, res) => {
  const { name, area_hectares, location, status, user_id, investor_id, executive_id } = req.body;

  try {
    const [existing] = await pool.query('SELECT * FROM ponds WHERE id = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Pond not found' });
    }

    const pond = existing[0];
    const nextName = name !== undefined ? name : pond.name;
    const nextArea = area_hectares !== undefined ? area_hectares : pond.area_hectares;
    const nextLocation = location !== undefined ? location : pond.location;
    const nextStatus = status !== undefined ? status : pond.status;
    const nextUserId = user_id !== undefined ? user_id : pond.user_id;
    const nextInvestorId = investor_id !== undefined ? investor_id : pond.investor_id;
    const nextExecutiveId = executive_id !== undefined ? executive_id : pond.executive_id;

    await pool.query(
      `UPDATE ponds
       SET name = ?, area_hectares = ?, location = ?, status = ?, user_id = ?, investor_id = ?, executive_id = ?
       WHERE id = ?`,
      [nextName, nextArea, nextLocation, nextStatus, nextUserId, nextInvestorId, nextExecutiveId, req.params.id]
    );

    const [ponds] = await pool.query('SELECT * FROM ponds WHERE id = ?', [req.params.id]);
    res.json(ponds[0]);
  } catch (error) {
    console.error('Update pond error:', error);
    res.status(500).json({ error: 'Failed to update pond' });
  }
});

router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM ponds WHERE id = ?', [req.params.id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Pond not found' });
    }

    res.json({ message: 'Pond deleted successfully' });
  } catch (error) {
    console.error('Delete pond error:', error);
    res.status(500).json({ error: 'Failed to delete pond' });
  }
});

export default router;
