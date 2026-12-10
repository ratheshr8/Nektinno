import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';
import pool from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN
  });
};

router.post('/signup', [
  body('email').optional().isEmail(),
  body('phone_number').optional().isMobilePhone(),
  body('password').isLength({ min: 6 }),
  body('full_name').notEmpty()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { email, phone_number, password, full_name } = req.body;

  if (!email && !phone_number) {
    return res.status(400).json({ error: 'Email or phone number is required' });
  }

  try {
    let existingUser;
    if (email) {
      [existingUser] = await pool.query('SELECT id FROM user_profiles WHERE email = ?', [email]);
    } else {
      [existingUser] = await pool.query('SELECT id FROM user_profiles WHERE phone_number = ?', [phone_number]);
    }

    if (existingUser.length > 0) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const id = crypto.randomUUID();

    await pool.query(
      'INSERT INTO user_profiles (id, email, phone_number, password, full_name, is_admin, created_at) VALUES (?, ?, ?, ?, ?, false, NOW())',
      [id, email || null, phone_number || null, hashedPassword, full_name]
    );

    const token = generateToken(id);

    res.status(201).json({
      user: { id, email, phone_number, full_name, is_admin: false },
      token
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

router.post('/signin', async (req, res) => {
  const { email, phone_number, password } = req.body;

  if (!email && !phone_number) {
    return res.status(400).json({ error: 'Email or phone number is required' });
  }

  try {
    let users;
    if (email) {
      [users] = await pool.query('SELECT * FROM user_profiles WHERE email = ?', [email]);
    } else {
      [users] = await pool.query('SELECT * FROM user_profiles WHERE phone_number = ?', [phone_number]);
    }

    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = users[0];
    const validPassword = await bcrypt.compare(password, user.password);

    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = generateToken(user.id);

    res.json({
      user: {
        id: user.id,
        email: user.email,
        phone_number: user.phone_number,
        full_name: user.full_name,
        is_admin: user.is_admin,
        role_id: user.role_id
      },
      token
    });
  } catch (error) {
    console.error('Signin error:', error);
    res.status(500).json({ error: 'Failed to sign in' });
  }
});

router.post('/signout', authenticateToken, (req, res) => {
  res.json({ message: 'Signed out successfully' });
});

router.get('/me', authenticateToken, async (req, res) => {
  try {
    const [users] = await pool.query(
      `SELECT up.*, r.name as role_name, r.permissions as role_permissions
       FROM user_profiles up
       LEFT JOIN roles r ON up.role_id = r.id
       WHERE up.id = ?`,
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = users[0];
    delete user.password;

    if (user.role_permissions) {
      user.role_permissions = JSON.parse(user.role_permissions);
    }

    res.json(user);
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to get user' });
  }
});

export default router;
