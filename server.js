import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import sqlite3 from 'sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const isProduction = process.env.NODE_ENV === 'production';

const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const isDevLanOrigin = (origin) => {
  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname;
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]') {
      return true;
    }
    const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (!ipv4) return false;
    const [, a, b, c, d] = ipv4.map(Number);
    if ([a, b, c, d].some((n) => n < 0 || n > 255)) return false;
    return a === 10 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31);
  } catch {
    return false;
  }
};

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      if (!isProduction && isDevLanOrigin(origin)) return callback(null, true);
      return callback(null, false);
    },
  })
);
app.use(express.json());

// สร้างโฟลเดอร์ uploads สำหรับเก็บไฟล์จริง
const uploadDir = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}
app.use('/uploads', express.static(uploadDir));

// ตั้งค่า Multer รองรับชื่อไฟล์ภาษาไทย
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const originalName = Buffer.from(file.originalname, 'latin1').toString('utf8');
    const safeName = `${Date.now()}_${originalName.replace(/[^a-zA-Z0-9ก-๙._-]/g, '_')}`;
    cb(null, safeName);
  },
});
const upload = multer({ storage });

// เชื่อมต่อฐานข้อมูล SQLite
const db = new sqlite3.Database(
  process.env.TRAINING_DB_PATH || path.join(__dirname, 'training.db')
);

const runQuery = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve(this);
    });
  });

const allQuery = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });

const getQuery = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });

const ATTENDANCE_HEARTBEAT_MAX_GAP_SECONDS = 120;
const ATTENDANCE_MAX_CREDIT_STEP_SECONDS = 45;
const ATTENDANCE_RESUME_GRACE_SECONDS = 10 * 60;

