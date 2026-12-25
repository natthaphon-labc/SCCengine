# SCC engine — โครงสร้างโปรเจกต์และการไหลของข้อมูล

พอร์ทัลฝึกอบรมและสื่อสารของ Siam Country Club ชื่อแอป **SCC engine** รันเป็น React SPA ที่รากโปรเจกต์ `SCCengine/` ผู้ใช้ล็อกอินด้วยรหัสพนักงาน แล้วสลับมุมมองผ่านแถบซ้าย: ประกาศ/ประชุม, อีเลิร์นนิง, ปฏิทิน, กระดิ่งแจ้งเตือน และแดชบอร์ดชั่วโมงอบรมของผู้จัดการ

ข้อมูลส่วนใหญ่ของแอปอยู่บนเบราว์เซอร์ (`localStorage` + IndexedDB) เซิร์ฟเวอร์ Express ใช้เฉพาะการนับเวลาเข้าอบรมออนไลน์ลง SQLite

## วิธีรัน

รันที่รากโปรเจกต์สองเทอร์มินัล:

```sh
npm run server   # Express ที่พอร์ต 3001, ฐานข้อมูล training.db
npm run dev      # Vite dev server ของ React
```

ตัวแปรแวดล้อม:

| ตัวแปร | ค่าเริ่มต้น | ใช้ที่ |
| --- | --- | --- |
| `PORT` | `3001` | พอร์ต API |
| `TRAINING_DB_PATH` | `training.db` | ไฟล์ SQLite |
| `VITE_TRAINING_API_URL` | `http://localhost:3001` | URL ที่ฝั่ง React เรียก API |

`npm run build` สร้างไฟล์ใน `dist/`

## แผนภาพรวม

```mermaid
flowchart TD
  user[ผู้ใช้ในเบราว์เซอร์]
  html["index.html"]
  main["src/main.jsx"]
  app["src/App.jsx"]
  viewer["TrainingDocumentViewer.jsx"]
  store["trainingFileStore.js"]
  ls[(localStorage scc_v3_*)]
  idb[(IndexedDB scc_training_files_db)]
  api["server.js Express :3001"]
  sqlite[(training.db)]
  uploads["uploads/ ไฟล์ static"]

  user --> html --> main --> app
  app --> viewer
  viewer --> store
  app --> store
  app <--> ls
  store <--> idb
  app -->|"เฉพาะ /api/training-sessions"| api
  api <--> sqlite
  api --> uploads
```

## โครงสร้างโฟลเดอร์

```text
SCCengine/
├── package.json                 # สคริปต์ dev / server / build / lint / preview
├── package-lock.json
├── index.html                   # จุดเข้า HTML, ชื่อหน้า SCC engine, mount #root
├── vite.config.js               # Vite + React + Tailwind v4
├── server.js                    # API Express + SQLite
├── training.db                  # ฐานข้อมูลที่เซิร์ฟเวอร์สร้าง (gitignore)
├── .oxlintrc.json               # กฎ oxlint สำหรับ React hooks
├── .gitignore                   # ไม่ติดตาม node_modules, dist, training.db, uploads
├── README.md                    # วิธีรันและข้อจำกัดของตัวนับเวลาเข้าอบรม
├── WORKFLOW.md
├── .vscode/settings.json        # ตั้งค่า cSpell ให้ข้ามคำไทย
├── public/                      # ไฟล์ static: favicon.svg, logoSCC.png
├── img/                         # โลโก้ต้นฉบับ PNG
├── src/
│   ├── main.jsx                 # createRoot + StrictMode
│   ├── App.jsx                  # UI, สถานะ, ล็อกอิน, ทุกมุมมอง
│   ├── index.css                # @import tailwindcss
│   ├── components/
│   │   └── TrainingDocumentViewer.jsx
│   └── utils/
│       └── trainingFileStore.js
├── uploads/                     # สร้างตอนรันเซิร์ฟเวอร์ เมื่อมีอัปโหลดผ่าน API เอกสาร
└── dist/                        # ผล build ของ Vite ไม่ใช่ซอร์ส
```

`node_modules` เป็นไลบรารีที่ติดตั้ง ไม่ได้อธิบายทีละไฟล์

## หน้าที่ของแต่ละไฟล์ซอร์ส

### รากโปรเจกต์

