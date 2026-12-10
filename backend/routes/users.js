import express from 'express';
import bcrypt from 'bcryptjs';
import pool from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

const mapUser = (user) => {
  if (!user) return user;
  const { password, role_name, ...rest } = user;
  return {
    ...rest,
    role_details: role_name ? { name: role_name } : null
  };
};

router.get('/', authenticateToken, async (req, res) => {
  try {
    const [users] = await pool.query(
      `SELECT up.id, up.email, up.phone_number, up.full_name, up.role_id, up.is_admin,
              up.theme_preference, up.created_at, up.updated_at, r.name AS role_name
       FROM user_profiles up
       LEFT JOIN roles r ON up.role_id = r.id
       ORDER BY up.created_at DESC`
    );
    res.json(users.map(mapUser));
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const [users] = await pool.query(
      `SELECT up.id, up.email, up.phone_number, up.full_name, up.role_id, up.is_admin,
              up.theme_preference, up.created_at, up.updated_at, r.name AS role_name
       FROM user_profiles up
       LEFT JOIN roles r ON up.role_id = r.id
       WHERE up.id = ?`,
      [req.params.id]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(mapUser(users[0]));
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

router.post('/', authenticateToken, async (req, res) => {
  const { email, phone_number, password, full_name, role_id, is_admin } = req.body;

  if (!password || !full_name) {
    return res.status(400).json({ error: 'full_name and password are required' });
  }

  if (!email && !phone_number) {
    return res.status(400).json({ error: 'Email or phone number is required' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const id = crypto.randomUUID();

    await pool.query(
      `INSERT INTO user_profiles (id, email, phone_number, password, full_name, role_id, is_admin)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        email || null,
        phone_number || null,
        hashedPassword,
        full_name,
        role_id || null,
        is_admin ? 1 : 0
      ]
    );

    const [users] = await pool.query(
      `SELECT up.id, up.email, up.phone_number, up.full_name, up.role_id, up.is_admin,
              up.theme_preference, up.created_at, up.updated_at, r.name AS role_name
       FROM user_profiles up
       LEFT JOIN roles r ON up.role_id = r.id
       WHERE up.id = ?`,
      [id]
    );

    res.status(201).json(mapUser(users[0]));
  } catch (error) {
    console.error('Create user error:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Email or phone number already exists' });
    }
    res.status(500).json({ error: 'Failed to create user' });
  }
});

router.put('/:id', authenticateToken, async (req, res) => {
  const { full_name, email, phone_number, role_id, is_admin, password, theme, theme_preference } = req.body;

  try {
    const [existing] = await pool.query('SELECT * FROM user_profiles WHERE id = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = existing[0];
    const nextFullName = full_name !== undefined ? full_name : user.full_name;
    const nextEmail = email !== undefined ? email : user.email;
    const nextPhone = phone_number !== undefined ? phone_number : user.phone_number;
    const nextRoleId = role_id !== undefined ? (role_id || null) : user.role_id;
    const nextIsAdmin = is_admin !== undefined ? (is_admin ? 1 : 0) : user.is_admin;
    const nextTheme = theme_preference !== undefined
      ? theme_preference
      : (theme !== undefined ? theme : user.theme_preference);
    const nextPassword = password
      ? await bcrypt.hash(password, 10)
      : user.password;

    await pool.query(
      `UPDATE user_profiles
       SET full_name = ?, email = ?, phone_number = ?, role_id = ?, is_admin = ?,
           theme_preference = ?, password = ?
       WHERE id = ?`,
      [nextFullName, nextEmail, nextPhone, nextRoleId, nextIsAdmin, nextTheme, nextPassword, req.params.id]
    );

    const [users] = await pool.query(
      `SELECT up.id, up.email, up.phone_number, up.full_name, up.role_id, up.is_admin,
              up.theme_preference, up.created_at, up.updated_at, r.name AS role_name
       FROM user_profiles up
       LEFT JOIN roles r ON up.role_id = r.id
       WHERE up.id = ?`,
      [req.params.id]
    );

    res.json(mapUser(users[0]));
  } catch (error) {
    console.error('Update user error:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Email or phone number already exists' });
    }
    res.status(500).json({ error: 'Failed to update user' });
  }
});

router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM user_profiles WHERE id = ?', [req.params.id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

export default router;
