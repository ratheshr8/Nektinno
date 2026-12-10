import express from 'express';
import pool from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

const mapEmployee = (employee) => {
  if (!employee) return employee;
  return {
    ...employee,
    full_name: employee.full_name || employee.name,
    name: employee.name
  };
};

router.get('/', authenticateToken, async (req, res) => {
  try {
    const [employees] = await pool.query(
      `SELECT e.*, e.name AS full_name, r.name AS role_name
       FROM employees e
       LEFT JOIN user_profiles up ON e.user_id = up.id
       LEFT JOIN roles r ON up.role_id = r.id
       ORDER BY e.created_at DESC`
    );

    res.json(employees.map((employee) => {
      const mapped = mapEmployee(employee);
      const { role_name, ...rest } = mapped;
      return {
        ...rest,
        role_details: role_name ? { name: role_name } : null
      };
    }));
  } catch (error) {
    console.error('Get employees error:', error);
    res.status(500).json({ error: 'Failed to fetch employees' });
  }
});

router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const [employees] = await pool.query(
      `SELECT e.*, e.name AS full_name, r.name AS role_name
       FROM employees e
       LEFT JOIN user_profiles up ON e.user_id = up.id
       LEFT JOIN roles r ON up.role_id = r.id
       WHERE e.id = ?`,
      [req.params.id]
    );

    if (employees.length === 0) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    const mapped = mapEmployee(employees[0]);
    const { role_name, ...rest } = mapped;
    res.json({
      ...rest,
      role_details: role_name ? { name: role_name } : null
    });
  } catch (error) {
    console.error('Get employee error:', error);
    res.status(500).json({ error: 'Failed to fetch employee' });
  }
});

router.post('/', authenticateToken, async (req, res) => {
  const {
    name,
    full_name,
    email,
    phone,
    position,
    hire_date,
    status,
    user_id
  } = req.body;

  const employeeName = full_name || name;
  if (!employeeName) {
    return res.status(400).json({ error: 'name or full_name is required' });
  }

  try {
    const id = crypto.randomUUID();
    await pool.query(
      `INSERT INTO employees (id, user_id, name, email, phone, position, hire_date, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        user_id || null,
        employeeName,
        email || null,
        phone || null,
        position || null,
        hire_date || null,
        status || 'active'
      ]
    );

    const [employees] = await pool.query(
      'SELECT *, name AS full_name FROM employees WHERE id = ?',
      [id]
    );
    res.status(201).json(mapEmployee(employees[0]));
  } catch (error) {
    console.error('Create employee error:', error);
    res.status(500).json({ error: 'Failed to create employee' });
  }
});

router.put('/:id', authenticateToken, async (req, res) => {
  const {
    name,
    full_name,
    email,
    phone,
    position,
    hire_date,
    status,
    user_id
  } = req.body;

  try {
    const [existing] = await pool.query('SELECT * FROM employees WHERE id = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    const employee = existing[0];
    const nextName = full_name !== undefined
      ? full_name
      : (name !== undefined ? name : employee.name);
    const nextEmail = email !== undefined ? email : employee.email;
    const nextPhone = phone !== undefined ? phone : employee.phone;
    const nextPosition = position !== undefined ? position : employee.position;
    const nextHireDate = hire_date !== undefined ? hire_date : employee.hire_date;
    const nextStatus = status !== undefined ? status : employee.status;
    const nextUserId = user_id !== undefined ? user_id : employee.user_id;

    await pool.query(
      `UPDATE employees
       SET user_id = ?, name = ?, email = ?, phone = ?, position = ?, hire_date = ?, status = ?
       WHERE id = ?`,
      [nextUserId, nextName, nextEmail, nextPhone, nextPosition, nextHireDate, nextStatus, req.params.id]
    );

    const [employees] = await pool.query(
      'SELECT *, name AS full_name FROM employees WHERE id = ?',
      [req.params.id]
    );
    res.json(mapEmployee(employees[0]));
  } catch (error) {
    console.error('Update employee error:', error);
    res.status(500).json({ error: 'Failed to update employee' });
  }
});

router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM employees WHERE id = ?', [req.params.id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    res.json({ message: 'Employee deleted successfully' });
  } catch (error) {
    console.error('Delete employee error:', error);
    res.status(500).json({ error: 'Failed to delete employee' });
  }
});

export default router;