| ไฟล์ | หน้าที่ |
| --- | --- |
| `.vscode/settings.json` | ให้ spell checker ข้ามอักษรไทยและคำว่า `พฤษภาคม` |

### จุดเข้าและคอนฟิก

| ไฟล์ | หน้าที่ |
| --- | --- |
| `index.html` | โหลด `/src/main.jsx` เข้า `#root` ไอคอนมาจาก `/favicon.svg` |
| `src/main.jsx` | เรนเดอร์ `<App />` |
| `vite.config.js` | เปิดปลั๊กอิน React และ Tailwind ไม่มี proxy ไป API ฝั่งไคลเอนต์เรียก `localhost:3001` ตรง ๆ |
| `src/index.css` | เปิด Tailwind ให้คลาสใน `App.jsx` |
| `public/*` | โลโก้และไอคอนที่เสิร์ฟเป็น URL ราก เช่น `/favicon.svg` (`logoSCC.png` ยังไม่ได้ถูกอ้างอิงในโค้ด) |
| `dist/*` | บันเดิลที่ `vite build` สร้าง รวม chunk แยกแบบ lazy สำหรับ PDF/xlsx/pptx |

### `src/App.jsx` — แอปทั้งหมด

ไฟล์นี้ถือสถานะ, ข้อความสองภาษา (`TRANSLATIONS`), ข้อมูลตั้งต้น และทุกหน้าจอ

เส้นทางมีสองแบบ ใช้ hash ไม่ใช้ React Router:

- `#/` หน้าหลักหลังล็อกอิน
- `#/admin` หน้าจัดการผู้ใช้ แผนก คอร์ส และสิทธิ์แคดดี้ เฉพาะ role `admin`

แถบซ้าย (`railView`):

| ค่า | หน้าจอ |
| --- | --- |
| `home` | ประกาศในแชนเนล ผู้แต่งเลือกโหมดประกาศหรือประชุมออนไลน์ |
| `camera` | ใช้ในโค้มโพเซอร์และฟีดประชุม (ป้าย Online Meeting) |
| `book` | คอลเลกชันอีเลิร์นนิง บทเรียน และแบบทดสอบ เห็นได้ตามสิทธิ์แคดดี้ |
| `calendar` | ปฏิทินไฮไลต์กิจกรรม |
| `bell` | แจ้งเตือน mention, ขออนุมัติชั่วโมง, และอบรมที่นับเวลาครบ |
| `training-dashboard` | ผู้จัดการ (`approvalLevel === 'manager'`) ดูประวัติ session ของคนในคอร์สเดียวกัน |

บทบาทผู้ใช้ตั้งต้นใน `INITIAL_USERS`: `admin`, `staff`, `caddie` สิทธิ์เพิ่มคือ `approvalLevel` เป็น `supervisor` หรือ `manager` และ `caddieSettings` กำหนดว่าแผนก/คนไหนเห็นหรือแก้บทเรียนได้

คีย์ `localStorage` ที่ `App` อ่านตอนเปิดและเขียนทุกครั้งที่สถานะเปลี่ยน:

| คีย์ | ข้อมูล |
| --- | --- |
| `scc_v3_lang` | `en` หรือ `th` |
| `scc_v3_current_user` | id ผู้ที่ล็อกอินอยู่ ว่างแปลว่าอยู่หน้าล็อกอิน |
| `scc_v3_users` | พนักงาน รหัสผ่าน บทบาท แผนก คอร์ส ระดับอนุมัติ |
| `scc_v3_courses` | รหัสคอร์ส เช่น OC, PL, WS, RH |
| `scc_v3_departments` | ชื่อแผนก |
| `scc_v3_logo` | โลโก้ที่อัปโหลดเอง |
| `scc_v3_caddie_settings` | ใครเห็น/แก้โมดูลอบรมแคดดี้ |
| `scc_v3_channels` | ห้องสนทนา และเงื่อนไขการมองเห็น |
| `scc_v3_posts` | ประกาศ ไฟล์แนบ รีแอ็กชัน ตอบกลับ สถานะอนุมัติ |
| `scc_v3_meetings` | โพสต์ประชุม (ลิงก์, แพลตฟอร์ม, วันเวลา) |
| `scc_v3_chapters` | บทเรียน แบบทดสอบ คะแนน วิดีโอที่ดูจบ |
| `scc_v3_training_collections` | ชุดบทเรียนและรูปปก |
| `scc_v3_highlights` | รายการบนปฏิทิน |
| `scc_v3_notifications` | กระดิ่งแจ้งเตือน |

