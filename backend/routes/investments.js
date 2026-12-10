import express from 'express';
import pool from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

const mapMapping = (row) => {
  if (!row) return row;
  return {
    ...row,
    amount: row.amount ?? row.investment_amount,
    share_percentage: row.share_percentage ?? row.percentage,
    investor: row.investor_name ? { name: row.investor_name } : null,
    pond: row.pond_name
      ? { name: row.pond_name, location: row.pond_location || null }
      : null
  };
};

router.get('/pond-mappings', authenticateToken, async (req, res) => {
  try {
    const [mappings] = await pool.query(
      `SELECT pi.*,
              pi.investment_amount AS amount,
              pi.percentage AS share_percentage,
              inv.name AS investor_name,
              p.name AS pond_name,
              p.location AS pond_location
       FROM pond_investments pi
       LEFT JOIN investors inv ON pi.investor_id = inv.id
       LEFT JOIN ponds p ON pi.pond_id = p.id
       ORDER BY pi.created_at DESC`
    );
    res.json(mappings.map(mapMapping));
  } catch (error) {
    console.error('Get pond mappings error:', error);
    res.status(500).json({ error: 'Failed to fetch pond mappings' });
  }
});

router.post('/pond-mappings', authenticateToken, async (req, res) => {
  const {
    pond_id,
    investor_id,
    investment_amount,
    amount,
    percentage,
    share_percentage
  } = req.body;

  if (!pond_id || !investor_id) {
    return res.status(400).json({ error: 'pond_id and investor_id are required' });
  }

  try {
    const id = crypto.randomUUID();
    const nextAmount = investment_amount !== undefined ? investment_amount : (amount || 0);
    const nextPercentage = percentage !== undefined
      ? percentage
      : (share_percentage !== undefined ? share_percentage : null);

    await pool.query(
      `INSERT INTO pond_investments (id, pond_id, investor_id, investment_amount, percentage)
       VALUES (?, ?, ?, ?, ?)`,
      [id, pond_id, investor_id, nextAmount, nextPercentage]
    );

    const [mappings] = await pool.query(
      `SELECT pi.*,
              pi.investment_amount AS amount,
              pi.percentage AS share_percentage,
              inv.name AS investor_name,
              p.name AS pond_name,
              p.location AS pond_location
       FROM pond_investments pi
       LEFT JOIN investors inv ON pi.investor_id = inv.id
       LEFT JOIN ponds p ON pi.pond_id = p.id
       WHERE pi.id = ?`,
      [id]
    );
    res.status(201).json(mapMapping(mappings[0]));
  } catch (error) {
    console.error('Create pond mapping error:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Mapping for this pond and investor already exists' });
    }
    res.status(500).json({ error: 'Failed to create pond mapping' });
  }
});

router.put('/pond-mappings/:id', authenticateToken, async (req, res) => {
  const {
    pond_id,
    investor_id,
    investment_amount,
    amount,
    percentage,
    share_percentage
  } = req.body;

  try {
    const [existing] = await pool.query('SELECT * FROM pond_investments WHERE id = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Pond mapping not found' });
    }

    const mapping = existing[0];
    const nextPondId = pond_id !== undefined ? pond_id : mapping.pond_id;
    const nextInvestorId = investor_id !== undefined ? investor_id : mapping.investor_id;
    const nextAmount = investment_amount !== undefined
      ? investment_amount
      : (amount !== undefined ? amount : mapping.investment_amount);
    const nextPercentage = percentage !== undefined
      ? percentage
      : (share_percentage !== undefined ? share_percentage : mapping.percentage);

    await pool.query(
      `UPDATE pond_investments
       SET pond_id = ?, investor_id = ?, investment_amount = ?, percentage = ?
       WHERE id = ?`,
      [nextPondId, nextInvestorId, nextAmount, nextPercentage, req.params.id]
    );

    const [mappings] = await pool.query(
      `SELECT pi.*,
              pi.investment_amount AS amount,
              pi.percentage AS share_percentage,
              inv.name AS investor_name,
              p.name AS pond_name,
              p.location AS pond_location
       FROM pond_investments pi
       LEFT JOIN investors inv ON pi.investor_id = inv.id
       LEFT JOIN ponds p ON pi.pond_id = p.id
       WHERE pi.id = ?`,
      [req.params.id]
    );
    res.json(mapMapping(mappings[0]));
  } catch (error) {
    console.error('Update pond mapping error:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Mapping for this pond and investor already exists' });
    }
    res.status(500).json({ error: 'Failed to update pond mapping' });
  }
});

