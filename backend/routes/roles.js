import express from 'express';
import pool from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

const parsePermissions = (permissions) => {
  if (permissions == null) return permissions;
  if (typeof permissions === 'string') {
    try {
      return JSON.parse(permissions);
    } catch {
      return permissions;
    }
  }
  return permissions;
};

const mapRole = (role) => {
  if (!role) return role;
  return {
    ...role,
    permissions: parsePermissions(role.permissions)
  };
};

router.get('/', authenticateToken, async (req, res) => {
  try {
    const [roles] = await pool.query('SELECT * FROM roles ORDER BY name ASC');
    res.json(roles.map(mapRole));
  } catch (error) {
    console.error('Get roles error:', error);
    res.status(500).json({ error: 'Failed to fetch roles' });
  }
});

router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const [roles] = await pool.query('SELECT * FROM roles WHERE id = ?', [req.params.id]);

    if (roles.length === 0) {
      return res.status(404).json({ error: 'Role not found' });
    }

    res.json(mapRole(roles[0]));
  } catch (error) {
    console.error('Get role error:', error);
    res.status(500).json({ error: 'Failed to fetch role' });
  }
});

router.post('/', authenticateToken, async (req, res) => {
  const { name, description, permissions } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Role name is required' });
  }

  try {
    const id = crypto.randomUUID();
    const permissionsValue = permissions == null
      ? null
      : (typeof permissions === 'string' ? permissions : JSON.stringify(permissions));

    await pool.query(
      'INSERT INTO roles (id, name, description, permissions) VALUES (?, ?, ?, ?)',
      [id, name, description || null, permissionsValue]
    );

    const [roles] = await pool.query('SELECT * FROM roles WHERE id = ?', [id]);
    res.status(201).json(mapRole(roles[0]));
  } catch (error) {
    console.error('Create role error:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Role name already exists' });
    }
    res.status(500).json({ error: 'Failed to create role' });
  }
});

router.put('/:id', authenticateToken, async (req, res) => {
  const { name, description, permissions } = req.body;

  try {
    const [existing] = await pool.query('SELECT * FROM roles WHERE id = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Role not found' });
    }

    const role = existing[0];
    const nextName = name !== undefined ? name : role.name;
    const nextDescription = description !== undefined ? description : role.description;
    const nextPermissions = permissions !== undefined
      ? (permissions == null
        ? null
        : (typeof permissions === 'string' ? permissions : JSON.stringify(permissions)))
      : (typeof role.permissions === 'string' || role.permissions == null
        ? role.permissions
        : JSON.stringify(role.permissions));

    await pool.query(
      'UPDATE roles SET name = ?, description = ?, permissions = ? WHERE id = ?',
      [nextName, nextDescription, nextPermissions, req.params.id]
    );

    const [roles] = await pool.query('SELECT * FROM roles WHERE id = ?', [req.params.id]);
    res.json(mapRole(roles[0]));
  } catch (error) {
    console.error('Update role error:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Role name already exists' });
    }
    res.status(500).json({ error: 'Failed to update role' });
  }
});

router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM roles WHERE id = ?', [req.params.id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Role not found' });
    }

    res.json({ message: 'Role deleted successfully' });
  } catch (error) {
    console.error('Delete role error:', error);
    res.status(500).json({ error: 'Failed to delete role' });
  }
});

export default router;
