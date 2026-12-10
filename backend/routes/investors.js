import express from 'express';
import pool from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

const mapInvestor = (investor) => {
  if (!investor) return investor;
  return {
    ...investor,
    email: investor.email ?? investor.contact_email ?? null,
    phone: investor.phone ?? investor.contact_phone ?? null
  };
};

router.get('/', authenticateToken, async (req, res) => {
  try {
    const [investors] = await pool.query(
      `SELECT *, contact_email AS email, contact_phone AS phone
       FROM investors
       ORDER BY created_at DESC`
    );
    res.json(investors.map(mapInvestor));
  } catch (error) {
    console.error('Get investors error:', error);
    res.status(500).json({ error: 'Failed to fetch investors' });
  }
});

router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const [investors] = await pool.query(
      `SELECT *, contact_email AS email, contact_phone AS phone
       FROM investors
       WHERE id = ?`,
      [req.params.id]
    );

    if (investors.length === 0) {
      return res.status(404).json({ error: 'Investor not found' });
    }

    res.json(mapInvestor(investors[0]));
  } catch (error) {
    console.error('Get investor error:', error);
    res.status(500).json({ error: 'Failed to fetch investor' });
  }
});

router.post('/', authenticateToken, async (req, res) => {
  const {
    name,
    email,
    phone,
    contact_email,
    contact_phone,
    investment_amount,
    investment_date,
    status,
    user_id
  } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'name is required' });
  }

  try {
    const id = crypto.randomUUID();
    const nextEmail = contact_email !== undefined ? contact_email : (email || null);
    const nextPhone = contact_phone !== undefined ? contact_phone : (phone || null);

    await pool.query(
      `INSERT INTO investors
       (id, name, contact_email, contact_phone, investment_amount, investment_date, status, user_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        name,
        nextEmail,
        nextPhone,
        investment_amount || 0,
        investment_date || null,
        status || 'active',
        user_id || null
      ]
    );

    const [investors] = await pool.query(
      `SELECT *, contact_email AS email, contact_phone AS phone FROM investors WHERE id = ?`,
      [id]
    );
    res.status(201).json(mapInvestor(investors[0]));
  } catch (error) {
    console.error('Create investor error:', error);
    res.status(500).json({ error: 'Failed to create investor' });
  }
});

router.put('/:id', authenticateToken, async (req, res) => {
  const {
    name,
    email,
    phone,
    contact_email,
    contact_phone,
    investment_amount,
    investment_date,
    status,
    user_id
  } = req.body;

  try {
    const [existing] = await pool.query('SELECT * FROM investors WHERE id = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Investor not found' });
    }

    const investor = existing[0];
    const nextName = name !== undefined ? name : investor.name;
    const nextEmail = contact_email !== undefined
      ? contact_email
      : (email !== undefined ? email : investor.contact_email);
    const nextPhone = contact_phone !== undefined
      ? contact_phone
      : (phone !== undefined ? phone : investor.contact_phone);
    const nextAmount = investment_amount !== undefined ? investment_amount : investor.investment_amount;
    const nextDate = investment_date !== undefined ? investment_date : investor.investment_date;
    const nextStatus = status !== undefined ? status : investor.status;
    const nextUserId = user_id !== undefined ? user_id : investor.user_id;

    await pool.query(
      `UPDATE investors
       SET name = ?, contact_email = ?, contact_phone = ?, investment_amount = ?,
           investment_date = ?, status = ?, user_id = ?
       WHERE id = ?`,
      [nextName, nextEmail, nextPhone, nextAmount, nextDate, nextStatus, nextUserId, req.params.id]
    );

    const [investors] = await pool.query(
      `SELECT *, contact_email AS email, contact_phone AS phone FROM investors WHERE id = ?`,
      [req.params.id]
    );
    res.json(mapInvestor(investors[0]));
  } catch (error) {
    console.error('Update investor error:', error);
    res.status(500).json({ error: 'Failed to update investor' });
  }
});

router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM investors WHERE id = ?', [req.params.id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Investor not found' });
    }

    res.json({ message: 'Investor deleted successfully' });
  } catch (error) {
    console.error('Delete investor error:', error);
    res.status(500).json({ error: 'Failed to delete investor' });
  }
});

export default router;
