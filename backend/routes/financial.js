import express from 'express';
import pool from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.get('/income', authenticateToken, async (req, res) => {
  try {
    const [income] = await pool.query(
      `SELECT i.*, p.name as pond_name
       FROM income i
       LEFT JOIN ponds p ON i.pond_id = p.id
       ORDER BY i.date DESC`
    );
    res.json(income);
  } catch (error) {
    console.error('Get income error:', error);
    res.status(500).json({ error: 'Failed to fetch income' });
  }
});

router.post('/income', authenticateToken, async (req, res) => {
  const { pond_id, date, category, description, amount, currency, payment_method, reference_number, created_by } = req.body;
  const userId = req.user?.id || created_by;

  try {
    const id = crypto.randomUUID();
    await pool.query(
      'INSERT INTO income (id, pond_id, date, category, description, amount, currency, payment_method, reference_number, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, pond_id || null, date, category, description || null, amount, currency || '₹', payment_method || null, reference_number || null, userId]
    );

    const [newIncome] = await pool.query(
      `SELECT i.*, p.name as pond_name FROM income i LEFT JOIN ponds p ON i.pond_id = p.id WHERE i.id = ?`,
      [id]
    );
    res.status(201).json(newIncome[0]);
  } catch (error) {
    console.error('Create income error:', error);
    res.status(500).json({ error: 'Failed to create income record' });
  }
});

router.put('/income/:id', authenticateToken, async (req, res) => {
  const { pond_id, date, category, description, amount, currency, payment_method, reference_number } = req.body;

  try {
    await pool.query(
      'UPDATE income SET pond_id = ?, date = ?, category = ?, description = ?, amount = ?, currency = ?, payment_method = ?, reference_number = ? WHERE id = ?',
      [pond_id || null, date, category, description || null, amount, currency || '₹', payment_method || null, reference_number || null, req.params.id]
    );

    const [updated] = await pool.query(
      `SELECT i.*, p.name as pond_name FROM income i LEFT JOIN ponds p ON i.pond_id = p.id WHERE i.id = ?`,
      [req.params.id]
    );
    res.json(updated[0]);
  } catch (error) {
    console.error('Update income error:', error);
    res.status(500).json({ error: 'Failed to update income record' });
  }
});

router.delete('/income/:id', authenticateToken, async (req, res) => {
  try {
    await pool.query('DELETE FROM income WHERE id = ?', [req.params.id]);
    res.json({ message: 'Income record deleted successfully' });
  } catch (error) {
    console.error('Delete income error:', error);
    res.status(500).json({ error: 'Failed to delete income record' });
  }
});

router.get('/expenses', authenticateToken, async (req, res) => {
  try {
    const [expenses] = await pool.query(
      `SELECT e.*, p.name as pond_name
       FROM expenses e
       LEFT JOIN ponds p ON e.pond_id = p.id
       ORDER BY e.date DESC`
    );
    res.json(expenses);
  } catch (error) {
    console.error('Get expenses error:', error);
    res.status(500).json({ error: 'Failed to fetch expenses' });
  }
});

router.post('/expenses', authenticateToken, async (req, res) => {
  const { pond_id, date, category, description, amount, currency, payment_method, vendor, reference_number, created_by } = req.body;
  const userId = req.user?.id || created_by;

  try {
    const id = crypto.randomUUID();
    await pool.query(
      'INSERT INTO expenses (id, pond_id, date, category, description, amount, currency, payment_method, vendor, reference_number, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, pond_id || null, date, category, description || null, amount, currency || '₹', payment_method || null, vendor || null, reference_number || null, userId]
    );

    const [newExpense] = await pool.query(
      `SELECT e.*, p.name as pond_name FROM expenses e LEFT JOIN ponds p ON e.pond_id = p.id WHERE e.id = ?`,
      [id]
    );
    res.status(201).json(newExpense[0]);
  } catch (error) {
    console.error('Create expense error:', error);
    res.status(500).json({ error: 'Failed to create expense record' });
  }
});

router.put('/expenses/:id', authenticateToken, async (req, res) => {
  const { pond_id, date, category, description, amount, currency, payment_method, vendor, reference_number } = req.body;

  try {
    await pool.query(
      'UPDATE expenses SET pond_id = ?, date = ?, category = ?, description = ?, amount = ?, currency = ?, payment_method = ?, vendor = ?, reference_number = ? WHERE id = ?',
      [pond_id || null, date, category, description || null, amount, currency || '₹', payment_method || null, vendor || null, reference_number || null, req.params.id]
    );

    const [updated] = await pool.query(
      `SELECT e.*, p.name as pond_name FROM expenses e LEFT JOIN ponds p ON e.pond_id = p.id WHERE e.id = ?`,
      [req.params.id]
    );
    res.json(updated[0]);
  } catch (error) {
    console.error('Update expense error:', error);
    res.status(500).json({ error: 'Failed to update expense record' });
  }
});

router.delete('/expenses/:id', authenticateToken, async (req, res) => {
  try {
    await pool.query('DELETE FROM expenses WHERE id = ?', [req.params.id]);
    res.json({ message: 'Expense record deleted successfully' });
  } catch (error) {
    console.error('Delete expense error:', error);
    res.status(500).json({ error: 'Failed to delete expense record' });
  }
});

router.get('/summary', authenticateToken, async (req, res) => {
  try {
    const [incomeTotal] = await pool.query('SELECT SUM(amount) as total FROM income');
    const [expensesTotal] = await pool.query('SELECT SUM(amount) as total FROM expenses');

    res.json({
      totalIncome: incomeTotal[0].total || 0,
      totalExpenses: expensesTotal[0].total || 0,
      netProfit: (incomeTotal[0].total || 0) - (expensesTotal[0].total || 0)
    });
  } catch (error) {
    console.error('Get financial summary error:', error);
    res.status(500).json({ error: 'Failed to fetch financial summary' });
  }
});

export default router;