รหัสผ่านและเนื้อหาบทเรียนตั้งต้นอยู่ในไฟล์นี้ ล็อกอินเทียบ `empId` กับ `password` ในรายชื่อผู้ใช้บนเบราว์เซอร์ ไม่ได้ส่งไปเซิร์ฟเวอร์

### `src/utils/trainingFileStore.js`

เก็บไฟล์ที่ผู้ใช้อัปโหลดใน IndexedDB ชื่อ `scc_training_files_db` สโตร์ `files` คีย์คือ `id`

| ฟังก์ชัน | ทำอะไร |
| --- | --- |
| `saveTrainingFile` | แปลง `File` เป็น `ArrayBuffer` แล้วบันทึก คืน metadata ไม่เก็บตัวไบต์ใน `localStorage` |
| `getTrainingFile` / `deleteTrainingFile` | อ่านหรือลบเรคอร์ด |
| `normalizeChapterAttachments` | แปลงบทเรียนรูปแบบเก่า (ฟิลด์ `fileUrl` / `fileStorageId` เดี่ยว) เป็นอาร์เรย์ `attachments` |
| `parseTrainingExternalUrl` | แยก Google Docs/Sheets/Slides/Forms/Drive, YouTube, PDF, รูป และลิงก์ทั่วไป เป็น `embedUrl` |
| `detectDocumentKind` | คืนชนิดไฟล์: `pdf`, `word`, `excel`, `powerpoint`, `video`, `image`, `text`, `google-*`, `link`, `unknown` |
| `formatFileSize` | แสดงขนาดเป็น B / KB / MB |

`localStorage` จึงเก็บแค่ `fileStorageId` ตัวไฟล์จริงอยู่ใน IndexedDB ของเบราว์เซอร์เครื่องนั้น

### `src/components/TrainingDocumentViewer.jsx`

พรีวิวไฟล์แนบของบทเรียนตามชนิดที่ `detectDocumentKind` คืน

| ชนิด | วิธีแสดง |
| --- | --- |
| PDF | `pdfjs-dist` วาดลง canvas มีซูมและเปลี่ยนหน้า |
| DOCX | `mammoth` แปลงเป็น HTML |
| XLSX / CSV | `xlsx` อ่านชีตเป็นตาราง |
| PPTX | `pptx-preview` |
| รูป / วิดีโอที่อัปโหลด | blob URL จาก IndexedDB |
| Google / YouTube | iframe จาก `embedUrl` |
| DOC / PPT รุ่นเก่า | บอกให้ดาวน์โหลด เพราะพรีวิวในเบราว์เซอร์ไม่ได้ |

วิดีโอที่อยู่ใน `lockedVideoIds` แสดงล็อกไว้ จนกว่าวิดีโอก่อนหน้าจะถูกดูจบ แล้ว `onVideoWatched` ส่งกลับไปที่ `App`

### `server.js`

Express สร้างตาราง SQLite ตอนสตาร์ต และใส่ข้อมูลตัวอย่างครั้งแรกเมื่อตาราง `channels` ว่าง

กลุ่ม API ที่ **ฝั่ง `App.jsx` เรียกจริง** คือ session นับเวลาเข้าอบรม:

| เมธอดและพาธ | ผลลัพธ์ |
| --- | --- |
| `POST /api/training-sessions` | เปิด session สถานะ `active` ถ้าผู้ใช้มี session ค้างและ heartbeat ยังไม่เกิน 10 นาที ตอบ 409 |
| `GET /api/training-sessions/active/:userId` | session ที่ยัง `active` หรือ `paused` ถ้าเงียบเกิน 10 นาทีเปลี่ยนเป็น `incomplete` |
| `GET /api/training-sessions/:userId` | ประวัติทั้งหมด พร้อมปรับสถานะที่หมดเวลา |
| `POST /api/training-sessions/:id/heartbeat` | บวกวินาทีที่ผ่านเข้า `credited_seconds` ครบ `required_seconds` แล้วเป็น `completed` ช่องว่างเกิน 120 วินาทีทำให้ `paused` |
| `POST /api/training-sessions/:id/resume` | กลับมา `active` ภายใน 10 นาที ไม่นับช่วงที่หยุด |
| `POST /api/training-sessions/:id/finish` | จบเป็น `incomplete` ถ้ายังไม่ครบเวลา |

