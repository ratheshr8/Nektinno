import express from 'express';
import pool from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

const mapWaterQuality = (row) => {
  if (!row) return row;
  return {
    ...row,
    temperature_c: row.temperature_c ?? row.temperature ?? null,
    salinity_ppt: row.salinity_ppt ?? row.salinity ?? null
  };
};

router.get('/pond/:pondId', authenticateToken, async (req, res) => {
  try {
    const [tests] = await pool.query(
      `SELECT *, temperature AS temperature_c, salinity AS salinity_ppt
       FROM water_quality_tests
       WHERE pond_id = ?
       ORDER BY test_date DESC`,
      [req.params.pondId]
    );
    res.json(tests.map(mapWaterQuality));
  } catch (error) {
    console.error('Get water quality by pond error:', error);
    res.status(500).json({ error: 'Failed to fetch water quality data' });
  }
});

router.get('/', authenticateToken, async (req, res) => {
  try {
    const [tests] = await pool.query(
      `SELECT *, temperature AS temperature_c, salinity AS salinity_ppt
       FROM water_quality_tests
       ORDER BY test_date DESC`
    );
    res.json(tests.map(mapWaterQuality));
  } catch (error) {
    console.error('Get water quality error:', error);
    res.status(500).json({ error: 'Failed to fetch water quality data' });
  }
});

router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const [tests] = await pool.query(
      `SELECT *, temperature AS temperature_c, salinity AS salinity_ppt
       FROM water_quality_tests
       WHERE id = ?`,
      [req.params.id]
    );

    if (tests.length === 0) {
      return res.status(404).json({ error: 'Water quality test not found' });
    }

    res.json(mapWaterQuality(tests[0]));
  } catch (error) {
    console.error('Get water quality test error:', error);
    res.status(500).json({ error: 'Failed to fetch water quality test' });
  }
});

router.post('/', authenticateToken, async (req, res) => {
  const {
    pond_id,
    test_date,
    doc,
    temperature,
    temperature_c,
    ph,
    salinity,
    salinity_ppt,
    dissolved_oxygen,
    ammonia,
    notes
  } = req.body;

  if (!pond_id || !test_date) {
    return res.status(400).json({ error: 'pond_id and test_date are required' });
  }

  try {
    const id = crypto.randomUUID();
    const nextTemperature = temperature !== undefined ? temperature : (temperature_c ?? null);
    const nextSalinity = salinity !== undefined ? salinity : (salinity_ppt ?? null);

    await pool.query(
      `INSERT INTO water_quality_tests
       (id, pond_id, test_date, doc, temperature, ph, salinity, dissolved_oxygen, ammonia, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        pond_id,
        test_date,
        doc ?? null,
        nextTemperature,
        ph ?? null,
        nextSalinity,
        dissolved_oxygen ?? null,
        ammonia ?? null,
        notes || null
      ]
    );

    const [tests] = await pool.query(
      `SELECT *, temperature AS temperature_c, salinity AS salinity_ppt
       FROM water_quality_tests WHERE id = ?`,
      [id]
    );
    res.status(201).json(mapWaterQuality(tests[0]));
  } catch (error) {
    console.error('Create water quality error:', error);
    res.status(500).json({ error: 'Failed to create water quality record' });
  }
});

router.put('/:id', authenticateToken, async (req, res) => {
  const {
    test_date,
    doc,
    temperature,
    temperature_c,
    ph,
    salinity,
    salinity_ppt,
    dissolved_oxygen,
    ammonia,
    notes
  } = req.body;

  try {
    const [existing] = await pool.query('SELECT * FROM water_quality_tests WHERE id = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Water quality test not found' });
    }

    const test = existing[0];
    const nextTestDate = test_date !== undefined ? test_date : test.test_date;
    const nextDoc = doc !== undefined ? doc : test.doc;
    const nextTemperature = temperature !== undefined
      ? temperature
      : (temperature_c !== undefined ? temperature_c : test.temperature);
    const nextPh = ph !== undefined ? ph : test.ph;
    const nextSalinity = salinity !== undefined
      ? salinity
      : (salinity_ppt !== undefined ? salinity_ppt : test.salinity);
    const nextDo = dissolved_oxygen !== undefined ? dissolved_oxygen : test.dissolved_oxygen;
    const nextAmmonia = ammonia !== undefined ? ammonia : test.ammonia;
    const nextNotes = notes !== undefined ? notes : test.notes;

    await pool.query(
      `UPDATE water_quality_tests
       SET test_date = ?, doc = ?, temperature = ?, ph = ?, salinity = ?,
           dissolved_oxygen = ?, ammonia = ?, notes = ?
       WHERE id = ?`,
      [nextTestDate, nextDoc, nextTemperature, nextPh, nextSalinity, nextDo, nextAmmonia, nextNotes, req.params.id]
    );

    const [tests] = await pool.query(
      `SELECT *, temperature AS temperature_c, salinity AS salinity_ppt
       FROM water_quality_tests WHERE id = ?`,
      [req.params.id]
    );
    res.json(mapWaterQuality(tests[0]));
  } catch (error) {
    console.error('Update water quality error:', error);
    res.status(500).json({ error: 'Failed to update water quality record' });
  }
});

router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM water_quality_tests WHERE id = ?', [req.params.id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Water quality test not found' });
    }

    res.json({ message: 'Water quality record deleted successfully' });
  } catch (error) {
    console.error('Delete water quality error:', error);
    res.status(500).json({ error: 'Failed to delete water quality record' });
  }
});

export default router;