// สร้างตารางและข้อมูลเริ่มต้น
async function initDb() {
  await runQuery(`CREATE TABLE IF NOT EXISTS channels (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL
  )`);

  await runQuery(`CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    channel_id TEXT,
    author TEXT,
    role TEXT,
    avatar TEXT,
    time TEXT,
    title TEXT,
    content TEXT,
    attachment_json TEXT
  )`);

  await runQuery(`CREATE TABLE IF NOT EXISTS replies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id INTEGER,
    author TEXT,
    avatar TEXT,
    time TEXT,
    text TEXT
  )`);

  await runQuery(`CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY,
    channel_id TEXT,
    name TEXT,
    file_url TEXT,
    size TEXT,
    updated_at TEXT,
    uploaded_by TEXT,
    required INTEGER DEFAULT 0,
    is_read INTEGER DEFAULT 0,
    summary TEXT
  )`);

  await runQuery(`CREATE TABLE IF NOT EXISTS quizzes (
    id TEXT PRIMARY KEY,
    channel_id TEXT UNIQUE,
    title TEXT,
    duration_minutes INTEGER,
    pass_score_percent INTEGER,
    questions_json TEXT
  )`);

  await runQuery(`CREATE TABLE IF NOT EXISTS quiz_results (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_name TEXT,
    channel_id TEXT,
    quiz_title TEXT,
    correct_count INTEGER,
    total INTEGER,
    score_percent INTEGER,
    passed INTEGER,
    submitted_at TEXT
  )`);

  await runQuery(`CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    text TEXT,
    time TEXT,
    is_read INTEGER DEFAULT 0
  )`);

  await runQuery(`CREATE TABLE IF NOT EXISTS chat_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender TEXT,
    avatar TEXT,
    text TEXT,
    time TEXT,
    is_me INTEGER
  )`);

  await runQuery(`CREATE TABLE IF NOT EXISTS schedules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    date_str TEXT,
    time_str TEXT,
    instructor TEXT,
    location TEXT
  )`);

  await runQuery(`CREATE TABLE IF NOT EXISTS training_sessions (
    id TEXT PRIMARY KEY,
    meeting_id TEXT NOT NULL,
    meeting_title TEXT NOT NULL,
    user_id TEXT NOT NULL,
    user_name TEXT NOT NULL,
    course TEXT NOT NULL,
    required_seconds INTEGER NOT NULL,
    credited_seconds INTEGER NOT NULL DEFAULT 0,
    interruptions INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL CHECK (status IN ('active', 'paused', 'completed', 'incomplete')),
    started_at INTEGER NOT NULL,
    last_heartbeat_at INTEGER NOT NULL,
    completed_at INTEGER,
    ended_at INTEGER
  )`);
  await runQuery(
    `CREATE INDEX IF NOT EXISTS idx_training_sessions_user_started
     ON training_sessions (user_id, started_at DESC)`
  );
  await runQuery(
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_training_sessions_one_active_user
     ON training_sessions (user_id) WHERE status IN ('active', 'paused')`
  );

  // เพิ่มข้อมูลตั้งต้นหากยังไม่มีข้อมูลในระบบ
  const existingChannels = await allQuery(`SELECT * FROM channels`);
  if (existingChannels.length === 0) {
    await runQuery(`INSERT INTO channels (id, name) VALUES 
      ('general', 'ทั่วไป (ประกาศและพูดคุย)'),
      ('mod-1', 'บทที่ 1: มาตรฐานการปฏิบัติงาน'),
      ('mod-2', 'บทที่ 2: การใช้งานระบบงานและอุปกรณ์'),
      ('mod-3', 'บทที่ 3: ความปลอดภัยและกรณีฉุกเฉิน')
    `);

    await runQuery(
      `INSERT INTO posts (channel_id, author, role, avatar, time, title, content, attachment_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'mod-1',
        'ฝ่ายฝึกอบรม (Admin)',
        'วิทยากร',
        'HR',
        'วันนี้ 09:00 น.',
        'ยินดีต้อนรับสู่บทที่ 1: มาตรฐานการปฏิบัติงาน',
        'ขอให้ผู้เข้าอบรมศึกษาเอกสารคู่มือในแท็บ "เอกสารอบรม" ให้ครบถ้วน จากนั้นระบบจะปลดล็อกให้ทำ "แบบทดสอบหลังเรียน" เกณฑ์ผ่าน 80% ครับ',
        JSON.stringify({ type: 'document', label: '01_คู่มือมาตรฐานการปฏิบัติงาน_2026.pdf', targetTab: 'files' }),
      ]
    );

    await runQuery(
      `INSERT INTO posts (channel_id, author, role, avatar, time, title, content, attachment_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'general',
        'ณัฐพล (IT Support)',
        'ผู้ดูแลระบบ',
        'ณพ',
        'วันนี้ 08:30 น.',
        'ประกาศตารางอบรมประจำเดือนพฤศจิกายน 2026',
        'พนักงานทุกแผนกสามารถเข้าอบรมออนไลน์ได้ตลอด 24 ชั่วโมง หากติดปัญหาการอัปโหลดหรือเปิดไฟล์สามารถทักแชทสอบถามได้ทันทีครับ',
        null,
      ]
    );

    await runQuery(
      `INSERT INTO documents (id, channel_id, name, file_url, size, updated_at, uploaded_by, required, is_read, summary) VALUES 
      ('doc-1', 'mod-1', '01_คู่มือมาตรฐานการปฏิบัติงาน_2026.pdf', '', '2.4 MB', '21 พ.ย. 2026', 'ฝ่ายฝึกอบรม', 1, 0, 'ขั้นตอนการเตรียมความพร้อมก่อนเริ่มงาน การตรวจสอบพื้นที่ปฏิบัติงาน มาตรฐานการให้บริการ และการบันทึกข้อมูลประจำวัน'),
      ('doc-2', 'mod-1', '02_ขั้นตอนการแก้ไขปัญหาเบื้องต้น.pdf', '', '1.8 MB', '21 พ.ย. 2026', 'ณัฐพล (IT)', 1, 0, 'วิธีตรวจสอบอุปกรณ์เบื้องต้นเมื่อพบข้อขัดข้อง การบันทึกอาการเสีย และช่องทางการแจ้งซ่อมผ่านระบบ'),
      ('doc-3', 'mod-2', 'คู่มือการใช้งานระบบPOSและอุปกรณ์.pdf', '', '3.1 MB', '21 พ.ย. 2026', 'ณัฐพล (IT)', 1, 0, 'คู่มือการเปิด-ปิดรอบการขาย การตรวจสอบการเชื่อมต่อเครือข่าย และการแก้ไขปัญหาเครื่องพิมพ์ใบเสร็จ')
    `);

    const defaultQuestionsMod1 = [
      {
        id: 'q1',
        question: '1. ขั้นตอนแรกสุดที่ต้องทำก่อนเริ่มปฏิบัติงานประจำวันคือข้อใด?',
        options: [
          'เปิดระบบและตรวจสอบความพร้อมของอุปกรณ์/พื้นที่ทำงานตาม Checklist',
          'รอให้หัวหน้างานสั่งการทีละขั้นตอน',
          'ข้ามขั้นตอนการตรวจเช็กเพื่อเริ่มงานให้เร็วที่สุด',
          'บันทึกสรุปผลล่วงหน้าก่อนเริ่มงาน',
        ],
        correctIndex: 0,
      },
      {
        id: 'q2',
        question: '2. เมื่อพบอุปกรณ์หรือระบบงานเกิดข้อขัดข้อง ควรดำเนินการอย่างไรเป็นอันดับแรก?',
        options: [
          'ถอดปลั๊กและรื้ออุปกรณ์ด้วยตนเองทันที',
          'ปล่อยทิ้งไว้จนกว่าจะเลิกงานแล้วค่อยแจ้ง',
          'ตรวจสอบอาการเบื้องต้นตามคู่มือ บันทึกภาพ/รายละเอียด และแจ้งผู้ดูแลระบบ',
          'ย้ายไปใช้เครื่องอื่นโดยไม่แจ้งให้ใครทราบ',
        ],
        correctIndex: 2,
      },
      {
        id: 'q3',
        question: '3. เกณฑ์คะแนนขั้นต่ำในการผ่านแบบทดสอบหลักสูตรนี้คือเท่าใด?',
        options: ['50%', '60%', '70%', '80%'],
        correctIndex: 3,
      },
    ];

    await runQuery(
      `INSERT INTO quizzes (id, channel_id, title, duration_minutes, pass_score_percent, questions_json) VALUES (?, ?, ?, ?, ?, ?)`,
      ['quiz-mod-1', 'mod-1', 'แบบทดสอบหลังเรียน: มาตรฐานการปฏิบัติงาน', 10, 80, JSON.stringify(defaultQuestionsMod1)]
    );

    await runQuery(
      `INSERT INTO quiz_results (user_name, channel_id, quiz_title, correct_count, total, score_percent, passed, submitted_at) VALUES 
      ('สมชาย ใจดี', 'mod-1', 'แบบทดสอบหลังเรียน: มาตรฐานการปฏิบัติงาน', 3, 3, 100, 1, '21 พ.ย. 2026 10:15'),
      ('วิภาดา รักงาน', 'mod-1', 'แบบทดสอบหลังเรียน: มาตรฐานการปฏิบัติงาน', 2, 3, 67, 0, '21 พ.ย. 2026 11:05')
    `);

    await runQuery(
      `INSERT INTO notifications (text, time, is_read) VALUES 
      ('ฝ่ายฝึกอบรม อัปโหลดเอกสารใหม่ใน บทที่ 1: มาตรฐานการปฏิบัติงาน', '09:00 น.', 0),
      ('สมชาย ใจดี สอบผ่านแบบทดสอบ บทที่ 1 (100%)', '10:15 น.', 0)
    `);

    await runQuery(
      `INSERT INTO chat_messages (sender, avatar, text, time, is_me) VALUES 
      ('ฝ่ายฝึกอบรม (Admin)', 'HR', 'สวัสดีครับ หากมีข้อสงสัยเกี่ยวกับเนื้อหาอบรมหรือแบบทดสอบ สอบถามในช่องแชทนี้ได้เลยครับ', '09:00 น.', 0)
    `);

    await runQuery(
      `INSERT INTO schedules (title, date_str, time_str, instructor, location) VALUES 
      ('ปฐมนิเทศมาตรฐานการปฏิบัติงานประจำปี 2026', '25 พ.ย. 2026', '09:00 - 12:00 น.', 'ฝ่ายฝึกอบรม', 'ห้องประชุมใหญ่ / ออนไลน์'),
      ('อบรมเชิงปฏิบัติการระบบ IT และความปลอดภัย', '28 พ.ย. 2026', '13:30 - 16:00 น.', 'ณัฐพล (IT)', 'ห้องอบรม 2')
    `);
  }
}

// ==================== API ENDPOINTS ====================

const serializeTrainingSession = (row) => ({
  id: row.id,
  meetingId: row.meeting_id,
  meetingTitle: row.meeting_title,
  userId: row.user_id,
  userName: row.user_name,
  course: row.course,
  requiredSeconds: row.required_seconds,
  creditedSeconds: row.credited_seconds,
  interruptions: row.interruptions,
  status: row.status,
  startedAt: row.started_at,
  lastHeartbeatAt: row.last_heartbeat_at,
  completedAt: row.completed_at,
  endedAt: row.ended_at,
});

app.post('/api/training-sessions', async (req, res) => {
  try {
    const {
      meetingId,
      meetingTitle,
      userId,
      userName,
      course,
      requiredSeconds,
    } = req.body;
    const normalizedRequiredSeconds = Number(requiredSeconds);
    if (
      !meetingId ||
      !meetingTitle ||
      !userId ||
      !userName ||
      !course ||
      !Number.isSafeInteger(normalizedRequiredSeconds) ||
      normalizedRequiredSeconds < 1 ||
      normalizedRequiredSeconds > 12 * 60 * 60
    ) {
      return res.status(400).json({ error: 'Invalid training session details.' });
    }

    const now = Math.floor(Date.now() / 1000);
    const activeSession = await getQuery(
      `SELECT * FROM training_sessions
       WHERE user_id = ? AND status IN ('active', 'paused')
       ORDER BY started_at DESC LIMIT 1`,
      [String(userId)]
    );
    if (activeSession) {
      if (now - activeSession.last_heartbeat_at > ATTENDANCE_RESUME_GRACE_SECONDS) {
        await runQuery(
          `UPDATE training_sessions SET status = 'incomplete', ended_at = ?
           WHERE id = ? AND status IN ('active', 'paused')`,
          [now, activeSession.id]
        );
      } else {
        let latestSession = activeSession;
        if (
          now - activeSession.last_heartbeat_at > ATTENDANCE_HEARTBEAT_MAX_GAP_SECONDS &&
          activeSession.status === 'active'
        ) {
          await runQuery(
            `UPDATE training_sessions
             SET status = 'paused', interruptions = interruptions + 1, last_heartbeat_at = ?
             WHERE id = ?`,
            [now, activeSession.id]
          );
          latestSession =
            (await getQuery(`SELECT * FROM training_sessions WHERE id = ?`, [
              activeSession.id,
            ])) || activeSession;
        }
        return res.status(409).json({
          error: 'An active training session already exists.',
          session: serializeTrainingSession(latestSession),
        });
      }
    }

    const id = randomUUID();
    await runQuery(
      `INSERT INTO training_sessions (
         id, meeting_id, meeting_title, user_id, user_name, course,
         required_seconds, credited_seconds, interruptions, status,
         started_at, last_heartbeat_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, 'active', ?, ?)`,
      [
        id,
        String(meetingId),
        String(meetingTitle).trim(),
        String(userId),
        String(userName).trim(),
        String(course),
        normalizedRequiredSeconds,
        now,
        now,
      ]
    );
    const session = await getQuery(`SELECT * FROM training_sessions WHERE id = ?`, [id]);
    return res.status(201).json({ session: serializeTrainingSession(session) });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT') {
      return res.status(409).json({ error: 'An active training session already exists.' });
    }
    console.error('Failed to start training session:', error);
    return res.status(500).json({ error: 'Could not start the training session.' });
  }
});

app.get('/api/training-sessions/active/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const now = Math.floor(Date.now() / 1000);
    let session = await getQuery(
      `SELECT * FROM training_sessions
       WHERE user_id = ? AND status IN ('active', 'paused')
       ORDER BY started_at DESC LIMIT 1`,
      [userId]
    );
    if (!session) return res.json({ session: null });

    const inactiveSeconds = now - session.last_heartbeat_at;
    if (inactiveSeconds > ATTENDANCE_RESUME_GRACE_SECONDS) {
      await runQuery(
        `UPDATE training_sessions SET status = 'incomplete', ended_at = ?
         WHERE id = ?`,
        [now, session.id]
      );
      return res.json({ session: null });
    }

    if (inactiveSeconds > ATTENDANCE_HEARTBEAT_MAX_GAP_SECONDS && session.status === 'active') {
      await runQuery(
        `UPDATE training_sessions
         SET status = 'paused', interruptions = interruptions + 1, last_heartbeat_at = ?
         WHERE id = ?`,
        [now, session.id]
      );
      session = {
        ...session,
        status: 'paused',
        interruptions: session.interruptions + 1,
        last_heartbeat_at: now,
      };
    }
    return res.json({ session: serializeTrainingSession(session) });
  } catch (error) {
    console.error('Failed to get active training session:', error);
    return res.status(500).json({ error: 'Could not load the active training session.' });
  }
});

app.get('/api/training-sessions/:userId', async (req, res) => {
  try {
    const now = Math.floor(Date.now() / 1000);
    await runQuery(
      `UPDATE training_sessions
       SET status = 'incomplete', ended_at = ?
       WHERE user_id = ? AND status IN ('active', 'paused')
         AND ? - last_heartbeat_at > ?`,
      [now, req.params.userId, now, ATTENDANCE_RESUME_GRACE_SECONDS]
    );
    await runQuery(
      `UPDATE training_sessions
       SET status = 'paused', interruptions = interruptions + 1, last_heartbeat_at = ?
       WHERE user_id = ? AND status = 'active'
         AND ? - last_heartbeat_at > ?`,
      [now, req.params.userId, now, ATTENDANCE_HEARTBEAT_MAX_GAP_SECONDS]
    );
    const rows = await allQuery(
      `SELECT * FROM training_sessions WHERE user_id = ? ORDER BY started_at DESC`,
      [req.params.userId]
    );
    return res.json({ sessions: rows.map(serializeTrainingSession) });
  } catch (error) {
    console.error('Failed to get training session history:', error);
    return res.status(500).json({ error: 'Could not load training session history.' });
  }
});

app.post('/api/training-sessions/:id/heartbeat', async (req, res) => {
  try {
    const userId = String(req.body.userId || '');
    const session = await getQuery(
      `SELECT * FROM training_sessions WHERE id = ? AND user_id = ?`,
      [req.params.id, userId]
    );
    if (!session) return res.status(404).json({ error: 'Training session not found.' });
    if (['completed', 'incomplete'].includes(session.status)) {
      return res.status(409).json({
        error: 'This training session has ended.',
        session: serializeTrainingSession(session),
      });
    }

    const now = Math.floor(Date.now() / 1000);
    const inactiveSeconds = now - session.last_heartbeat_at;
    if (inactiveSeconds > ATTENDANCE_RESUME_GRACE_SECONDS) {
      await runQuery(
        `UPDATE training_sessions SET status = 'incomplete', ended_at = ? WHERE id = ?`,
        [now, session.id]
      );
      return res.status(410).json({ error: 'The resume period has expired.' });
    }

    if (session.status === 'paused') {
      return res.json({ session: serializeTrainingSession(session) });
    }

    if (inactiveSeconds > ATTENDANCE_HEARTBEAT_MAX_GAP_SECONDS) {
      await runQuery(
        `UPDATE training_sessions
         SET interruptions = interruptions + 1, status = 'paused', last_heartbeat_at = ?
         WHERE id = ?`,
        [now, session.id]
      );
      const pausedSession = await getQuery(`SELECT * FROM training_sessions WHERE id = ?`, [
        session.id,
      ]);
      return res.json({ session: serializeTrainingSession(pausedSession) });
    }

    const creditedDelta =
      inactiveSeconds > 0
        ? Math.min(inactiveSeconds, ATTENDANCE_MAX_CREDIT_STEP_SECONDS)
        : 0;
    const creditedSeconds = Math.min(
      session.required_seconds,
      session.credited_seconds + creditedDelta
    );
    const completed = creditedSeconds >= session.required_seconds;
    await runQuery(
      `UPDATE training_sessions
       SET credited_seconds = ?, status = ?, last_heartbeat_at = ?, completed_at = ?
       WHERE id = ?`,
      [
        creditedSeconds,
        completed ? 'completed' : 'active',
        now,
        completed ? now : null,
        session.id,
      ]
    );
    const updatedSession = await getQuery(`SELECT * FROM training_sessions WHERE id = ?`, [
      session.id,
    ]);
    return res.json({ session: serializeTrainingSession(updatedSession) });
  } catch (error) {
    console.error('Failed to record training heartbeat:', error);
    return res.status(500).json({ error: 'Could not record training attendance.' });
  }
});

app.post('/api/training-sessions/:id/resume', async (req, res) => {
  try {
    const session = await getQuery(
      `SELECT * FROM training_sessions WHERE id = ? AND user_id = ?`,
      [req.params.id, String(req.body.userId || '')]
    );
    if (!session) return res.status(404).json({ error: 'Training session not found.' });
    if (['completed', 'incomplete'].includes(session.status)) {
      return res.status(409).json({ error: 'This training session has ended.' });
    }

    const now = Math.floor(Date.now() / 1000);
    if (now - session.last_heartbeat_at > ATTENDANCE_RESUME_GRACE_SECONDS) {
      await runQuery(
        `UPDATE training_sessions SET status = 'incomplete', ended_at = ? WHERE id = ?`,
        [now, session.id]
      );
      return res.status(410).json({ error: 'The resume period has expired.' });
    }

    const creditedSeconds = session.credited_seconds;
    const completed = creditedSeconds >= session.required_seconds;
    await runQuery(
      `UPDATE training_sessions
       SET credited_seconds = ?, interruptions = interruptions + ?,
           status = ?, last_heartbeat_at = ?, completed_at = ?
       WHERE id = ?`,
      [
        creditedSeconds,
        session.status === 'active' &&
        now - session.last_heartbeat_at > ATTENDANCE_HEARTBEAT_MAX_GAP_SECONDS
          ? 1
          : 0,
        completed ? 'completed' : 'active',
        now,
        completed ? now : null,
        session.id,
      ]
    );
    const resumedSession = await getQuery(`SELECT * FROM training_sessions WHERE id = ?`, [
      session.id,
    ]);
    return res.json({ session: serializeTrainingSession(resumedSession) });
  } catch (error) {
    console.error('Failed to resume training session:', error);
    return res.status(500).json({ error: 'Could not resume the training session.' });
  }
});

app.post('/api/training-sessions/:id/finish', async (req, res) => {
  try {
    const session = await getQuery(
      `SELECT * FROM training_sessions WHERE id = ? AND user_id = ?`,
      [req.params.id, String(req.body.userId || '')]
    );
    if (!session) return res.status(404).json({ error: 'Training session not found.' });
    if (session.status === 'completed') {
      return res.json({ session: serializeTrainingSession(session) });
    }
    if (session.status === 'incomplete') {
      return res.json({ session: serializeTrainingSession(session) });
    }

    const now = Math.floor(Date.now() / 1000);
    await runQuery(
      `UPDATE training_sessions SET status = 'incomplete', ended_at = ? WHERE id = ?`,
      [now, session.id]
    );
    const updatedSession = await getQuery(`SELECT * FROM training_sessions WHERE id = ?`, [
      session.id,
    ]);
    return res.json({ session: serializeTrainingSession(updatedSession) });
  } catch (error) {
    console.error('Failed to finish training session:', error);
    return res.status(500).json({ error: 'Could not finish the training session.' });
  }
});

// ดึงข้อมูลทั้งหมดในระบบ
app.get('/api/init', async (req, res) => {
  try {
    const channels = await allQuery(`SELECT * FROM channels`);
    const postsRaw = await allQuery(`SELECT * FROM posts ORDER BY id DESC`);
    const replies = await allQuery(`SELECT * FROM replies ORDER BY id ASC`);
    const documentsRaw = await allQuery(`SELECT * FROM documents ORDER BY rowid DESC`);
    const quizzesRaw = await allQuery(`SELECT * FROM quizzes`);
    const results = await allQuery(`SELECT * FROM quiz_results ORDER BY id DESC`);
    const notifications = await allQuery(`SELECT * FROM notifications ORDER BY id DESC`);
    const chatMessages = await allQuery(`SELECT * FROM chat_messages ORDER BY id ASC`);
    const schedules = await allQuery(`SELECT * FROM schedules ORDER BY id ASC`);

    const posts = postsRaw.map((p) => ({
      ...p,
      attachment: p.attachment_json ? JSON.parse(p.attachment_json) : null,
      replies: replies.filter((r) => r.post_id === p.id),
    }));

    const documents = documentsRaw.map((d) => ({
      ...d,
      required: Boolean(d.required),
      isRead: Boolean(d.is_read),
    }));

    const quizzes = {};
    quizzesRaw.forEach((q) => {
      quizzes[q.channel_id] = {
        id: q.id,
        channelId: q.channel_id,
        title: q.title,
        durationMinutes: q.duration_minutes,
        passScorePercent: q.pass_score_percent,
        questions: JSON.parse(q.questions_json),
      };
    });

    res.json({ channels, posts, documents, quizzes, results, notifications, chatMessages, schedules });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// เพิ่มบทเรียน (Channel)
app.post('/api/channels', async (req, res) => {
  const { name } = req.body;
  const id = `mod-${Date.now()}`;
  await runQuery(`INSERT INTO channels (id, name) VALUES (?, ?)`, [id, name]);
  await runQuery(`INSERT INTO notifications (text, time) VALUES (?, ?)`, [
    `เพิ่มบทเรียนใหม่: ${name}`,
    new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.',
  ]);
  res.json({ id, name });
});

// สร้างโพสต์ใหม่
app.post('/api/posts', async (req, res) => {
  const { channel_id, author, role, avatar, title, content } = req.body;
  const time = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.';
  const result = await runQuery(
    `INSERT INTO posts (channel_id, author, role, avatar, time, title, content, attachment_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [channel_id, author, role, avatar, time, title, content, null]
  );
  res.json({ id: result.lastID, channel_id, author, role, avatar, time, title, content, replies: [] });
});