กลุ่ม API ที่ **มีในเซิร์ฟเวอร์แต่ `App.jsx` ไม่เรียก** (ข้อมูลห้องเรียนของ UI ปัจจุบันไม่ได้อยู่ที่นี่):

- `GET /api/init` รวมแชนเนล โพสต์ เอกสาร ควิซ ผลสอบ แจ้งเตือน แชท ตาราง
- `POST /api/channels`, `/api/posts`, `/api/posts/:id/replies`
- `POST /api/documents` อัปโหลดด้วย Multer ไป `uploads/` แล้วเสิร์ฟที่ `/uploads`
- `POST /api/documents/:id/read`, `/api/quizzes`, `/api/quiz-results`
- `POST /api/chat`, `/api/schedules`, `/api/notifications/read-all`

`README.md` ระบุไว้ว่าตัวนับเวลายืนยันว่าผู้ใช้ยังเปิดแอป SCC อยู่ ไม่ได้ตรวจว่าอยู่ใน Meet หรือ Zoom จริง และเชื่อ `userId` ที่ไคลเอนต์ส่งมา

## การไหลของข้อมูล

### 1. เปิดแอปและล็อกอิน

```mermaid
flowchart TD
  open[เปิดหน้าเว็บ] --> main[main.jsx เรนเดอร์ App]
  main --> read[อ่าน scc_v3_* จาก localStorage]
  read --> hasUser{มี current_user?}
  hasUser -->|ไม่มี| login[ฟอร์มรหัสพนักงานและรหัสผ่าน]
  login --> match{ตรงกับ users ในหน่วยความจำ?}
  match -->|ไม่ตรง| login
  match -->|ตรง| saveId[เขียน scc_v3_current_user]
  hasUser -->|มี| route{hash}
  saveId --> route
  route -->|#/admin และเป็น admin| admin[หน้าจัดการผู้ใช้]
  route -->|#/ หรือไม่ใช่ admin| shell[แถบซ้าย + มุมมองที่เลือก]
  shell --> bootApi[GET active session และประวัติของผู้ใช้]
  bootApi --> sqlite[(training.db)]
```

ทุกการแก้ `users`, `posts`, `chapters` และคีย์อื่นในตารางด้านบนถูกเขียนกลับ `localStorage` ใน `useEffect` เดียว การรีเฟรชจึงได้ข้อมูลเดิมบนเครื่องนั้น session นับเวลาอย่างเดียวที่หายได้ถ้าเซิร์ฟเวอร์ไม่รัน

### 2. ประกาศ ประชุม และการอนุมัติชั่วโมง

```mermaid
flowchart TD
  composer[โค้มโพเซอร์ในแชนเนล] --> mode{โหมด}
  mode -->|ประกาศ| post[เพิ่มลง posts]
  mode -->|ประชุม| meet[เพิ่มลง meetings]
  mode -->|ไฟล์แนบ| idb[(IndexedDB)]
  idb --> meta[เก็บ fileStorageId ในโพสต์]
  meta --> post
  post --> mention[สแกน @All @แผนก @ชื่อ]
  meet --> mention
  mention --> bell[notifications ใน localStorage]

  post --> sched{type announcement และ approvalStatus scheduled}
  sched --> timer[ทุก 30 วินาที เทียบเวลาจบกับตอนนี้]
  timer --> approver[หา supervisor/manager แผนกและคอร์สเดียวกัน]
  approver --> pending[ตั้งโพสต์เป็น pending และแจ้งกระดิ่ง]
  pending --> decision{ผู้อนุมัติ}
  decision -->|อนุมัติ| hours[ชั่วโมงขึ้นในสรุปของผู้เข้าอบรม]
  decision -->|ไม่อนุมัติ| rejected[สถานะ rejected]

  meet --> join[กดเข้าร่วม]
  join --> popup[เปิด meetLink ในแท็บใหม่]
  join --> start["POST /api/training-sessions"]
  start --> beat[heartbeat ขณะสถานะ active]
  beat --> credit{creditedSeconds ครบ requiredSeconds?}
  credit -->|ครบ| done[status completed และแจ้งกระดิ่ง]
  credit -->|ช่องว่างเกิน 120 วินาที| pause[status paused]
  pause --> resume{กด resume ภายใน 10 นาที?}
  resume -->|ทัน| beat
  resume -->|เกิน| incomplete[status incomplete]
```