router.delete('/pond-mappings/:id', authenticateToken, async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM pond_investments WHERE id = ?', [req.params.id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Pond mapping not found' });
    }

    res.json({ message: 'Pond mapping deleted successfully' });
  } catch (error) {
    console.error('Delete pond mapping error:', error);
    res.status(500).json({ error: 'Failed to delete pond mapping' });
  }
});

router.get('/investor/:investorId', authenticateToken, async (req, res) => {
  try {
    const { investorId } = req.params;
    let investments;

    if (!investorId) {
      [investments] = await pool.query(
        `SELECT i.*, inv.name AS investor_name
         FROM investments i
         LEFT JOIN investors inv ON i.investor_id = inv.id
         ORDER BY i.investment_date DESC`
      );
    } else {
      [investments] = await pool.query(
        `SELECT i.*, inv.name AS investor_name
         FROM investments i
         LEFT JOIN investors inv ON i.investor_id = inv.id
         WHERE i.investor_id = ?
         ORDER BY i.investment_date DESC`,
        [investorId]
      );
    }

    res.json(investments);
  } catch (error) {
    console.error('Get investments by investor error:', error);
    res.status(500).json({ error: 'Failed to fetch investments' });
  }
});

router.get('/', authenticateToken, async (req, res) => {
  try {
    const [investments] = await pool.query(
      `SELECT i.*, inv.name AS investor_name
       FROM investments i
       LEFT JOIN investors inv ON i.investor_id = inv.id
       ORDER BY i.investment_date DESC`
    );
    res.json(investments);
  } catch (error) {
    console.error('Get investments error:', error);
    res.status(500).json({ error: 'Failed to fetch investments' });
  }
});

router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const [investments] = await pool.query(
      `SELECT i.*, inv.name AS investor_name
       FROM investments i
       LEFT JOIN investors inv ON i.investor_id = inv.id
       WHERE i.id = ?`,
      [req.params.id]
    );

    if (investments.length === 0) {
      return res.status(404).json({ error: 'Investment not found' });
    }

    res.json(investments[0]);
  } catch (error) {
    console.error('Get investment error:', error);
    res.status(500).json({ error: 'Failed to fetch investment' });
  }
});

router.post('/', authenticateToken, async (req, res) => {
  const { investor_id, amount, investment_type, investment_date, notes } = req.body;

  if (!investor_id || amount === undefined || !investment_date) {
    return res.status(400).json({ error: 'investor_id, amount, and investment_date are required' });
  }

  try {
    const id = crypto.randomUUID();
    await pool.query(
      `INSERT INTO investments (id, investor_id, amount, investment_type, investment_date, notes)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, investor_id, amount, investment_type || null, investment_date, notes || null]
    );

    const [investments] = await pool.query('SELECT * FROM investments WHERE id = ?', [id]);
    res.status(201).json(investments[0]);
  } catch (error) {
    console.error('Create investment error:', error);
    res.status(500).json({ error: 'Failed to create investment' });
  }
});

router.put('/:id', authenticateToken, async (req, res) => {
  const { investor_id, amount, investment_type, investment_date, notes } = req.body;

  try {
    const [existing] = await pool.query('SELECT * FROM investments WHERE id = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Investment not found' });
    }

    const investment = existing[0];
    const nextInvestorId = investor_id !== undefined ? investor_id : investment.investor_id;
    const nextAmount = amount !== undefined ? amount : investment.amount;
    const nextType = investment_type !== undefined ? investment_type : investment.investment_type;
    const nextDate = investment_date !== undefined ? investment_date : investment.investment_date;
    const nextNotes = notes !== undefined ? notes : investment.notes;

    await pool.query(
      `UPDATE investments
       SET investor_id = ?, amount = ?, investment_type = ?, investment_date = ?, notes = ?
       WHERE id = ?`,
      [nextInvestorId, nextAmount, nextType, nextDate, nextNotes, req.params.id]
    );

    const [investments] = await pool.query('SELECT * FROM investments WHERE id = ?', [req.params.id]);
    res.json(investments[0]);
  } catch (error) {
    console.error('Update investment error:', error);
    res.status(500).json({ error: 'Failed to update investment' });
  }
});

router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM investments WHERE id = ?', [req.params.id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Investment not found' });
    }

    res.json({ message: 'Investment deleted successfully' });
  } catch (error) {
    console.error('Delete investment error:', error);
    res.status(500).json({ error: 'Failed to delete investment' });
  }
});

export default router;
