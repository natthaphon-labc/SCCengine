import express from 'express';
import cors from 'cors';
import multer from 'multer';
import sqlite3 from 'sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// สร้างโฟลเดอร์ uploads สำหรับเก็บไฟล์จริง
const uploadDir = path.join(__dirname, 'uploads');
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
const db = new sqlite3.Database(path.join(__dirname, 'training.db'));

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

// สร้างตารางและข้อมูลเริ่มต้น
db.serialize(async () => {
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
});

// ==================== API ENDPOINTS ====================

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
    const { channel_id, uploaded_by, required, summary } = req.body;
    const originalName = Buffer.from(req.file.originalname, 'latin1').toString('utf8');
    const id = `doc-${Date.now()}`;
    const fileUrl = `http://localhost:${PORT}/uploads/${req.file.filename}`;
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

app.listen(PORT, () => {
  console.log(`✅ Training Backend Server พร้อมใช้งานที่ http://localhost:${PORT}`);
});