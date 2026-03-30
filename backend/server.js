/**
 * RFID Attendance System — Backend
 * Stack: Node.js + Express + MySQL
 *
 * Install dependencies:
 *   npm install express mysql2 cors dotenv
 *
 * Start server:
 *   node server.js
 */

require('dotenv').config();
const express  = require('express');
const mysql    = require('mysql2/promise');
const cors     = require('cors');

const app  = express();
const PORT = process.env.PORT || 3001;

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// ─── MySQL Connection Pool ────────────────────────────────────────────────────
const pool = mysql.createPool({
  host:     process.env.DB_HOST     || 'localhost',
  user:     process.env.DB_USER     || 'root',
  password: process.env.DB_PASS     || 'yourpassword',
  database: process.env.DB_NAME     || 'attendance_db',
  waitForConnections: true,
  connectionLimit:    10,
  queueLimit:         0,
});

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /attendance
// Body: { "uid": "ABCD1234" }
//
// Logic:
//   1. Validate UID exists.
//   2. Check if the same UID was logged in the last 10 seconds → reject duplicate.
//   3. Insert new record.
//   4. Return student name if registered.
// ─────────────────────────────────────────────────────────────────────────────
app.post('/attendance', async (req, res) => {
  const { uid } = req.body;

  if (!uid || typeof uid !== 'string' || uid.trim() === '') {
    return res.status(400).json({ error: 'Missing or invalid UID.' });
  }

  const cleanUID = uid.trim().toUpperCase();

  try {
    // Duplicate check: same UID within last 10 seconds
    const [recent] = await pool.query(
      `SELECT id FROM records
       WHERE uid = ? AND timestamp > NOW() - INTERVAL 10 SECOND
       LIMIT 1`,
      [cleanUID]
    );

    if (recent.length > 0) {
      return res.status(409).json({
        error: 'Duplicate scan. Same card scanned too recently.',
        uid: cleanUID,
      });
    }

    // Insert attendance record
    const [result] = await pool.query(
      `INSERT INTO records (uid) VALUES (?)`,
      [cleanUID]
    );

    // Fetch student name if registered
    const [student] = await pool.query(
      `SELECT name FROM students WHERE uid = ? LIMIT 1`,
      [cleanUID]
    );

    const studentName = student.length > 0 ? student[0].name : null;

    console.log(`[ATTENDANCE] UID: ${cleanUID} | Student: ${studentName || 'Unknown'} | ID: ${result.insertId}`);

    return res.status(201).json({
      message:   'Attendance logged.',
      id:        result.insertId,
      uid:       cleanUID,
      name:      studentName,
      timestamp: new Date().toISOString(),
    });

  } catch (err) {
    console.error('[ERROR] POST /attendance:', err.message);
    return res.status(500).json({ error: 'Database error.', details: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /records
// Query params:
//   ?date=YYYY-MM-DD  → filter by date (defaults to today)
//   ?limit=N          → number of records (default 100)
// ─────────────────────────────────────────────────────────────────────────────
app.get('/records', async (req, res) => {
  const date  = req.query.date  || new Date().toISOString().split('T')[0];
  const limit = Math.min(parseInt(req.query.limit) || 100, 500);

  try {
    const [rows] = await pool.query(
      `SELECT
         r.id,
         r.uid,
         COALESCE(s.name, 'Unknown') AS name,
         r.timestamp
       FROM records r
       LEFT JOIN students s ON s.uid = r.uid
       WHERE DATE(r.timestamp) = ?
       ORDER BY r.timestamp DESC
       LIMIT ?`,
      [date, limit]
    );

    // Also return today's total count
    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM records WHERE DATE(timestamp) = ?`,
      [date]
    );

    return res.json({
      date,
      total:   countRows[0].total,
      records: rows,
    });

  } catch (err) {
    console.error('[ERROR] GET /records:', err.message);
    return res.status(500).json({ error: 'Database error.', details: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /students  — list all registered students
// POST /students — register a new student { uid, name }
// ─────────────────────────────────────────────────────────────────────────────
app.get('/students', async (req, res) => {
  try {
    const [rows] = await pool.query(`SELECT uid, name, created_at FROM students ORDER BY name`);
    res.json({ students: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/students', async (req, res) => {
  const { uid, name } = req.body;

  if (!uid || !name) {
    return res.status(400).json({ error: 'uid and name are required.' });
  }

  try {
    await pool.query(
      `INSERT INTO students (uid, name) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE name = VALUES(name)`,
      [uid.trim().toUpperCase(), name.trim()]
    );
    res.status(201).json({ message: 'Student registered.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /stats  — summary stats
// ─────────────────────────────────────────────────────────────────────────────
app.get('/stats', async (req, res) => {
  try {
    const [[todayCount]]  = await pool.query(`SELECT COUNT(*) AS count FROM records WHERE DATE(timestamp) = CURDATE()`);
    const [[totalStudents]] = await pool.query(`SELECT COUNT(*) AS count FROM students`);
    const [[totalRecords]]  = await pool.query(`SELECT COUNT(*) AS count FROM records`);

    res.json({
      today:         todayCount.count,
      totalStudents: totalStudents.count,
      totalRecords:  totalRecords.count,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 RFID Attendance Server running on port ${PORT}`);
  console.log(`   Health: http://localhost:${PORT}/health`);
  console.log(`   Records: http://localhost:${PORT}/records\n`);
});