// ตอบกลับโพสต์
app.post('/api/posts/:id/replies', async (req, res) => {
  const { author, avatar, text } = req.body;
  const time = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.';
  const result = await runQuery(
    `INSERT INTO replies (post_id, author, avatar, time, text) VALUES (?, ?, ?, ?, ?)`,
    [req.params.id, author, avatar, time, text]
  );
  res.json({ id: result.lastID, post_id: Number(req.params.id), author, avatar, time, text });
});

// อัปโหลดเอกสารจริงลงเซิร์ฟเวอร์
app.post('/api/documents', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }
    const { channel_id, uploaded_by, required, summary } = req.body;
    const originalName = Buffer.from(req.file.originalname, 'latin1').toString('utf8');
    const id = `doc-${Date.now()}`;
    const fileUrl = `/uploads/${req.file.filename}`;
    const size = `${(req.file.size / (1024 * 1024)).toFixed(2)} MB`;
    const updatedAt = 'วันนี้';
    const isReq = required === 'true' || required === '1' ? 1 : 0;

    await runQuery(
      `INSERT INTO documents (id, channel_id, name, file_url, size, updated_at, uploaded_by, required, is_read, summary) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
      [id, channel_id, originalName, fileUrl, size, updatedAt, uploaded_by || 'วิทยากร', isReq, summary || 'เอกสารประกอบการอบรม']
    );

    await runQuery(`INSERT INTO notifications (text, time) VALUES (?, ?)`, [
      `อัปโหลดเอกสารใหม่: ${originalName}`,
      new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.',
    ]);

    res.json({
      id,
      channel_id,
      name: originalName,
      file_url: fileUrl,
      size,
      updated_at: updatedAt,
      uploaded_by: uploaded_by || 'วิทยากร',
      required: Boolean(isReq),
      isRead: false,
      summary: summary || 'เอกสารประกอบการอบรม',
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// บันทึกสถานะอ่านเอกสารจบ
app.post('/api/documents/:id/read', async (req, res) => {
  await runQuery(`UPDATE documents SET is_read = 1 WHERE id = ?`, [req.params.id]);
  res.json({ success: true });
});

// บันทึก/แก้ไขแบบทดสอบของบทเรียน
app.post('/api/quizzes', async (req, res) => {
  const { channelId, title, durationMinutes, passScorePercent, questions } = req.body;
  const id = `quiz-${channelId}`;
  await runQuery(
    `INSERT INTO quizzes (id, channel_id, title, duration_minutes, pass_score_percent, questions_json)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(channel_id) DO UPDATE SET
       title=excluded.title,
       duration_minutes=excluded.duration_minutes,
       pass_score_percent=excluded.pass_score_percent,
       questions_json=excluded.questions_json`,
    [id, channelId, title, durationMinutes, passScorePercent, JSON.stringify(questions)]
  );
  res.json({ id, channelId, title, durationMinutes, passScorePercent, questions });
});

// บันทึกผลคะแนนสอบ
app.post('/api/quiz-results', async (req, res) => {
  const { user_name, channel_id, quiz_title, correct_count, total, score_percent, passed } = req.body;
  const submitted_at = new Date().toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' });
  const result = await runQuery(
    `INSERT INTO quiz_results (user_name, channel_id, quiz_title, correct_count, total, score_percent, passed, submitted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [user_name, channel_id, quiz_title, correct_count, total, score_percent, passed ? 1 : 0, submitted_at]
  );
  await runQuery(`INSERT INTO notifications (text, time) VALUES (?, ?)`, [
    `${user_name} ทำแบบทดสอบ "${quiz_title}" ได้ ${score_percent}% (${passed ? 'ผ่าน' : 'ไม่ผ่าน'})`,
    new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.',
  ]);
  res.json({ id: result.lastID, user_name, channel_id, quiz_title, correct_count, total, score_percent, passed, submitted_at });
});