ชั่วโมงจากประกาศ (`getTrainingDurationHours` ของโพสต์ที่อนุมัติแล้ว) กับชั่วโมงจาก heartbeat (`creditedSeconds / 3600`) เป็นคนละชุด ประกาศต้องมีผู้อนุมัติ ชั่วโมงจากเซสชันมาจากเวลาที่แอปยังส่ง heartbeat ได้

### 3. อีเลิร์นนิง

```mermaid
flowchart TD
  editor[แอดมินหรือผู้มีสิทธิ์แก้บทเรียน] --> cover[อัปโหลดรูปปกคอลเลกชัน]
  editor --> lesson[สร้างบทเรียน เกณฑ์ผ่าน และคำถาม]
  editor --> files[อัปโหลดไฟล์หรือวางลิงก์]
  cover --> idb[(IndexedDB)]
  files --> idb
  cover --> ls[(localStorage chapters และ collections)]
  files --> ls
  lesson --> ls

  learner[ผู้ใช้ที่มองเห็นคอลเลกชัน] --> list[มุมมอง book กรองตาม visibility]
  list --> study[เปิดบท ขั้น lesson]
  study --> viewer[TrainingDocumentViewer]
  viewer --> kind{ชนิดไฟล์}
  kind -->|อัปโหลด| idb
  kind -->|ลิงก์ภายนอก| embed[iframe หรือ URL ตรง]
  kind -->|pdf word excel pptx| parse[pdfjs / mammoth / xlsx / pptx-preview]

  study --> video{วิดีโอถัดไป}
  video -->|วิดีโอก่อนหน้ายังไม่จบ| lock[ล็อกไฟล์นั้น]
  video -->|ดูจบหรือยืนยัน YouTube| watched[watchedVideoIdsByUserId]
  watched --> ls

  study --> quiz[ขั้น quiz ให้คะแนนในเบราว์เซอร์]
  quiz --> pass{คะแนนถึง passingScore?}
  pass -->|ถึง หรือไม่มีคำถาม| complete[เพิ่ม userId ใน completedByUserIds และ quizScores]
  pass -->|ไม่ถึง| retry[อยู่หน้าผลลัพธ์ ทำใหม่ได้]
  complete --> ls
```

การอ่านเอกสารและการดูวิดีโอไม่ไปบวกชั่วโมงใน `training_sessions` ชั่วโมงนั้นเกิดเฉพาะตอนกดเข้าร่วมประชุมแล้ว heartbeat สำเร็จ

### 4. แดชบอร์ดผู้จัดการ

เมื่อ `railView` เป็น `training-dashboard` และผู้ใช้เป็น `manager` แอปดึง `GET /api/training-sessions/:userId` ทีละชุด ไม่เกิน 8 คน ของผู้ใช้ที่คอร์สตรงกับผู้จัดการ แล้วแสดงสถานะ `active`, `paused`, `completed`, `incomplete` ข้อมูลผู้ใช้ยังมาจาก `localStorage` เซิร์ฟเวอร์ไม่มีตารางพนักงาน

## สองชุดข้อมูลที่ยังไม่เชื่อมกัน

ตาราง `channels`, `posts`, `documents`, `quizzes`, `quiz_results`, `notifications`, `chat_messages`, `schedules` ใน `server.js` เป็นคนละสายกับ UI ที่ใช้อยู่

สายที่ผู้ใช้เห็นวันนี้:

- เนื้อหา, คน, สิทธิ์, คะแนนบทเรียน, แจ้งเตือน อยู่ใน `localStorage`
- ไฟล์บทเรียนและไฟล์แนบโพสต์ อยู่ใน IndexedDB
- เวลาเข้าอบรมออนไลน์ อยู่ใน `training.db` ผ่าน `/api/training-sessions`

การล้างข้อมูลเบราว์เซอร์ทำให้บทเรียนและบัญชีหาย แต่แถวใน `training.db` ยังอยู่ การลบ `training.db` ทำให้ประวัติชั่วโมงจาก heartbeat หาย โดยไม่กระทบโพสต์ใน `localStorage`