// ส่งข้อความแชท
app.post('/api/chat', async (req, res) => {
  const { sender, avatar, text, is_me } = req.body;
  const time = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.';
  const result = await runQuery(
    `INSERT INTO chat_messages (sender, avatar, text, time, is_me) VALUES (?, ?, ?, ?, ?)`,
    [sender, avatar, text, time, is_me ? 1 : 0]
  );
  res.json({ id: result.lastID, sender, avatar, text, time, is_me });
});

// เพิ่มตารางอบรม
app.post('/api/schedules', async (req, res) => {
  const { title, date_str, time_str, instructor, location } = req.body;
  const result = await runQuery(
    `INSERT INTO schedules (title, date_str, time_str, instructor, location) VALUES (?, ?, ?, ?, ?)`,
    [title, date_str, time_str, instructor, location]
  );
  res.json({ id: result.lastID, title, date_str, time_str, instructor, location });
});

// อ่านแจ้งเตือนทั้งหมด
app.post('/api/notifications/read-all', async (req, res) => {
  await runQuery(`UPDATE notifications SET is_read = 1`);
  res.json({ success: true });
});

async function startServer() {
  await initDb();
  app.listen(PORT, () => {
    console.log(`✅ Training Backend Server พร้อมใช้งานที่ http://localhost:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to initialize database or start server:', error);
  process.exit(1);
});