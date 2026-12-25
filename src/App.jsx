import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Video,
  BookOpen,
  Calendar as CalendarIcon,
  Bell,
  MoreVertical,
  Plus,
  UserPlus,
  Smile,
  FileText,
  Upload,
  CheckCircle2,
  Check,
  Clock,
  X,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  User,
  KeyRound,
  AtSign,
  Image as ImageIcon,
  Edit3,
  Trash2,
  ShieldCheck,
  LogOut,
  Paperclip,
  Users,
  Search,
  Filter,
  Award,
  Globe,
  RotateCcw,
  Lock,
  Settings,
  ArrowUpDown,
  ChevronUp,
  ChevronDown,
  Menu,
  Megaphone,
} from 'lucide-react';

import TrainingDocumentViewer from './components/TrainingDocumentViewer';
import {
  deleteTrainingFile,
  detectDocumentKind,
  formatFileSize,
  getTrainingFile,
  normalizeChapterAttachments,
  parseTrainingExternalUrl,
  saveTrainingFile,
} from './utils/trainingFileStore';

const TRAINING_API_BASE_URL =
  import.meta.env.VITE_TRAINING_API_URL || 'http://localhost:3001';

async function requestTrainingApi(path, options = {}) {
  let response;
  try {
    response = await fetch(`${TRAINING_API_BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
  } catch {
    throw new Error('Attendance server is unreachable.');
  }

  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error || 'Attendance request failed.');
  }
  return result;
}

function addTrainingCompletionNotification(setNotifications, session, trainee, lang) {
  if (session?.status !== 'completed' || session.userId !== trainee?.id) return;

  const userId = trainee.id;
  const notificationId = `notif-training-completed-${session.id}`;
  setNotifications((current) => {
    const withoutSample = current.filter(
      (notification) =>
        !(
          notification.type === 'training_completed' &&
          notification.isSample &&
          notification.targetUserId === userId
        )
    );
    if (withoutSample.some((notification) => notification.id === notificationId)) {
      return withoutSample;
    }

    return [
      {
        id: notificationId,
        type: 'training_completed',
        targetUserId: userId,
        sourceLabel: session.meetingTitle || 'Training',
        creditedSeconds: session.creditedSeconds,
        attendees: session.userName
          ? [{ name: session.userName, position: trainee.position || '' }]
          : [],
        approvalStatus: 'pending',
        targetRailView: 'bell',
        time: new Date().toLocaleTimeString(lang === 'th' ? 'th-TH' : 'en-US', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        isRead: false,
      },
      ...withoutSample,
    ];
  });
}

function createTrainingCompletionSample(userId, lang) {
  return {
    id: `notin-training-completed-sample-${userId}`,
    type: 'training_completed',
    targetUserId: userId,
    sourceLabel:
      lang === 'th'
        ? 'ตัวอย่าง: ปฐมนิเทศมาตรฐานการปฏิบัติงาน'
        : 'Sample: Annual Operations Standards Training',
    creditedSeconds: 3 * 60 * 60,
    attendees:
      lang === 'th'
        ? [
            { name: 'ตัวอย่างผู้เข้าอบรม 1', position: 'พนักงานปฏิบัติการ' },
            { name: 'ตัวอย่างผู้เข้าอบรม 2', position: 'หัวหน้าทีม' },
          ]
        : [
            { name: 'Sample Trainee 1', position: 'Operations Associate' },
            { name: 'Sample Trainee 2', position: 'Team Supervisor' },
          ],
    approvalStatus: 'pending',
    targetRailView: 'bell',
    time: new Date().toLocaleTimeString(lang === 'th' ? 'th-TH' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    }),
    isRead: false,
    isSample: true,
  };
}

function formatLessonTitle(title) {
  return String(title || '')
    .replace(/^chapter\s*\d*\s*:\s*/i, '')
    .trim();
}

function ensureTrainingCompletionSample(current, sample) {
  const existingSample = current.find((notification) => notification.id === sample.id);
  if (existingSample) {
    return current.map((notification) =>
      notification.id === sample.id
        ? {
            ...sample,
            ...notification,
            attendees: notification.attendees?.some(
              (attendee) => typeof attendee === 'object' && attendee !== null
            )
              ? notification.attendees
              : sample.attendees,
            approvalStatus: notification.approvalStatus || sample.approvalStatus,
            isSample: true,
          }
        : notification
    );
  }
  if (
    current.some(
      (notification) =>
        notification.targetUserId === sample.targetUserId &&
        notification.type === 'training_completed'
    )
  ) {
    return current;
  }
  return [sample, ...current];
}

function addTrainingCompletionSample(setNotifications, userId, lang) {
  const sample = createTrainingCompletionSample(userId, lang);
  setNotifications((current) => ensureTrainingCompletionSample(current, sample));
}

// ==================== TRANSLATIONS (DEFAULT: ENGLISH, SWITCHABLE TO THAI) ====================
const TRANSLATIONS = {
  en: {
    appTitle: 'SCC engine - Training & Communication Portal',
    loginSubtitle: 'Enter your Employee ID and Password to sign in',
    empIdLabel: 'Employee ID',
    empIdPlaceholder: 'e.g., 1001 or 105',
    passwordLabel: 'Password',
    passwordPlaceholder: 'Enter password',
    loginBtn: 'Sign In',
    quickDemoLabel: 'Quick-fill demo account (Password: 1234)',
    adminLinkText: 'Admin Portal: Manage User Permissions & Roles',
    invalidLogin: 'Invalid Employee ID or Password',
    adminPortalBadge: 'Admin • User Permissions',
    backToWorkspace: 'Training Workspace →',
    logout: 'Sign Out',
    navHome: 'Announcements',
    navCamera: 'Meetings',
    navBook: 'E-learning',
    navCalendar: 'Calendar',
    navBell: 'Alerts',
    navTrainingDashboard: 'Training Dashboard',
    managerDashboardTitle: 'Training Progress by Employee',
    managerDashboardDesc: 'Training progress for employees assigned to your golf course.',
    managerDashboardLearners: 'Employees in this course',
    managerDashboardTrackedHours: 'Completed attendance hours',
    managerDashboardLessonHours: 'Completed lesson hours',
    managerDashboardTotalHours: 'Total training hours',
    managerDashboardMissingLessons: 'Lessons not completed',
    managerDashboardHoursNotSet: 'Credit hours not set',
    managerDashboardAllComplete: 'All assigned lessons completed',
    managerDashboardNoLessons: 'No lessons assigned',
    managerDashboardNoUsers: 'No employees are assigned to this golf course.',
    managerDashboardLoading: 'Loading attendance records...',
    managerDashboardLoadError: 'Could not load attendance records.',
    managerDashboardRetry: 'Retry',
    chapterTrainingHours: 'Training credit hours',
    chapterNoTrainingHours: 'Do not credit training hours',
    chapterHasQuiz: 'Include a quiz',
    chapterNoQuiz: 'No quiz',
    department: 'Department',
    addChannel: 'Add channel',
    editChannelTitle: 'Edit Department Channel',
    addChannelTitle: 'Create New Department Channel',
    channelPlaceholder: 'e.g., Accounting, Proshop, F&B...',
    edit: 'Edit',
    delete: 'Delete',
    cancel: 'Cancel',
    save: 'Save',
    create: 'Create',
    post: 'Post',
    announcement: 'Announcement',
    onlineMeetingBadge: 'Online Meeting Room (Meet / Zoom)',
    announcementBadge: 'Department Training Announcements',
    createMeetingBtn: 'Create Online Meeting',
    joinMeetingBtn: 'Start Tracking & Join',
    resumeTraining: 'Resume Training',
    returnToMeeting: 'Return to Meeting',
    finishTraining: 'End Training',
    requiredDurationMissing: 'Set a valid meeting duration before starting attendance tracking.',
    attendanceServerUnavailable: 'Attendance tracking is unavailable. Your time is not being recorded.',
    attendancePaused: 'Connection interrupted. Time is paused; reconnect within 10 minutes to continue.',
    attendanceTrackingNotice: 'The timer records this app session; it cannot yet verify presence inside Meet or Zoom.',
    attendanceActive: 'Attendance tracking is active.',
    attendanceCompleted: 'Training completed. Your tracked hours have been recorded.',
    attendanceIncomplete: 'Training ended before completion. No training hours were credited.',
    trackedActualHours: 'Actual Tracked Hours',
    actualSessionHistory: 'Meeting Attendance History',
    noTrackedTrainingSessions: 'No tracked meeting sessions yet.',
    sessionStatusActive: 'In progress',
    sessionStatusPaused: 'Paused',
    sessionStatusCompleted: 'Completed',
    sessionStatusIncomplete: 'Incomplete · no credit',
    selectDate: 'Select date',
    selectTime: 'Select time',
    today: 'Today',
    clear: 'Clear',
    startTime: 'Start Time',
    endTime: 'End Time',
    applyTime: 'Apply Time',
    caddieAcademyBadge: 'E-learning',
    caddiePageTitle: 'E-learning Courses',
    caddiePageDesc:
      'Choose a course card to browse its lessons and complete quizzes.',
    createChapterBtn: 'Create Lesson',
    editChapterBtn: 'Edit Lesson',
    studyChapterBtn: 'Study & Take Quiz',
    reviewChapterBtn: 'Review & Retake Quiz',
    completedBadge: 'Completed',
    pendingBadge: 'Not Completed',
    visibleAll: '👁️ Visible to Everyone',
    visibleSpecific: '🔒 Restricted Access',
    resultsBtn: 'Results',
    takeQuizBtn: 'Take Post-Test Quiz',
    markCompleteBtn: 'Mark Chapter as Completed',
    submitQuizBtn: 'Submit Quiz Answers',
    retakeQuizBtn: 'Retake Quiz',
    quizPassed: 'Congratulations! You passed the quiz.',
    quizFailed: 'Score below passing threshold. Please review and try again.',
    calendarTitle: 'Training Schedule & Activity Highlights',
    calendarDesc: 'Click any date cell on the calendar to add a highlight and choose who can see it.',
    bellTitle: 'Notifications',
    bellDesc: 'Alerts for mentions and training activity.',
    markAllRead: 'Mark all as read',
    noNotifications: 'No notifications yet.',
    profileTitle: 'My Profile',
    profileDesc: 'Review training progress and update your personal details or password',
    trainingDashboard: 'Training Dashboard',
    actualTrackedHours: 'Completed Tracked Hours',
    approvedHours: 'Approved Hours',
    pendingHours: 'Hours Pending Approval',
    approvedSessions: 'Approved Sessions',
    pendingApproval: 'Pending Approval',
    completedModules: 'Completed Modules',
    trainingHistory: 'Training History',
    trainingRecordEmpty: 'No training attendance records yet.',
    trainingHoursBasis: 'Meeting hours use server-recorded active time; scheduled hours remain estimates.',
    hoursUnit: 'hrs',
    statusApproved: 'Approved',
    statusPending: 'Awaiting approval',
    statusScheduled: 'Scheduled',
    fullName: 'Full Name',
    phone: 'Phone Number',
    position: 'Position',
    saveChanges: 'Save Changes',
    caddiePermBtn: 'Permissions & Editors',
    caddiePermTitle: 'E-learning Access & Editor Permissions',
    caddieVisibilityLabel: 'Departments & users who can see E-learning',
    caddieEditorsLabel: 'Authorized Training Content Creators & Editors',
    caddieReadOnlyNote: 'Learners can view the training content but cannot edit it.',
    channelVisLabel: 'Audience / Channel Visibility',
    visEveryone: 'Everyone (All Depts)',
    visDept: 'Specific Departments',
    visUsers: 'Specific Employees',
    highlightEveryone: 'Everyone (All)',
    highlightCaddies: 'Caddies Only',
    highlightStaff: 'Staff Only',
    selectDeptHelp: 'Select which departments can see this room:',
    selectUsersHelp: 'Select which employees can see this room:',
  },
  th: {
    appTitle: 'SCC engine - ระบบอบรมและสื่อสารภายในองค์กร',
    loginSubtitle: 'กรุณากรอกเลขพนักงานและรหัสผ่านเพื่อเข้าสู่ระบบ',
    empIdLabel: 'เลขพนักงาน (Employee ID)',
    empIdPlaceholder: 'เช่น 1001 หรือ 105',
    passwordLabel: 'รหัสผ่าน (Password)',
    passwordPlaceholder: 'กรอกรหัสผ่าน',
    loginBtn: 'เข้าสู่ระบบ (Login)',
    quickDemoLabel: 'คลิกเพื่อกรอกบัญชีทดสอบอัตโนมัติ (รหัสผ่าน: 1234)',
    adminLinkText: 'สำหรับผู้ดูแลระบบ: ไปยังหน้ากำหนดสิทธิ์ผู้ใช้ (Admin Link)',
    invalidLogin: 'เลขพนักงานหรือรหัสผ่านไม่ถูกต้อง',
    adminPortalBadge: 'Admin • ระบบกำหนดสิทธิ์ผู้ใช้งาน',
    backToWorkspace: 'ไปยังหน้าห้องอบรม (User View) →',
    logout: 'ออกจากระบบ',
    navHome: 'ประกาศ',
    navCamera: 'ประชุม',
    navBook: 'E-learning',
    navCalendar: 'ปฏิทิน',
    navBell: 'แจ้งเตือน',
    navTrainingDashboard: 'สรุปผลอบรม',
    managerDashboardTitle: 'ความคืบหน้าการอบรมรายบุคคล',
    managerDashboardDesc: 'สรุปความคืบหน้าของพนักงานในสนามกอล์ฟเดียวกับคุณ',
    managerDashboardLearners: 'พนักงานในสนามนี้',
    managerDashboardTrackedHours: 'ชั่วโมงเข้าอบรมจริง',
    managerDashboardLessonHours: 'ชั่วโมงบทเรียนที่เรียนจบ',
    managerDashboardTotalHours: 'ชั่วโมงอบรมรวม',
    managerDashboardMissingLessons: 'บทเรียนที่ยังไม่จบ',
    managerDashboardHoursNotSet: 'ยังไม่ได้กำหนดชั่วโมง',
    managerDashboardAllComplete: 'เรียนครบทุกบทที่ได้รับมอบหมาย',
    managerDashboardNoLessons: 'ไม่มีบทเรียนที่ได้รับมอบหมาย',
    managerDashboardNoUsers: 'ไม่พบพนักงานที่สังกัดสนามกอล์ฟนี้',
    managerDashboardLoading: 'กำลังโหลดประวัติการเข้าอบรม...',
    managerDashboardLoadError: 'โหลดประวัติการเข้าอบรมไม่สำเร็จ',
    managerDashboardRetry: 'ลองอีกครั้ง',
    chapterTrainingHours: 'ชั่วโมงอบรมของบทเรียน',
    chapterNoTrainingHours: 'ไม่เก็บชั่วโมงอบรม',
    chapterHasQuiz: 'มีแบบทดสอบ',
    chapterNoQuiz: 'ไม่มีแบบทดสอบ',
    department: 'Department',
    addChannel: 'Add channel',
    editChannelTitle: 'แก้ไขชื่อห้อง / แผนก',
    addChannelTitle: 'เพิ่มแผนก / ห้องอบรมใหม่',
    channelPlaceholder: 'เช่น Accounting, Proshop, F&B...',
    edit: 'แก้ไข',
    delete: 'ลบ',
    cancel: 'ยกเลิก',
    save: 'บันทึก',
    create: 'สร้างห้อง',
    post: 'Post',
    announcement: 'Announcement',
    onlineMeetingBadge: 'ห้องประชุมออนไลน์ (Meet / Zoom)',
    announcementBadge: 'ประกาศการอบรมประจำแผนก',
    createMeetingBtn: 'สร้างโพสต์ประชุมออนไลน์',
    joinMeetingBtn: 'เริ่มบันทึกเวลาและเข้าประชุม',
    resumeTraining: 'กลับเข้าอบรมต่อ',
    returnToMeeting: 'กลับเข้าห้องประชุม',
    finishTraining: 'จบการอบรม',
    requiredDurationMissing: 'กรุณากำหนดเวลาเริ่มและสิ้นสุดการประชุมก่อนเริ่มจับเวลา',
    attendanceServerUnavailable: 'ระบบบันทึกเวลาใช้งานไม่ได้ ชั่วโมงอบรมยังไม่ถูกบันทึก',
    attendancePaused: 'การเชื่อมต่อขาดหาย ระบบหยุดนับเวลา กรุณากลับเข้ามาภายใน 10 นาที',
    attendanceTrackingNotice: 'ระบบจับเวลาการใช้งานหน้านี้ แต่ยังยืนยันการอยู่ในห้อง Meet หรือ Zoom ไม่ได้',
    attendanceActive: 'ระบบกำลังบันทึกเวลาอบรม',
    attendanceCompleted: 'อบรมครบแล้ว ระบบบันทึกชั่วโมงเรียบร้อย',
    attendanceIncomplete: 'จบการอบรมก่อนครบเวลา จึงไม่ได้รับชั่วโมงอบรม',
    trackedActualHours: 'ชั่วโมงอบรมจริงที่บันทึก',
    actualSessionHistory: 'ประวัติการเข้าอบรมออนไลน์',
    noTrackedTrainingSessions: 'ยังไม่มีประวัติการจับเวลาอบรม',
    sessionStatusActive: 'กำลังอบรม',
    sessionStatusPaused: 'หยุดชั่วคราว',
    sessionStatusCompleted: 'อบรมครบแล้ว',
    sessionStatusIncomplete: 'ไม่ครบ · ไม่ได้รับชั่วโมง',
    selectDate: 'เลือกวันที่',
    selectTime: 'เลือกเวลา',
    today: 'วันนี้',
    clear: 'ล้างค่า',
    startTime: 'เวลาเริ่ม',
    endTime: 'เวลาสิ้นสุด',
    applyTime: 'ยืนยันเวลา',
    caddieAcademyBadge: 'E-learning',
    caddiePageTitle: 'หลักสูตร E-learning',
    caddiePageDesc:
      'เลือกการ์ดหลักสูตรเพื่อดูบทเรียนย่อยและทำแบบทดสอบ',
    createChapterBtn: 'สร้างบทเรียน',
    editChapterBtn: 'แก้ไขบทเรียน',
    studyChapterBtn: 'เข้าเรียนและทำแบบทดสอบ',
    reviewChapterBtn: 'ทบทวนเนื้อหา / ทำแบบทดสอบ',
    completedBadge: 'อ่านและสอบผ่านแล้ว',
    pendingBadge: 'ยังไม่จบ',
    visibleAll: '👁️ เห็นได้ทุกคน',
    visibleSpecific: '🔒 เฉพาะผู้ที่กำหนด',
    resultsBtn: 'ผลสอบ',
    takeQuizBtn: 'เริ่มทำแบบทดสอบท้ายบท',
    markCompleteBtn: 'ยืนยันว่าอ่านบทนี้จบแล้ว',
    submitQuizBtn: 'ส่งคำตอบแบบทดสอบ',
    retakeQuizBtn: 'ทำแบบทดสอบอีกครั้ง',
    quizPassed: 'ยินดีด้วย! คุณสอบผ่านเกณฑ์เรียบร้อยแล้ว',
    quizFailed: 'คะแนนยังไม่ถึงเกณฑ์ กรุณาทบทวนเนื้อหาและลองใหม่อีกครั้ง',
    calendarTitle: 'ปฏิทินกำหนดการและ Highlight กิจกรรม',
    calendarDesc: 'คลิกที่ช่องวันที่ในปฏิทินเพื่อเพิ่ม Highlight และเลือกผู้ที่มีสิทธิ์มองเห็นได้',
    bellTitle: 'การแจ้งเตือน',
    bellDesc: 'การแจ้งเตือนเมื่อมีการกล่าวถึงคุณและกิจกรรมการอบรม',
    markAllRead: 'ทำเครื่องหมายว่าอ่านแล้วทั้งหมด',
    noNotifications: 'ยังไม่มีการแจ้งเตือนในขณะนี้',
    profileTitle: 'ข้อมูลส่วนตัว (Profile)',
    profileDesc: 'ดูความคืบหน้าการอบรมและแก้ไขข้อมูลส่วนตัวหรือรหัสผ่าน',
    trainingDashboard: 'แดชบอร์ดการอบรม',
    actualTrackedHours: 'ชั่วโมงอบรมจริงที่ครบแล้ว',
    approvedHours: 'ชั่วโมงที่อนุมัติแล้ว',
    pendingHours: 'ชั่วโมงรออนุมัติ',
    approvedSessions: 'การอบรมที่อนุมัติแล้ว',
    pendingApproval: 'รออนุมัติ',
    completedModules: 'บทเรียนที่เรียนจบ',
    trainingHistory: 'ประวัติการอบรม',
    trainingRecordEmpty: 'ยังไม่มีประวัติการเข้าร่วมอบรม',
    trainingHoursBasis: 'ชั่วโมงประชุมใช้เวลาที่เซิร์ฟเวอร์บันทึก ส่วนชั่วโมงตามกำหนดการเป็นเพียงค่าประมาณ',
    hoursUnit: 'ชม.',
    statusApproved: 'อนุมัติแล้ว',
    statusPending: 'รออนุมัติ',
    statusScheduled: 'กำหนดการ',
    fullName: 'ชื่อ-นามสกุล',
    phone: 'เบอร์โทรศัพท์',
    position: 'ตำแหน่ง',
    saveChanges: 'บันทึกข้อมูล',
    caddiePermBtn: 'กำหนดสิทธิ์ Training',
    caddiePermTitle: 'กำหนดสิทธิ์ E-learning และผู้จัดการเนื้อหา',
    caddieVisibilityLabel: 'แผนกหรือบุคคลที่มองเห็น E-learning',
    caddieEditorsLabel: 'ผู้มีสิทธิ์สร้าง/แก้ไข/อัปเดตเนื้อหาการอบรม',
    caddieReadOnlyNote: 'ผู้เรียนสามารถดูเนื้อหาได้ แต่ไม่สามารถแก้ไขเนื้อหาได้',
    channelVisLabel: 'กำหนดการมองเห็นของห้องประกาศ',
    visEveryone: 'ทุกคน (All)',
    visDept: 'เฉพาะแผนกที่เลือก',
    visUsers: 'เฉพาะบุคคลที่เลือก',
    highlightEveryone: 'ทุกคน',
    highlightCaddies: 'เฉพาะแคดดี้',
    highlightStaff: 'เฉพาะพนักงาน',
    selectDeptHelp: 'เลือกแผนกที่มีสิทธิ์มองเห็นห้องนี้:',
    selectUsersHelp: 'เลือกพนักงานที่มีสิทธิ์มองเห็นห้องนี้:',
  },
};

const MONTHS_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const MONTHS_TH = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
];

const TIME_SLOTS = [
  '07:00', '07:30', '08:00', '08:30', '09:00', '09:30',
  '10:00', '10:30', '11:00', '11:30', '12:00', '12:30',
  '13:00', '13:30', '14:00', '14:30', '15:00', '15:30',
  '16:00', '16:30', '17:00', '17:30', '18:00', '19:00', '20:00',
];

function getTrainingEndTimestamp(post) {
  const date = String(post.date || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  const timeRange = String(post.timeRange || '').match(
    /^\s*(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})\s*$/
  );
  if (!date || !timeRange) return null;

  const [, day, month, year] = date;
  const [, , , endHour, endMinute] = timeRange;
  const timestamp = new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(endHour),
    Number(endMinute)
  ).getTime();
  return Number.isFinite(timestamp) ? timestamp : null;
}

function getTrainingDurationHours(post) {
  const timeRange = String(post.timeRange || '').match(
    /^\s*(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})\s*$/
  );
  if (!timeRange) return 0;

  const [, startHour, startMinute, endHour, endMinute] = timeRange;
  const start = Number(startHour) * 60 + Number(startMinute);
  let end = Number(endHour) * 60 + Number(endMinute);
  if (end < start) end += 24 * 60;
  return (end - start) / 60;
}

async function compressPngLosslessly(file) {
  const targetBytes = 1024 * 1024;
  if (file.type !== 'image/png' || file.size <= targetBytes) return file;

  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not create an image compression context.');
    context.drawImage(bitmap, 0, 0);

    const compressedBlob = await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not encode the PNG image.'));
      }, 'image/png');
    });

    return compressedBlob.size < file.size
      ? new File([compressedBlob], file.name, { type: 'image/png', lastModified: file.lastModified })
      : file;
  } finally {
    bitmap.close();
  }
}

function PostAttachment({ attachment }) {
  const [fileUrl, setFileUrl] = useState('');
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    let objectUrl = '';

    getTrainingFile(attachment.fileStorageId)
      .then((record) => {
        if (!active) return;
        if (!record?.data) {
          setLoadError('Attachment file is unavailable in this browser.');
          return;
        }
        objectUrl = URL.createObjectURL(
          new Blob([record.data], { type: attachment.mimeType || record.type || 'application/octet-stream' })
        );
        setFileUrl(objectUrl);
      })
      .catch((error) => {
        if (active) setLoadError(error.message || 'Failed to load attachment.');
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [attachment.fileStorageId, attachment.mimeType]);

  if (loadError) {
    return <p className="text-xs text-rose-600">{loadError}</p>;
  }
  if (!fileUrl) return <p className="text-xs text-gray-400">Loading attachment...</p>;

  if (attachment.mimeType?.startsWith('image/')) {
    return (
      <a href={fileUrl} target="_blank" rel="noreferrer" className="block">
        <img
          src={fileUrl}
          alt={attachment.name}
          className="max-h-96 max-w-full rounded-lg border border-gray-200 object-contain"
        />
      </a>
    );
  }

  return (
    <a
      href={fileUrl}
      download={attachment.name}
      className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-[#1D63ED] hover:bg-blue-50"
    >
      <Paperclip className="h-4 w-4 shrink-0" />
      <span className="break-all">{attachment.name}</span>
      <span className="shrink-0 text-gray-500">{formatFileSize(attachment.size)}</span>
    </a>
  );
}

function MultiSelectDropdown({ options, value = [], onChange, placeholder, lang = 'en' }) {
  const selectedOptions = options.filter((option) => value.includes(option.value));

  const toggleOption = (optionValue) => {
    onChange(
      value.includes(optionValue)
        ? value.filter((selected) => selected !== optionValue)
        : [...value, optionValue]
    );
  };

  return (
    <details className="relative">
      <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-700 hover:border-[#4B89F3]">
        <span className="truncate">
          {selectedOptions.length
            ? selectedOptions.map((option) => option.label).join(', ')
            : placeholder}
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-gray-400" />
      </summary>
      <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-52 overflow-y-auto rounded-xl border border-gray-200 bg-white p-1 shadow-xl">
        {options.length ? (
          options.map((option) => {
            const selected = value.includes(option.value);
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => toggleOption(option.value)}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs ${
                  selected ? 'bg-blue-50 text-blue-800' : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <span className="min-w-0">
                  <span className="block truncate">{option.label}</span>
                  {option.description && (
                    <span className="block truncate text-[10px] text-gray-400">
                      {option.description}
                    </span>
                  )}
                </span>
                {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[#4B89F3]" />}
              </button>
            );
          })
        ) : (
          <p className="px-3 py-2 text-xs text-gray-400">
            {lang === 'th' ? 'ไม่มีตัวเลือก' : 'No options available'}
          </p>
        )}
      </div>
    </details>
  );
}

function TrainingCollectionCover({ fileStorageId, title }) {
  const [imageUrl, setImageUrl] = useState('');
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    if (!fileStorageId) {
      setImageUrl('');
      setLoadError(false);
      return undefined;
    }

    let active = true;
    let objectUrl = '';
    getTrainingFile(fileStorageId)
      .then((record) => {
        if (!active) return;
        if (!record?.data) {
          setLoadError(true);
          return;
        }
        objectUrl = URL.createObjectURL(
          new Blob([record.data], { type: record.type || 'image/*' })
        );
        setImageUrl(objectUrl);
        setLoadError(false);
      })
      .catch((error) => {
        if (!active) return;
        console.error('Could not load e-learning card image:', error);
        setLoadError(true);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [fileStorageId]);

  return imageUrl && !loadError ? (
    <img src={imageUrl} alt={title} className="h-full w-full object-cover" />
  ) : (
    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <ImageIcon className="h-10 w-10 text-blue-300" />
    </div>
  );
}

// ==================== REUSABLE CALENDAR ICON DROPDOWN PICKER ====================
function DatePickerDropdown({ value, onChange, placeholder, lang = 'en' }) {
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(2026);
  const [viewMonth, setViewMonth] = useState(10); // November
  const containerRef = useRef(null);
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const handleSelectDay = (day) => {
    const dd = String(day).padStart(2, '0');
    const mm = String(viewMonth + 1).padStart(2, '0');
    onChange(`${dd}/${mm}/${viewYear}`);
    setOpen(false);
  };

  const monthLabel =
    lang === 'th'
      ? `${MONTHS_TH[viewMonth]} ${viewYear + 543}`
      : `${MONTHS_EN[viewMonth]} ${viewYear}`;

  const todayObj = new Date();
  const todayDD = String(todayObj.getDate()).padStart(2, '0');
  const todayMM = String(todayObj.getMonth() + 1).padStart(2, '0');
  const todayYYYY = todayObj.getFullYear();
  const todayStr = `${todayDD}/${todayMM}/${todayYYYY}`;

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between gap-2 text-xs border border-gray-200 hover:border-[#4B89F3] rounded-lg px-3 py-2 bg-white text-left transition cursor-pointer"
      >
        <span className={value ? 'text-gray-800 font-medium' : 'text-gray-400'}>
          {value || placeholder || t.selectDate}
        </span>
        <CalendarIcon className="w-4 h-4 text-[#4B89F3] shrink-0" />
      </button>

      {open && (
        <div className="absolute left-0 mt-1.5 w-64 bg-white rounded-xl border border-gray-200 shadow-xl p-3 z-50">
          <div className="flex items-center justify-between mb-2">
            <button
              type="button"
              onClick={() => {
                if (viewMonth === 0) {
                  setViewMonth(11);
                  setViewYear(viewYear - 1);
                } else {
                  setViewMonth(viewMonth - 1);
                }
              }}
              className="p-1 rounded hover:bg-gray-100"
            >
              <ChevronLeft className="w-4 h-4 text-gray-600" />
            </button>
            <span className="text-xs font-bold text-gray-800">{monthLabel}</span>
            <button
              type="button"
              onClick={() => {
                if (viewMonth === 11) {
                  setViewMonth(0);
                  setViewYear(viewYear + 1);
                } else {
                  setViewMonth(viewMonth + 1);
                }
              }}
              className="p-1 rounded hover:bg-gray-100"
            >
              <ChevronRight className="w-4 h-4 text-gray-600" />
            </button>
          </div>

          <div className="grid grid-cols-7 text-center text-[10px] font-semibold text-gray-400 mb-1">
            <div>Su</div>
            <div>Mo</div>
            <div>Tu</div>
            <div>We</div>
            <div>Th</div>
            <div>Fr</div>
            <div>Sa</div>
          </div>

          <div className="grid grid-cols-7 gap-0.5 text-center text-xs">
            {cells.map((day, idx) => {
              if (!day) return <div key={`e-${idx}`} />;
              const formatted = `${String(day).padStart(2, '0')}/${String(viewMonth + 1).padStart(
                2,
                '0'
              )}/${viewYear}`;
              const isSelected = value === formatted;
              const isToday =
                todayObj.getDate() === day &&
                todayObj.getMonth() === viewMonth &&
                todayObj.getFullYear() === viewYear;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleSelectDay(day)}
                  className={`py-1.5 rounded-lg text-[11px] font-medium transition cursor-pointer relative ${
                    isSelected
                      ? 'bg-[#4B89F3] text-white font-bold shadow-xs'
                      : isToday
                      ? 'bg-blue-100 text-[#1D63ED] font-bold border-2 border-[#4B89F3] ring-1 ring-blue-300'
                      : 'hover:bg-blue-50 text-gray-700'
                  }`}
                  title={isToday ? `${t.today} (${formatted})` : formatted}
                >
                  {day}
                  {isToday && !isSelected && (
                    <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-[#1D63ED] rounded-full" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-2 pt-2 border-t border-gray-100 flex items-center justify-between text-[11px]">
            <button
              type="button"
              onClick={() => {
                onChange(todayStr);
                setOpen(false);
              }}
              className="text-[#4B89F3] font-bold hover:underline flex items-center gap-1"
            >
              <span>{t.today}:</span>
              <span className="underline">{todayStr}</span>
            </button>
            {value && (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setOpen(false);
                }}
                className="text-gray-400 hover:text-rose-500"
              >
                {t.clear}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ==================== REUSABLE DEAR MENTION DROPDOWN & VALIDATOR ====================
function DearInputDropdown({
  value,
  onChange,
  users = [],
  departments = [],
  lang = 'en',
  placeholder,
}) {
  const [open, setOpen] = useState(false);
  const [typedText, setTypedText] = useState(value || '@All');
  const containerRef = useRef(null);

  useEffect(() => {
    setTypedText(value || '');
  }, [value]);

  // Validation function: check if typedText matches @All, any department, or any user (by empId or fullName)
  const validateDear = (text) => {
    const trimmed = (text || '').trim();
    if (!trimmed) return { isValid: true, formatted: '' };
    const clean = trimmed.replace(/^@/, '').toLowerCase().trim();
    if (clean === 'all') return { isValid: true, matchedType: 'all', formatted: '@All' };

    // Match department
    const matchedDept = departments.find(
      (d) => d.toLowerCase() === clean
    );
    if (matchedDept) {
      return { isValid: true, matchedType: 'dept', formatted: `@${matchedDept}` };
    }

    // Match user by empId
    const matchedUserByEmpId = users.find(
      (u) => u.empId.toLowerCase() === clean
    );
    if (matchedUserByEmpId) {
      return {
        isValid: true,
        matchedType: 'user',
        formatted: `@${matchedUserByEmpId.fullName}`,
        user: matchedUserByEmpId,
      };
    }

    // Match user by exact full name or first name
    const matchedUserByName = users.find(
      (u) =>
        u.fullName.toLowerCase() === clean ||
        u.fullName.split(' ')[0].toLowerCase() === clean
    );
    if (matchedUserByName) {
      return {
        isValid: true,
        matchedType: 'user',
        formatted: `@${matchedUserByName.fullName}`,
        user: matchedUserByName,
      };
    }

    // Partial prefix match
    const partialUser = users.find((u) => u.fullName.toLowerCase().startsWith(clean));
    if (partialUser) {
      return {
        isValid: true,
        matchedType: 'user',
        formatted: `@${partialUser.fullName}`,
        user: partialUser,
      };
    }

    return {
      isValid: false,
      matchedType: 'none',
      formatted: trimmed.startsWith('@') ? trimmed : `@${trimmed}`,
    };
  };

  const validation = validateDear(typedText);
  const isInvalid = typedText.trim() !== '' && !validation.isValid;

  const normalizeAndCommit = (text) => {
    const res = validateDear(text);
    if (res.isValid && res.formatted) {
      setTypedText(res.formatted);
      onChange(res.formatted);
    } else {
      const formatted = text.trim() ? (text.trim().startsWith('@') ? text.trim() : `@${text.trim()}`) : '';
      setTypedText(formatted);
      onChange(formatted);
    }
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        normalizeAndCommit(typedText);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [typedText, departments, users]);

  const handleSelectOption = (formattedVal) => {
    setTypedText(formattedVal);
    onChange(formattedVal);
    setOpen(false);
  };

  const cleanQuery = (typedText || '').replace(/^@/, '').toLowerCase().trim();

  // Combine matching options and strictly limit to MAX 4 items as requested
  const suggestions = [];
  if (!cleanQuery || 'all'.includes(cleanQuery)) {
    suggestions.push({
      type: 'all',
      key: 'all',
      label: '@All',
      subtext: lang === 'th' ? 'ทุกคนในองค์กร' : 'Everyone in company',
      formatted: '@All',
    });
  }
  departments.forEach((d) => {
    if (!cleanQuery || d.toLowerCase().includes(cleanQuery)) {
      suggestions.push({
        type: 'dept',
        key: `dept-${d}`,
        label: `@${d}`,
        subtext: lang === 'th' ? 'แผนก' : 'Department',
        formatted: `@${d}`,
      });
    }
  });
  users.forEach((u) => {
    if (
      !cleanQuery ||
      u.fullName.toLowerCase().includes(cleanQuery) ||
      u.empId.toLowerCase().includes(cleanQuery) ||
      (u.position && u.position.toLowerCase().includes(cleanQuery))
    ) {
      suggestions.push({
        type: 'user',
        key: `user-${u.id}`,
        label: `@${u.fullName}`,
        subtext: `ID: ${u.empId} • ${u.position} • ⛳ ${u.course || 'OC'}`,
        formatted: `@${u.fullName}`,
        avatar: u.fullName.charAt(0),
      });
    }
  });

  const displayedSuggestions = suggestions.slice(0, 4);

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative">
        <input
          type="text"
          value={typedText}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setTypedText(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              normalizeAndCommit(typedText);
              setOpen(false);
            }
          }}
          placeholder={placeholder || (lang === 'th' ? 'Dear : @All, @แผนก หรือพิมพ์ชื่อ/เลขพนักงาน' : 'Dear : @All, @Dept or type Name/ID')}
          className={`w-full text-xs rounded-lg pl-3 pr-8 py-2 transition focus:outline-none ${
            isInvalid
              ? 'border-2 border-rose-500 bg-rose-50/60 text-rose-800 ring-2 ring-rose-200'
              : 'border border-gray-200 bg-white text-gray-800 focus:border-[#4B89F3]'
          }`}
        />
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-[#4B89F3] transition cursor-pointer"
          title="เลือก @ หรือบุคคล"
        >
          <AtSign className="w-3.5 h-3.5" />
        </button>
      </div>

      {isInvalid && (
        <div className="text-[10px] text-rose-600 mt-1 font-semibold flex items-center gap-1 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
          <span>⚠️</span>
          <span>
            {lang === 'th'
              ? 'ไม่พบรายชื่อหรือแผนกนี้ในระบบ (การแสดงผลจะเป็น @ตามด้วยชื่อ หรือ แผนกเท่านั้น)'
              : 'Name or department not found in system (Format must be @Name or @Department)'}
          </span>
        </div>
      )}

      {open && (
        <div className="absolute left-0 mt-1.5 w-full min-w-[270px] max-w-sm bg-white rounded-xl border border-gray-200 shadow-xl py-1.5 z-50 text-xs">
          {displayedSuggestions.length > 0 ? (
            <div className="divide-y divide-gray-50">
              {displayedSuggestions.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleSelectOption(item.formatted)}
                  className="w-full text-left px-3 py-2 hover:bg-blue-50/70 flex items-center justify-between transition cursor-pointer"
                >
                  <div className="flex items-center gap-2 truncate">
                    {item.type === 'user' ? (
                      <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-[10px] font-bold shrink-0">
                        {item.avatar}
                      </span>
                    ) : item.type === 'dept' ? (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700 shrink-0">
                        DEPT
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-700 shrink-0">
                        ALL
                      </span>
                    )}
                    <span className="font-semibold text-gray-800 truncate">
                      {item.label}
                    </span>
                  </div>
                  <span className="text-[10px] text-gray-400 shrink-0 ml-2">
                    {item.subtext}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="px-4 py-3 text-center text-gray-400 text-xs">
              {lang === 'th' ? 'ไม่พบข้อมูลที่ตรงกับคำค้นหา' : 'No matching names or departments'}
            </div>
          )}

          {suggestions.length > 4 && (
            <div className="px-3 pt-1 text-[10px] text-gray-400 text-center border-t border-gray-100 mt-1">
              {lang === 'th'
                ? `(แสดง 4 รายการแรกจาก ${suggestions.length} รายการที่ค้นพบ)`
                : `(Showing first 4 of ${suggestions.length} matching items)`}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ==================== REUSABLE CLOCK ICON TIME DROPDOWN PICKER ====================
function TimeRangePickerDropdown({ value, onChange, placeholder, lang = 'en', portal = false }) {
  const [open, setOpen] = useState(false);
  const [startT, setStartT] = useState('10:00');
  const [endT, setEndT] = useState('11:00');
  const [dropdownPosition, setDropdownPosition] = useState(null);
  const containerRef = useRef(null);
  const dropdownRef = useRef(null);
  const t = TRANSLATIONS[lang];

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target) &&
        !dropdownRef.current?.contains(e.target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!open || !portal) return undefined;

    const updateDropdownPosition = () => {
      const bounds = containerRef.current?.getBoundingClientRect();
      if (!bounds) return;

      const dropdownHeight = 250;
      const dropdownWidth = 256;
      const gap = 8;
      const hasRoomBelow = bounds.bottom + gap + dropdownHeight <= window.innerHeight - 8;
      setDropdownPosition({
        top: hasRoomBelow
          ? bounds.bottom + gap
          : Math.max(8, bounds.top - dropdownHeight - gap),
        left: Math.max(8, Math.min(bounds.left, window.innerWidth - dropdownWidth - 8)),
      });
    };

    updateDropdownPosition();
    window.addEventListener('resize', updateDropdownPosition);
    window.addEventListener('scroll', updateDropdownPosition, true);
    return () => {
      window.removeEventListener('resize', updateDropdownPosition);
      window.removeEventListener('scroll', updateDropdownPosition, true);
    };
  }, [open, portal]);

  const handleApply = (s = startT, e = endT) => {
    onChange(`${s} - ${e}`);
    setOpen(false);
  };

  const timeDropdown = open ? (
    <div
      ref={dropdownRef}
      className={`${
        portal ? 'fixed z-[60]' : 'absolute left-0 mt-1.5 z-50'
      } w-64 bg-white rounded-xl border border-gray-200 shadow-xl p-3 space-y-2.5`}
      style={
        portal && dropdownPosition
          ? { top: dropdownPosition.top, left: dropdownPosition.left }
          : undefined
      }
    >
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div>
          <div className="text-[10px] font-bold text-gray-500 mb-1">{t.startTime}</div>
          <div className="max-h-36 overflow-y-auto border border-gray-100 rounded-lg divide-y divide-gray-50">
            {TIME_SLOTS.map((slot) => (
              <button
                key={`s-${slot}`}
                type="button"
                onClick={() => setStartT(slot)}
                className={`w-full py-1 px-2 text-left text-[11px] cursor-pointer ${
                  startT === slot
                    ? 'bg-[#4B89F3] text-white font-bold'
                    : 'hover:bg-blue-50 text-gray-700'
                }`}
              >
                {slot}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="text-[10px] font-bold text-gray-500 mb-1">{t.endTime}</div>
          <div className="max-h-36 overflow-y-auto border border-gray-100 rounded-lg divide-y divide-gray-50">
            {TIME_SLOTS.map((slot) => (
              <button
                key={`e-${slot}`}
                type="button"
                onClick={() => setEndT(slot)}
                className={`w-full py-1 px-2 text-left text-[11px] cursor-pointer ${
                  endT === slot
                    ? 'bg-[#4B89F3] text-white font-bold'
                    : 'hover:bg-blue-50 text-gray-700'
                }`}
              >
                {slot}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-gray-100">
        {value ? (
          <button
            type="button"
            onClick={() => {
              onChange('');
              setOpen(false);
            }}
            className="text-[11px] text-gray-400 hover:text-rose-500"
          >
            {t.clear}
          </button>
        ) : (
          <span className="text-[11px] font-semibold text-gray-600">
            {startT} - {endT}
          </span>
        )}
        <button
          type="button"
          onClick={() => handleApply()}
          className="bg-[#4B89F3] hover:bg-[#3A78E2] text-white text-[11px] font-semibold px-3 py-1 rounded-lg cursor-pointer"
        >
          {t.applyTime}
        </button>
      </div>
    </div>
  ) : null;

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between gap-2 text-xs border border-gray-200 hover:border-[#4B89F3] rounded-lg px-3 py-2 bg-white text-left transition cursor-pointer"
      >
        <span className={value ? 'text-gray-800 font-medium' : 'text-gray-400'}>
          {value || placeholder || t.selectTime}
        </span>
        <Clock className="w-4 h-4 text-[#4B89F3] shrink-0" />
      </button>

      {portal && timeDropdown && dropdownPosition
        ? createPortal(timeDropdown, document.body)
        : !portal && timeDropdown}
    </div>
  );
}

// ==================== INITIAL SEED DATA (DEFAULT ENGLISH) ====================
const INITIAL_COURSES = ['OC', 'PL', 'WS', 'RH'];

const COURSE_DETAILS = {
  OC: {
    code: 'OC',
    name: 'Old Course',
    nameTh: 'โอลด์คอร์ส (OC)',
    color: 'bg-emerald-50 text-emerald-800 border-emerald-300',
    dot: 'bg-emerald-500',
  },
  PL: {
    code: 'PL',
    name: 'Plantation',
    nameTh: 'แพลนเทชั่น (PL)',
    color: 'bg-blue-50 text-blue-800 border-blue-300',
    dot: 'bg-blue-500',
  },
  WS: {
    code: 'WS',
    name: 'Waterside',
    nameTh: 'วอเตอร์ไซด์ (WS)',
    color: 'bg-cyan-50 text-cyan-800 border-cyan-300',
    dot: 'bg-cyan-500',
  },
  RH: {
    code: 'RH',
    name: 'Rolling Hills',
    nameTh: 'โรลลิ่งฮิลส์ (RH)',
    color: 'bg-amber-50 text-amber-800 border-amber-300',
    dot: 'bg-amber-500',
  },
};

const INITIAL_USERS = [
  {
    id: 'u-1',
    empId: '1001',
    fullName: 'Natthaphon Labchai',
    phone: '081-234-5678',
    position: 'IT',
    course: 'OC',
    password: '1234',
    role: 'admin',
  },
  {
    id: 'u-2',
    empId: '2001',
    fullName: 'Somchai Jaidee',
    phone: '089-111-2222',
    position: 'Accounting',
    course: 'PL',
    password: '1234',
    role: 'staff',
  },
  {
    id: 'u-3',
    empId: '105',
    fullName: 'Manee Rakborikan',
    phone: '086-333-4444',
    position: 'Caddie',
    course: 'OC',
    password: '1234',
    role: 'caddie',
  },
  {
    id: 'u-4',
    empId: '208',
    fullName: 'Wipa Sodsai',
    phone: '',
    position: 'Caddie',
    course: 'WS',
    password: '1234',
    role: 'caddie',
  },
];

const INITIAL_DEPARTMENTS = [
  'IT',
  'Accounting',
  'Caddie',
  'Function',
  'F&B',
  'Proshop',
  'HR',
  'General',
];

const INITIAL_CHANNELS = [
  {
    id: 'general',
    name: 'General',
    visibilityType: 'all',
    allowedDepartments: [],
    allowedUserIds: [],
  },
  {
    id: 'function',
    name: 'Function',
    visibilityType: 'departments',
    allowedDepartments: ['IT', 'Function'],
    allowedUserIds: [],
  },
];

const INITIAL_CADDIE_SETTINGS = {
  visibleDepartments: ['Caddie'],
  visibleUserIds: [],
  editorDepartments: ['IT', 'HR'],
  editorUserIds: ['u-1'],
};

const INITIAL_POSTS = [
  {
    id: 1,
    channelId: 'general',
    authorId: 'u-1',
    author: 'Natthaphon Labchai',
    avatar: 'N',
    time: '22/11 10:23 AM',
    type: 'announcement',
    course: 'OC',
    subject: 'Training Schedule for New Software (Old Course - OC)',
    dear: '@All',
    content:
      'The Information Technology (IT) Department would like to announce the training schedule for the use of New Software, aimed at enhancing collaborative efficiency. The training will take place in the meeting room on the 2nd floor. Thank you.',
    date: '23/11/2026',
    timeRange: '10:00 - 11:00',
    location: 'Meeting Room 2nd Floor',
    reactions: 20,
    replies: [],
  },
  {
    id: 2,
    channelId: 'general',
    authorId: 'u-2',
    author: 'Somchai Jaidee',
    avatar: 'S',
    time: '22/11 11:30 AM',
    type: 'announcement',
    course: 'PL',
    subject: 'Green Maintenance Briefing (Plantation - PL)',
    dear: '@All',
    content:
      'Notice for Plantation (PL) team: Fairway and green aeration scheduled for next Tuesday.',
    date: '25/11/2026',
    timeRange: '08:30 - 09:30',
    location: 'Plantation Club House',
    reactions: 8,
    replies: [],
  },
];

const INITIAL_MEETINGS = [
  {
    id: 101,
    channelId: 'general',
    authorId: 'u-1',
    author: 'Natthaphon Labchai',
    avatar: 'N',
    time: '22/11 11:00 AM',
    course: 'OC',
    subject: 'IT Online Briefing: New Portal Walkthrough (OC)',
    platform: 'Google Meet',
    meetLink: 'https://meet.google.com',
    date: '24/11/2026',
    timeRange: '14:00 - 15:00',
    content: 'All department representatives at Old Course are invited to join the online briefing via Google Meet. @All',
    reactions: 12,
    replies: [],
  },
  {
    id: 102,
    channelId: 'general',
    authorId: 'u-2',
    author: 'Somchai Jaidee',
    avatar: 'S',
    time: '22/11 11:45 AM',
    course: 'PL',
    subject: 'Plantation (PL) Operations Review',
    platform: 'Zoom',
    meetLink: 'https://zoom.us',
    date: '25/11/2026',
    timeRange: '15:00 - 16:00',
    content: 'Review monthly operational metrics for Plantation course.',
    reactions: 5,
    replies: [],
  },
];

const INITIAL_CHAPTERS = [
  {
    id: 'chap-1',
    chapterNumber: 1,
    title: 'Chapter 1: International Golfer Welcome & Service Standards',
    description:
      'Learn pre-round preparation steps, golf course etiquette, club care procedures, and essential English communication phrases for caddies at Siam Country Club.',
    fileName: 'Caddie_Service_Standard_Ch1.pdf',
    fileUrl: '',
    visibilityType: 'all',
    allowedUserIds: [],
    passingScore: 70,
    quizQuestions: [
      {
        id: 'q-101',
        question: 'How early should a caddie arrive at the staging area before tee time?',
        options: [
          'At least 30 minutes before tee time',
          'Exactly at tee time',
          '5 minutes after the golfer arrives',
          'Only when called by the starter',
        ],
        correctIndex: 0,
      },
      {
        id: 'q-102',
        question: 'What is the proper etiquette when another golfer is preparing to putt on the green?',
        options: [
          'Walk across their putting line quickly',
          'Stand still, remain quiet, and stay out of their line of sight/shadow',
          'Clean clubs loudly near the hole',
          'Stand directly behind the hole',
        ],
        correctIndex: 1,
      },
    ],
    completedByUserIds: ['u-3'],
    quizScores: { 'u-3': 100 },
    createdBy: 'Natthaphon Labchai',
    createdAt: '22/11/2026',
  },
  {
    id: 'chap-2',
    chapterNumber: 2,
    title: 'Chapter 2: Golf Rules & Course Care (Bunker & Green Maintenance)',
    description:
      'Standard procedures for raking bunkers, repairing ball marks on greens, replacing divots, and golf cart safety zones.',
    fileName: 'Course_Care_Rules_Ch2.pdf',
    fileUrl: '',
    visibilityType: 'specific',
    allowedUserIds: ['u-3', 'u-4'],
    passingScore: 70,
    quizQuestions: [
      {
        id: 'q-201',
        question: 'Where should the bunker rake be placed after smoothing the sand?',
        options: [
          'Inside the center of the bunker',
          'In the designated position parallel to the bunker edge according to local club rules',
          'Leaning against the flagstick',
          'Inside the golf cart basket',
        ],
        correctIndex: 1,
      },
    ],
    completedByUserIds: [],
    quizScores: {},
    createdBy: 'Natthaphon labia',
    createdAt: '22/11/2026',
  },
];

const INITIAL_HIGHLIGHTS = [
  {
    id: 'hl-1',
    dateKey: '2026-11-23',
    title: 'New Software Training (IT Dept - OC)',
    time: '10:00 - 11:00',
    detail: 'Meeting Room 2nd Floor',
    color: 'blue',
    course: 'OC',
    visibilityType: 'all',
    allowedUserIds: [],
    createdBy: 'Natthaphon Labchai',
  },
  {
    id: 'hl-2',
    dateKey: '2026-11-25',
    title: 'Morning Caddie Rules Refresher (OC)',
    time: '08:00 - 09:30',
    detail: 'Old Course Caddie Building',
    color: 'emerald',
    course: 'OC',
    visibilityType: 'caddie',
    allowedUserIds: [],
    createdBy: 'Natthaphon Labchai',
  },
  {
    id: 'hl-3',
    dateKey: '2026-11-26',
    title: 'Plantation Fairway Maintenance (PL)',
    time: '07:00 - 09:00',
    detail: 'Plantation Course Holes 1-9',
    color: 'amber',
    course: 'PL',
    visibilityType: 'all',
    allowedUserIds: [],
    createdBy: 'Somchai Jaidee',
  },
];

const HIGHLIGHT_COLORS = {
  blue: { label: 'Blue', bg: 'bg-blue-100', text: 'text-blue-700', dot: 'bg-blue-500', border: 'border-blue-300' },
  emerald: { label: 'Green', bg: 'bg-emerald-100', text: 'text-emerald-700', dot: 'bg-emerald-500', border: 'border-emerald-300' },
  amber: { label: 'Orange', bg: 'bg-amber-100', text: 'text-amber-700', dot: 'bg-amber-500', border: 'border-amber-300' },
  rose: { label: 'Red', bg: 'bg-rose-100', text: 'text-rose-700', dot: 'bg-rose-500', border: 'border-rose-300' },
  purple: { label: 'Purple', bg: 'bg-purple-100', text: 'text-purple-700', dot: 'bg-purple-500', border: 'border-purple-300' },
};

export default function App() {
  // ==================== LANGUAGE STATE (DEFAULT: 'en') ====================
  const [lang, setLang] = useState(() => localStorage.getItem('scc_v3_lang') || 'en');
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  // ==================== PERSISTENT STATE ====================
  const [users, setUsers] = useState(() => {
    const s = localStorage.getItem('scc_v3_users');
    if (s) {
      try {
        const parsed = JSON.parse(s);
        return parsed.map((u) => ({
          ...u,
          course: u.course || (u.id === 'u-2' ? 'PL' : u.id === 'u-4' ? 'WS' : 'OC'),
        }));
      } catch (e) {}
    }
    return INITIAL_USERS;
  });

  const [courses, setCourses] = useState(() => {
    const s = localStorage.getItem('scc_v3_courses');
    if (s) {
      try {
        return JSON.parse(s);
      } catch (e) {}
    }
    return INITIAL_COURSES;
  });

  const [currentUserId, setCurrentUserId] = useState(() => {
    return localStorage.getItem('scc_v3_current_user') || '';
  });

  const [customLogo, setCustomLogo] = useState(() => {
    return localStorage.getItem('scc_v3_logo') || '';
  });

  const [logoImgError, setLogoImgError] = useState(false);

  const [departments, setDepartments] = useState(() => {
    const s = localStorage.getItem('scc_v3_departments');
    if (s) {
      try {
        return JSON.parse(s);
      } catch (e) {}
    }
    return INITIAL_DEPARTMENTS;
  });

  const [caddieSettings, setCaddieSettings] = useState(() => {
    const s = localStorage.getItem('scc_v3_caddie_settings');
    if (s) {
      try {
        return JSON.parse(s);
      } catch (e) {}
    }
    return INITIAL_CADDIE_SETTINGS;
  });

  const [channels, setChannels] = useState(() => {
    const s = localStorage.getItem('scc_v3_channels');
    if (s) {
      try {
        const parsed = JSON.parse(s);
        return parsed.map((c) => ({
          visibilityType: 'all',
          allowedDepartments: [],
          allowedUserIds: [],
          ...c,
        }));
      } catch (e) {}
    }
    return INITIAL_CHANNELS;
  });

  const [posts, setPosts] = useState(() => {
    const s = localStorage.getItem('scc_v3_posts');
    return s ? JSON.parse(s) : INITIAL_POSTS;
  });

  const [meetings, setMeetings] = useState(() => {
    const s = localStorage.getItem('scc_v3_meetings');
    return s ? JSON.parse(s) : INITIAL_MEETINGS;
  });

  const [chapters, setChapters] = useState(() => {
    const s = localStorage.getItem('scc_v3_chapters');
    return s ? JSON.parse(s) : INITIAL_CHAPTERS;
  });
  const [chapterCollections, setChapterCollections] = useState(() => {
    const stored = localStorage.getItem('scc_v3_training_collections');
    return stored
      ? JSON.parse(stored)
      : [
          {
            id: 'collection-default',
            title: 'E-learning',
            description: '',
            imageStorageId: '',
            visibilityType: 'all',
            allowedUserIds: [],
          },
        ];
  });

  const [highlights, setHighlights] = useState(() => {
    const s = localStorage.getItem('scc_v3_highlights');
    return s ? JSON.parse(s) : INITIAL_HIGHLIGHTS;
  });

  const [notifications, setNotifications] = useState(() => {
    const s = localStorage.getItem('scc_v3_notifications');
    const stored = s ? JSON.parse(s) : [];
    const userId = localStorage.getItem('scc_v3_current_user') || '';
    if (!userId) return stored;
    return ensureTrainingCompletionSample(
      stored,
      createTrainingCompletionSample(userId, localStorage.getItem('scc_v3_lang') || 'en')
    );
  });

  const [activeTrainingSession, setActiveTrainingSession] = useState(null);
  const [trackedTrainingSessions, setTrackedTrainingSessions] = useState([]);
  const [attendanceTrackingError, setAttendanceTrackingError] = useState('');
  const processedApprovalRequestsRef = useRef(new Set());

  useEffect(() => {
    const checkForCompletedTraining = () => {
      const completedPosts = posts.filter((post) => {
        const endTimestamp = getTrainingEndTimestamp(post);
        return (
          post.type === 'announcement' &&
          post.approvalStatus === 'scheduled' &&
          endTimestamp !== null &&
          endTimestamp <= Date.now() &&
          !processedApprovalRequestsRef.current.has(post.id)
        );
      });

      const newNotifications = [];
      const requestPostIds = [];

      completedPosts.forEach((post) => {
        const department = String(post.department || '').trim().toLowerCase();
        const course = String(post.course || 'OC').trim().toLowerCase();
        const approvers = users.filter(
          (user) =>
            ['supervisor', 'manager'].includes(user.approvalLevel) &&
            String(user.position || '').trim().toLowerCase() === department &&
            String(user.course || 'OC').trim().toLowerCase() === course
        );
        if (approvers.length === 0) return;

        processedApprovalRequestsRef.current.add(post.id);
        requestPostIds.push(post.id);
        const attendeeIds = post.attendees || [];

        approvers.forEach((approver) => {
          newNotifications.push({
            id: `notif-training-${post.id}-${approver.id}`,
            type: 'training_approval',
            postId: post.id,
            targetUserId: approver.id,
            fromName: post.author,
            sourceLabel: post.subject || post.content || 'Training',
            attendees: attendeeIds
              .map((id) => users.find((user) => user.id === id))
              .filter(Boolean)
              .map((user) => ({ name: user.fullName, position: user.position || '' })),
            targetRailView: 'bell',
            time: new Date().toLocaleTimeString(lang === 'th' ? 'th-TH' : 'en-US', {
              hour: '2-digit',
              minute: '2-digit',
            }),
            approvalStatus: 'pending',
            isRead: false,
          });
        });
      });

      if (requestPostIds.length > 0) {
        setPosts((current) =>
          current.map((post) =>
            requestPostIds.includes(post.id)
              ? { ...post, approvalStatus: 'pending' }
              : post
          )
        );
        setNotifications((current) => [...newNotifications, ...current]);
      }
    };

    checkForCompletedTraining();
    const intervalId = window.setInterval(checkForCompletedTraining, 30000);
    return () => window.clearInterval(intervalId);
  }, [posts, users, lang]);

  // Persist each localStorage key independently to avoid re-serializing unrelated data on every change.
  useEffect(() => {
    localStorage.setItem('scc_v3_lang', lang);
  }, [lang]);
  useEffect(() => {
    localStorage.setItem('scc_v3_users', JSON.stringify(users));
  }, [users]);
  useEffect(() => {
    localStorage.setItem('scc_v3_courses', JSON.stringify(courses));
  }, [courses]);
  useEffect(() => {
    localStorage.setItem('scc_v3_current_user', currentUserId);
  }, [currentUserId]);
  useEffect(() => {
    localStorage.setItem('scc_v3_logo', customLogo);
  }, [customLogo]);
  useEffect(() => {
    localStorage.setItem('scc_v3_departments', JSON.stringify(departments));
  }, [departments]);
  useEffect(() => {
    localStorage.setItem('scc_v3_caddie_settings', JSON.stringify(caddieSettings));
  }, [caddieSettings]);
  useEffect(() => {
    localStorage.setItem('scc_v3_channels', JSON.stringify(channels));
  }, [channels]);
  useEffect(() => {
    localStorage.setItem('scc_v3_posts', JSON.stringify(posts));
  }, [posts]);
  useEffect(() => {
    localStorage.setItem('scc_v3_meetings', JSON.stringify(meetings));
  }, [meetings]);
  useEffect(() => {
    localStorage.setItem('scc_v3_chapters', JSON.stringify(chapters));
  }, [chapters]);
  useEffect(() => {
    localStorage.setItem('scc_v3_training_collections', JSON.stringify(chapterCollections));
  }, [chapterCollections]);
  useEffect(() => {
    localStorage.setItem('scc_v3_highlights', JSON.stringify(highlights));
  }, [highlights]);
  useEffect(() => {
    localStorage.setItem('scc_v3_notifications', JSON.stringify(notifications));
  }, [notifications]);

  // Route State ('#/admin' for separate Admin User Management page)
  const [routeHash, setRouteHash] = useState(() => window.location.hash || '#/');
  useEffect(() => {
    document.title = 'SCC engine';
    const onHashChange = () => setRouteHash(window.location.hash || '#/');
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateTo = (hash) => {
    window.location.hash = hash;
    setRouteHash(hash);
  };

  const currentUser = users.find((u) => u.id === currentUserId) || null;
  const trainingSessionUserId = currentUser?.id;
  const attendanceServerUnavailableMessage = t.attendanceServerUnavailable;
  const activeTrainingSessionId = activeTrainingSession?.id;
  const activeTrainingSessionStatus = activeTrainingSession?.status;

  useEffect(() => {
    if (!trainingSessionUserId) return undefined;

    let cancelled = false;
    const loadTrainingSessions = async () => {
      try {
        const [activeResult, historyResult] = await Promise.all([
          requestTrainingApi(
            `/api/training-sessions/active/${encodeURIComponent(trainingSessionUserId)}`
          ),
          requestTrainingApi(
            `/api/training-sessions/${encodeURIComponent(trainingSessionUserId)}`
          ),
        ]);
        if (cancelled) return;
        setActiveTrainingSession(activeResult.session);
        setTrackedTrainingSessions(historyResult.sessions);
        setAttendanceTrackingError('');
      } catch (error) {
        if (cancelled) return;
        setAttendanceTrackingError(`${attendanceServerUnavailableMessage} ${error.message}`);
      }
    };

    loadTrainingSessions();
    return () => {
      cancelled = true;
    };
  }, [attendanceServerUnavailableMessage, trainingSessionUserId]);

  const attendancePausedMessage = t.attendancePaused;
  const attendanceCompletedMessage = t.attendanceCompleted;
  const attendanceIncompleteMessage = t.attendanceIncomplete;
  useEffect(() => {
    if (
      !activeTrainingSessionId ||
      !trainingSessionUserId ||
      activeTrainingSessionStatus !== 'active'
    ) {
      return undefined;
    }

    const sessionId = activeTrainingSessionId;
    let disposed = false;
    let requestInFlight = false;
    const sendHeartbeat = async () => {
      if (requestInFlight || disposed) return;
      if (!navigator.onLine) {
        setActiveTrainingSession((session) =>
          session?.id === sessionId ? { ...session, status: 'paused' } : session
        );
        setAttendanceTrackingError(attendancePausedMessage);
        return;
      }

      requestInFlight = true;
      try {
        const { session } = await requestTrainingApi(
          `/api/training-sessions/${encodeURIComponent(sessionId)}/heartbeat`,
          {
            method: 'POST',
            body: JSON.stringify({ userId: trainingSessionUserId }),
          }
        );
        if (disposed) return;
        addTrainingCompletionNotification(
          setNotifications,
          session,
          users.find((user) => user.id === trainingSessionUserId),
          lang
        );
        setActiveTrainingSession(session);
        setTrackedTrainingSessions((current) =>
          [session, ...current.filter((item) => item.id !== session.id)].sort(
            (first, second) => second.startedAt - first.startedAt
          )
        );
        setAttendanceTrackingError(
          session.status === 'completed'
            ? attendanceCompletedMessage
            : session.status === 'active'
            ? ''
            : attendanceIncompleteMessage
        );
      } catch (error) {
        if (disposed) return;
        setAttendanceTrackingError(
          error.message.includes('resume period')
            ? attendanceIncompleteMessage
            : attendancePausedMessage
        );
        if (
          error.message.includes('resume period') ||
          error.message.includes('session has ended')
        ) {
          setActiveTrainingSession(null);
          requestTrainingApi(
            `/api/training-sessions/${encodeURIComponent(trainingSessionUserId)}`
          )
            .then(({ sessions }) => setTrackedTrainingSessions(sessions))
            .catch((historyError) =>
              console.error('Could not reload training session history:', historyError)
            );
        } else {
          setActiveTrainingSession((session) =>
            session?.id === sessionId ? { ...session, status: 'paused' } : session
          );
        }
      } finally {
        requestInFlight = false;
      }
    };

    const handleOnline = () => sendHeartbeat();
    const handleOffline = () => {
      setActiveTrainingSession((session) =>
        session?.id === sessionId ? { ...session, status: 'paused' } : session
      );
      setAttendanceTrackingError(attendancePausedMessage);
    };
    const intervalId = window.setInterval(sendHeartbeat, 20000);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      disposed = true;
      window.clearInterval(intervalId);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [
    activeTrainingSessionId,
    activeTrainingSessionStatus,
    trainingSessionUserId,
    users,
    lang,
    attendancePausedMessage,
    attendanceCompletedMessage,
    attendanceIncompleteMessage,
  ]);

  // ==================== LOGIN FORM STATE ====================
  const [loginEmpId, setLoginEmpId] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // ==================== NAVIGATION & UI STATE ====================
  const [railView, setRailView] = useState('home'); // 'home' | 'book' | 'calendar' | 'bell' | 'training-dashboard'
  const [trainingDashboardSessions, setTrainingDashboardSessions] = useState([]);
  const [trainingDashboardLoading, setTrainingDashboardLoading] = useState(false);
  const [trainingDashboardError, setTrainingDashboardError] = useState('');
  const [trainingDashboardReloadKey, setTrainingDashboardReloadKey] = useState(0);
  const [activeChannel, setActiveChannel] = useState('general');
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  // Profile Edit State
  const [profEmpId, setProfEmpId] = useState('');
  const [profName, setProfName] = useState('');
  const [profPhone, setProfPhone] = useState('');
  const [profPosition, setProfPosition] = useState('');
  const [profPassword, setProfPassword] = useState('');

  // Channel Modal & 3-Dot Menu State
  const [addChannelOpen, setAddChannelOpen] = useState(false);
  const [newChannelName, setNewChannelName] = useState('');
  const [newChannelVisType, setNewChannelVisType] = useState('all');
  const [newChannelAllowedDepts, setNewChannelAllowedDepts] = useState([]);
  const [newChannelAllowedUserIds, setNewChannelAllowedUserIds] = useState([]);
  const [channelMenuOpenId, setChannelMenuOpenId] = useState(null);
  const [openDropdownId, setOpenDropdownId] = useState(null);
  const [activeEmojiPickerPostId, setActiveEmojiPickerPostId] = useState(null);
  const [activeReplyMenuId, setActiveReplyMenuId] = useState(null);
  const [editingReply, setEditingReply] = useState(null); // { postId, replyId, text }
  const [editingChannel, setEditingChannel] = useState(null);

  // Global Outside Click to Close 3-Dot Menus & Popovers
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (!e.target.closest('[data-dropdown-menu]')) {
        setChannelMenuOpenId(null);
        setOpenDropdownId(null);
        setActiveEmojiPickerPostId(null);
        setActiveReplyMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Caddie Training Permissions Modal State
  const [caddiePermModalOpen, setCaddiePermModalOpen] = useState(false);

  // Admin Department & Course Quick-Add / Edit State
  const [showAddDeptInput, setShowAddDeptInput] = useState(false);
  const [newDeptInputName, setNewDeptInputName] = useState('');
  const [showEditDeptInput, setShowEditDeptInput] = useState(false);
  const [editDeptInputName, setEditDeptInputName] = useState('');
  const [showAddCourseInput, setShowAddCourseInput] = useState(false);
  const [newCourseInputName, setNewCourseInputName] = useState('');
  const [showEditCourseInput, setShowEditCourseInput] = useState(false);
  const [editCourseInputName, setEditCourseInputName] = useState('');

  // Home Post Composer & Edit State
  const [composerMode, setComposerMode] = useState(null);
  const [formSubject, setFormSubject] = useState('');
  const [formDear, setFormDear] = useState('@All');
  const [formContent, setFormContent] = useState('');
  const [formDate, setFormDate] = useState('');
  const [formTime, setFormTime] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formAttachments, setFormAttachments] = useState([]);
  const [postAttachmentError, setPostAttachmentError] = useState('');
  const [postUploadBusy, setPostUploadBusy] = useState(false);
  const postFileInputRef = useRef(null);
  const [editingPost, setEditingPost] = useState(null);
  const [replyTexts, setReplyTexts] = useState({});
  const [expandedReplies, setExpandedReplies] = useState({});

  // Camera (Online Meeting) Composer & Edit State
  const [meetComposerOpen, setMeetComposerOpen] = useState(false);
  const [meetSubject, setMeetSubject] = useState('');
  const [meetPlatform, setMeetPlatform] = useState('Google Meet');
  const [meetLink, setMeetLink] = useState('');
  const [meetDate, setMeetDate] = useState('');
  const [meetTimeRange, setMeetTimeRange] = useState('');
  const [meetContent, setMeetContent] = useState('');
  const [editingMeeting, setEditingMeeting] = useState(null);

  // Book (Caddie Chapters & Quizzes) State
  const [chapterModalOpen, setChapterModalOpen] = useState(false);
  const [editingChapter, setEditingChapter] = useState(null);
  const [openCollectionId, setOpenCollectionId] = useState(null);
  const [collectionModalOpen, setCollectionModalOpen] = useState(false);
  const [editingCollection, setEditingCollection] = useState(null);
  const [collectionTitle, setCollectionTitle] = useState('');
  const [collectionDescription, setCollectionDescription] = useState('');
  const [collectionImageStorageId, setCollectionImageStorageId] = useState('');
  const [collectionImageBusy, setCollectionImageBusy] = useState(false);
  const [collectionImageError, setCollectionImageError] = useState('');
  const [collectionVisType, setCollectionVisType] = useState('all');
  const [collectionAllowedIds, setCollectionAllowedIds] = useState([]);
  const [chapTitle, setChapTitle] = useState('');
  const [chapDesc, setChapDesc] = useState('');
  const [chapTrainingHours, setChapTrainingHours] = useState('');
  const [chapHasQuiz, setChapHasQuiz] = useState(true);
  const [chapAttachments, setChapAttachments] = useState([]);
  const [chapAttachTab, setChapAttachTab] = useState('upload'); // 'upload' | 'google'
  const [chapLinkInput, setChapLinkInput] = useState('');
  const [chapLinkTitle, setChapLinkTitle] = useState('');
  const [chapUploadBusy, setChapUploadBusy] = useState(false);
  const [chapAttachError, setChapAttachError] = useState('');
  const [chapVisType, setChapVisType] = useState('all');
  const [chapAllowedIds, setChapAllowedIds] = useState([]);
  const [chapPassingScore, setChapPassingScore] = useState(70);
  const [chapQuestions, setChapQuestions] = useState([]);

  // Caddie Study & Quiz Taking State
  const [readingChapter, setReadingChapter] = useState(null);
  const [studyStep, setStudyStep] = useState('lesson'); // 'lesson' | 'quiz' | 'result'
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [progressModalChapter, setProgressModalChapter] = useState(null);
  const [quizExportError, setQuizExportError] = useState('');

  // Calendar Highlight State
  const [calYear, setCalYear] = useState(2026);
  const [calMonth, setCalMonth] = useState(10); // 10 = November
  const [selectedDateKey, setSelectedDateKey] = useState(null);
  const [hlTitle, setHlTitle] = useState('');
  const [hlTime, setHlTime] = useState('');
  const [hlDetail, setHlDetail] = useState('');
  const [hlColor, setHlColor] = useState('blue');
  const [hlVisType, setHlVisType] = useState('all');
  const [hlDepartment, setHlDepartment] = useState('');

  // Admin User Management Form State
  const [adminEditUserId, setAdminEditUserId] = useState(null);
  const [uEmpId, setUEmpId] = useState('');
  const [uFullName, setUFullName] = useState('');
  const [uPhone, setUPhone] = useState('');
  const [uPosition, setUPosition] = useState('');
  const [uCourse, setUCourse] = useState('');
  const [uPassword, setUPassword] = useState('');
  const [uIsAdmin, setUIsAdmin] = useState(false);
  const [uApprovalLevel, setUApprovalLevel] = useState('');

  // Admin User List Category, Search, Sidebar & Data Table State
  const [adminActiveMenu, setAdminActiveMenu] = useState('users'); // 'users' | 'user-form' | 'org'
  const [adminSidebarOpen, setAdminSidebarOpen] = useState(false);
  const [adminSelectedCourse, setAdminSelectedCourse] = useState('ALL');
  const [adminSelectedDept, setAdminSelectedDept] = useState('ALL');
  const [adminSelectedRole, setAdminSelectedRole] = useState('ALL');
  const [adminUserSearch, setAdminUserSearch] = useState('');
  const [adminSortField, setAdminSortField] = useState('empId');
  const [adminSortDir, setAdminSortDir] = useState('asc');
  const [adminPage, setAdminPage] = useState(1);
  const [adminPageSize, setAdminPageSize] = useState(10);

  // Channel & Caddie Access Calculations
  const canSeeChannel = (ch) => {
    if (!currentUser) return false;
    if (currentUser.role === 'admin') return true;
    if (!ch.visibilityType || ch.visibilityType === 'all') return true;
    if (ch.visibilityType === 'departments') {
      return (ch.allowedDepartments || []).some(
        (d) => d.toLowerCase() === (currentUser.position || '').toLowerCase()
      );
    }
    if (ch.visibilityType === 'users') {
      return (ch.allowedUserIds || []).includes(currentUser.id);
    }
    return true;
  };
  const visibleChannels = channels.filter(canSeeChannel);

  useEffect(() => {
    if (visibleChannels.length > 0 && !visibleChannels.some((c) => c.id === activeChannel)) {
      setActiveChannel(visibleChannels[0].id);
    }
  }, [visibleChannels, activeChannel]);

  const isCaddieUser =
    currentUser?.role === 'caddie' ||
    (currentUser?.position || '').toLowerCase() === 'caddie';

  const hasTrainingEditorAccess =
    !isCaddieUser &&
    ((caddieSettings.editorDepartments || []).some(
      (d) => d.toLowerCase() === (currentUser?.position || '').toLowerCase()
    ) ||
      (caddieSettings.editorUserIds || []).includes(currentUser?.id));

  const canSeeCaddieTraining =
    currentUser?.role === 'admin' ||
    isCaddieUser ||
    (caddieSettings.visibleDepartments || []).some(
      (d) => d.toLowerCase() === (currentUser?.position || '').toLowerCase()
    ) ||
    (caddieSettings.visibleUserIds || []).includes(currentUser?.id) ||
    hasTrainingEditorAccess;

  const canViewTrainingDashboard = currentUser?.approvalLevel === 'manager';
  const managerCourseCode = String(currentUser?.course || 'OC').trim().toLowerCase();
  const managerCourseUsers = users.filter(
    (user) => String(user.course || 'OC').trim().toLowerCase() === managerCourseCode
  );

  useEffect(() => {
    if (railView === 'book' && !canSeeCaddieTraining) {
      setRailView('home');
    }
    if (railView === 'training-dashboard' && !canViewTrainingDashboard) {
      setRailView('home');
    }
  }, [railView, canSeeCaddieTraining, canViewTrainingDashboard]);

  const canManageTraining = currentUser?.role === 'admin' || hasTrainingEditorAccess;
  useEffect(() => {
    if (railView !== 'training-dashboard' || !canViewTrainingDashboard) return undefined;

    let cancelled = false;
    const loadTrainingDashboardSessions = async () => {
      setTrainingDashboardLoading(true);
      setTrainingDashboardError('');
      setTrainingDashboardSessions([]);
      try {
        const courseUsers = users.filter(
          (user) => String(user.course || 'OC').trim().toLowerCase() === managerCourseCode
        );
        const histories = [];
        for (let index = 0; index < courseUsers.length; index += 8) {
          const batch = await Promise.all(
            courseUsers.slice(index, index + 8).map(async (user) => {
              const { sessions } = await requestTrainingApi(
                `/api/training-sessions/${encodeURIComponent(user.id)}`
              );
              return sessions.map((session) => ({ ...session, userId: user.id }));
            })
          );
          histories.push(...batch);
          if (cancelled) return;
        }
        if (!cancelled) setTrainingDashboardSessions(histories.flat());
      } catch (error) {
        if (!cancelled) {
          setTrainingDashboardError(
            `${t.managerDashboardLoadError} ${error.message}`
          );
        }
      } finally {
        if (!cancelled) setTrainingDashboardLoading(false);
      }
    };

    loadTrainingDashboardSessions();
    return () => {
      cancelled = true;
    };
  }, [
    railView,
    canViewTrainingDashboard,
    managerCourseCode,
    users,
    trainingDashboardReloadKey,
    t.managerDashboardLoadError,
  ]);

  const canAddChannel =
    currentUser?.role === 'admin' ||
    ['supervisor', 'manager'].includes(currentUser?.approvalLevel);
  const channelDepartmentOptions = Array.from(
    new Set([
      ...departments,
      ...users.map((user) => user.position).filter(Boolean),
    ])
  );

  // ==================== HELPER: LANGUAGE SWITCHER BUTTON ====================
  const LanguageToggle = () => (
    <div className="inline-flex items-center rounded-lg border border-gray-200 bg-gray-50 p-0.5 text-[11px] font-semibold">
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`px-2 py-1 rounded-md transition cursor-pointer ${
          lang === 'en' ? 'bg-white text-[#4B89F3] shadow-2xs' : 'text-gray-500 hover:text-gray-800'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('th')}
        className={`px-2 py-1 rounded-md transition cursor-pointer ${
          lang === 'th' ? 'bg-white text-[#4B89F3] shadow-2xs' : 'text-gray-500 hover:text-gray-800'
        }`}
      >
        TH
      </button>
    </div>
  );

  // ==================== HELPER: MENTION (@) NOTIFICATION DISPATCHER ====================
  const triggerMentionNotifications = (textToScan, sourceLabel, targetRailView, itemCourse = 'ALL') => {
    if (!textToScan || !currentUser) return;
    const lower = textToScan.toLowerCase();
    const isAll = lower.includes('@all');

    // Detect @Department mentions (e.g. @IT, @Accounting, @Caddie, etc.)
    const mentionedDepts = (departments || []).filter((dept) =>
      lower.includes(`@${dept.toLowerCase()}`)
    );

    const newNotifs = [];
    users.forEach((targetUser) => {
      if (targetUser.id === currentUser.id) return;
      // Golf Course action isolation:
      if (itemCourse !== 'ALL' && targetUser.course !== itemCourse && targetUser.role !== 'admin') {
        return;
      }
      const matchName = lower.includes(`@${targetUser.fullName.toLowerCase()}`);
      const matchFirstName = lower.includes(`@${targetUser.fullName.split(' ')[0].toLowerCase()}`);
      const matchEmpId = lower.includes(`@${targetUser.empId.toLowerCase()}`);

      // Department matching: if @IT is mentioned, only notify IT users!
      const matchDept = mentionedDepts.some(
        (dept) => dept.toLowerCase() === (targetUser.position || '').toLowerCase()
      );

      if (isAll || matchName || matchFirstName || matchEmpId || matchDept) {
        let tagDetail = '';
        if (isAll) tagDetail = '(@All)';
        else if (matchDept) tagDetail = `(@${targetUser.position})`;
        else if (matchName || matchFirstName || matchEmpId) tagDetail = `(@${targetUser.fullName})`;

        newNotifs.push({
          id: `notif-${Date.now()}-${targetUser.id}-${Math.random()}`,
          targetUserId: targetUser.id,
          fromName: currentUser.fullName,
          sourceLabel: tagDetail ? `${sourceLabel} ${tagDetail}` : sourceLabel,
          snippet: textToScan.slice(0, 90),
          targetRailView,
          time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
          isRead: false,
        });
      }
    });

    if (newNotifs.length > 0) {
      setNotifications((prev) => [...newNotifs, ...prev]);
    }
  };

  // ==================== BRAND LOGO RENDERER (Golf Ball + SCC engine) ====================
  const BrandLogo = () => {
    return (
      <div className="flex items-center gap-2.5 select-none">
        <img
          src="/favicon.svg"
          alt="Golf Ball"
          className="w-8 h-8 drop-shadow-sm object-contain shrink-0"
        />
        <div className="flex flex-col leading-tight">
          <span className="font-black text-gray-900 tracking-tight text-base font-sans flex items-center gap-1">
            SCC <span className="text-[#4B89F3] font-semibold">engine</span>
          </span>
          <span className="text-[9px] font-medium tracking-wider uppercase text-gray-400">
            Siam Country Club
          </span>
        </div>
      </div>
    );
  };

  // ==================== AUTH HANDLERS ====================
  const handleLogin = (e) => {
    e.preventDefault();
    const found = users.find(
      (u) => u.empId.trim() === loginEmpId.trim() && u.password === loginPassword
    );
    if (!found) {
      setLoginError(t.invalidLogin);
      return;
    }
    setCurrentUserId(found.id);
    addTrainingCompletionSample(setNotifications, found.id, lang);
    setLoginError('');
    setLoginEmpId('');
    setLoginPassword('');
  };

  const handleLogout = () => {
    setCurrentUserId('');
    setProfileModalOpen(false);
    navigateTo('#/');
  };

  const openProfileModal = () => {
    if (!currentUser) return;
    setProfEmpId(currentUser.empId);
    setProfName(currentUser.fullName);
    setProfPhone(currentUser.phone || '');
    setProfPosition(currentUser.position);
    setProfPassword(currentUser.password);
    setProfileModalOpen(true);
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    if (!currentUser) return;
    const isThreeDigits = /^\d{3}$/.test(profEmpId.trim());
    setUsers(
      users.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              empId: profEmpId.trim(),
              fullName: profName.trim(),
              phone: profPhone.trim(),
              position: isThreeDigits ? 'Caddie' : profPosition.trim(),
              role:
                u.role === 'admin' && !isThreeDigits
                  ? 'admin'
                  : isThreeDigits
                  ? 'caddie'
                  : 'staff',
              password: profPassword,
            }
          : u
      )
    );
    setProfileModalOpen(false);
  };

  // ==================== 1. SEPARATE ADMIN USER MANAGEMENT PAGE (#/admin) ====================
  if (routeHash === '#/admin') {
    if (!currentUser || currentUser.role !== 'admin') {
      return (
        <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-gray-200 max-w-md w-full p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <BrandLogo />
              <div className="flex items-center gap-2">
                <LanguageToggle />
                <span className="text-xs bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full font-semibold">
                  Admin Portal
                </span>
              </div>
            </div>
            <h1 className="text-lg font-bold text-gray-900">
              {lang === 'th' ? 'เข้าสู่ระบบจัดการสิทธิ์ผู้ใช้ (Admin)' : 'Admin User Management Sign In'}
            </h1>
            <p className="text-xs text-gray-500">
              {lang === 'th'
                ? 'กรุณาเข้าสู่ระบบด้วยบัญชีผู้ดูแลระบบ (เช่น 1001 / 1234)'
                : 'Sign in with an Admin account (e.g., Employee ID 1001 / Password 1234)'}
            </p>
            {loginError && (
              <div className="text-xs text-rose-600 bg-rose-50 border border-rose-200 p-2.5 rounded-lg">
                {loginError}
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const found = users.find(
                  (u) =>
                    u.empId.trim() === loginEmpId.trim() &&
                    u.password === loginPassword &&
                    u.role === 'admin'
                );
                if (!found) {
                  setLoginError(t.invalidLogin);
                  return;
                }
                setCurrentUserId(found.id);
                addTrainingCompletionSample(setNotifications, found.id, lang);
                setLoginError('');
              }}
              className="space-y-3"
            >
              <input
                type="text"
                required
                placeholder={t.empIdLabel}
                value={loginEmpId}
                onChange={(e) => setLoginEmpId(e.target.value)}
                className="w-full text-xs border border-gray-200 rounded-lg px-3.5 py-2.5 focus:outline-none focus:border-[#4B89F3]"
              />
              <input
                type="password"
                required
                placeholder={t.passwordLabel}
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full text-xs border border-gray-200 rounded-lg px-3.5 py-2.5 focus:outline-none focus:border-[#4B89F3]"
              />
              <button
                type="submit"
                className="w-full bg-[#4B89F3] hover:bg-[#3A78E2] text-white text-xs font-semibold py-2.5 rounded-lg transition cursor-pointer"
              >
                {t.loginBtn}
              </button>
            </form>
            <div className="pt-2 text-center">
              <button
                onClick={() => navigateTo('#/')}
                className="text-xs text-[#4B89F3] hover:underline"
              >
                ← {lang === 'th' ? 'กลับไปหน้าเข้าสู่ระบบ' : 'Back to User Login'}
              </button>
            </div>
          </div>
        </div>
      );
    }

    const isAutoCaddie = /^\d{3}$/.test(uEmpId.trim());

    const resolveBaseRole = (empId, position) =>
      /^\d{3}$/.test(String(empId || '').trim()) ||
      String(position || '').trim().toLowerCase() === 'caddie'
        ? 'caddie'
        : 'staff';

    const handleToggleAdminRole = (targetUser) => {
      if (targetUser.id === 'u-1' || targetUser.id === currentUser.id) return;
      const nextRole =
        targetUser.role === 'admin'
          ? resolveBaseRole(targetUser.empId, targetUser.position)
          : 'admin';
      setUsers(
        users.map((item) => (item.id === targetUser.id ? { ...item, role: nextRole } : item))
      );
    };

    const handleSaveAdminUser = (e) => {
      e.preventDefault();
      if (!uEmpId.trim() || !uFullName.trim() || !uPassword.trim()) return;
      const autoCaddie = /^\d{3}$/.test(uEmpId.trim());
      const finalPosition = autoCaddie ? 'Caddie' : uPosition.trim() || 'Staff';
      const baseRole = resolveBaseRole(uEmpId, finalPosition);
      const finalRole = uIsAdmin ? 'admin' : baseRole;
      const finalApprovalLevel = baseRole === 'caddie' ? '' : uApprovalLevel;

      if (adminEditUserId) {
        setUsers(
          users.map((u) =>
            u.id === adminEditUserId
              ? {
                  ...u,
                  empId: uEmpId.trim(),
                  fullName: uFullName.trim(),
                  phone: uPhone.trim(),
                  position: finalPosition,
                  course: uCourse || 'OC',
                  password: uPassword,
                  role: u.id === 'u-1' ? 'admin' : finalRole,
                  approvalLevel: finalApprovalLevel,
                }
              : u
          )
        );
        setAdminEditUserId(null);
      } else {
        if (users.some((u) => u.empId === uEmpId.trim())) {
          alert(lang === 'th' ? 'เลขพนักงานนี้มีอยู่ในระบบแล้ว' : 'This Employee ID already exists.');
          return;
        }
        setUsers([
          ...users,
          {
            id: `u-${Date.now()}`,
            empId: uEmpId.trim(),
            fullName: uFullName.trim(),
            phone: uPhone.trim(),
            position: finalPosition,
            course: uCourse || 'OC',
            password: uPassword,
            role: finalRole,
            approvalLevel: finalApprovalLevel,
          },
        ]);
      }

      setUEmpId('');
      setUFullName('');
      setUPhone('');
      setUPosition('');
      setUCourse('');
      setUPassword('');
      setUIsAdmin(false);
      setUApprovalLevel('');
      setShowAddDeptInput(false);
      setShowEditDeptInput(false);
      setShowAddCourseInput(false);
      setShowEditCourseInput(false);
      setAdminActiveMenu('users');
    };

    const resetAdminUserForm = () => {
      setAdminEditUserId(null);
      setUEmpId('');
      setUFullName('');
      setUPhone('');
      setUPosition('');
      setUCourse('');
      setUPassword('');
      setUIsAdmin(false);
      setUApprovalLevel('');
      setShowAddDeptInput(false);
      setShowEditDeptInput(false);
      setShowAddCourseInput(false);
      setShowEditCourseInput(false);
    };

    // Filtered & sorted users for Data Table
    const filteredAdminUsers = users.filter((u) => {
      if (adminSelectedCourse !== 'ALL' && u.course !== adminSelectedCourse) {
        return false;
      }
      if (
        adminSelectedDept !== 'ALL' &&
        (u.position || '').toLowerCase() !== adminSelectedDept.toLowerCase()
      ) {
        return false;
      }
      if (adminSelectedRole !== 'ALL' && u.role !== adminSelectedRole) {
        return false;
      }
      if (adminUserSearch.trim()) {
        const q = adminUserSearch.toLowerCase().trim();
        return (
          u.empId.toLowerCase().includes(q) ||
          u.fullName.toLowerCase().includes(q) ||
          (u.phone && u.phone.includes(q)) ||
          (u.position && u.position.toLowerCase().includes(q)) ||
          (u.course && u.course.toLowerCase().includes(q))
        );
      }
      return true;
    });

    const sortedAdminUsers = [...filteredAdminUsers].sort((a, b) => {
      const valA = String(a[adminSortField] || '').toLowerCase();
      const valB = String(b[adminSortField] || '').toLowerCase();
      if (valA < valB) return adminSortDir === 'asc' ? -1 : 1;
      if (valA > valB) return adminSortDir === 'asc' ? 1 : -1;
      return 0;
    });

    const totalAdminPages = Math.max(1, Math.ceil(sortedAdminUsers.length / adminPageSize));
    const safeAdminPage = Math.min(adminPage, totalAdminPages);
    const paginatedAdminUsers = sortedAdminUsers.slice(
      (safeAdminPage - 1) * adminPageSize,
      safeAdminPage * adminPageSize
    );

    const handleSortColumn = (field) => {
      if (adminSortField === field) {
        setAdminSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
      } else {
        setAdminSortField(field);
        setAdminSortDir('asc');
      }
      setAdminPage(1);
    };

    const renderSortIcon = (field) => {
      if (adminSortField !== field) {
        return <ArrowUpDown className="w-3 h-3 text-gray-400" />;
      }
      return adminSortDir === 'asc' ? (
        <ChevronUp className="w-3.5 h-3.5 text-[#4B89F3]" />
      ) : (
        <ChevronDown className="w-3.5 h-3.5 text-[#4B89F3]" />
      );
    };

    const adminMenuItems = [
      {
        id: 'users',
        label: lang === 'th' ? 'รายชื่อผู้ใช้งาน (Data Table)' : 'User Directory',
        icon: Users,
        badge: users.length,
      },
      {
        id: 'user-form',
        label: adminEditUserId
          ? lang === 'th'
            ? 'แก้ไขผู้ใช้งาน'
            : 'Edit User'
          : lang === 'th'
          ? 'เพิ่มผู้ใช้งานใหม่'
          : 'Add New User',
        icon: UserPlus,
        badge: null,
      },
      {
        id: 'org',
        label: lang === 'th' ? 'แผนก & สนามกอล์ฟ' : 'Departments & Courses',
        icon: Settings,
        badge: `${departments.length}/${courses.length}`,
      },
    ];

    const previewPosition = isAutoCaddie ? 'Caddie' : uPosition || 'Staff';
    const previewRole = uIsAdmin ? 'admin' : isAutoCaddie ? 'caddie' : 'staff';

    return (
      <div className="h-screen flex flex-col overflow-hidden bg-[#F7F8FA] text-[#1F2328]">
        {/* Admin Top Header */}
        <header className="bg-white border-b border-gray-200 px-4 sm:px-6 h-16 flex items-center justify-between sticky top-0 z-30 shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setAdminSidebarOpen(!adminSidebarOpen)}
              className="lg:hidden p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 cursor-pointer"
              aria-label="Toggle Sidebar"
            >
              <Menu className="w-4 h-4" />
            </button>
            <BrandLogo />
            <span className="text-xs font-bold bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full hidden sm:inline-block">
              {t.adminPortalBadge}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <LanguageToggle />
            <button
              onClick={() => navigateTo('#/')}
              className="bg-[#4B89F3] hover:bg-[#3A78E2] text-white text-xs font-medium px-3.5 py-2 rounded-lg transition cursor-pointer"
            >
              {t.backToWorkspace}
            </button>
            <button
              onClick={handleLogout}
              className="border border-gray-200 hover:bg-gray-50 text-gray-600 text-xs px-3 py-2 rounded-lg flex items-center gap-1 cursor-pointer"
              title={t.logout}
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* Body: Left Sidebar + Remaining Main Content / Preview */}
        <div className="flex-1 min-h-0 flex relative overflow-hidden">
          {/* Mobile Sidebar Backdrop */}
          {adminSidebarOpen && (
            <div
              className="fixed inset-0 bg-black/30 z-20 lg:hidden"
              onClick={() => setAdminSidebarOpen(false)}
            />
          )}

          {/* Left Sidebar */}
          <aside
            className={`${
              adminSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
            } fixed lg:static inset-y-0 left-0 top-16 lg:top-0 z-20 w-64 min-h-0 bg-white border-r border-gray-200 flex flex-col justify-between transition-transform duration-200 shrink-0`}
          >
            <div className="p-4 space-y-5 overflow-y-auto min-h-0">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400 px-2.5 mb-2">
                  {lang === 'th' ? 'เมนูผู้ดูแลระบบ' : 'Admin Menu'}
                </div>
                <nav className="space-y-1">
                  {adminMenuItems.map((item) => {
                    const Icon = item.icon;
                    const active = adminActiveMenu === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (item.id === 'user-form' && adminActiveMenu !== 'user-form' && !adminEditUserId) {
                            resetAdminUserForm();
                          }
                          setAdminActiveMenu(item.id);
                          setAdminSidebarOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition cursor-pointer ${
                          active
                            ? 'bg-blue-50 text-[#1D63ED] border border-blue-200 shadow-2xs'
                            : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 border border-transparent'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className={`w-4 h-4 ${active ? 'text-[#4B89F3]' : 'text-gray-400'}`} />
                          <span>{item.label}</span>
                        </span>
                        {item.badge !== null && (
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                              active ? 'bg-[#4B89F3] text-white' : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>

              {/* Sidebar Summary Stats */}
              <div className="bg-[#F7F8FA] rounded-xl border border-gray-200/80 p-3 space-y-2.5">
                <div className="text-[11px] font-bold text-gray-700">
                  {lang === 'th' ? 'ภาพรวมระบบ' : 'System Overview'}
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-white p-2 rounded-lg border border-gray-100">
                    <div className="text-[10px] text-gray-400">
                      {lang === 'th' ? 'ผู้ใช้ทั้งหมด' : 'Total Users'}
                    </div>
                    <div className="text-sm font-bold text-gray-900">{users.length}</div>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-gray-100">
                    <div className="text-[10px] text-gray-400">Admin</div>
                    <div className="text-sm font-bold text-amber-600">
                      {users.filter((u) => u.role === 'admin').length}
                    </div>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-gray-100">
                    <div className="text-[10px] text-gray-400">
                      {lang === 'th' ? 'แคดดี้' : 'Caddies'}
                    </div>
                    <div className="text-sm font-bold text-emerald-600">
                      {users.filter((u) => u.role === 'caddie').length}
                    </div>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-gray-100">
                    <div className="text-[10px] text-gray-400">
                      {lang === 'th' ? 'แผนก / สนาม' : 'Depts / Courses'}
                    </div>
                    <div className="text-sm font-bold text-[#1D63ED]">
                      {departments.length} / {courses.length}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Sidebar Footer */}
            <div className="p-4 border-t border-gray-100 space-y-2">
              <div className="flex items-center gap-2.5 px-2 py-1.5">
                <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center text-xs font-bold shrink-0">
                  {currentUser.fullName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-gray-900 truncate">{currentUser.fullName}</div>
                  <div className="text-[10px] text-gray-400 truncate">
                    ID: {currentUser.empId} · Admin
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t.logout}</span>
              </button>
            </div>
          </aside>

          {/* Main Content / Preview Area (Remaining Space) */}
          <main className="flex-1 min-w-0 min-h-0 p-4 sm:p-6 overflow-y-auto">
            {/* ==================== TAB 1: USER DATA TABLE ==================== */}
            {adminActiveMenu === 'users' && (
              <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden">
                {/* Top Header & Filters Above Data Table */}
                <div className="p-4 sm:p-5 border-b border-gray-100 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                        <span>{lang === 'th' ? 'รายชื่อผู้ใช้งานในระบบ (Data Table)' : 'Registered Users Data Table'}</span>
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1D63ED] border border-blue-200">
                          {filteredAdminUsers.length} / {users.length} {lang === 'th' ? 'คน' : 'users'}
                        </span>
                      </h2>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {lang === 'th'
                          ? 'ค้นหา จัดหมวดหมู่ตามสนาม/แผนก และเรียงลำดับข้อมูลจากหัวตารางได้'
                          : 'Search, filter by Golf Course & Department, and sort columns'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          resetAdminUserForm();
                          setAdminActiveMenu('user-form');
                        }}
                        className="bg-[#4B89F3] hover:bg-[#3A78E2] text-white text-xs font-semibold px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>{lang === 'th' ? 'เพิ่มผู้ใช้งานใหม่' : 'Add New User'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Filter & Search Toolbar Above Table */}
                  <div className="bg-[#F7F8FA] p-3 rounded-xl border border-gray-200/80 space-y-3">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
                      {/* Search Input */}
                      <div className="relative flex-1 max-w-md">
                        <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder={lang === 'th' ? 'ค้นหาชื่อ, รหัสพนักงาน, เบอร์โทร, แผนก...' : 'Search name, ID, phone, dept...'}
                          value={adminUserSearch}
                          onChange={(e) => {
                            setAdminUserSearch(e.target.value);
                            setAdminPage(1);
                          }}
                          className="w-full text-xs border border-gray-200 rounded-lg pl-8 pr-7 py-2 focus:outline-none focus:border-[#4B89F3] bg-white"
                        />
                        {adminUserSearch && (
                          <button
                            type="button"
                            onClick={() => {
                              setAdminUserSearch('');
                              setAdminPage(1);
                            }}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Department & Role Dropdowns */}
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={adminSelectedDept}
                          onChange={(e) => {
                            setAdminSelectedDept(e.target.value);
                            setAdminPage(1);
                          }}
                          className="text-xs border border-gray-200 rounded-lg px-2.5 py-2 bg-white text-gray-800 font-medium focus:outline-none focus:border-[#4B89F3]"
                        >
                          <option value="ALL">
                            🏢 {lang === 'th' ? 'ทุกแผนก (All Depts)' : 'All Departments'}
                          </option>
                          {departments.map((dept) => {
                            const count = users.filter(
                              (u) => (u.position || '').toLowerCase() === dept.toLowerCase()
                            ).length;
                            return (
                              <option key={dept} value={dept}>
                                {dept} ({count})
                              </option>
                            );
                          })}
                        </select>

                        <select
                          value={adminSelectedRole}
                          onChange={(e) => {
                            setAdminSelectedRole(e.target.value);
                            setAdminPage(1);
                          }}
                          className="text-xs border border-gray-200 rounded-lg px-2.5 py-2 bg-white text-gray-800 font-medium focus:outline-none focus:border-[#4B89F3]"
                        >
                          <option value="ALL">
                            🛡️ {lang === 'th' ? 'ทุกสิทธิ์ (All Roles)' : 'All Roles'}
                          </option>
                          <option value="admin">
                            ⭐ Admin ({users.filter((u) => u.role === 'admin').length})
                          </option>
                          <option value="staff">
                            👤 {lang === 'th' ? 'พนักงาน' : 'Staff'} ({users.filter((u) => u.role === 'staff').length})
                          </option>
                          <option value="caddie">
                            ⛳ {lang === 'th' ? 'แคดดี้' : 'Caddie'} ({users.filter((u) => u.role === 'caddie').length})
                          </option>
                        </select>
                      </div>
                    </div>

                    {/* Golf Course Category Pills */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-gray-200/70">
                      <span className="text-[11px] font-bold text-gray-600 mr-1">
                        ⛳ {lang === 'th' ? 'สนาม:' : 'Course:'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setAdminSelectedCourse('ALL');
                          setAdminPage(1);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer border ${
                          adminSelectedCourse === 'ALL'
                            ? 'bg-white text-gray-900 border-gray-300 shadow-2xs ring-1 ring-gray-200'
                            : 'bg-white/60 text-gray-500 border-transparent hover:bg-white hover:text-gray-800'
                        }`}
                      >
                        🌐 {lang === 'th' ? 'ทุกสนาม' : 'All'} ({users.length})
                      </button>
                      {courses.map((crs) => {
                        const count = users.filter((u) => u.course === crs).length;
                        const active = adminSelectedCourse === crs;
                        return (
                          <button
                            key={crs}
                            type="button"
                            onClick={() => {
                              setAdminSelectedCourse(active ? 'ALL' : crs);
                              setAdminPage(1);
                            }}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1 border ${
                              active
                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                                : 'bg-white text-gray-700 border-gray-200 hover:border-emerald-300'
                            }`}
                            title={COURSE_DETAILS[crs]?.name || crs}
                          >
                            <span>⛳ {crs}</span>
                            <span
                              className={`text-[10px] px-1.5 rounded-full ${
                                active ? 'bg-emerald-700 text-white' : 'bg-gray-100 text-gray-600'
                              }`}
                            >
                              {count}
                            </span>
                          </button>
                        );
                      })}

                      {(adminSelectedCourse !== 'ALL' ||
                        adminSelectedDept !== 'ALL' ||
                        adminSelectedRole !== 'ALL' ||
                        adminUserSearch) && (
                        <button
                          type="button"
                          onClick={() => {
                            setAdminSelectedCourse('ALL');
                            setAdminSelectedDept('ALL');
                            setAdminSelectedRole('ALL');
                            setAdminUserSearch('');
                            setAdminPage(1);
                          }}
                          className="ml-auto text-[11px] text-rose-600 hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>{lang === 'th' ? 'ล้างตัวกรอง' : 'Reset'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Data Tables Separated by Golf Course */}
                {sortedAdminUsers.length === 0 ? (
                  <div className="py-12 text-center text-gray-400">
                    <div className="space-y-1.5">
                      <p className="font-semibold text-gray-600 text-xs">
                        {lang === 'th'
                          ? 'ไม่พบรายชื่อผู้ใช้งานตามเงื่อนไขที่เลือก'
                          : 'No users found matching current filters'}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setAdminSelectedCourse('ALL');
                          setAdminSelectedDept('ALL');
                          setAdminSelectedRole('ALL');
                          setAdminUserSearch('');
                          setAdminPage(1);
                        }}
                        className="text-xs text-[#4B89F3] hover:underline font-medium cursor-pointer"
                      >
                        {lang === 'th' ? 'ล้างตัวกรองทั้งหมด' : 'Reset all filters'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 sm:p-5 space-y-5 bg-[#F7F8FA]/50">
                    {Array.from(
                      new Set([
                        ...(adminSelectedCourse === 'ALL' ? courses : [adminSelectedCourse]),
                        ...sortedAdminUsers.map((u) => u.course || 'OC'),
                      ])
                    )
                      .filter((crs) => adminSelectedCourse === 'ALL' || crs === adminSelectedCourse)
                      .map((courseCode) => {
                        const courseUsers = sortedAdminUsers.filter(
                          (u) => (u.course || 'OC') === courseCode
                        );
                        if (courseUsers.length === 0) return null;
                        const courseInfo = COURSE_DETAILS[courseCode];
                        return (
                          <div
                            key={courseCode}
                            className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden"
                          >
                            {/* Course Section Header */}
                            <div className="px-4 py-3 bg-gray-50/90 border-b border-gray-200 flex items-center justify-between">
                              <div className="flex items-center gap-2.5">
                                <span
                                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border inline-flex items-center gap-1.5 ${
                                    courseInfo?.color || 'bg-gray-100 text-gray-800 border-gray-200'
                                  }`}
                                >
                                  <span>⛳ {courseCode}</span>
                                </span>
                                <div>
                                  <div className="text-xs font-bold text-gray-900">
                                    {lang === 'th'
                                      ? courseInfo?.nameTh || `สนาม ${courseCode}`
                                      : courseInfo?.name || courseCode}
                                  </div>
                                </div>
                              </div>
                              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white text-gray-700 border border-gray-200">
                                {courseUsers.length} {lang === 'th' ? 'คน' : 'users'}
                              </span>
                            </div>

                            {/* Course Data Table */}
                            <div className="overflow-x-auto">
                              <table className="w-full text-left border-collapse text-xs">
                                <thead>
                                  <tr className="bg-gray-50/50 border-b border-gray-200 text-[11px] font-semibold text-gray-600 select-none">
                                    <th className="py-2.5 px-4 w-12 text-center">#</th>
                                    <th
                                      onClick={() => handleSortColumn('empId')}
                                      className="py-2.5 px-4 cursor-pointer hover:bg-gray-100 transition"
                                    >
                                      <div className="flex items-center gap-1.5">
                                        <span>{t.empIdLabel}</span>
                                        {renderSortIcon('empId')}
                                      </div>
                                    </th>
                                    <th
                                      onClick={() => handleSortColumn('fullName')}
                                      className="py-2.5 px-4 cursor-pointer hover:bg-gray-100 transition"
                                    >
                                      <div className="flex items-center gap-1.5">
                                        <span>{t.fullName}</span>
                                        {renderSortIcon('fullName')}
                                      </div>
                                    </th>
                                    <th
                                      onClick={() => handleSortColumn('position')}
                                      className="py-2.5 px-4 cursor-pointer hover:bg-gray-100 transition"
                                    >
                                      <div className="flex items-center gap-1.5">
                                        <span>{t.position}</span>
                                        {renderSortIcon('position')}
                                      </div>
                                    </th>
                                    <th
                                      onClick={() => handleSortColumn('role')}
                                      className="py-2.5 px-4 cursor-pointer hover:bg-gray-100 transition"
                                    >
                                      <div className="flex items-center gap-1.5">
                                        <span>{lang === 'th' ? 'สิทธิ์' : 'Role'}</span>
                                        {renderSortIcon('role')}
                                      </div>
                                    </th>
                                    <th className="py-2.5 px-4">
                                      {lang === 'th' ? 'ระดับอนุมัติ' : 'Approval Level'}
                                    </th>
                                    <th className="py-2.5 px-4 hidden md:table-cell">{t.phone}</th>
                                    <th className="py-2.5 px-4">{t.passwordLabel}</th>
                                    <th className="py-2.5 px-4 text-right">Actions</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                  {courseUsers.map((u, idx) => (
                                    <tr key={u.id} className="hover:bg-blue-50/30 transition">
                                      <td className="py-2.5 px-4 text-center text-gray-400 font-mono">
                                        {idx + 1}
                                      </td>
                                      <td className="py-2.5 px-4 font-bold text-gray-900">{u.empId}</td>
                                      <td className="py-2.5 px-4 font-medium text-gray-800">
                                        <div className="flex items-center gap-2">
                                          <span className="w-6 h-6 rounded-full bg-gray-100 text-gray-700 flex items-center justify-center text-[10px] font-bold shrink-0">
                                            {u.fullName.charAt(0).toUpperCase()}
                                          </span>
                                          <span>{u.fullName}</span>
                                        </div>
                                      </td>
                                      <td className="py-2.5 px-4">
                                        <span
                                          className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${
                                            u.role === 'caddie'
                                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                              : u.role === 'admin'
                                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                              : 'bg-blue-50 text-blue-700 border border-blue-200'
                                          }`}
                                        >
                                          {u.position}
                                        </span>
                                      </td>
                                      <td className="py-2.5 px-4">
                                        {u.role === 'admin' ? (
                                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                                            <ShieldCheck className="w-3 h-3" />
                                            <span>Admin</span>
                                          </span>
                                        ) : u.role === 'caddie' ? (
                                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                                            Caddie
                                          </span>
                                        ) : (
                                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-gray-100 text-gray-600 border border-gray-200">
                                            Staff
                                          </span>
                                        )}
                                      </td>
                                      <td className="py-2.5 px-4">
                                        {u.approvalLevel ? (
                                          <span
                                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                              u.approvalLevel === 'manager'
                                                ? 'bg-violet-50 text-violet-700 border border-violet-200'
                                                : 'bg-sky-50 text-sky-700 border border-sky-200'
                                            }`}
                                          >
                                            {u.approvalLevel === 'manager' ? 'Manager' : 'Supervisor'}
                                          </span>
                                        ) : (
                                          <span className="text-gray-400">-</span>
                                        )}
                                      </td>
                                      <td className="py-2.5 px-4 text-gray-500 hidden md:table-cell">
                                        {u.phone || '-'}
                                      </td>
                                      <td className="py-2.5 px-4 font-mono text-gray-600">{u.password}</td>
                                      <td className="py-2.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                                        {u.id !== 'u-1' && u.id !== currentUser.id && (
                                          <button
                                            type="button"
                                            onClick={() => handleToggleAdminRole(u)}
                                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium cursor-pointer border transition ${
                                              u.role === 'admin'
                                                ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                                                : 'bg-white text-gray-700 border-gray-200 hover:bg-amber-50 hover:text-amber-800 hover:border-amber-200'
                                            }`}
                                            title={
                                              u.role === 'admin'
                                                ? lang === 'th'
                                                  ? 'ถอดสิทธิ์ Admin'
                                                  : 'Revoke Admin'
                                                : lang === 'th'
                                                ? 'เพิ่มสิทธิ์ Admin'
                                                : 'Grant Admin'
                                            }
                                          >
                                            <ShieldCheck className="w-3 h-3" />
                                            <span>
                                              {u.role === 'admin'
                                                ? lang === 'th'
                                                  ? 'ถอด Admin'
                                                  : 'Revoke Admin'
                                                : lang === 'th'
                                                ? '+ Admin'
                                                : '+ Admin'}
                                            </span>
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setAdminEditUserId(u.id);
                                            setUEmpId(u.empId);
                                            setUFullName(u.fullName);
                                            setUPhone(u.phone || '');
                                            setUPosition(u.position);
                                            setUCourse(u.course || '');
                                            setUPassword(u.password);
                                            setUIsAdmin(u.role === 'admin');
                                            setUApprovalLevel(u.approvalLevel || '');
                                            setShowAddDeptInput(false);
                                            setShowEditDeptInput(false);
                                            setShowAddCourseInput(false);
                                            setShowEditCourseInput(false);
                                            setAdminActiveMenu('user-form');
                                          }}
                                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-50 text-blue-600 hover:bg-blue-100 font-medium cursor-pointer"
                                        >
                                          <Edit3 className="w-3 h-3" />
                                          <span>{t.edit}</span>
                                        </button>
                                        {u.id !== 'u-1' && (
                                          <button
                                            type="button"
                                            onClick={() => setUsers(users.filter((item) => item.id !== u.id))}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-50 text-rose-600 hover:bg-rose-100 font-medium cursor-pointer"
                                          >
                                            <Trash2 className="w-3 h-3" />
                                            <span>{t.delete}</span>
                                          </button>
                                        )}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}

                {/* Summary Footer */}
                <div className="px-4 py-3 border-t border-gray-100 bg-gray-50/60 flex items-center justify-between text-xs text-gray-500">
                  <div>
                    {lang === 'th'
                      ? `แสดงทั้งหมด ${sortedAdminUsers.length} รายการ (แยกตามสนามกอล์ฟ)`
                      : `Showing ${sortedAdminUsers.length} entries (separated by Golf Course)`}
                  </div>
                </div>
              </div>
            )}

            {/* ==================== TAB 2: ADD / EDIT USER FORM & LIVE PREVIEW ==================== */}
            {adminActiveMenu === 'user-form' && (
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 max-w-6xl">
                {/* User Form */}
                <form
                  onSubmit={handleSaveAdminUser}
                  className="xl:col-span-2 bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-2xs space-y-4 h-fit"
                >
                  <div className="flex items-center justify-between pb-3">
                    <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                      <UserPlus className="w-4 h-4 text-[#4B89F3]" />
                      <span>
                        {adminEditUserId
                          ? lang === 'th'
                            ? 'แก้ไขข้อมูลผู้ใช้งาน'
                            : 'Edit User Account'
                          : lang === 'th'
                          ? 'เพิ่มผู้ใช้งานใหม่'
                          : 'Create New User'}
                      </span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        resetAdminUserForm();
                        setAdminActiveMenu('users');
                      }}
                      className="text-xs text-gray-500 hover:text-gray-800 flex items-center gap-1 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>{lang === 'th' ? 'กลับไปตารางผู้ใช้' : 'Back to Table'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        {t.empIdLabel} *{' '}
                        <span className="text-[11px] font-normal text-gray-400">
                          ({lang === 'th' ? 'เลข 3 หลัก = แคดดี้' : '3 digits = Auto Caddie'})
                        </span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder={t.empIdPlaceholder}
                        value={uEmpId}
                        onChange={(e) => {
                          const val = e.target.value;
                          setUEmpId(val);
                          if (/^\d{3}$/.test(val.trim())) {
                            setUPosition('Caddie');
                            setUApprovalLevel('');
                          }
                        }}
                        className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#4B89F3]"
                      />
                      {isAutoCaddie && (
                        <div className="mt-1.5 text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-md font-medium">
                          ✓ {lang === 'th' ? 'ตรวจพบเลข 3 หลัก: กำหนดสิทธิ์เป็น Caddie อัตโนมัติ' : '3-digit ID detected: Auto Caddie'}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        {t.fullName} *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g., Somying Jaingam"
                        value={uFullName}
                        onChange={(e) => setUFullName(e.target.value)}
                        className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#4B89F3]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        {t.phone}{' '}
                        <span className="text-[11px] font-normal text-gray-400">
                          ({lang === 'th' ? 'ไม่จำเป็น' : 'Optional'})
                        </span>
                      </label>
                      <input
                        type="text"
                        placeholder="08x-xxx-xxxx"
                        value={uPhone}
                        onChange={(e) => setUPhone(e.target.value)}
                        className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#4B89F3]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        {t.passwordLabel} *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder={t.passwordPlaceholder}
                        value={uPassword}
                        onChange={(e) => setUPassword(e.target.value)}
                        className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#4B89F3]"
                      />
                    </div>
                  </div>

                  {/* Select Department with Add & Edit Pop-up Buttons */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      {t.position} / {t.department} *
                    </label>
                    {isAutoCaddie ? (
                      <input
                        type="text"
                        disabled
                        value="Caddie"
                        className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 bg-gray-100 text-emerald-700 font-semibold"
                      />
                    ) : (
                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5">
                        <select
                          value={uPosition}
                          onChange={(e) => {
                            const val = e.target.value;
                            setUPosition(val);
                            if (val.trim().toLowerCase() === 'caddie') {
                              setUApprovalLevel('');
                            }
                            setShowEditDeptInput(false);
                            if (
                              !adminEditUserId &&
                              (val.toUpperCase() === 'IT' || val.toLowerCase() === 'admin')
                            ) {
                              setUIsAdmin(true);
                            }
                          }}
                          required
                          className="flex-1 min-w-[160px] text-xs border border-gray-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:border-[#4B89F3] text-gray-800"
                        >
                          <option value="" disabled>
                            -- {lang === 'th' ? 'เลือกแผนก' : 'Select Department'} --
                          </option>
                          {Array.from(new Set([...departments, ...(uPosition ? [uPosition] : [])])).map((dept) => (
                            <option key={dept} value={dept}>
                              {dept}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            setNewDeptInputName('');
                            setShowAddDeptInput(true);
                            setShowEditDeptInput(false);
                          }}
                          className="px-3 py-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#4B89F3] border border-blue-200 text-xs font-semibold shrink-0 transition cursor-pointer flex items-center gap-1"
                          title={lang === 'th' ? 'เพิ่มแผนกใหม่' : 'Add Department'}
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add</span>
                        </button>
                        <button
                          type="button"
                          disabled={!uPosition}
                          onClick={() => {
                            if (!uPosition) return;
                            setEditDeptInputName(uPosition);
                            setShowEditDeptInput(true);
                            setShowAddDeptInput(false);
                          }}
                          className="px-3 py-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 text-xs font-semibold shrink-0 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
                          title={lang === 'th' ? 'แก้ไข / ลบแผนก' : 'Edit / Delete Department'}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Select Golf Course with Add & Edit Pop-up Buttons */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      {lang === 'th' ? 'สนามกอล์ฟที่สังกัด (Golf Course) *' : 'Assigned Golf Course *'}
                    </label>
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5">
                      <select
                        value={uCourse}
                        onChange={(e) => {
                          setUCourse(e.target.value);
                          setShowEditCourseInput(false);
                        }}
                        required
                        className="flex-1 min-w-[160px] text-xs border border-gray-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:border-[#4B89F3] text-gray-800"
                      >
                        <option value="" disabled>
                          -- {lang === 'th' ? 'เลือกสนามกอล์ฟ' : 'Select Golf Course'} --
                        </option>
                        {Array.from(new Set([...courses, ...(uCourse ? [uCourse] : [])])).map((crs) => (
                          <option key={crs} value={crs}>
                            {crs} - {COURSE_DETAILS[crs]?.name || crs}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          setNewCourseInputName('');
                          setShowAddCourseInput(true);
                          setShowEditCourseInput(false);
                        }}
                        className="px-3 py-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#4B89F3] border border-blue-200 text-xs font-semibold shrink-0 transition cursor-pointer flex items-center gap-1"
                        title={lang === 'th' ? 'เพิ่มสนามใหม่' : 'Add Course'}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                      <button
                        type="button"
                        disabled={!uCourse}
                        onClick={() => {
                          if (!uCourse) return;
                          setEditCourseInputName(uCourse);
                          setShowEditCourseInput(true);
                          setShowAddCourseInput(false);
                        }}
                        className="px-3 py-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 text-xs font-semibold shrink-0 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
                        title={lang === 'th' ? 'แก้ไข / ลบสนาม' : 'Edit / Delete Course'}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      {lang === 'th' ? 'ระดับผู้อนุมัติการอบรม' : 'Training Approval Level'}
                    </label>
                    <select
                      value={isAutoCaddie ? '' : uApprovalLevel}
                      disabled={isAutoCaddie}
                      onChange={(e) => setUApprovalLevel(e.target.value)}
                      className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:border-[#4B89F3] disabled:bg-gray-100 disabled:text-gray-400"
                    >
                      <option value="">
                        {lang === 'th' ? 'ไม่มีสิทธิ์อนุมัติ' : 'No approval role'}
                      </option>
                      <option value="supervisor">
                        {lang === 'th' ? 'Supervisor (หัวหน้างาน)' : 'Supervisor'}
                      </option>
                      <option value="manager">
                        {lang === 'th' ? 'Manager (ผู้จัดการ)' : 'Manager'}
                      </option>
                    </select>
                    <p className="mt-1 text-[11px] text-gray-500">
                      {lang === 'th'
                        ? 'Manager มีระดับสูงกว่า Supervisor'
                        : 'Manager has a higher approval level than Supervisor.'}
                    </p>
                  </div>

                  {/* Admin Permission Toggle */}
                  <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5">
                    <label
                      className={`flex items-start gap-3 ${
                        adminEditUserId === 'u-1' || adminEditUserId === currentUser.id
                          ? 'cursor-not-allowed opacity-80'
                          : 'cursor-pointer'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={adminEditUserId === 'u-1' ? true : uIsAdmin}
                        disabled={adminEditUserId === 'u-1' || adminEditUserId === currentUser.id}
                        onChange={(e) => setUIsAdmin(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-amber-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                          <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
                          <span>
                            {lang === 'th'
                              ? 'เพิ่มสิทธิ์ผู้ดูแลระบบ (Admin Permission)'
                              : 'Grant Admin Permission'}
                          </span>
                        </div>
                        <p className="text-[11px] text-amber-800/80 mt-0.5 leading-relaxed">
                          {adminEditUserId === 'u-1'
                            ? lang === 'th'
                              ? 'บัญชีผู้ดูแลระบบหลัก (Primary Admin) ไม่สามารถถอดสิทธิ์ Admin ได้'
                              : 'Primary Admin account cannot have Admin permission removed.'
                            : adminEditUserId === currentUser.id
                            ? lang === 'th'
                              ? 'ไม่สามารถถอดสิทธิ์ Admin ของบัญชีที่กำลังใช้งานอยู่ได้'
                              : 'Cannot revoke Admin permission from your own active account.'
                            : lang === 'th'
                            ? 'เปิดใช้งานเพื่อให้ผู้ใช้นี้เข้าหน้า Admin, เห็นข้อมูลทุกสนามกอล์ฟ และจัดการผู้ใช้/เนื้อหาได้ทั้งหมด ไม่ว่าจะอยู่แผนกใด'
                            : 'Allow this user to access the Admin Portal, view all golf courses, and manage users and content regardless of department.'}
                        </p>
                      </div>
                    </label>
                  </div>

                  <div className="flex gap-2 pt-3 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => {
                        resetAdminUserForm();
                        setAdminActiveMenu('users');
                      }}
                      className="px-4 py-2 text-xs border border-[#D5D5D5] rounded-lg text-gray-600 hover:bg-gray-50 cursor-pointer"
                    >
                      {t.cancel}
                    </button>
                    <button
                      type="submit"
                      className="flex-1 bg-[#4B89F3] hover:bg-[#3A78E2] text-white text-xs font-semibold py-2 rounded-lg transition cursor-pointer"
                    >
                      {adminEditUserId ? t.saveChanges : `+ ${t.save}`}
                    </button>
                  </div>
                </form>

                {/* Live Account Preview Card in Remaining Space */}
                <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-2xs space-y-4 h-fit">
                  <div className="text-xs font-bold text-gray-900 pb-2.5 flex items-center justify-between">
                    <span>{lang === 'th' ? 'ตัวอย่างบัตรผู้ใช้งาน (Preview)' : 'Account Preview'}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                      Live
                    </span>
                  </div>
                  <div className="p-4 rounded-xl bg-[#F7F8FA] border border-gray-200/80 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-full bg-[#4B89F3] text-white flex items-center justify-center text-base font-bold shrink-0">
                        {(uFullName.trim() || 'U').charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-gray-900 truncate">
                          {uFullName.trim() || (lang === 'th' ? 'ชื่อ-นามสกุล' : 'Full Name')}
                        </div>
                        <div className="text-xs text-gray-500">
                          ID: <span className="font-mono font-semibold text-gray-700">{uEmpId.trim() || '---'}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${
                          previewRole === 'caddie'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : previewRole === 'admin'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-blue-50 text-blue-700 border border-blue-200'
                        }`}
                      >
                        {previewPosition}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${
                          COURSE_DETAILS[uCourse]?.color || 'bg-gray-100 text-gray-700 border-gray-200'
                        }`}
                      >
                        ⛳ {uCourse || '--'}
                      </span>
                      {previewRole === 'admin' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                          <ShieldCheck className="w-3 h-3" />
                          <span>Admin</span>
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-gray-500 space-y-1 pt-2 border-t border-gray-200/70">
                      <div>
                        {lang === 'th' ? 'เบอร์โทร:' : 'Phone:'} {uPhone.trim() || '-'}
                      </div>
                      <div>
                        {lang === 'th' ? 'สิทธิ์การมองเห็นสนาม:' : 'Course Scope:'}{' '}
                        <span className="font-semibold text-gray-700">
                          {previewRole === 'admin'
                            ? lang === 'th'
                              ? 'เห็นทุกสนาม (Admin)'
                              : 'All Courses (Admin)'
                            : uCourse
                            ? lang === 'th'
                              ? `เฉพาะสนาม ${uCourse}`
                              : `Only ${uCourse}`
                            : lang === 'th'
                            ? 'ยังไม่เลือกสนาม'
                            : 'Not selected'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ==================== TAB 3: DEPARTMENTS & GOLF COURSES MANAGEMENT ==================== */}
            {adminActiveMenu === 'org' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-5xl">
                {/* Departments Card */}
                <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-2xs space-y-4">
                  <div className="flex items-center justify-between pb-3">
                    <h2 className="text-sm font-bold text-gray-900">
                      🏢 {lang === 'th' ? 'จัดการแผนก (Departments)' : 'Manage Departments'}
                    </h2>
                    <span className="text-xs font-semibold text-[#1D63ED] bg-blue-50 px-2 py-0.5 rounded-full">
                      {departments.length}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder={lang === 'th' ? 'ชื่อแผนกใหม่...' : 'New department name...'}
                      value={newDeptInputName}
                      onChange={(e) => setNewDeptInputName(e.target.value)}
                      className="flex-1 text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#4B89F3]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const trimmed = newDeptInputName.trim();
                        if (!trimmed) return;
                        if (!departments.some((d) => d.toLowerCase() === trimmed.toLowerCase())) {
                          setDepartments([...departments, trimmed]);
                        }
                        setNewDeptInputName('');
                      }}
                      className="px-3.5 py-2 bg-[#4B89F3] hover:bg-[#3A78E2] text-white text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                  <div className="divide-y divide-gray-100">
                    {departments.map((dept) => {
                      const count = users.filter(
                        (u) => (u.position || '').toLowerCase() === dept.toLowerCase()
                      ).length;
                      return (
                        <div key={dept} className="py-2.5 flex items-center justify-between text-xs">
                          <div>
                            <span className="font-semibold text-gray-800">{dept}</span>
                            <span className="ml-2 text-[11px] text-gray-400">
                              ({count} {lang === 'th' ? 'คน' : 'users'})
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                const renamed = window.prompt(
                                  lang === 'th' ? `แก้ไขชื่อแผนก "${dept}":` : `Rename department "${dept}":`,
                                  dept
                                );
                                if (renamed && renamed.trim() && renamed.trim() !== dept) {
                                  const trimmed = renamed.trim();
                                  setDepartments(departments.map((d) => (d === dept ? trimmed : d)));
                                  setUsers(
                                    users.map((u) =>
                                      u.position === dept ? { ...u, position: trimmed } : u
                                    )
                                  );
                                }
                              }}
                              className="px-2 py-1 rounded bg-amber-50 text-amber-700 hover:bg-amber-100 font-medium cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (
                                  window.confirm(
                                    lang === 'th'
                                      ? `ต้องการลบแผนก "${dept}" หรือไม่?`
                                      : `Delete department "${dept}"?`
                                  )
                                ) {
                                  setDepartments(departments.filter((d) => d !== dept));
                                }
                              }}
                              className="p-1 rounded bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Golf Courses Card */}
                <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-2xs space-y-4">
                  <div className="flex items-center justify-between pb-3">
                    <h2 className="text-sm font-bold text-gray-900">
                      ⛳ {lang === 'th' ? 'จัดการสนามกอล์ฟ (Golf Courses)' : 'Manage Golf Courses'}
                    </h2>
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                      {courses.length}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder={lang === 'th' ? 'รหัสสนาม เช่น OC, PL...' : 'Course code e.g. OC...'}
                      value={newCourseInputName}
                      onChange={(e) => setNewCourseInputName(e.target.value.toUpperCase())}
                      className="flex-1 text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#4B89F3] uppercase"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const trimmed = newCourseInputName.trim().toUpperCase();
                        if (!trimmed) return;
                        if (!courses.includes(trimmed)) {
                          setCourses([...courses, trimmed]);
                        }
                        setNewCourseInputName('');
                      }}
                      className="px-3.5 py-2 bg-[#4B89F3] hover:bg-[#3A78E2] text-white text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                  <div className="divide-y divide-gray-100">
                    {courses.map((crs) => {
                      const count = users.filter((u) => u.course === crs).length;
                      return (
                        <div key={crs} className="py-2.5 flex items-center justify-between text-xs">
                          <div>
                            <span className="font-bold text-gray-900">⛳ {crs}</span>
                            {COURSE_DETAILS[crs]?.name && (
                              <span className="ml-1.5 text-gray-500">- {COURSE_DETAILS[crs].name}</span>
                            )}
                            <span className="ml-2 text-[11px] text-gray-400">
                              ({count} {lang === 'th' ? 'คน' : 'users'})
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                const renamed = window.prompt(
                                  lang === 'th' ? `แก้ไขรหัสสนาม "${crs}":` : `Rename course "${crs}":`,
                                  crs
                                );
                                if (renamed && renamed.trim() && renamed.trim().toUpperCase() !== crs) {
                                  const trimmed = renamed.trim().toUpperCase();
                                  setCourses(courses.map((c) => (c === crs ? trimmed : c)));
                                  setUsers(
                                    users.map((u) =>
                                      u.course === crs ? { ...u, course: trimmed } : u
                                    )
                                  );
                                }
                              }}
                              className="px-2 py-1 rounded bg-amber-50 text-amber-700 hover:bg-amber-100 font-medium cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (
                                  window.confirm(
                                    lang === 'th'
                                      ? `ต้องการลบสนาม "${crs}" หรือไม่?`
                                      : `Delete course "${crs}"?`
                                  )
                                ) {
                                  setCourses(courses.filter((c) => c !== crs));
                                }
                              }}
                              className="p-1 rounded bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>

        {/* ==================== POP-UP MODAL: ADD DEPARTMENT ==================== */}
        {showAddDeptInput && (
          <div
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4"
            onClick={() => setShowAddDeptInput(false)}
          >
            <div
              className="bg-white rounded-2xl border border-gray-200 shadow-xl max-w-sm w-full p-5 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <Plus className="w-4 h-4 text-[#4B89F3]" />
                  <span>{lang === 'th' ? 'เพิ่มแผนกใหม่' : 'Add New Department'}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddDeptInput(false);
                    setNewDeptInputName('');
                  }}
                  className="text-gray-400 hover:text-gray-600 p-1 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  {lang === 'th' ? 'ชื่อแผนก (Department Name)' : 'Department Name'}
                </label>
                <input
                  type="text"
                  autoFocus
                  placeholder={lang === 'th' ? 'เช่น HR, Proshop, Security...' : 'e.g. HR, Security...'}
                  value={newDeptInputName}
                  onChange={(e) => setNewDeptInputName(e.target.value)}
                  className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#4B89F3]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddDeptInput(false);
                    setNewDeptInputName('');
                  }}
                  className="px-3.5 py-2 text-xs text-gray-600 border border-[#D5D5D5] rounded-lg hover:bg-gray-50 cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const trimmed = newDeptInputName.trim();
                    if (!trimmed) return;
                    if (!departments.some((d) => d.toLowerCase() === trimmed.toLowerCase())) {
                      setDepartments([...departments, trimmed]);
                    }
                    setUPosition(trimmed);
                    setNewDeptInputName('');
                    setShowAddDeptInput(false);
                  }}
                  className="px-4 py-2 bg-[#4B89F3] hover:bg-[#3A78E2] text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  {lang === 'th' ? 'บันทึก' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== POP-UP MODAL: EDIT / DELETE DEPARTMENT ==================== */}
        {showEditDeptInput && uPosition && (
          <div
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4"
            onClick={() => setShowEditDeptInput(false)}
          >
            <div
              className="bg-white rounded-2xl border border-gray-200 shadow-xl max-w-sm w-full p-5 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <Edit3 className="w-4 h-4 text-amber-600" />
                  <span>{lang === 'th' ? 'แก้ไข / ลบแผนก' : 'Edit / Delete Department'}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setShowEditDeptInput(false)}
                  className="text-gray-400 hover:text-gray-600 p-1 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  {lang === 'th' ? `ชื่อแผนก "${uPosition}"` : `Department "${uPosition}"`}
                </label>
                <input
                  type="text"
                  autoFocus
                  value={editDeptInputName}
                  onChange={(e) => setEditDeptInputName(e.target.value)}
                  className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-amber-500"
                />
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        lang === 'th'
                          ? `ต้องการลบแผนก "${uPosition}" ออกจากระบบหรือไม่?`
                          : `Delete department "${uPosition}"?`
                      )
                    ) {
                      setDepartments(departments.filter((d) => d !== uPosition));
                      setUPosition('');
                      setShowEditDeptInput(false);
                    }
                  }}
                  className="px-3 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{t.delete}</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowEditDeptInput(false)}
                    className="px-3.5 py-2 text-xs text-gray-600 border border-[#D5D5D5] rounded-lg hover:bg-gray-50 cursor-pointer"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = editDeptInputName.trim();
                      if (!trimmed) return;
                      const oldDept = uPosition;
                      setDepartments(departments.map((d) => (d === oldDept ? trimmed : d)));
                      setUsers(
                        users.map((u) =>
                          u.position === oldDept ? { ...u, position: trimmed } : u
                        )
                      );
                      setUPosition(trimmed);
                      setShowEditDeptInput(false);
                    }}
                    className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    {lang === 'th' ? 'อัปเดต' : 'Update'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== POP-UP MODAL: ADD GOLF COURSE ==================== */}
        {showAddCourseInput && (
          <div
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4"
            onClick={() => setShowAddCourseInput(false)}
          >
            <div
              className="bg-white rounded-2xl border border-gray-200 shadow-xl max-w-sm w-full p-5 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <Plus className="w-4 h-4 text-[#4B89F3]" />
                  <span>{lang === 'th' ? 'เพิ่มสนามกอล์ฟใหม่' : 'Add New Golf Course'}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddCourseInput(false);
                    setNewCourseInputName('');
                  }}
                  className="text-gray-400 hover:text-gray-600 p-1 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  {lang === 'th' ? 'รหัสสนาม (เช่น OC, PL, WS, RH)' : 'Course Code (e.g. OC, PL, WS, RH)'}
                </label>
                <input
                  type="text"
                  autoFocus
                  placeholder="e.g. OC, PL, WS, RH..."
                  value={newCourseInputName}
                  onChange={(e) => setNewCourseInputName(e.target.value.toUpperCase())}
                  className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#4B89F3] uppercase"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddCourseInput(false);
                    setNewCourseInputName('');
                  }}
                  className="px-3.5 py-2 text-xs text-gray-600 border border-[#D5D5D5] rounded-lg hover:bg-gray-50 cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const trimmed = newCourseInputName.trim().toUpperCase();
                    if (!trimmed) return;
                    if (!courses.includes(trimmed)) {
                      setCourses([...courses, trimmed]);
                    }
                    setUCourse(trimmed);
                    setNewCourseInputName('');
                    setShowAddCourseInput(false);
                  }}
                  className="px-4 py-2 bg-[#4B89F3] hover:bg-[#3A78E2] text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  {lang === 'th' ? 'บันทึก' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== POP-UP MODAL: EDIT / DELETE GOLF COURSE ==================== */}
        {showEditCourseInput && uCourse && (
          <div
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4"
            onClick={() => setShowEditCourseInput(false)}
          >
            <div
              className="bg-white rounded-2xl border border-gray-200 shadow-xl max-w-sm w-full p-5 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <Edit3 className="w-4 h-4 text-amber-600" />
                  <span>{lang === 'th' ? 'แก้ไข / ลบสนามกอล์ฟ' : 'Edit / Delete Golf Course'}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setShowEditCourseInput(false)}
                  className="text-gray-400 hover:text-gray-600 p-1 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  {lang === 'th' ? `รหัสสนาม "${uCourse}"` : `Course Code "${uCourse}"`}
                </label>
                <input
                  type="text"
                  autoFocus
                  value={editCourseInputName}
                  onChange={(e) => setEditCourseInputName(e.target.value.toUpperCase())}
                  className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-amber-500 uppercase"
                />
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        lang === 'th'
                          ? `ต้องการลบสนาม "${uCourse}" ออกจากระบบหรือไม่?`
                          : `Delete course "${uCourse}"?`
                      )
                    ) {
                      const remaining = courses.filter((c) => c !== uCourse);
                      setCourses(remaining);
                      setUCourse('');
                      setShowEditCourseInput(false);
                    }
                  }}
                  className="px-3 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{t.delete}</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowEditCourseInput(false)}
                    className="px-3.5 py-2 text-xs text-gray-600 border border-[#D5D5D5] rounded-lg hover:bg-gray-50 cursor-pointer"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = editCourseInputName.trim().toUpperCase();
                      if (!trimmed) return;
                      const oldCourse = uCourse;
                      setCourses(courses.map((c) => (c === oldCourse ? trimmed : c)));
                      setUsers(
                        users.map((u) =>
                          u.course === oldCourse ? { ...u, course: trimmed } : u
                        )
                      );
                      setUCourse(trimmed);
                      setShowEditCourseInput(false);
                    }}
                    className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    {lang === 'th' ? 'อัปเดต' : 'Update'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== 2. LOGIN SCREEN (DEFAULT ENGLISH + SWITCHABLE) ====================
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] flex flex-col items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-gray-200/90 shadow-sm max-w-md w-full p-6 sm:p-8 space-y-6">
          <div className="flex justify-end">
            <LanguageToggle />
          </div>

          <div className="flex flex-col items-center text-center space-y-2">
            <BrandLogo />
            <h1 className="text-lg font-bold text-gray-900 pt-2">{t.appTitle}</h1>
            <p className="text-xs text-gray-500">{t.loginSubtitle}</p>
          </div>

          {loginError && (
            <div className="bg-rose-50 border border-rose-200 text-rose-600 text-xs px-3.5 py-2.5 rounded-xl text-center font-medium">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                {t.empIdLabel}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  placeholder={t.empIdPlaceholder}
                  value={loginEmpId}
                  onChange={(e) => setLoginEmpId(e.target.value)}
                  className="w-full text-xs border border-gray-200 rounded-xl pl-10 pr-3.5 py-2.5 focus:outline-none focus:border-[#4B89F3]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                {t.passwordLabel}
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  placeholder={t.passwordPlaceholder}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full text-xs border border-gray-200 rounded-xl pl-10 pr-3.5 py-2.5 focus:outline-none focus:border-[#4B89F3]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-[#4B89F3] hover:bg-[#3A78E2] text-white text-xs font-semibold py-3 rounded-xl shadow-xs transition cursor-pointer"
            >
              {t.loginBtn}
            </button>
          </form>

          {/* Quick Test Accounts */}
          <div className="pt-4 border-t border-gray-100 space-y-2">
            <div className="text-[11px] text-gray-400 text-center">{t.quickDemoLabel}</div>
            <div className="grid grid-cols-3 gap-2">
              {users.slice(0, 3).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    setLoginEmpId(u.empId);
                    setLoginPassword(u.password);
                  }}
                  className="p-2 rounded-lg border border-gray-200 hover:border-[#4B89F3] hover:bg-blue-50/40 text-center transition cursor-pointer"
                >
                  <div className="text-xs font-bold text-gray-800">{u.empId}</div>
                  <div className="text-[10px] text-gray-500 truncate">{u.position} • ⛳ {u.course || 'OC'}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="text-center pt-1">
            <button
              onClick={() => navigateTo('#/admin')}
              className="text-[11px] text-gray-500 hover:text-[#4B89F3] underline"
            >
              {t.adminLinkText}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==================== 3. MAIN WORKSPACE (LOGGED IN) ====================
  const currentChannel = visibleChannels.find((c) => c.id === activeChannel) || visibleChannels[0] || channels[0];

  // Action Isolation by Course:
  // Users in OC strictly only see actions/posts/meetings/highlights from OC (and other courses likewise)
  const matchesCourse = (item) => {
    if (currentUser?.role === 'admin') return true;
    const userCourse = currentUser?.course || 'OC';
    return item?.course === userCourse;
  };

  const channelPosts = posts
    .filter((p) => p.channelId === activeChannel)
    .filter((p) => p.type !== 'meeting')
    .filter(matchesCourse);

  const channelMeetings = [
    ...meetings
      .filter((meeting) => meeting.channelId === activeChannel)
      .map((meeting) => ({ ...meeting, type: 'meeting', isLegacyMeeting: true })),
    ...posts.filter(
      (post) => post.type === 'meeting' && post.channelId === activeChannel
    ),
  ].filter(matchesCourse);
  const channelFeedItems = [...channelPosts, ...channelMeetings].sort(
    (first, second) => Number(second.id) - Number(first.id)
  );

  const myNotifications = notifications.filter((n) => n.targetUserId === currentUser.id);
  const unreadNotifCount = myNotifications.filter((n) => !n.isRead).length;
  const myTrainingSessions = posts
    .filter(
      (post) =>
        post.type === 'announcement' &&
        (post.attendees || []).includes(currentUser.id)
    )
    .sort(
      (first, second) =>
        (getTrainingEndTimestamp(second) || 0) - (getTrainingEndTimestamp(first) || 0)
    );
  const approvedTrainingSessions = myTrainingSessions.filter(
    (post) => post.approvalStatus === 'approved'
  );
  const pendingTrainingSessions = myTrainingSessions.filter(
    (post) => post.approvalStatus === 'pending'
  );
  const approvedTrainingHours = approvedTrainingSessions.reduce(
    (total, post) => total + getTrainingDurationHours(post),
    0
  );
  const pendingTrainingHours = pendingTrainingSessions.reduce(
    (total, post) => total + getTrainingDurationHours(post),
    0
  );
  const completedTrackedSessions = trackedTrainingSessions.filter(
    (session) => session.status === 'completed'
  );
  const actualTrackedTrainingHours =
    completedTrackedSessions.reduce(
      (total, session) => total + session.creditedSeconds,
      0
    ) / 3600;
  const completedTrainingModules = chapters.filter((chapter) =>
    (chapter.completedByUserIds || []).includes(currentUser.id)
  ).length;

  const canViewTrainingItem = (item) =>
    canManageTraining ||
    item.visibilityType === 'all' ||
    (item.allowedUserIds || []).includes(currentUser.id);
  const visibleCollections = chapterCollections.filter(canViewTrainingItem);
  const visibleCollectionIds = new Set(visibleCollections.map((collection) => collection.id));
  const visibleChapters = chapters.filter((chapter) => {
    const collectionId = chapter.collectionId || 'collection-default';
    return (
      canViewTrainingItem(chapter) &&
      (canManageTraining || visibleCollectionIds.has(collectionId))
    );
  });
  const activeCollection =
    visibleCollections.find((collection) => collection.id === openCollectionId) || null;
  const activeCollectionChapters = activeCollection
    ? visibleChapters.filter(
        (chapter) =>
          (chapter.collectionId || 'collection-default') === activeCollection.id
      ).sort(
        (first, second) =>
          (Number(first.chapterNumber) || 0) - (Number(second.chapterNumber) || 0)
      )
    : [];
  const managerDashboardRows = managerCourseUsers.map((user) => {
    const canUserViewTrainingItem = (item) =>
      item.visibilityType === 'all' ||
      (item.allowedUserIds || []).includes(user.id);
    const userCollectionIds = new Set(
      chapterCollections.filter(canUserViewTrainingItem).map((collection) => collection.id)
    );
    const assignedChapters = chapters.filter(
      (chapter) =>
        canUserViewTrainingItem(chapter) &&
        userCollectionIds.has(chapter.collectionId || 'collection-default')
    );
    const completedChapters = assignedChapters.filter((chapter) =>
      (chapter.completedByUserIds || []).includes(user.id)
    );
    const completedChaptersWithUnsetHours = completedChapters.filter(
      (chapter) => chapter.trainingHours == null
    );
    const missingChapters = assignedChapters.filter(
      (chapter) => !(chapter.completedByUserIds || []).includes(user.id)
    );
    const lessonHours = completedChapters.reduce(
      (total, chapter) => total + (Number(chapter.trainingHours) || 0),
      0
    );
    const attendanceSessions = trainingDashboardSessions.filter(
      (session) => session.userId === user.id && session.status === 'completed'
    );
    const attendanceHours = attendanceSessions.reduce(
      (total, session) => total + (Number(session.creditedSeconds) || 0),
      0
    ) / 3600;

    return {
      user,
      assignedChapters,
      completedChaptersWithUnsetHours,
      missingChapters,
      lessonHours,
      attendanceHours,
      totalHours: lessonHours + attendanceHours,
    };
  });
  const collectionVideoSequence = activeCollectionChapters.flatMap((chapter) =>
    normalizeChapterAttachments(chapter)
      .filter(
        (attachment) =>
          detectDocumentKind({
            fileName: attachment.name,
            mimeType: attachment.mimeType,
            url: attachment.url,
          }) === 'video'
      )
      .map((attachment) => ({ chapter, attachment }))
  );
  const currentReadingChapter = readingChapter
    ? chapters.find((chapter) => chapter.id === readingChapter.id) || readingChapter
    : null;
  const watchedVideoIds =
    currentReadingChapter?.watchedVideoIdsByUserId?.[currentUser.id] || [];
  const lockedVideoIds = canManageTraining
    ? []
    : collectionVideoSequence
        .filter(({ chapter }, index) => {
          if (chapter.id !== readingChapter?.id) return false;
          return collectionVideoSequence
            .slice(0, index)
            .some(
              ({ chapter: previousChapter, attachment: previousAttachment }) =>
                !(
                  previousChapter.watchedVideoIdsByUserId?.[currentUser.id] || []
                ).includes(previousAttachment.id)
            );
        })
        .map(({ attachment }) => attachment.id);

  const canSeeHighlight = (hl) => {
    if (currentUser.role === 'admin' || hl.createdBy === currentUser.fullName) return true;
    if (hl.visibilityType === 'all') return true;
    if (hl.visibilityType === 'caddie' && currentUser.role === 'caddie') return true;
    if (hl.visibilityType === 'staff' && currentUser.role === 'staff') return true;
    if (
      hl.visibilityType === 'departments' &&
      (hl.allowedDepartments || []).some(
        (department) => department.toLowerCase() === (currentUser.position || '').toLowerCase()
      )
    ) {
      return true;
    }
    if (hl.visibilityType === 'specific' && (hl.allowedUserIds || []).includes(currentUser.id)) return true;
    return false;
  };
  const visibleHighlights = highlights.filter(canSeeHighlight).filter(matchesCourse);

  const firstDayOfMonth = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const calendarCells = [];
  for (let i = 0; i < firstDayOfMonth; i++) calendarCells.push(null);
  for (let d = 1; d <= daysInMonth; d++) calendarCells.push(d);

  const formatDateKey = (year, monthZeroIdx, day) => {
    const mm = String(monthZeroIdx + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    return `${year}-${mm}-${dd}`;
  };

  // ==================== HANDLERS: HOME POSTS ====================
  const clearPostComposer = () => {
    setComposerMode(null);
    setFormSubject('');
    setFormDear('@All');
    setFormContent('');
    setFormDate('');
    setFormTime('');
    setFormLocation('');
    setFormAttachments([]);
    setPostAttachmentError('');
    setMeetPlatform('Google Meet');
    setMeetLink('');
  };

  const handlePostFileSelection = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (files.length === 0) return;

    setPostUploadBusy(true);
    setPostAttachmentError('');
    try {
      const preparedFiles = await Promise.all(
        files.map(async (file) => ({
          id: `${file.name}-${file.size}-${file.lastModified}`,
          file: await compressPngLosslessly(file),
        }))
      );
      setFormAttachments((current) => {
        const existingIds = new Set(current.map((item) => item.id));
        return [...current, ...preparedFiles.filter((item) => !existingIds.has(item.id))];
      });
    } catch (error) {
      setPostAttachmentError(
        error.message || (lang === 'th' ? 'ไม่สามารถเตรียมไฟล์แนบได้' : 'Could not prepare the attachment.')
      );
    } finally {
      setPostUploadBusy(false);
    }
  };

  const handlePublishPost = async (e) => {
    e.preventDefault();
    if (postUploadBusy || (!formContent.trim() && !formSubject.trim() && formAttachments.length === 0)) return;

    let finalDear = formDear.trim();
    if (!finalDear) finalDear = '@All';
    else if (!finalDear.startsWith('@')) finalDear = `@${finalDear}`;

    setPostUploadBusy(true);
    setPostAttachmentError('');
    let savedAttachments;
    try {
      savedAttachments = await Promise.all(
        formAttachments.map(async ({ file }) => {
          const saved = await saveTrainingFile(file);
          return {
            id: saved.id,
            name: saved.name,
            mimeType: saved.type,
            size: saved.size,
            fileStorageId: saved.id,
          };
        })
      );
    } catch (error) {
      setPostAttachmentError(
        error.message || (lang === 'th' ? 'บันทึกไฟล์แนบไม่สำเร็จ' : 'Failed to save attachments.')
      );
      setPostUploadBusy(false);
      return;
    }

    const newPost = {
      id: Date.now(),
      channelId: activeChannel,
      authorId: currentUser.id,
      author: currentUser.fullName,
      avatar: currentUser.fullName.charAt(0).toUpperCase(),
      time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      type: composerMode,
      course: currentUser?.course || 'OC',
      department: currentUser.position,
      subject: formSubject.trim(),
      dear: finalDear,
      content: formContent.trim(),
      date:
        composerMode === 'announcement' || composerMode === 'meeting'
          ? formDate.trim()
          : '',
      timeRange:
        composerMode === 'announcement' || composerMode === 'meeting'
          ? formTime.trim()
          : '',
      location: composerMode === 'announcement' ? formLocation.trim() : '',
      platform: composerMode === 'meeting' ? meetPlatform : undefined,
      meetLink:
        composerMode === 'meeting'
          ? meetLink.startsWith('http')
            ? meetLink.trim()
            : `https://${meetLink.trim()}`
          : undefined,
      attendees: composerMode === 'announcement' ? [] : undefined,
      approvalStatus: composerMode === 'announcement' ? 'scheduled' : undefined,
      attachments: savedAttachments,
      reactions: 1,
      emojiReactions: { '👍': [currentUser.id] },
      replies: [],
    };
    setPosts([newPost, ...posts]);
    triggerMentionNotifications(
      `${formSubject} ${finalDear} ${formContent}`,
      composerMode === 'meeting'
        ? `Online Meeting (${meetPlatform})`
        : `${currentChannel?.name || 'General'}`,
      'home',
      newPost.course
    );
    clearPostComposer();
    setPostUploadBusy(false);
  };

  const handleDeletePost = async (post) => {
    try {
      await Promise.all(
        (post.attachments || [])
          .map((attachment) => attachment.fileStorageId)
          .filter(Boolean)
          .map(deleteTrainingFile)
      );
      setPosts((current) => current.filter((item) => item.id !== post.id));
      setOpenDropdownId(null);
    } catch (error) {
      window.alert(
        lang === 'th'
          ? `ลบไฟล์แนบไม่สำเร็จ: ${error.message}`
          : `Failed to delete post attachments: ${error.message}`
      );
    }
  };

  const handleSaveEditedPost = (e) => {
    e.preventDefault();
    if (!editingPost) return;
    setPosts(posts.map((p) => (p.id === editingPost.id ? editingPost : p)));
    setEditingPost(null);
  };

  const handleToggleTrainingAttendance = (postId) => {
    const trainingPost = posts.find((post) => post.id === postId);
    if (!trainingPost || trainingPost.approvalStatus === 'approved') return;

    const attendees = trainingPost.attendees || [];
    const nextAttendees = attendees.includes(currentUser.id)
      ? attendees.filter((id) => id !== currentUser.id)
      : [...attendees, currentUser.id];
    setPosts((current) =>
      current.map((post) =>
        post.id === postId ? { ...post, attendees: nextAttendees } : post
      )
    );

    if (trainingPost.approvalStatus === 'pending') {
      const attendeeDetails = nextAttendees
        .map((id) => users.find((user) => user.id === id))
        .filter(Boolean);
      setNotifications((current) =>
        current.map((notification) =>
          notification.type === 'training_approval' &&
          notification.postId === postId &&
          notification.approvalStatus === 'pending'
            ? {
                ...notification,
                attendees: attendeeDetails.map((user) => ({
                  name: user.fullName,
                  position: user.position || '',
                })),
              }
            : notification
        )
      );
    }
  };

  const handleApproveTraining = (notification) => {
    if (notification.type === 'training_completed') {
      if (
        notification.targetUserId !== currentUser.id ||
        notification.approvalStatus !== 'pending'
      ) {
        return;
      }

      setNotifications((current) =>
        current.map((item) =>
          item.id === notification.id
            ? {
                ...item,
                approvalStatus: 'approved',
                approvedBy: currentUser.fullName,
                isRead: true,
              }
            : item
        )
      );
      return;
    }

    const trainingPost = posts.find((post) => post.id === notification.postId);
    if (
      notification.targetUserId !== currentUser.id ||
      notification.approvalStatus !== 'pending' ||
      trainingPost?.approvalStatus !== 'pending'
    ) {
      return;
    }

    const approvedAt = new Date().toISOString();
    setPosts((current) =>
      current.map((post) =>
        post.id === notification.postId
          ? {
              ...post,
              approvalStatus: 'approved',
              approvedBy: currentUser.fullName,
              approvedAt,
            }
          : post
      )
    );
    setNotifications((current) =>
      current.map((item) =>
        item.type === 'training_approval' && item.postId === notification.postId
          ? {
              ...item,
              approvalStatus: 'approved',
              approvedBy: currentUser.fullName,
              isRead: true,
            }
          : item
      )
    );
  };

  const handleReplyPost = (e, postId) => {
    e.preventDefault();
    const text = replyTexts[postId];
    if (!text || !text.trim()) return;
    const postObj = posts.find((p) => p.id === postId);
    setPosts(
      posts.map((p) =>
        p.id === postId
          ? {
              ...p,
              replies: [
                ...p.replies,
                {
                  id: Date.now(),
                  authorId: currentUser.id,
                  author: currentUser.fullName,
                  avatar: currentUser.fullName.charAt(0).toUpperCase(),
                  time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
                  text: text.trim(),
                  likes: 0,
                  likedBy: [],
                },
              ],
            }
          : p
      )
    );
    triggerMentionNotifications(text, `${currentChannel.name}`, 'home', postObj?.course || 'ALL');
    setReplyTexts({ ...replyTexts, [postId]: '' });
    setExpandedReplies({ ...expandedReplies, [postId]: true });
  };

  // Reply Edit, Delete & Action Handlers
  const handleDeleteReply = (postId, replyId) => {
    if (window.confirm(lang === 'th' ? 'ต้องการลบข้อความตอบกลับนี้หรือไม่?' : 'Delete this reply?')) {
      setPosts(
        posts.map((p) =>
          p.id === postId
            ? { ...p, replies: p.replies.filter((r) => r.id !== replyId) }
            : p
        )
      );
      setActiveReplyMenuId(null);
    }
  };

  const handleSaveEditedReply = (postId, replyId, newText) => {
    if (!newText || !newText.trim()) return;
    setPosts(
      posts.map((p) =>
        p.id === postId
          ? {
              ...p,
              replies: p.replies.map((r) =>
                r.id === replyId ? { ...r, text: newText.trim(), edited: true } : r
              ),
            }
          : p
      )
    );
    setEditingReply(null);
    setActiveReplyMenuId(null);
  };

  const handleToggleReplyLike = (postId, replyId) => {
    setPosts(
      posts.map((p) => {
        if (p.id !== postId) return p;
        return {
          ...p,
          replies: p.replies.map((r) => {
            if (r.id !== replyId) return r;
            const likedBy = r.likedBy || [];
            const hasLiked = likedBy.includes(currentUser.id);
            const newLikedBy = hasLiked
              ? likedBy.filter((id) => id !== currentUser.id)
              : [...likedBy, currentUser.id];
            return {
              ...r,
              likes: newLikedBy.length,
              likedBy: newLikedBy,
            };
          }),
        };
      })
    );
  };

  // Post Emoji Reaction Picker Handler
  const POST_EMOJIS = ['👍', '❤️', '👏', '🔥', '🎉', '⛳', '😄', '🙏'];

  const handleTogglePostEmoji = (postId, emoji) => {
    setPosts(
      posts.map((p) => {
        if (p.id !== postId) return p;
        const currentReactions = p.emojiReactions || { '👍': [] };
        const userList = currentReactions[emoji] || [];
        const hasReacted = userList.includes(currentUser.id);
        const newUserList = hasReacted
          ? userList.filter((id) => id !== currentUser.id)
          : [...userList, currentUser.id];

        const updated = { ...currentReactions, [emoji]: newUserList };
        const totalCount = Object.values(updated).reduce((acc, list) => acc + list.length, 0);

        return {
          ...p,
          emojiReactions: updated,
          reactions: Math.max(p.reactions || 0, totalCount),
        };
      })
    );
    setActiveEmojiPickerPostId(null);
  };

  const updateTrackedTrainingSession = (session) => {
    setTrackedTrainingSessions((current) =>
      [session, ...current.filter((item) => item.id !== session.id)].sort(
        (first, second) => second.startedAt - first.startedAt
      )
    );
  };

  const handleJoinMeeting = async (meet) => {
    if (
      activeTrainingSession &&
      ['active', 'paused'].includes(activeTrainingSession.status)
    ) {
      setAttendanceTrackingError(t.activeTrainingExists);
      return;
    }
    if (
      trackedTrainingSessions.some(
        (session) =>
          session.meetingId === String(meet.id) && session.status === 'completed'
      )
    ) {
      setAttendanceTrackingError(t.attendanceCompleted);
      return;
    }

    const requiredSeconds = Math.round(getTrainingDurationHours(meet) * 60 * 60);
    if (requiredSeconds <= 0) {
      setAttendanceTrackingError(t.requiredDurationMissing);
      return;
    }

    const meetingWindow = window.open('about:blank', '_blank');
    if (!meetingWindow) {
      setAttendanceTrackingError(
        lang === 'th'
          ? 'กรุณาอนุญาตการเปิดหน้าต่างใหม่เพื่อเข้าร่วมประชุม'
          : 'Allow pop-ups to open the meeting in a new tab.'
      );
      return;
    }
    meetingWindow.opener = null;
    setAttendanceTrackingError('');

    try {
      const { session } = await requestTrainingApi('/api/training-sessions', {
        method: 'POST',
        body: JSON.stringify({
          meetingId: String(meet.id),
          meetingTitle: meet.subject,
          userId: currentUser.id,
          userName: currentUser.fullName,
          course: meet.course || currentUser.course || 'OC',
          requiredSeconds,
        }),
      });
      setActiveTrainingSession(session);
      updateTrackedTrainingSession(session);
      meetingWindow.location.replace(meet.meetLink);
    } catch (error) {
      meetingWindow.close();
      setAttendanceTrackingError(`${t.attendanceServerUnavailable} ${error.message}`);
      try {
        const { session } = await requestTrainingApi(
          `/api/training-sessions/active/${encodeURIComponent(currentUser.id)}`
        );
        if (session) setActiveTrainingSession(session);
      } catch (recoveryError) {
        console.error('Could not recover the active training session:', recoveryError);
      }
    }
  };

  const handleResumeMeeting = async (meet) => {
    if (!activeTrainingSession || activeTrainingSession.meetingId !== String(meet.id)) return;
    const meetingWindow = window.open('about:blank', '_blank');
    if (!meetingWindow) {
      setAttendanceTrackingError(
        lang === 'th'
          ? 'กรุณาอนุญาตการเปิดหน้าต่างใหม่เพื่อเข้าร่วมประชุม'
          : 'Allow pop-ups to reopen the meeting in a new tab.'
      );
      return;
    }
    meetingWindow.opener = null;
    try {
      const { session } = await requestTrainingApi(
        `/api/training-sessions/${encodeURIComponent(activeTrainingSession.id)}/resume`,
        {
          method: 'POST',
          body: JSON.stringify({ userId: currentUser.id }),
        }
      );
      addTrainingCompletionNotification(setNotifications, session, currentUser, lang);
      setActiveTrainingSession(session);
      updateTrackedTrainingSession(session);
      setAttendanceTrackingError(
        session.status === 'completed' ? t.attendanceCompleted : ''
      );
      meetingWindow.location.replace(meet.meetLink);
    } catch (error) {
      meetingWindow.close();
      setAttendanceTrackingError(
        error.message.includes('resume period')
          ? t.attendanceIncomplete
          : `${t.attendanceServerUnavailable} ${error.message}`
      );
      if (error.message.includes('resume period')) {
        setActiveTrainingSession(null);
        try {
          const { sessions } = await requestTrainingApi(
            `/api/training-sessions/${encodeURIComponent(currentUser.id)}`
          );
          setTrackedTrainingSessions(sessions);
        } catch (historyError) {
          console.error('Could not reload training session history:', historyError);
        }
      }
    }
  };

  const handleRejoinMeeting = (meet) => {
    const meetingWindow = window.open(meet.meetLink, '_blank');
    if (!meetingWindow) {
      setAttendanceTrackingError(
        lang === 'th'
          ? 'กรุณาอนุญาตการเปิดหน้าต่างใหม่เพื่อเข้าร่วมประชุม'
          : 'Allow pop-ups to reopen the meeting in a new tab.'
      );
    } else {
      meetingWindow.opener = null;
      setAttendanceTrackingError('');
    }
  };

  const handleFinishTraining = async () => {
    if (!activeTrainingSession) return;
    const confirmed = window.confirm(
      lang === 'th'
        ? 'การจบก่อนครบเวลาจะไม่ได้รับชั่วโมงอบรม ต้องการจบตอนนี้หรือไม่?'
        : 'Ending before the required time earns no training hours. End this session?'
    );
    if (!confirmed) return;
    try {
      const { session } = await requestTrainingApi(
        `/api/training-sessions/${encodeURIComponent(activeTrainingSession.id)}/finish`,
        {
          method: 'POST',
          body: JSON.stringify({ userId: currentUser.id }),
        }
      );
      addTrainingCompletionNotification(setNotifications, session, currentUser, lang);
      setActiveTrainingSession(session);
      updateTrackedTrainingSession(session);
      setAttendanceTrackingError('');
    } catch (error) {
      setAttendanceTrackingError(`${t.attendanceServerUnavailable} ${error.message}`);
    }
  };

  // ==================== HANDLERS: CAMERA (ONLINE MEETINGS) ====================
  const handlePublishMeeting = (e) => {
    e.preventDefault();
    if (!meetSubject.trim() || !meetLink.trim()) return;
    const formattedUrl = meetLink.startsWith('http') ? meetLink.trim() : `https://${meetLink.trim()}`;
    const newMeet = {
      id: Date.now(),
      channelId: activeChannel,
      authorId: currentUser.id,
      author: currentUser.fullName,
      avatar: currentUser.fullName.charAt(0).toUpperCase(),
      time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      course: currentUser?.course || 'OC',
      subject: meetSubject.trim(),
      platform: meetPlatform,
      meetLink: formattedUrl,
      date: meetDate.trim(),
      timeRange: meetTimeRange.trim(),
      content: meetContent.trim(),
      reactions: 1,
      emojiReactions: { '👍': [currentUser.id] },
      replies: [],
    };
    setMeetings([newMeet, ...meetings]);
    triggerMentionNotifications(
      `${meetSubject} ${meetContent}`,
      `Online Meeting (${meetPlatform})`,
      'camera',
      newMeet.course
    );
    setMeetComposerOpen(false);
    setMeetSubject('');
    setMeetLink('');
    setMeetDate('');
    setMeetTimeRange('');
    setMeetContent('');
    setMeetCourse(currentUser.course || 'ALL');
  };

  const handleSaveEditedMeeting = (e) => {
    e.preventDefault();
    if (!editingMeeting) return;
    setMeetings(meetings.map((m) => (m.id === editingMeeting.id ? editingMeeting : m)));
    setEditingMeeting(null);
  };

  const openCreateCollection = () => {
    setEditingCollection(null);
    setCollectionTitle('');
    setCollectionDescription('');
    setCollectionImageStorageId('');
    setCollectionImageError('');
    setCollectionVisType('all');
    setCollectionAllowedIds([]);
    setCollectionModalOpen(true);
  };

  const openEditCollection = (collection) => {
    setEditingCollection(collection);
    setCollectionTitle(collection.title || '');
    setCollectionDescription(collection.description || '');
    setCollectionImageStorageId(collection.imageStorageId || '');
    setCollectionImageError('');
    setCollectionVisType(collection.visibilityType || 'all');
    setCollectionAllowedIds(collection.allowedUserIds || []);
    setCollectionModalOpen(true);
  };

  const handleUploadCollectionImage = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setCollectionImageError(
        lang === 'th' ? 'กรุณาเลือกไฟล์รูปภาพเท่านั้น' : 'Please select an image file.'
      );
      return;
    }

    setCollectionImageBusy(true);
    setCollectionImageError('');
    try {
      const saved = await saveTrainingFile(file);
      setCollectionImageStorageId(saved.id);
    } catch (error) {
      setCollectionImageError(
        (lang === 'th' ? 'อัปโหลดรูปภาพไม่สำเร็จ: ' : 'Image upload failed: ') +
          (error?.message || 'Unknown error')
      );
    } finally {
      setCollectionImageBusy(false);
    }
  };

  const handleSaveCollection = (event) => {
    event.preventDefault();
    if (!collectionTitle.trim()) return;

    if (editingCollection) {
      if (
        editingCollection.imageStorageId &&
        editingCollection.imageStorageId !== collectionImageStorageId
      ) {
        deleteTrainingFile(editingCollection.imageStorageId).catch((error) =>
          console.error('Could not delete the replaced e-learning card image:', error)
        );
      }
      setChapterCollections((current) =>
        current.map((collection) =>
          collection.id === editingCollection.id
            ? {
                ...collection,
                title: collectionTitle.trim(),
                description: collectionDescription.trim(),
                imageStorageId: collectionImageStorageId,
                visibilityType: collectionVisType,
                allowedUserIds:
                  collectionVisType === 'specific' ? collectionAllowedIds : [],
              }
            : collection
        )
      );
    } else {
      setChapterCollections((current) => [
        ...current,
        {
          id: `collection-${Date.now()}`,
          title: collectionTitle.trim(),
          description: collectionDescription.trim(),
          imageStorageId: collectionImageStorageId,
          visibilityType: collectionVisType,
          allowedUserIds: collectionVisType === 'specific' ? collectionAllowedIds : [],
        },
      ]);
      setOpenCollectionId(null);
    }
    setCollectionModalOpen(false);
  };

  const closeCollectionModal = () => {
    if (
      collectionImageStorageId &&
      collectionImageStorageId !== editingCollection?.imageStorageId
    ) {
      deleteTrainingFile(collectionImageStorageId).catch((error) =>
        console.error('Could not remove the unsaved e-learning card image:', error)
      );
    }
    setCollectionModalOpen(false);
  };

  const handleDeleteCollection = (collection) => {
    const childChapters = chapters.filter(
      (chapter) =>
        (chapter.collectionId || 'collection-default') === collection.id
    );
    const confirmed = window.confirm(
      lang === 'th'
        ? `ลบหมวด "${collection.title}" และบทเรียนย่อย ${childChapters.length} บทหรือไม่?`
        : `Delete "${collection.title}" and its ${childChapters.length} lessons?`
    );
    if (!confirmed) return;

    childChapters
      .flatMap((chapter) => normalizeChapterAttachments(chapter))
      .map((attachment) => attachment.fileStorageId)
      .filter(Boolean)
      .forEach((fileId) =>
        deleteTrainingFile(fileId).catch((error) =>
          console.error('Could not delete an e-learning lesson attachment:', error)
        )
      );
    if (collection.imageStorageId) {
      deleteTrainingFile(collection.imageStorageId).catch((error) =>
        console.error('Could not delete an e-learning card image:', error)
      );
    }
    setChapters((current) =>
      current.filter(
        (chapter) =>
          (chapter.collectionId || 'collection-default') !== collection.id
      )
    );
    setChapterCollections((current) =>
      current.filter((item) => item.id !== collection.id)
    );
    if (openCollectionId === collection.id) setOpenCollectionId(null);
  };

  // ==================== HANDLERS: BOOK (CADDIE CHAPTERS + QUIZ) ====================
  const openCreateChapter = (collectionId = openCollectionId) => {
    setEditingChapter(null);
    setChapTitle('');
    setChapDesc('');
    setChapTrainingHours('');
    setChapHasQuiz(true);
    setChapAttachments([]);
    setChapAttachTab('upload');
    setChapLinkInput('');
    setChapLinkTitle('');
    setChapAttachError('');
    setChapVisType('all');
    setChapAllowedIds([]);
    setChapPassingScore(70);
    setOpenCollectionId(collectionId);
    setChapQuestions([
      {
        id: `q-${Date.now()}`,
        question: '',
        options: ['', '', '', ''],
        correctIndex: 0,
      },
    ]);
    setChapterModalOpen(true);
  };

  const openEditChapter = (ch) => {
    setEditingChapter(ch);
    setOpenCollectionId(ch.collectionId || 'collection-default');
    setChapTitle(formatLessonTitle(ch.title));
    setChapDesc(ch.description);
    setChapTrainingHours(
      Number(ch.trainingHours) > 0 ? String(ch.trainingHours) : ''
    );
    setChapHasQuiz((ch.quizQuestions || []).length > 0);
    setChapAttachments(normalizeChapterAttachments(ch));
    setChapAttachTab('upload');
    setChapLinkInput('');
    setChapLinkTitle('');
    setChapAttachError('');
    setChapVisType(ch.visibilityType || 'all');
    setChapAllowedIds(ch.allowedUserIds || []);
    setChapPassingScore(ch.passingScore || 70);
    setChapQuestions(ch.quizQuestions ? JSON.parse(JSON.stringify(ch.quizQuestions)) : []);
    setChapterModalOpen(true);
  };

  const handleUploadChapterFiles = async (e) => {
    const fileList = Array.from(e.target.files || []);
    e.target.value = '';
    if (fileList.length === 0) return;

    setChapUploadBusy(true);
    setChapAttachError('');
    try {
      const uploaded = [];
      for (const f of fileList) {
        const saved = await saveTrainingFile(f);
        uploaded.push({
          id: saved.id,
          name: saved.name,
          mimeType: saved.type,
          size: saved.size,
          fileStorageId: saved.id,
          url: '',
          sourceType: 'upload',
        });
      }
      setChapAttachments((prev) => [
        ...prev.filter((att) => att.sourceType !== 'placeholder'),
        ...uploaded,
      ]);
    } catch (err) {
      setChapAttachError(
        (lang === 'th' ? 'อัปโหลดไฟล์ไม่สำเร็จ: ' : 'Upload failed: ') +
          (err?.message || 'Unknown error')
      );
    } finally {
      setChapUploadBusy(false);
    }
  };

  const handleAddChapterLink = () => {
    const parsed = parseTrainingExternalUrl(chapLinkInput);
    if (!parsed.isValid) {
      setChapAttachError(
        lang === 'th'
          ? 'กรุณากรอกลิงก์ URL ที่ถูกต้อง (เช่น Google Docs, Sheets, Slides หรือ Drive)'
          : 'Please enter a valid URL (e.g. Google Docs, Sheets, Slides, or Drive).'
      );
      return;
    }
    setChapAttachError('');
    const newAtt = {
      id: `link-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: chapLinkTitle.trim() || parsed.defaultTitle || 'Google Document',
      url: parsed.openUrl,
      mimeType: '',
      size: 0,
      fileStorageId: '',
      sourceType: 'link',
    };
    setChapAttachments((prev) => [
      ...prev.filter((att) => att.sourceType !== 'placeholder'),
      newAtt,
    ]);
    setChapLinkInput('');
    setChapLinkTitle('');
  };

  const handleRemoveChapterAttachment = (att) => {
    setChapAttachments((prev) => prev.filter((item) => item.id !== att.id));
  };

  const handleSaveChapter = (e) => {
    e.preventDefault();
    if (!chapTitle.trim()) return;
    const trainingHours = chapTrainingHours === '' ? 0 : Number(chapTrainingHours);
    if (
      ![0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4].includes(trainingHours)
    ) return;
    const validQuestions = chapHasQuiz
      ? chapQuestions.filter((q) => q.question.trim() !== '')
      : [];
    const primaryAtt = chapAttachments[0] || null;

    if (editingChapter) {
      const previousIds = normalizeChapterAttachments(editingChapter)
        .map((a) => a.fileStorageId)
        .filter(Boolean);
      const nextIds = new Set(
        chapAttachments.map((a) => a.fileStorageId).filter(Boolean)
      );
      previousIds.forEach((oldId) => {
        if (!nextIds.has(oldId)) {
          deleteTrainingFile(oldId).catch(() => {});
        }
      });

      setChapters(
        chapters.map((c) =>
          c.id === editingChapter.id
            ? {
                ...c,
                collectionId: openCollectionId || c.collectionId || 'collection-default',
                title: chapTitle.trim(),
                description: chapDesc.trim(),
                trainingHours,
                fileName: primaryAtt?.name || '',
                fileUrl: primaryAtt?.url || '',
                attachments: chapAttachments,
                visibilityType: chapVisType,
                allowedUserIds: chapVisType === 'specific' ? chapAllowedIds : [],
                passingScore: Number(chapPassingScore) || 70,
                quizQuestions: validQuestions,
              }
            : c
        )
      );
    } else {
      const newChap = {
        id: `chap-${Date.now()}`,
        collectionId: openCollectionId || 'collection-default',
        chapterNumber: chapters.length + 1,
        title: chapTitle.trim(),
        description: chapDesc.trim(),
        trainingHours,
        fileName: primaryAtt?.name || '',
        fileUrl: primaryAtt?.url || '',
        attachments: chapAttachments,
        visibilityType: chapVisType,
        allowedUserIds: chapVisType === 'specific' ? chapAllowedIds : [],
        passingScore: Number(chapPassingScore) || 70,
        quizQuestions: validQuestions,
        completedByUserIds: [],
        quizScores: {},
        createdBy: currentUser.fullName,
        createdAt: new Date().toLocaleDateString('en-GB'),
      };
      setChapters([...chapters, newChap]);
    }
    setChapterModalOpen(false);
  };

  const openStudyChapter = (chap) => {
    setReadingChapter(chap);
    setStudyStep('lesson');
    setQuizAnswers({});
    setQuizResult(null);
  };

  const closeStudyChapter = () => {
    setReadingChapter(null);
    setStudyStep('lesson');
    setQuizAnswers({});
    setQuizResult(null);
    setRailView('book');
  };

  const handleSubmitChapterQuiz = () => {
    if (!readingChapter) return;
    const questions = readingChapter.quizQuestions || [];
    if (questions.length === 0) {
      handleMarkChapterComplete(readingChapter.id, 100);
      return;
    }

    let correctCount = 0;
    questions.forEach((q) => {
      if (quizAnswers[q.id] === q.correctIndex) {
        correctCount += 1;
      }
    });

    const pct = Math.round((correctCount / questions.length) * 100);
    const passed = pct >= (readingChapter.passingScore || 70);

    setQuizResult({
      correctCount,
      total: questions.length,
      pct,
      passed,
    });
    setStudyStep('result');

    if (passed) {
      handleMarkChapterComplete(readingChapter.id, pct, false);
    }
  };

  const handleMarkChapterComplete = (chapId, scorePct = 100, closeModal = true) => {
    setChapters(
      chapters.map((ch) => {
        if (ch.id !== chapId) return ch;
        const already = ch.completedByUserIds.includes(currentUser.id);
        return {
          ...ch,
          completedByUserIds: already
            ? ch.completedByUserIds
            : [...ch.completedByUserIds, currentUser.id],
          quizScores: {
            ...(ch.quizScores || {}),
            [currentUser.id]: scorePct,
          },
        };
      })
    );
    if (closeModal) setReadingChapter(null);
  };

  const handleMarkVideoWatched = (chapterId, videoId) => {
    if (!videoId) return;
    setChapters((current) =>
      current.map((chapter) => {
        if (chapter.id !== chapterId) return chapter;
        const watchedByUser = chapter.watchedVideoIdsByUserId || {};
        const watchedForUser = watchedByUser[currentUser.id] || [];
        if (watchedForUser.includes(videoId)) return chapter;
        return {
          ...chapter,
          watchedVideoIdsByUserId: {
            ...watchedByUser,
            [currentUser.id]: [...watchedForUser, videoId],
          },
        };
      })
    );
  };

  const handleExportQuizResults = async (chapter, format) => {
    setQuizExportError('');
    try {
      const XLSX = await import('xlsx');
      const headers =
        lang === 'th'
          ? ['รหัสพนักงาน', 'ชื่อ', 'แผนก', 'สนาม', 'คะแนน (%)', 'ผลสอบ']
          : ['Employee ID', 'Name', 'Department', 'Course', 'Score (%)', 'Result'];
      const rows = (chapter.completedByUserIds || []).map((userId) => {
        const user = users.find((item) => item.id === userId);
        const score = chapter.quizScores?.[userId];
        return [
          user?.empId || userId,
          user?.fullName || '',
          user?.position || '',
          user?.course || '',
          typeof score === 'number' ? score : '',
          lang === 'th' ? 'ผ่าน' : 'Passed',
        ];
      });
      const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Quiz Results');
      const fileName = (chapter.title || 'quiz-results')
        .replace(/[\\/:*?"<>|]+/g, '-')
        .trim()
        .replace(/\s+/g, '-');

      if (format === 'csv') {
        const csv = `\uFEFF${XLSX.utils.sheet_to_csv(worksheet)}`;
        const url = URL.createObjectURL(
          new Blob([csv], { type: 'text/csv;charset=utf-8;' })
        );
        const link = document.createElement('a');
        link.href = url;
        link.download = `${fileName || 'quiz-results'}.csv`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      } else {
        XLSX.writeFile(workbook, `${fileName || 'quiz-results'}.xlsx`);
      }
    } catch (error) {
      setQuizExportError(
        (lang === 'th' ? 'ส่งออกไม่สำเร็จ: ' : 'Export failed: ') +
          (error?.message || 'Unknown error')
      );
    }
  };

  // ==================== HANDLERS: CALENDAR HIGHLIGHT ====================
  const handleAddHighlight = (e) => {
    e.preventDefault();
    if (!selectedDateKey || !hlTitle.trim()) return;
    const newHl = {
      id: `hl-${Date.now()}`,
      dateKey: selectedDateKey,
      title: hlTitle.trim(),
      time: hlTime.trim(),
      detail: hlDetail.trim(),
      color: hlColor,
      course: currentUser?.course || 'OC',
      visibilityType: hlVisType,
      allowedDepartments: hlVisType === 'departments' && hlDepartment ? [hlDepartment] : [],
      createdBy: currentUser.fullName,
    };
    setHighlights([...highlights, newHl]);
    setHlTitle('');
    setHlTime('');
    setHlDetail('');
  };

  return (
    <div className="flex flex-col h-screen bg-[#F7F8FA] text-[#1F2328] font-sans overflow-hidden">
      {/* ==================== TOP HEADER BAR ==================== */}
      <header className="h-14 bg-white border-b border-gray-200/90 px-4 sm:px-5 flex items-center justify-between shrink-0 z-20">
        {/* Left: Brand Logo */}
        <div className="flex items-center">
          <BrandLogo />
        </div>

        {/* Right: Language Switcher + Admin Button + User Full Name + Profile Avatar */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <LanguageToggle />

          {currentUser.role === 'admin' && (
            <button
              onClick={() => navigateTo('#/admin')}
              className="text-xs bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 px-3 py-1.5 rounded-lg font-medium flex items-center gap-1.5 transition cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Admin</span>
            </button>
          )}

          {/* Top-Right Profile Button with User's Full Name replacing 1001 */}
          <button
            onClick={openProfileModal}
            className="flex items-center gap-2 pl-2.5 pr-1 py-1 rounded-full hover:bg-gray-100 transition cursor-pointer"
            title={t.profileTitle}
          >
            <span className="text-xs font-semibold text-gray-800 max-w-[140px] sm:max-w-[200px] truncate">
              {currentUser.fullName}
            </span>
            <div className="w-8 h-8 rounded-full bg-[#DDF2D1] text-[#2D4A22] flex items-center justify-center text-xs font-bold border border-emerald-200 shrink-0">
              {currentUser.fullName.charAt(0).toUpperCase()}
            </div>
          </button>
        </div>
      </header>

      {/* ==================== MAIN BODY LAYOUT ==================== */}
      <div className="flex flex-1 overflow-hidden flex-col md:flex-row">
        {/* LEFTMOST NAVIGATION RAIL */}
        <aside className="order-2 md:order-1 w-full md:w-[74px] h-16 md:h-auto bg-white md:bg-[#F7F8FA] border-t md:border-t-0 md:border-r border-gray-200/80 flex md:flex-col items-center justify-around md:justify-start py-1 md:py-5 gap-1 md:gap-4 shrink-0 select-none z-20">
          {[
            { id: 'home', icon: Megaphone, color: 'text-[#4B89F3]', label: t.navHome },
            ...(canSeeCaddieTraining
              ? [{ id: 'book', icon: BookOpen, color: 'text-rose-500', label: t.navBook }]
              : []),
            ...(canViewTrainingDashboard
              ? [
                  {
                    id: 'training-dashboard',
                    icon: Users,
                    color: 'text-emerald-600',
                    label: t.navTrainingDashboard,
                  },
                ]
              : []),
            { id: 'calendar', icon: CalendarIcon, color: 'text-indigo-500', label: t.navCalendar },
            {
              id: 'bell',
              icon: Bell,
              color: 'text-amber-500',
              label: t.navBell,
              badge: unreadNotifCount,
            },
          ].map((item) => {
            const Icon = item.icon;
            const active = railView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  if (item.id === 'bell') {
                    addTrainingCompletionSample(setNotifications, currentUser.id, lang);
                  }
                  setRailView(item.id);
                }}
                className={`w-14 md:w-12 h-12 rounded-2xl flex flex-col items-center justify-center relative transition cursor-pointer ${
                  active
                    ? 'bg-blue-50/80 md:bg-white shadow-xs border border-gray-200/80'
                    : 'hover:bg-white/60'
                }`}
                title={item.label}
              >
                <Icon className={`w-5 h-5 md:w-6 md:h-6 ${item.color}`} />
                <span className="text-[9px] font-medium text-gray-600 md:hidden mt-0.5">
                  {item.label}
                </span>
                {item.badge > 0 && (
                  <span className="min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center border border-white absolute top-1.5 right-2 md:top-2 md:right-2">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {/* ==================== VIEW 1 & 2: HOME & CAMERA ==================== */}
        {railView === 'home' && (
          <div className="order-1 md:order-2 flex-1 flex flex-col md:flex-row overflow-hidden">
            {/* Department Sidebar with 3-Dot Edit/Delete Menu on each button */}
            <aside className="w-full md:w-[250px] bg-[#F7F8FA] px-4 py-3 md:py-6 flex flex-col shrink-0 border-b md:border-b-0 border-gray-200/60">
              <div className="flex items-center justify-between mb-2.5 md:mb-4">
                <h2 className="text-sm md:text-[17px] font-bold text-gray-900">
                  {t.department}
                </h2>
                {canAddChannel && (
                  <button
                    onClick={() => setAddChannelOpen(true)}
                    className="md:hidden bg-[#4B89F3] text-white text-[11px] font-medium px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> {t.addChannel}
                  </button>
                )}
              </div>

              <div className="flex md:flex-col gap-2 md:space-y-3 overflow-x-auto md:overflow-visible pb-1 md:pb-0">
                {visibleChannels.map((ch) => {
                  const isSelected = activeChannel === ch.id;
                  const isRestricted = ch.visibilityType && ch.visibilityType !== 'all';

                  return (
                    <div
                      key={ch.id}
                      onClick={() => setActiveChannel(ch.id)}
                      className={`shrink-0 md:w-full flex items-center justify-between px-4 py-2 md:py-3 rounded-xl bg-white text-xs md:text-sm font-medium transition shadow-[0_1px_3px_rgba(0,0,0,0.04)] cursor-pointer relative ${
                        isSelected
                          ? 'border-[1.5px] border-[#4B89F3] text-gray-900 font-semibold'
                          : 'border border-gray-200/80 text-gray-700 hover:border-gray-300'
                      }`}
                    >
                      <span className="truncate pr-2 flex items-center gap-1.5">
                        <span className="truncate">{ch.name}</span>
                        {isRestricted && (
                          <span
                            className="text-[10px] text-amber-700 bg-amber-100 px-1.5 py-0.2 rounded border border-amber-200 shrink-0 font-normal"
                            title={
                              ch.visibilityType === 'departments'
                                ? `เฉพาะ: ${(ch.allowedDepartments || []).join(', ')}`
                                : 'เฉพาะบุคคลที่กำหนด'
                            }
                          >
                            🔒 {ch.visibilityType === 'departments' ? ch.allowedDepartments?.join(', ') : 'Restricted'}
                          </span>
                        )}
                      </span>

                      {/* 3-Dot Button on Department Channel Button */}
                      <div
                        className="relative shrink-0"
                        data-dropdown-menu="true"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setChannelMenuOpenId(channelMenuOpenId === ch.id ? null : ch.id)
                          }
                          className="p-1 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition cursor-pointer"
                          title="Channel options"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>

                        {channelMenuOpenId === ch.id && (
                          <div className="absolute right-0 mt-1 w-36 bg-white rounded-xl border border-gray-200 shadow-xl py-1 z-40 text-xs">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingChannel({
                                  ...ch,
                                  visibilityType: ch.visibilityType || 'all',
                                  allowedDepartments: ch.allowedDepartments || [],
                                  allowedUserIds: ch.allowedUserIds || [],
                                });
                                setChannelMenuOpenId(null);
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-gray-50 flex items-center gap-2 text-gray-700 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5 text-blue-600" />
                              {t.edit}
                            </button>
                            {channels.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const remaining = channels.filter((item) => item.id !== ch.id);
                                  setChannels(remaining);
                                  if (activeChannel === ch.id && remaining.length > 0) {
                                    setActiveChannel(remaining[0].id);
                                  }
                                  setChannelMenuOpenId(null);
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-rose-50 flex items-center gap-2 text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                {t.delete}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {canAddChannel && (
                <div className="hidden md:flex mt-4 justify-end">
                  <button
                    onClick={() => setAddChannelOpen(true)}
                    className="bg-[#4B89F3] hover:bg-[#3A78E2] text-white text-xs font-medium px-3.5 py-2 rounded-lg shadow-xs flex items-center gap-1 transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> {t.addChannel}
                  </button>
                </div>
              )}
            </aside>

            {/* Main Rounded White Card */}
            <main className="flex-1 pt-2 md:pt-4 pr-2 md:pr-4 pb-0 pl-2 md:pl-0 overflow-hidden flex flex-col">
              <div className="flex-1 bg-white rounded-tl-2xl rounded-tr-2xl border-t border-l border-r border-gray-200/90 shadow-[0_2px_10px_rgba(0,0,0,0.03)] flex flex-col overflow-hidden">
                {/* Header */}
                <div className="px-4 sm:px-7 pt-5 pb-3 flex items-center justify-between shrink-0 border-b border-gray-100">
                  <div className="flex items-center gap-2.5">
                    <h1 className="text-lg sm:text-xl font-bold text-gray-900">
                      {currentChannel.name}
                    </h1>
                    <span
                      className={`text-[11px] px-2.5 py-0.5 rounded-full font-medium ${
                        railView === 'camera'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-blue-50 text-[#4B89F3]'
                      }`}
                    >
                      {railView === 'camera' ? t.onlineMeetingBadge : t.announcementBadge}
                    </span>
                  </div>
                </div>

                {/* Scrollable Feed */}
                <div className="flex-1 overflow-y-auto px-4 sm:px-7 py-5 space-y-5">
                  {/* ---------- COMPOSER FOR HOME ---------- */}
                  {railView === 'home' && (
                    <div className="rounded-xl border border-gray-200/90 bg-white p-4 shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[#DDF2D1] text-[#2D4A22] flex items-center justify-center text-xs font-semibold shrink-0">
                          {currentUser.fullName.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-sm font-medium text-gray-800">
                          {currentUser.fullName}
                        </span>
                      </div>

                      {!composerMode ? (
                        <div className="mt-4 flex flex-wrap items-center gap-2.5">
                          <button
                            onClick={() => setComposerMode('post')}
                            className="bg-[#4B89F3] hover:bg-[#3A78E2] text-white text-xs font-medium px-3.5 py-1.5 rounded-lg flex items-center gap-1 transition cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" /> {t.post}
                          </button>
                          <button
                            onClick={() => setComposerMode('announcement')}
                            className="bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 text-xs font-medium px-3.5 py-1.5 rounded-lg transition cursor-pointer"
                          >
                            {t.announcement}
                          </button>
                          <button
                            onClick={() => setComposerMode('meeting')}
                            className="bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium px-3.5 py-1.5 rounded-lg transition cursor-pointer"
                          >
                            <Video className="mr-1 inline h-3.5 w-3.5" />
                            {lang === 'th' ? 'ประชุมออนไลน์' : 'Meeting'}
                          </button>
                        </div>
                      ) : (
                        <form
                          onSubmit={handlePublishPost}
                          className="mt-4 space-y-3 border-t border-gray-100 pt-3"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-[#4B89F3]">
                              {composerMode === 'meeting'
                                ? lang === 'th'
                                  ? 'สร้างโพสต์ประชุมออนไลน์'
                                  : 'Create Meeting Post'
                                : composerMode === 'announcement'
                                ? lang === 'th'
                                  ? 'สร้างประกาศการอบรม'
                                  : 'Create Training Announcement'
                                : lang === 'th'
                                ? 'สร้างโพสต์ใหม่'
                                : 'Create New Post'}
                            </span>
                            <button type="button" onClick={clearPostComposer}>
                              <X className="w-4 h-4 text-gray-400" />
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <input
                              type="text"
                              required
                              placeholder="Subject : Training topic..."
                              value={formSubject}
                              onChange={(e) => setFormSubject(e.target.value)}
                              className="sm:col-span-2 text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#4B89F3]"
                            />
                            <DearInputDropdown
                              value={formDear}
                              onChange={setFormDear}
                              users={users}
                              departments={departments}
                              lang={lang}
                            />
                          </div>

                          <textarea
                            rows={3}
                            placeholder="Write details here (type @Name, @Department or @All to notify)..."
                            value={formContent}
                            onChange={(e) => setFormContent(e.target.value)}
                            className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#4B89F3]"
                          />

                          {composerMode === 'meeting' && (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                              <select
                                value={meetPlatform}
                                onChange={(event) => setMeetPlatform(event.target.value)}
                                className="text-xs border border-emerald-200 rounded-lg px-3 py-2 bg-white"
                              >
                                <option value="Google Meet">Google Meet</option>
                                <option value="Zoom">Zoom</option>
                                <option value="Microsoft Teams">Microsoft Teams</option>
                              </select>
                              <input
                                type="url"
                                required
                                placeholder="https://meet.google.com/xxx-xxxx-xxx"
                                value={meetLink}
                                onChange={(event) => setMeetLink(event.target.value)}
                                className="sm:col-span-2 text-xs border border-emerald-200 bg-emerald-50/30 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                          )}

                          {/* Date & Time Icon Dropdown Pickers */}
                          {(composerMode === 'announcement' || composerMode === 'meeting') && (
                            <div
                              className={`grid grid-cols-1 gap-2.5 ${
                                composerMode === 'announcement'
                                  ? 'sm:grid-cols-3'
                                  : 'sm:grid-cols-2'
                              }`}
                            >
                              <DatePickerDropdown
                                value={formDate}
                                onChange={setFormDate}
                                placeholder={t.selectDate}
                                lang={lang}
                              />
                              <TimeRangePickerDropdown
                                value={formTime}
                                onChange={setFormTime}
                                placeholder={t.selectTime}
                                lang={lang}
                              />
                              {composerMode === 'announcement' && (
                                <input
                                  type="text"
                                  placeholder="Location : Meeting Room..."
                                  value={formLocation}
                                  onChange={(e) => setFormLocation(e.target.value)}
                                  className="text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#4B89F3]"
                                />
                              )}
                            </div>
                          )}
                          {composerMode === 'meeting' &&
                            (!formDate.trim() ||
                              getTrainingDurationHours({ timeRange: formTime }) <= 0) && (
                              <p className="text-[11px] text-amber-700">
                                {lang === 'th'
                                  ? 'กรุณาเลือกวันที่และช่วงเวลาที่ถูกต้อง เพื่อให้ระบบบันทึกชั่วโมงอบรมได้'
                                  : 'Choose a date and valid time range so attendance hours can be tracked.'}
                              </p>
                            )}

                          <div className="space-y-2">
                            <input
                              ref={postFileInputRef}
                              type="file"
                              multiple
                              accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv"
                              onChange={handlePostFileSelection}
                              className="hidden"
                            />
                            <button
                              type="button"
                              onClick={() => postFileInputRef.current?.click()}
                              disabled={postUploadBusy}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                            >
                              <Paperclip className="h-3.5 w-3.5" />
                              {lang === 'th' ? 'แนบรูปภาพ / ไฟล์' : 'Attach image / file'}
                            </button>
                            <p className="text-[10px] text-gray-500">
                              {lang === 'th'
                                ? 'ระบบบีบอัด PNG แบบไม่สูญเสียรายละเอียดเมื่อทำได้ ส่วนไฟล์ชนิดอื่นจะเก็บต้นฉบับ'
                                : 'PNG images are losslessly optimized when possible; other formats keep the original.'}
                            </p>
                            {formAttachments.length > 0 && (
                              <div className="space-y-1">
                                {formAttachments.map(({ id, file }) => (
                                  <div
                                    key={id}
                                    className="flex items-center justify-between gap-2 rounded-lg bg-gray-50 px-2.5 py-1.5 text-xs"
                                  >
                                    <span className="flex min-w-0 items-center gap-2">
                                      {file.type.startsWith('image/') ? (
                                        <ImageIcon className="h-3.5 w-3.5 shrink-0 text-blue-500" />
                                      ) : (
                                        <Paperclip className="h-3.5 w-3.5 shrink-0 text-gray-500" />
                                      )}
                                      <span className="truncate">{file.name}</span>
                                      <span className="shrink-0 text-gray-500">
                                        {formatFileSize(file.size)}
                                      </span>
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setFormAttachments((current) =>
                                          current.filter((attachment) => attachment.id !== id)
                                        )
                                      }
                                      className="shrink-0 rounded p-1 text-gray-400 hover:bg-rose-50 hover:text-rose-600"
                                      aria-label={lang === 'th' ? `นำ ${file.name} ออก` : `Remove ${file.name}`}
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                            {postAttachmentError && (
                              <p role="alert" className="text-xs text-rose-600">
                                {postAttachmentError}
                              </p>
                            )}
                          </div>

                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={clearPostComposer}
                              disabled={postUploadBusy}
                              className="px-3 py-1.5 text-xs text-gray-600 border border-[#D5D5D5] hover:bg-gray-100 rounded-lg"
                            >
                              {t.cancel}
                            </button>
                            <button
                              type="submit"
                              disabled={
                                postUploadBusy ||
                                (composerMode === 'meeting' &&
                                  (!formDate.trim() ||
                                    getTrainingDurationHours({ timeRange: formTime }) <= 0))
                              }
                              className="bg-[#4B89F3] hover:bg-[#3A78E2] text-white text-xs font-medium px-4 py-1.5 rounded-lg disabled:opacity-50"
                            >
                              {postUploadBusy
                                ? lang === 'th'
                                  ? 'กำลังบันทึก...'
                                  : 'Saving...'
                                : t.post}
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  )}

                  {/* ---------- COMPOSER FOR CAMERA (ONLINE MEETING) ---------- */}
                  {railView === 'camera' && (
                    <div className="rounded-xl border border-gray-200/90 bg-white p-4 shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-semibold shrink-0">
                            <Video className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="text-sm font-medium text-gray-800">
                              {currentUser.fullName}
                            </div>
                            <div className="text-[11px] text-gray-400">
                              Share a Google Meet or Zoom link for online training
                            </div>
                          </div>
                        </div>

                        {!meetComposerOpen && (
                          <button
                            onClick={() => setMeetComposerOpen(true)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition cursor-pointer shrink-0"
                          >
                            <Plus className="w-3.5 h-3.5" /> {t.createMeetingBtn}
                          </button>
                        )}
                      </div>

                      {meetComposerOpen && (
                        <form
                          onSubmit={handlePublishMeeting}
                          className="mt-4 space-y-3 border-t border-gray-100 pt-3"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <input
                              type="text"
                              required
                              placeholder="Meeting Subject..."
                              value={meetSubject}
                              onChange={(e) => setMeetSubject(e.target.value)}
                              className="sm:col-span-2 text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500"
                            />
                            <select
                              value={meetPlatform}
                              onChange={(e) => setMeetPlatform(e.target.value)}
                              className="text-xs border border-gray-200 rounded-lg px-3 py-2 bg-white"
                            >
                              <option value="Google Meet">Google Meet</option>
                              <option value="Zoom">Zoom</option>
                              <option value="Microsoft Teams">Microsoft Teams</option>
                            </select>
                          </div>

                          <div>
                            <input
                              type="url"
                              required
                              placeholder="Paste meeting URL e.g. https://meet.google.com/xxx-xxxx-xxx"
                              value={meetLink}
                              onChange={(e) => setMeetLink(e.target.value)}
                              className="w-full text-xs border border-emerald-200 bg-emerald-50/30 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500"
                            />
                          </div>

                          {/* Date & Time Icon Dropdown Pickers */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <DatePickerDropdown
                              value={meetDate}
                              onChange={setMeetDate}
                              placeholder={t.selectDate}
                              lang={lang}
                            />
                            <TimeRangePickerDropdown
                              value={meetTimeRange}
                              onChange={setMeetTimeRange}
                              placeholder={t.selectTime}
                              lang={lang}
                            />
                          </div>

                          <textarea
                            rows={2}
                            placeholder="Additional meeting notes (use @Name to notify)..."
                            value={meetContent}
                            onChange={(e) => setMeetContent(e.target.value)}
                            className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2"
                          />


                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setMeetComposerOpen(false)}
                              className="px-3 py-1.5 text-xs text-gray-600 border border-[#D5D5D5] hover:bg-gray-100 rounded-lg"
                            >
                              {t.cancel}
                            </button>
                            <button
                              type="submit"
                              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium px-4 py-1.5 rounded-lg"
                            >
                              {t.post}
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  )}

                  {/* ---------- FEED LIST FOR HOME ---------- */}
                  {railView === 'home' && attendanceTrackingError && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                      {attendanceTrackingError}
                    </div>
                  )}
                  {railView === 'home' &&
                    (channelMeetings.length > 0 || activeTrainingSession) && (
                    <div className="rounded-lg border border-blue-100 bg-blue-50/60 px-3 py-2 text-[11px] text-blue-800">
                      {t.attendanceTrackingNotice}
                    </div>
                  )}
                  {railView === 'home' &&
                    channelFeedItems.map((post) => {
                      const canManage =
                        currentUser.role === 'admin' || post.authorId === currentUser.id;
                      const isExpanded = expandedReplies[post.id] ?? true;
                      const isMeetingPost = post.type === 'meeting';
                      const meetingId = String(post.id);
                      const sessionForMeeting = isMeetingPost
                        ? trackedTrainingSessions.find(
                            (session) => session.meetingId === meetingId
                          )
                        : null;
                      const activeForMeeting =
                        isMeetingPost &&
                        activeTrainingSession?.meetingId === meetingId &&
                        ['active', 'paused'].includes(activeTrainingSession.status);
                      const activeForAnotherMeeting =
                        isMeetingPost &&
                        activeTrainingSession &&
                        ['active', 'paused'].includes(activeTrainingSession.status) &&
                        activeTrainingSession.meetingId !== meetingId;
                      const completedForMeeting =
                        isMeetingPost &&
                        trackedTrainingSessions.some(
                          (session) =>
                            session.meetingId === meetingId &&
                            session.status === 'completed'
                        );
                      const requiredSeconds = isMeetingPost
                        ? Math.round(getTrainingDurationHours(post) * 60 * 60)
                        : 0;

                      return (
                        <div
                          key={post.id}
                          className="rounded-xl border border-gray-200/90 bg-white overflow-visible shadow-[0_1px_3px_rgba(0,0,0,0.02)] relative"
                        >
                          <div className="p-4 sm:p-5">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-[#DDF2D1] text-[#2D4A22] flex items-center justify-center text-xs font-semibold shrink-0">
                                  {post.avatar}
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <span className="font-semibold text-gray-900">
                                    {post.author}
                                  </span>
                                  <span className="text-gray-400">{post.time}</span>
                                  {isMeetingPost && (
                                    <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                      {lang === 'th' ? 'ประชุมออนไลน์' : 'Meeting'}
                                    </span>
                                  )}
                                  {post.course && post.course !== 'ALL' ? (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 inline-flex items-center gap-1">
                                      ⛳ {post.course}
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-gray-100 text-gray-600 inline-flex items-center gap-1">
                                      🌐 ALL
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* 3-Dot Menu */}
                              {canManage && (
                                <div
                                  className="relative"
                                  data-dropdown-menu="true"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <button
                                    onClick={() =>
                                      setOpenDropdownId(
                                        openDropdownId === post.id ? null : post.id
                                      )
                                    }
                                    className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500 transition cursor-pointer"
                                  >
                                    <MoreVertical className="w-4 h-4" />
                                  </button>

                                  {openDropdownId === post.id && (
                                    <div className="absolute right-0 mt-1 w-36 bg-white rounded-xl border border-gray-200 shadow-xl py-1 z-30 text-xs">
                                      <button
                                        onClick={() => {
                                          if (post.isLegacyMeeting) {
                                            setEditingMeeting({ ...post });
                                          } else {
                                            setEditingPost({ ...post });
                                          }
                                          setOpenDropdownId(null);
                                        }}
                                        className="w-full text-left px-3.5 py-2 hover:bg-gray-50 flex items-center gap-2 text-gray-700"
                                      >
                                        <Edit3 className="w-3.5 h-3.5 text-blue-600" />
                                        {t.edit}
                                      </button>
                                      <button
                                        onClick={() => {
                                          if (post.isLegacyMeeting) {
                                            setMeetings((current) =>
                                              current.filter((meeting) => meeting.id !== post.id)
                                            );
                                            setOpenDropdownId(null);
                                          } else {
                                            handleDeletePost(post);
                                          }
                                        }}
                                        className="w-full text-left px-3.5 py-2 hover:bg-rose-50 flex items-center gap-2 text-rose-600"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        {t.delete}
                                      </button>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>

                            <div className="mt-3.5 space-y-2 text-[13px] text-gray-800 leading-relaxed">
                              {post.subject && (
                                <div>
                                  <span className="font-bold text-gray-900">Subject : </span>
                                  <span>{post.subject}</span>
                                </div>
                              )}
                              {post.dear && (
                                <div>
                                  <span className="font-bold text-gray-900">Dear : </span>
                                  <span className="text-[#4B89F3] font-medium">{post.dear}</span>
                                </div>
                              )}
                              <p className="text-gray-800 pt-0.5 whitespace-pre-line">
                                {post.content}
                              </p>
                              {post.date && (
                                <div className="pt-1">
                                  <span className="font-bold text-gray-900">Date : </span>
                                  <span>{post.date}</span>
                                </div>
                              )}
                              {post.timeRange && (
                                <div>
                                  <span className="font-bold text-gray-900">Time : </span>
                                  <span>{post.timeRange}</span>
                                </div>
                              )}
                              {post.location && (
                                <div>
                                  <span className="font-bold text-gray-900">Location : </span>
                                  <span>{post.location}</span>
                                </div>
                              )}
                              {isMeetingPost && (
                                <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                                  <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="min-w-0 flex-1">
                                      <div className="text-xs font-bold text-emerald-900">
                                        {post.platform || 'Online Meeting'}
                                      </div>
                                      <a
                                        href={post.meetLink}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="block truncate text-[11px] text-emerald-700 hover:underline"
                                      >
                                        {post.meetLink}
                                      </a>
                                    </div>
                                    {activeForMeeting ? (
                                      <div className="flex flex-wrap gap-2">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            activeTrainingSession.status === 'paused'
                                              ? handleResumeMeeting(post)
                                              : handleRejoinMeeting(post)
                                          }
                                          className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                                        >
                                          <Video className="h-3.5 w-3.5" />
                                          {activeTrainingSession.status === 'paused'
                                            ? t.resumeTraining
                                            : t.returnToMeeting}
                                          <ExternalLink className="h-3 w-3" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={handleFinishTraining}
                                          className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                                        >
                                          {t.finishTraining}
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        disabled={
                                          Boolean(activeForAnotherMeeting) ||
                                          completedForMeeting ||
                                          requiredSeconds <= 0
                                        }
                                        onClick={() => handleJoinMeeting(post)}
                                        title={
                                          requiredSeconds <= 0
                                            ? t.requiredDurationMissing
                                            : activeForAnotherMeeting
                                            ? t.activeTrainingExists
                                            : ''
                                        }
                                        className="flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-600"
                                      >
                                        <Video className="h-3.5 w-3.5" />
                                        {completedForMeeting
                                          ? t.sessionStatusCompleted
                                          : t.joinMeetingBtn}
                                        {!completedForMeeting && (
                                          <ExternalLink className="h-3 w-3" />
                                        )}
                                      </button>
                                    )}
                                  </div>
                                  {activeForMeeting && (
                                    <div
                                      className={`mt-3 rounded-lg px-3 py-2 text-xs ${
                                        activeTrainingSession.status === 'paused'
                                          ? 'bg-amber-50 text-amber-800'
                                          : 'bg-blue-50 text-blue-800'
                                      }`}
                                    >
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span>
                                          {activeTrainingSession.status === 'paused'
                                            ? t.attendancePaused
                                            : t.attendanceActive}
                                        </span>
                                        <span className="font-semibold tabular-nums">
                                          {(activeTrainingSession.creditedSeconds / 3600).toFixed(2)} /{' '}
                                          {(activeTrainingSession.requiredSeconds / 3600).toFixed(2)}{' '}
                                          {t.hoursUnit}
                                        </span>
                                      </div>
                                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/80">
                                        <div
                                          className="h-full rounded-full bg-blue-500 transition-all"
                                          style={{
                                            width: `${Math.min(
                                              100,
                                              (activeTrainingSession.creditedSeconds /
                                                activeTrainingSession.requiredSeconds) *
                                                100
                                            )}%`,
                                          }}
                                        />
                                      </div>
                                    </div>
                                  )}
                                  {sessionForMeeting?.status === 'incomplete' && (
                                    <div className="mt-3 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600">
                                      {t.attendanceIncomplete}
                                    </div>
                                  )}
                                  {completedForMeeting && (
                                    <div className="mt-3 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-emerald-700">
                                      {t.attendanceCompleted}
                                    </div>
                                  )}
                                </div>
                              )}
                              {post.type === 'announcement' && post.date && (
                                <div className="mt-3 rounded-lg bg-blue-50/70 p-3">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="text-xs font-semibold text-gray-800">
                                      {lang === 'th' ? 'ผู้เข้าร่วมอบรม' : 'Training attendees'} (
                                      {(post.attendees || []).length})
                                    </div>
                                    {post.approvalStatus === 'approved' ? (
                                      <span className="text-[11px] font-semibold text-emerald-700">
                                        {lang === 'th'
                                          ? `อนุมัติแล้วโดย ${post.approvedBy || ''}`
                                          : `Approved by ${post.approvedBy || ''}`}
                                      </span>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => handleToggleTrainingAttendance(post.id)}
                                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition cursor-pointer ${
                                          (post.attendees || []).includes(currentUser.id)
                                            ? 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                                            : 'bg-[#4B89F3] text-white border-[#4B89F3] hover:bg-[#3A78E2]'
                                        }`}
                                      >
                                        {(post.attendees || []).includes(currentUser.id)
                                          ? lang === 'th'
                                            ? 'ยกเลิกการเข้าร่วม'
                                            : 'Cancel attendance'
                                          : lang === 'th'
                                          ? 'เข้าร่วมอบรม'
                                          : "I'm attending"}
                                      </button>
                                    )}
                                  </div>
                                  {(post.attendees || []).length > 0 && (
                                    <p className="mt-2 text-[11px] text-gray-600">
                                      {(post.attendees || [])
                                        .map((id) => users.find((user) => user.id === id)?.fullName)
                                        .filter(Boolean)
                                        .join(', ')}
                                    </p>
                                  )}
                                </div>
                              )}
                              {post.attachments?.length > 0 && (
                                <div className="space-y-2 pt-2">
                                  {post.attachments.map((attachment) => (
                                    <PostAttachment
                                      key={attachment.fileStorageId}
                                      attachment={attachment}
                                    />
                                  ))}
                                </div>
                              )}
                            </div>

                            {!post.isLegacyMeeting && (
                              <div className="mt-4 flex flex-wrap items-center gap-1.5 relative">
                              {POST_EMOJIS.map((emoji) => {
                                const reacts = post.emojiReactions?.[emoji] || [];
                                const count = reacts.length;
                                if (count === 0) return null;
                                const hasReacted = reacts.includes(currentUser.id);
                                return (
                                  <button
                                    key={emoji}
                                    type="button"
                                    onClick={() => handleTogglePostEmoji(post.id, emoji)}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition cursor-pointer border ${
                                      hasReacted
                                        ? 'bg-blue-50 text-[#1D63ED] border-blue-300 ring-1 ring-blue-200'
                                        : 'bg-gray-50 hover:bg-gray-100 text-gray-700 border-gray-200'
                                    }`}
                                    title={`${emoji} (${count})`}
                                  >
                                    <span>{emoji}</span>
                                    <span className="text-[11px]">{count}</span>
                                  </button>
                                );
                              })}

                              {/* Emoji Picker Popover Button */}
                              <div className="relative" data-dropdown-menu="true">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setActiveEmojiPickerPostId(
                                      activeEmojiPickerPostId === post.id ? null : post.id
                                    )
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gray-50 hover:bg-blue-50 text-gray-600 hover:text-[#4B89F3] border border-gray-200 text-xs transition cursor-pointer"
                                  title="เลือก Emoji สำหรับโพสต์นี้"
                                >
                                  <Smile className="w-3.5 h-3.5" />
                                  <span className="text-[11px] font-bold">+</span>
                                </button>

                                {activeEmojiPickerPostId === post.id && (
                                  <div className="absolute left-0 bottom-full mb-1.5 bg-white rounded-2xl border border-gray-200 shadow-xl p-2 z-40 flex items-center gap-1.5">
                                    {POST_EMOJIS.map((emoji) => {
                                      const reacts = post.emojiReactions?.[emoji] || [];
                                      const hasReacted = reacts.includes(currentUser.id);
                                      return (
                                        <button
                                          key={emoji}
                                          type="button"
                                          onClick={() => handleTogglePostEmoji(post.id, emoji)}
                                          className={`p-1.5 text-base hover:scale-125 transition-transform rounded-lg ${
                                            hasReacted ? 'bg-blue-100 ring-1 ring-blue-300' : 'hover:bg-gray-100'
                                          }`}
                                        >
                                          {emoji}
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                              </div>
                            )}
                          </div>

                          {!post.isLegacyMeeting && post.replies.length > 0 && (
                            <div className="border-t border-gray-100 px-5 py-2.5 bg-gray-50/40 space-y-2">
                              <button
                                onClick={() =>
                                  setExpandedReplies({
                                    ...expandedReplies,
                                    [post.id]: !isExpanded,
                                  })
                                }
                                className="text-[11px] font-semibold text-gray-600"
                              >
                                View conversation ({post.replies.length})
                              </button>
                              {isExpanded &&
                                post.replies.map((rep) => {
                                  const isReplyAuthor =
                                    rep.authorId === currentUser.id ||
                                    rep.author === currentUser.fullName ||
                                    currentUser.role === 'admin';
                                  const isEditingThisReply =
                                    editingReply &&
                                    editingReply.postId === post.id &&
                                    editingReply.replyId === rep.id;
                                  const hasLiked = (rep.likedBy || []).includes(currentUser.id);

                                  return (
                                    <div
                                      key={rep.id}
                                      className="flex items-start justify-between gap-2 text-xs group bg-white/70 p-2 rounded-xl border border-gray-100 hover:border-gray-200 transition"
                                    >
                                      <div className="flex items-start gap-2 flex-1">
                                        <div className="w-6 h-6 rounded-full bg-[#DDF2D1] text-[#2D4A22] flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                                          {rep.avatar || rep.author?.charAt(0) || 'U'}
                                        </div>
                                        <div className="flex-1">
                                          <div className="flex items-center gap-2">
                                            <span className="font-semibold text-gray-800">
                                              {rep.author}
                                            </span>
                                            <span className="text-[10px] text-gray-400">{rep.time}</span>
                                            {rep.edited && (
                                              <span className="text-[9px] text-gray-400 italic">
                                                ({lang === 'th' ? 'แก้ไขแล้ว' : 'edited'})
                                              </span>
                                            )}
                                          </div>

                                          {isEditingThisReply ? (
                                            <div className="mt-1.5 space-y-1.5">
                                              <input
                                                type="text"
                                                value={editingReply.text}
                                                onChange={(e) =>
                                                  setEditingReply({ ...editingReply, text: e.target.value })
                                                }
                                                className="w-full text-xs border border-[#4B89F3] rounded-lg px-2.5 py-1.5 bg-white focus:outline-none"
                                                autoFocus
                                              />
                                              <div className="flex gap-1.5">
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    handleSaveEditedReply(post.id, rep.id, editingReply.text)
                                                  }
                                                  className="px-2.5 py-1 bg-[#4B89F3] text-white text-[11px] font-semibold rounded-md hover:bg-[#3A78E2]"
                                                >
                                                  {t.save}
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => setEditingReply(null)}
                                                  className="px-2 py-1 text-[11px] text-gray-500 border border-[#D5D5D5] rounded-lg hover:text-gray-700"
                                                >
                                                  {t.cancel}
                                                </button>
                                              </div>
                                            </div>
                                          ) : (
                                            <p className="text-gray-800 pt-0.5">{rep.text}</p>
                                          )}

                                          {/* Reply Actions (Like / Heart) */}
                                          <div className="mt-1 flex items-center gap-2">
                                            <button
                                              type="button"
                                              onClick={() => handleToggleReplyLike(post.id, rep.id)}
                                              className={`inline-flex items-center gap-1 text-[11px] font-medium transition cursor-pointer px-1.5 py-0.5 rounded ${
                                                hasLiked
                                                  ? 'text-rose-600 bg-rose-50 font-semibold'
                                                  : 'text-gray-500 hover:text-rose-600 hover:bg-gray-100'
                                              }`}
                                              title={lang === 'th' ? 'ถูกใจการตอบกลับนี้' : 'Like this reply'}
                                            >
                                              <span>{hasLiked ? '❤️' : '🤍'}</span>
                                              <span>
                                                {(rep.likedBy || []).length > 0
                                                  ? (rep.likedBy || []).length
                                                  : ''}
                                              </span>
                                            </button>
                                          </div>
                                        </div>
                                      </div>

                                      {/* 3-Dots Menu for Reply (Edit / Delete) */}
                                      {isReplyAuthor && (
                                        <div className="relative" data-dropdown-menu="true">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setActiveReplyMenuId(
                                                activeReplyMenuId === rep.id ? null : rep.id
                                              )
                                            }
                                            className="p-1 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition opacity-80 group-hover:opacity-100 cursor-pointer"
                                          >
                                            <MoreVertical className="w-3.5 h-3.5" />
                                          </button>

                                          {activeReplyMenuId === rep.id && (
                                            <div className="absolute right-0 mt-1 w-28 bg-white rounded-xl border border-gray-200 shadow-xl py-1 z-30 text-xs">
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setEditingReply({
                                                    postId: post.id,
                                                    replyId: rep.id,
                                                    text: rep.text,
                                                  });
                                                  setActiveReplyMenuId(null);
                                                }}
                                                className="w-full text-left px-3 py-1.5 hover:bg-gray-50 flex items-center gap-1.5 text-gray-700"
                                              >
                                                <Edit3 className="w-3 h-3 text-blue-600" />
                                                {t.edit}
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => handleDeleteReply(post.id, rep.id)}
                                                className="w-full text-left px-3 py-1.5 hover:bg-rose-50 flex items-center gap-1.5 text-rose-600"
                                              >
                                                <Trash2 className="w-3 h-3" />
                                                {t.delete}
                                              </button>
                                            </div>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                            </div>
                          )}

                          {!post.isLegacyMeeting && (
                            <form
                              onSubmit={(e) => handleReplyPost(e, post.id)}
                              className="border-t border-gray-100 px-5 py-2.5 flex items-center gap-2.5"
                            >
                            <div className="w-6 h-6 rounded-full bg-[#DDF2D1] text-[#2D4A22] flex items-center justify-center text-[10px] font-bold shrink-0">
                              {currentUser.fullName.charAt(0).toUpperCase()}
                            </div>
                            <input
                              type="text"
                              value={replyTexts[post.id] || ''}
                              onChange={(e) =>
                                setReplyTexts({ ...replyTexts, [post.id]: e.target.value })
                              }
                              placeholder="Reply (type @Name to mention)..."
                              className="flex-1 text-xs text-gray-700 focus:outline-none bg-transparent"
                            />
                            {replyTexts[post.id]?.trim() && (
                              <button
                                type="submit"
                                className="text-xs text-[#4B89F3] font-semibold"
                              >
                                Send
                              </button>
                            )}
                            </form>
                          )}
                        </div>
                      );
                    })}

                  {/* ---------- FEED LIST FOR CAMERA (ONLINE MEETINGS) ---------- */}
                  {railView === 'camera' && attendanceTrackingError && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                      {attendanceTrackingError}
                    </div>
                  )}
                  {railView === 'camera' && (
                    <div className="rounded-lg border border-blue-100 bg-blue-50/60 px-3 py-2 text-[11px] text-blue-800">
                      {t.attendanceTrackingNotice}
                    </div>
                  )}
                  {railView === 'camera' &&
                    channelMeetings.map((meet) => {
                      const canManage =
                        currentUser.role === 'admin' || meet.authorId === currentUser.id;
                      const meetingId = String(meet.id);
                      const sessionForMeeting = trackedTrainingSessions.find(
                        (session) => session.meetingId === meetingId
                      );
                      const activeForMeeting =
                        activeTrainingSession?.meetingId === meetingId &&
                        ['active', 'paused'].includes(activeTrainingSession.status);
                      const activeForAnotherMeeting =
                        activeTrainingSession &&
                        ['active', 'paused'].includes(activeTrainingSession.status) &&
                        activeTrainingSession.meetingId !== meetingId;
                      const completedForMeeting = trackedTrainingSessions.some(
                        (session) =>
                          session.meetingId === meetingId && session.status === 'completed'
                      );
                      const requiredSeconds = Math.round(
                        getTrainingDurationHours(meet) * 60 * 60
                      );
                      return (
                        <div
                          key={meet.id}
                          className="rounded-xl border border-gray-200/90 bg-white p-4 sm:p-5 shadow-[0_1px_3px_rgba(0,0,0,0.02)] relative"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold shrink-0">
                                {meet.avatar}
                              </div>
                              <div>
                                <div className="flex items-center gap-2 text-xs">
                                  <span className="font-semibold text-gray-900">
                                    {meet.author}
                                  </span>
                                  <span className="text-gray-400">{meet.time}</span>
                                </div>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded font-medium">
                                    {meet.platform}
                                  </span>
                                  {meet.course && meet.course !== 'ALL' ? (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 inline-flex items-center gap-1">
                                      ⛳ {meet.course}
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-gray-100 text-gray-600 inline-flex items-center gap-1">
                                      🌐 ALL
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {canManage && (
                              <div
                                className="relative"
                                data-dropdown-menu="true"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  onClick={() =>
                                    setOpenDropdownId(
                                      openDropdownId === `m-${meet.id}` ? null : `m-${meet.id}`
                                    )
                                  }
                                  className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500 cursor-pointer"
                                >
                                  <MoreVertical className="w-4 h-4" />
                                </button>
                                {openDropdownId === `m-${meet.id}` && (
                                  <div className="absolute right-0 mt-1 w-36 bg-white rounded-xl border border-gray-200 shadow-xl py-1 z-30 text-xs">
                                    <button
                                      onClick={() => {
                                        setEditingMeeting({ ...meet });
                                        setOpenDropdownId(null);
                                      }}
                                      className="w-full text-left px-3.5 py-2 hover:bg-gray-50 flex items-center gap-2 text-gray-700"
                                    >
                                      <Edit3 className="w-3.5 h-3.5 text-blue-600" />
                                      {t.edit}
                                    </button>
                                    <button
                                      onClick={() => {
                                        setMeetings(meetings.filter((m) => m.id !== meet.id));
                                        setOpenDropdownId(null);
                                      }}
                                      className="w-full text-left px-3.5 py-2 hover:bg-rose-50 flex items-center gap-2 text-rose-600"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      {t.delete}
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          <div className="mt-3.5 space-y-2">
                            <h3 className="text-sm font-bold text-gray-900">{meet.subject}</h3>
                            {meet.content && (
                              <p className="text-xs text-gray-700 leading-relaxed">
                                {meet.content}
                              </p>
                            )}
                            {(meet.date || meet.timeRange) && (
                              <div className="text-xs text-gray-600 flex flex-wrap gap-3 pt-1">
                                {meet.date && <span>📅 {meet.date}</span>}
                                {meet.timeRange && <span>⏰ {meet.timeRange}</span>}
                              </div>
                            )}

                            {activeForMeeting && (
                              <div
                                className={`rounded-lg px-3 py-2 text-xs ${
                                  activeTrainingSession.status === 'paused'
                                    ? 'bg-amber-50 text-amber-800'
                                    : 'bg-blue-50 text-blue-800'
                                }`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span>
                                    {activeTrainingSession.status === 'paused'
                                      ? t.attendancePaused
                                      : t.attendanceActive}
                                  </span>
                                  <span className="font-semibold tabular-nums">
                                    {(activeTrainingSession.creditedSeconds / 3600).toFixed(2)} /{' '}
                                    {(activeTrainingSession.requiredSeconds / 3600).toFixed(2)}{' '}
                                    {t.hoursUnit}
                                  </span>
                                </div>
                                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/80">
                                  <div
                                    className="h-full rounded-full bg-blue-500 transition-all"
                                    style={{
                                      width: `${Math.min(
                                        100,
                                        (activeTrainingSession.creditedSeconds /
                                          activeTrainingSession.requiredSeconds) *
                                          100
                                      )}%`,
                                    }}
                                  />
                                </div>
                              </div>
                            )}
                            {sessionForMeeting?.status === 'incomplete' && (
                              <div className="rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600">
                                {t.attendanceIncomplete}
                              </div>
                            )}
                            {completedForMeeting && (
                              <div className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                                {t.attendanceCompleted}
                              </div>
                            )}

                            <div className="mt-3 p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-bold text-emerald-900">
                                  {meet.platform}
                                </div>
                                <div className="text-[11px] text-emerald-700 truncate">
                                  {meet.meetLink}
                                </div>
                              </div>
                              {activeForMeeting ? (
                                <div className="flex flex-wrap gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      activeTrainingSession.status === 'paused'
                                        ? handleResumeMeeting(meet)
                                        : handleRejoinMeeting(meet)
                                    }
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-1.5 transition cursor-pointer"
                                  >
                                    <Video className="w-3.5 h-3.5" />
                                    <span>
                                      {activeTrainingSession.status === 'paused'
                                        ? t.resumeTraining
                                        : t.returnToMeeting}
                                    </span>
                                    <ExternalLink className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={handleFinishTraining}
                                    className="bg-white hover:bg-rose-50 text-rose-700 text-xs font-semibold px-3 py-2 rounded-lg border border-rose-200 transition cursor-pointer"
                                  >
                                    {t.finishTraining}
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  disabled={
                                    Boolean(activeForAnotherMeeting) ||
                                    completedForMeeting ||
                                    requiredSeconds <= 0
                                  }
                                  onClick={() => handleJoinMeeting(meet)}
                                  className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 disabled:text-gray-600 text-white text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-1.5 shrink-0 transition cursor-pointer disabled:cursor-not-allowed"
                                  title={
                                    requiredSeconds <= 0
                                      ? t.requiredDurationMissing
                                      : activeForAnotherMeeting
                                      ? t.activeTrainingExists
                                      : ''
                                  }
                                >
                                  <Video className="w-3.5 h-3.5" />
                                  <span>
                                    {completedForMeeting
                                      ? t.sessionStatusCompleted
                                      : t.joinMeetingBtn}
                                  </span>
                                  {!completedForMeeting && (
                                    <ExternalLink className="w-3 h-3" />
                                  )}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            </main>
          </div>
        )}

        {/* ==================== VIEW 3: BOOK (CADDIE CHAPTERS + POST-TEST QUIZ + CHECKMARK) ==================== */}
        {railView === 'book' && (
          <main className="order-1 md:order-2 flex-1 p-3 sm:p-6 overflow-y-auto">
            <div
              className={`mx-auto grid grid-cols-1 gap-4 items-stretch ${
                canManageTraining
                  ? 'max-w-[1600px] xl:grid-cols-[260px_minmax(0,1fr)]'
                  : 'max-w-4xl'
              }`}
            >
              {canManageTraining && (
                <aside className="h-full bg-white rounded-2xl border border-gray-200/90 p-4 space-y-4">
                  <div>
                    <h2 className="text-sm font-bold text-gray-900">
                      {lang === 'th' ? 'จัดการเนื้อหาอบรม' : 'Training tools'}
                    </h2>
                    <p className="text-[11px] text-gray-500 mt-1">
                      {lang === 'th'
                        ? 'สร้างการ์ดหัวข้อ เพิ่มบทเรียนย่อย และจัดการแบบทดสอบ'
                        : 'Create course cards, nested lessons, and quizzes.'}
                    </p>
                  </div>
                  <button
                    onClick={openCreateCollection}
                    className="w-full bg-[#4B89F3] hover:bg-[#3A78E2] text-white text-xs font-semibold px-3 py-2.5 rounded-xl flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    {lang === 'th' ? 'สร้างการ์ดหัวข้อ' : 'Create Course Card'}
                  </button>
                  {currentUser.role === 'admin' && (
                    <button
                      onClick={() => setCaddiePermModalOpen(true)}
                      className="w-full bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 text-xs font-semibold px-3 py-2.5 rounded-xl flex items-center justify-center gap-2 transition cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4 text-[#4B89F3]" />
                      {lang === 'th' ? 'กำหนดสิทธิ์ผู้จัดการเนื้อหา' : 'Manage Content Access'}
                    </button>
                  )}
                  <div className="border-t border-gray-100 pt-4 space-y-3">
                    <div>
                      <h2 className="text-sm font-bold text-gray-900">
                        {lang === 'th' ? 'ตรวจสอบแบบทดสอบ' : 'Quiz review'}
                      </h2>
                      <p className="text-[11px] text-gray-500 mt-1">
                        {lang === 'th'
                          ? 'เลือกหัวข้อเพื่อดูรายชื่อผู้สอบและส่งออกผล'
                          : 'Select a topic to view learners and export results.'}
                      </p>
                    </div>
                    <div className="space-y-2">
                      {visibleChapters
                        .filter((chapter) => (chapter.quizQuestions || []).length > 0)
                        .map((chapter) => (
                          <button
                            key={chapter.id}
                            onClick={() => {
                              setProgressModalChapter(chapter);
                              setQuizExportError('');
                            }}
                            className="w-full text-left p-3 rounded-xl border border-gray-200 hover:border-[#4B89F3] hover:bg-blue-50/40 transition"
                          >
                            <span className="block text-xs font-semibold text-gray-800">
                              {formatLessonTitle(chapter.title)}
                            </span>
                            <span className="block text-[11px] text-gray-500 mt-1">
                              {(chapter.completedByUserIds || []).length}{' '}
                              {lang === 'th' ? 'คนผ่าน' : 'passed'}
                            </span>
                          </button>
                        ))}
                      {visibleChapters.every(
                        (chapter) => (chapter.quizQuestions || []).length === 0
                      ) && (
                        <p className="text-xs text-gray-400 py-3 text-center">
                          {lang === 'th' ? 'ยังไม่มีหัวข้อแบบทดสอบ' : 'No quiz topics yet.'}
                        </p>
                      )}
                    </div>
                  </div>
                </aside>
              )}

              <section className="min-w-0 space-y-5">
                <div className="bg-white rounded-2xl border border-gray-200/90 p-5 shadow-2xs">
                  <span className="text-xs font-bold bg-rose-50 text-rose-600 px-2.5 py-0.5 rounded-full">
                    {t.caddieAcademyBadge}
                  </span>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h1 className="text-lg sm:text-xl font-bold text-gray-900">
                        {activeCollection?.title || t.caddiePageTitle}
                      </h1>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {activeCollection?.description || t.caddiePageDesc}
                      </p>
                    </div>
                    {activeCollection && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setOpenCollectionId(null)}
                          className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                        >
                          <ChevronLeft className="h-4 w-4" />
                          {lang === 'th' ? 'กลับไปหน้าหมวดหมู่' : 'All courses'}
                        </button>
                        {canManageTraining && (
                          <button
                            type="button"
                            onClick={() => openCreateChapter(activeCollection.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#4B89F3] px-3 py-2 text-xs font-semibold text-white hover:bg-[#3A78E2]"
                          >
                            <Plus className="h-4 w-4" />
                            {lang === 'th' ? 'เพิ่มบทเรียน' : 'Add lesson'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {!activeCollection ? (
                  visibleCollections.length === 0 ? (
                    <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center text-xs text-gray-400">
                      {lang === 'th'
                        ? 'ยังไม่มีหลักสูตรที่คุณมีสิทธิ์เข้าถึง'
                        : 'No courses are available to your account yet.'}
                    </div>
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      {visibleCollections.map((collection) => {
                        const lessonCount = visibleChapters.filter(
                          (chapter) =>
                            (chapter.collectionId || 'collection-default') ===
                            collection.id
                        ).length;
                        return (
                          <article
                            key={collection.id}
                            className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                          >
                            <button
                              type="button"
                              onClick={() => setOpenCollectionId(collection.id)}
                              className="block w-full text-left"
                            >
                              <div className="h-40 overflow-hidden">
                                <TrainingCollectionCover
                                  fileStorageId={collection.imageStorageId}
                                  title={collection.title}
                                />
                              </div>
                              <div className="p-4">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <h2 className="truncate text-sm font-bold text-gray-900">
                                      {collection.title}
                                    </h2>
                                    <p className="mt-1 line-clamp-2 min-h-8 text-xs text-gray-500">
                                      {collection.description ||
                                        (lang === 'th'
                                          ? 'ไม่มีคำอธิบาย'
                                          : 'No description')}
                                    </p>
                                  </div>
                                  <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
                                </div>
                                <span className="mt-3 inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                                  {lessonCount}{' '}
                                  {lang === 'th' ? 'บทเรียน' : 'lessons'}
                                </span>
                              </div>
                            </button>
                            {canManageTraining && (
                              <div className="flex justify-end gap-2 border-t border-gray-100 px-4 py-2">
                                <button
                                  type="button"
                                  onClick={() => openEditCollection(collection)}
                                  className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50"
                                  aria-label={lang === 'th' ? 'แก้ไขหมวด' : 'Edit course'}
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCollection(collection)}
                                  className="rounded-lg border border-gray-200 p-2 text-rose-600 hover:bg-rose-50"
                                  aria-label={lang === 'th' ? 'ลบหมวด' : 'Delete course'}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </article>
                        );
                      })}
                      {canManageTraining && (
                        <button
                          type="button"
                          onClick={openCreateCollection}
                          className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-blue-200 bg-blue-50/30 p-6 text-sm font-semibold text-blue-700 hover:border-[#4B89F3] hover:bg-blue-50"
                        >
                          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm">
                            <Plus className="h-6 w-6" />
                          </span>
                          {lang === 'th' ? 'สร้างการ์ดหัวข้อใหม่' : 'Create a course card'}
                        </button>
                      )}
                    </div>
                  )
                ) : (
                  activeCollectionChapters.length === 0 ? (
                    <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center text-xs text-gray-400">
                      {canManageTraining
                        ? lang === 'th'
                          ? 'ยังไม่มีบทเรียนในหมวดนี้ เพิ่มบทเรียนได้จากปุ่มด้านบน'
                          : 'This course has no lessons yet. Add one using the button above.'
                        : lang === 'th'
                        ? 'ยังไม่มีบทเรียนในหมวดนี้'
                        : 'No lessons are available in this course yet.'}
                    </div>
                  ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {activeCollectionChapters.map((chap) => {
                      const isCompletedByMe = (chap.completedByUserIds || []).includes(currentUser.id);
                      const myScore = chap.quizScores?.[currentUser.id];
                      const questionCount = chap.quizQuestions?.length || 0;
                      const canManage = canManageTraining;

                      return (
                        <article
                          key={chap.id}
                          className={`rounded-2xl border bg-white p-4 transition shadow-2xs ${
                            isCompletedByMe
                              ? 'border-emerald-300 bg-emerald-50/15'
                              : 'border-gray-200/90'
                          }`}
                        >
                          <div className="flex h-full flex-col justify-between gap-4">
                            <div className="min-w-0 space-y-2">
                              <div className="flex flex-wrap items-center gap-2">
                                {isCompletedByMe ? (
                                  <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-700 text-xs font-bold px-2.5 py-0.5 rounded-full">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                    {t.completedBadge}
                                    {typeof myScore === 'number' ? ` (${myScore}%)` : ''}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 bg-gray-100 text-gray-600 text-xs font-medium px-2.5 py-0.5 rounded-full">
                                    <Clock className="w-3.5 h-3.5" /> {t.pendingBadge}
                                  </span>
                                )}

                                <span className="text-[11px] bg-blue-50 text-[#4B89F3] px-2 py-0.5 rounded-md font-medium">
                                  {chap.visibilityType === 'all'
                                    ? t.visibleAll
                                    : `${t.visibleSpecific} (${(chap.allowedUserIds || []).length})`}
                                </span>

                                {questionCount > 0 && (
                                  <span className="text-[11px] bg-purple-50 text-purple-700 px-2 py-0.5 rounded-md font-medium flex items-center gap-1">
                                    <Award className="w-3 h-3" /> Quiz: {questionCount} Qs (Pass{' '}
                                    {chap.passingScore || 70}%)
                                  </span>
                                )}
                              </div>

                              <h3 className="pt-1 text-sm font-bold text-gray-900">
                                {formatLessonTitle(chap.title)}
                              </h3>
                              <p className="line-clamp-3 text-xs leading-relaxed text-gray-600">
                                {chap.description}
                              </p>

                              {(() => {
                                const chapAtts = normalizeChapterAttachments(chap);
                                if (chapAtts.length === 0) return null;
                                return (
                                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                                    {chapAtts.map((att, attIdx) => (
                                      <span
                                        key={att.id || attIdx}
                                        className="inline-flex items-center gap-1.5 text-[11px] text-rose-700 bg-rose-50 border border-rose-200/70 px-2.5 py-0.5 rounded-lg"
                                      >
                                        {detectDocumentKind({
                                          fileName: att.name,
                                          mimeType: att.mimeType,
                                          url: att.url,
                                        }) === 'video' ? (
                                          <Video className="w-3 h-3 shrink-0" />
                                        ) : (
                                          <FileText className="w-3 h-3 shrink-0" />
                                        )}
                                        <span className="max-w-[220px] truncate">{att.name}</span>
                                      </span>
                                    ))}
                                  </div>
                                );
                              })()}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
                              <button
                                onClick={() => openStudyChapter(chap)}
                                className="bg-[#4B89F3] hover:bg-[#3A78E2] text-white text-xs font-semibold px-4 py-2 rounded-xl flex items-center gap-1.5 transition cursor-pointer"
                              >
                                <BookOpen className="w-3.5 h-3.5" />
                                {isCompletedByMe ? t.reviewChapterBtn : t.studyChapterBtn}
                              </button>

                              {canManage && (
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() => openEditChapter(chap)}
                                    type="button"
                                    aria-label={lang === 'th' ? 'แก้ไขบทเรียน' : 'Edit lesson'}
                                    className="p-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-600"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      normalizeChapterAttachments(chap)
                                        .map((a) => a.fileStorageId)
                                        .filter(Boolean)
                                        .forEach((fid) => deleteTrainingFile(fid).catch(() => {}));
                                      setChapters(chapters.filter((c) => c.id !== chap.id));
                                    }}
                                    className="p-2 rounded-xl border border-gray-200 hover:bg-rose-50 text-rose-600"
                                    aria-label={lang === 'th' ? 'ลบบทเรียน' : 'Delete lesson'}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                  )
                )}
              </section>
            </div>
          </main>
        )}

        {/* ==================== VIEW 4: CALENDAR (CLICK DATE TO HIGHLIGHT + VISIBILITY) ==================== */}
        {railView === 'calendar' && (
          <main className="order-1 md:order-2 flex-1 p-3 sm:p-6 overflow-y-auto">
            <div className="max-w-5xl mx-auto bg-white rounded-2xl border border-gray-200/90 shadow-2xs overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-lg font-bold text-gray-900">{t.calendarTitle}</h1>
                  <p className="text-xs text-gray-500">{t.calendarDesc}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      if (calMonth === 0) {
                        setCalMonth(11);
                        setCalYear(calYear - 1);
                      } else {
                        setCalMonth(calMonth - 1);
                      }
                    }}
                    className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-sm font-bold text-gray-800 min-w-[140px] text-center">
                    {lang === 'th'
                      ? `${MONTHS_TH[calMonth]} ${calYear + 543}`
                      : `${MONTHS_EN[calMonth]} ${calYear}`}
                  </span>
                  <button
                    onClick={() => {
                      if (calMonth === 11) {
                        setCalMonth(0);
                        setCalYear(calYear + 1);
                      } else {
                        setCalMonth(calMonth + 1);
                      }
                    }}
                    className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 bg-gray-50 border-b border-gray-200 text-center text-[11px] font-bold text-gray-600 py-2.5">
                <div className="text-rose-500">Sun</div>
                <div>Mon</div>
                <div>Tue</div>
                <div>Wed</div>
                <div>Thu</div>
                <div>Fri</div>
                <div className="text-blue-600">Sat</div>
              </div>

              <div className="grid grid-cols-7 auto-rows-[95px] sm:auto-rows-[115px] divide-x divide-y divide-gray-100">
                {calendarCells.map((day, index) => {
                  if (!day) {
                    return <div key={`empty-${index}`} className="bg-gray-50/40" />;
                  }
                  const dateKey = formatDateKey(calYear, calMonth, day);
                  const dayHighlights = visibleHighlights.filter((h) => h.dateKey === dateKey);
                  const now = new Date();
                  const todayKey = formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());
                  const isToday = dateKey === todayKey;

                  return (
                    <div
                      key={dateKey}
                      onClick={() => {
                        setSelectedDateKey(dateKey);
                        setHlTitle('');
                        setHlTime('');
                        setHlDetail('');
                        setHlColor('blue');
                        setHlVisType('all');
                        setHlDepartment('');
                      }}
                      className={`p-1.5 sm:p-2 cursor-pointer transition flex flex-col overflow-hidden group relative ${
                        isToday
                          ? 'bg-blue-50/60 border-2 border-[#4B89F3] ring-1 ring-blue-300 shadow-2xs'
                          : 'hover:bg-blue-50/30'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                              isToday
                                ? 'bg-[#4B89F3] text-white shadow-xs'
                                : dayHighlights.length > 0
                                ? 'bg-gray-800 text-white'
                                : 'text-gray-700 group-hover:bg-gray-200/70'
                            }`}
                          >
                            {day}
                          </span>
                          {isToday && (
                            <span className="text-[9px] font-bold text-[#1D63ED] bg-blue-100 px-1.5 py-0.2 rounded-full border border-blue-200">
                              {lang === 'th' ? 'วันนี้' : 'Today'}
                            </span>
                          )}
                        </div>
                        <Plus className="w-3.5 h-3.5 text-gray-300 opacity-0 group-hover:opacity-100" />
                      </div>

                      <div className="mt-1 space-y-1 overflow-y-auto flex-1">
                        {dayHighlights.map((hl) => {
                          const c = HIGHLIGHT_COLORS[hl.color] || HIGHLIGHT_COLORS.blue;
                          return (
                            <div
                              key={hl.id}
                              className={`text-[10px] px-1.5 py-0.5 rounded font-medium truncate ${c.bg} ${c.text}`}
                              title={`${hl.title} (${hl.time})`}
                            >
                              {hl.title}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </main>
        )}

        {railView === 'training-dashboard' && canViewTrainingDashboard && (
          <main className="order-1 md:order-2 flex-1 p-3 sm:p-6 overflow-y-auto">
            <div className="mx-auto max-w-7xl space-y-4">
              <section className="rounded-2xl border border-gray-200/90 bg-white p-5 shadow-2xs">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h1 className="text-lg font-bold text-gray-900">
                      {t.managerDashboardTitle}
                    </h1>
                    <p className="mt-1 text-xs text-gray-500">
                      {t.managerDashboardDesc}
                    </p>
                  </div>
                  <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                    {currentUser.course || 'OC'}
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-3">
                    <div className="text-[11px] text-gray-500">
                      {t.managerDashboardLearners}
                    </div>
                    <div className="mt-1 text-xl font-bold text-gray-900">
                      {managerCourseUsers.length}
                    </div>
                  </div>
                  <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-3">
                    <div className="text-[11px] text-gray-500">
                      {t.managerDashboardTrackedHours}
                    </div>
                    <div className="mt-1 text-xl font-bold text-blue-700">
                      {trainingDashboardLoading || trainingDashboardError
                        ? '—'
                        : managerDashboardRows
                            .reduce((total, row) => total + row.attendanceHours, 0)
                            .toFixed(2)}{' '}
                      <span className="text-xs font-medium">{t.hoursUnit}</span>
                    </div>
                  </div>
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3">
                    <div className="text-[11px] text-gray-500">
                      {t.managerDashboardLessonHours}
                    </div>
                    <div className="mt-1 text-xl font-bold text-emerald-700">
                      {managerDashboardRows
                        .reduce((total, row) => total + row.lessonHours, 0)
                        .toFixed(2)}{' '}
                      <span className="text-xs font-medium">{t.hoursUnit}</span>
                    </div>
                  </div>
                </div>
              </section>

              {trainingDashboardError && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                  <span>{trainingDashboardError}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setTrainingDashboardReloadKey((current) => current + 1)
                    }
                    className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-semibold hover:bg-amber-100"
                  >
                    {t.managerDashboardRetry}
                  </button>
                </div>
              )}
              {trainingDashboardLoading && (
                <p className="text-xs text-gray-500">
                  {t.managerDashboardLoading}
                </p>
              )}

              <section className="overflow-hidden rounded-2xl border border-gray-200/90 bg-white shadow-2xs">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[900px] text-left text-xs">
                    <thead className="bg-gray-50 text-[11px] font-semibold text-gray-600">
                      <tr>
                        <th scope="col" className="px-4 py-3">
                          {t.fullName}
                        </th>
                        <th scope="col" className="px-4 py-3">
                          {t.managerDashboardTrackedHours}
                        </th>
                        <th scope="col" className="px-4 py-3">
                          {t.managerDashboardLessonHours}
                        </th>
                        <th scope="col" className="px-4 py-3">
                          {t.managerDashboardTotalHours}
                        </th>
                        <th scope="col" className="px-4 py-3">
                          {t.managerDashboardMissingLessons}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {managerDashboardRows.map((row) => (
                        <tr key={row.user.id} className="align-top hover:bg-gray-50/70">
                          <td className="px-4 py-3">
                            <div className="font-semibold text-gray-900">
                              {row.user.fullName}
                            </div>
                            <div className="mt-0.5 text-[11px] text-gray-500">
                              {row.user.empId} · {row.user.position}
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 font-medium text-blue-700">
                            {trainingDashboardLoading || trainingDashboardError
                              ? '—'
                              : `${row.attendanceHours.toFixed(2)} ${t.hoursUnit}`}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 font-medium text-emerald-700">
                            {row.lessonHours.toFixed(2)} {t.hoursUnit}
                            {row.completedChaptersWithUnsetHours.length > 0 && (
                              <div className="mt-1 whitespace-normal text-[10px] font-normal text-amber-700">
                                {t.managerDashboardHoursNotSet}:{' '}
                                {row.completedChaptersWithUnsetHours
                                  .map((chapter) => formatLessonTitle(chapter.title))
                                  .join(', ')}
                              </div>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 font-bold text-gray-900">
                            {trainingDashboardLoading || trainingDashboardError
                              ? '—'
                              : `${row.totalHours.toFixed(2)} ${t.hoursUnit}`}
                          </td>
                          <td className="max-w-md px-4 py-3">
                            {row.assignedChapters.length === 0 ? (
                              <span className="text-gray-500">
                                {t.managerDashboardNoLessons}
                              </span>
                            ) : row.missingChapters.length === 0 ? (
                              <span className="font-medium text-emerald-700">
                                {t.managerDashboardAllComplete}
                              </span>
                            ) : (
                              <ul className="list-inside list-disc space-y-1 text-amber-800">
                                {row.missingChapters.map((chapter) => (
                                  <li key={chapter.id}>
                                    {formatLessonTitle(chapter.title)}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </td>
                        </tr>
                      ))}
                      {managerDashboardRows.length === 0 && (
                        <tr>
                          <td colSpan="5" className="px-4 py-10 text-center text-gray-400">
                            {t.managerDashboardNoUsers}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          </main>
        )}

        {/* ==================== VIEW 5: NOTIFICATIONS ==================== */}
        {railView === 'bell' && (
          <main className="order-1 md:order-2 flex-1 p-3 sm:p-6 overflow-y-auto">
            <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-gray-200/90 shadow-2xs overflow-hidden">
              <div className="p-5 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h1 className="text-base sm:text-lg font-bold text-gray-900">{t.bellTitle}</h1>
                  <p className="text-xs text-gray-500">{t.bellDesc}</p>
                </div>
                {myNotifications.length > 0 && (
                  <button
                    onClick={() =>
                      setNotifications(
                        notifications.map((n) =>
                          n.targetUserId === currentUser.id ? { ...n, isRead: true } : n
                        )
                      )
                    }
                    className="text-xs text-[#4B89F3] font-medium hover:underline cursor-pointer"
                  >
                    {t.markAllRead}
                  </button>
                )}
              </div>

              {myNotifications.length === 0 ? (
                <div className="p-12 text-center text-xs text-gray-400">{t.noNotifications}</div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {myNotifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => {
                        setNotifications(
                          notifications.map((item) =>
                            item.id === n.id ? { ...item, isRead: true } : item
                          )
                        );
                        setRailView(
                          n.targetRailView === 'camera' ? 'home' : n.targetRailView || 'home'
                        );
                      }}
                      className={`p-4 flex items-start justify-between gap-3 cursor-pointer transition ${
                        n.isRead ? 'bg-white hover:bg-gray-50' : 'bg-blue-50/50 hover:bg-blue-50'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                            n.type === 'training_completed'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {n.type === 'training_approval' || n.type === 'training_completed' ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            <AtSign className="w-4 h-4" />
                          )}
                        </div>
                        <div>
                          {n.type === 'training_completed' || n.type === 'training_approval' ? (
                            <div className="text-xs text-gray-900">
                              {n.isSample && (
                                <span className="block mb-1 text-[10px] font-semibold uppercase tracking-wide text-amber-700">
                                  {lang === 'th' ? 'ตัวอย่างการแจ้งเตือน' : 'Sample notification'}
                                </span>
                              )}
                              <div>
                                <span className="font-bold">{n.sourceLabel}</span>{' '}
                                {n.type === 'training_completed'
                                  ? lang === 'th'
                                    ? 'อบรมเสร็จสิ้นแล้ว บันทึกเวลาอบรม '
                                    : 'training completed. Credited training time: '
                                  : lang === 'th'
                                  ? 'สิ้นสุดแล้ว กรุณาตรวจสอบรายชื่อผู้เข้าร่วมและอนุมัติ'
                                  : 'has ended. Review the attendees and approve the training.'}
                                {n.type === 'training_completed' && (
                                  <span className="font-semibold text-emerald-700">
                                    {((n.creditedSeconds || 0) / 3600).toFixed(2)}{' '}
                                    {lang === 'th' ? 'ชั่วโมง' : 'hours'}
                                  </span>
                                )}
                              </div>
                              <div className="mt-2">
                                <div className="mb-1 font-semibold text-gray-600">
                                  {lang === 'th' ? 'รายชื่อผู้เข้าอบรม' : 'Attendee list'}
                                </div>
                                {n.attendees?.length ? (
                                  <div className="overflow-hidden rounded-lg border border-gray-200">
                                    <table className="w-full text-left text-[11px]">
                                      <thead className="bg-gray-50 text-gray-500">
                                        <tr>
                                          <th scope="col" className="w-12 px-2.5 py-1.5">
                                            {lang === 'th' ? 'ลำดับ' : 'No.'}
                                          </th>
                                          <th scope="col" className="px-2.5 py-1.5">
                                            {lang === 'th' ? 'ชื่อผู้เข้าอบรม' : 'Trainee name'}
                                          </th>
                                          <th scope="col" className="px-2.5 py-1.5">
                                            {t.position}
                                          </th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-gray-100">
                                        {n.attendees.map((attendee, index) => {
                                          const attendeeRecord =
                                            typeof attendee === 'string'
                                              ? {
                                                  name: attendee,
                                                  position:
                                                    users.find(
                                                      (user) => user.fullName === attendee
                                                    )?.position || '',
                                                }
                                              : attendee || {};
                                          return (
                                            <tr
                                              key={`${attendeeRecord.name || attendeeRecord.fullName}-${index}`}
                                            >
                                              <td className="px-2.5 py-1.5 text-gray-500">
                                                {index + 1}
                                              </td>
                                              <td className="px-2.5 py-1.5 text-gray-800">
                                                {attendeeRecord.name ||
                                                  attendeeRecord.fullName ||
                                                  ''}
                                              </td>
                                              <td className="px-2.5 py-1.5 text-gray-600">
                                                {attendeeRecord.position || '—'}
                                              </td>
                                            </tr>
                                          );
                                        })}
                                      </tbody>
                                    </table>
                                  </div>
                                ) : (
                                  <p className="text-xs text-gray-500">
                                    {lang === 'th'
                                      ? 'ไม่มีรายชื่อผู้เข้าอบรม'
                                      : 'No attendees listed'}
                                  </p>
                                )}
                              </div>
                              {n.approvalStatus === 'pending' ? (
                                <button
                                  type="button"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    handleApproveTraining(n);
                                  }}
                                  className="mt-2 px-3 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer"
                                >
                                  {lang === 'th' ? 'อนุมัติการอบรม' : 'Approve training'}
                                </button>
                              ) : (
                                <p className="mt-2 text-[11px] font-semibold text-emerald-700">
                                  {lang === 'th'
                                    ? `อนุมัติแล้วโดย ${n.approvedBy || ''}`
                                    : `Approved by ${n.approvedBy || ''}`}
                                </p>
                              )}
                            </div>
                          ) : (
                            <>
                              <div className="text-xs text-gray-900">
                                <span className="font-bold">{n.fromName}</span> mentioned you in{' '}
                                <span className="font-semibold text-[#4B89F3]">{n.sourceLabel}</span>
                              </div>
                              <p className="text-xs text-gray-600 mt-1">"{n.snippet}"</p>
                            </>
                          )}
                        </div>
                      </div>
                      <span className="text-[11px] text-gray-400 shrink-0">{n.time}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </main>
        )}
      </div>

      {/* ==================== MODAL: PROFILE POPUP ==================== */}
      {profileModalOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setProfileModalOpen(false);
          }}
        >
          <form
            onSubmit={handleSaveProfile}
            className="bg-white rounded-2xl max-w-3xl max-h-[90vh] overflow-y-auto w-full p-5 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#DDF2D1] text-[#2D4A22] flex items-center justify-center font-bold text-sm">
                  {currentUser.fullName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900">{t.profileTitle}</h3>
                  <p className="text-[11px] text-gray-500">{t.profileDesc}</p>
                </div>
              </div>
              <button type="button" onClick={() => setProfileModalOpen(false)}>
                <X className="w-4 h-4 text-gray-400" />
              </button>
            </div>

            <section className="rounded-xl border border-blue-100 bg-blue-50/40 p-4 space-y-3">
              {attendanceTrackingError && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
                  {attendanceTrackingError}
                </p>
              )}
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-gray-900">{t.trainingDashboard}</h4>
                <span className="text-[11px] text-gray-500">
                  {currentUser.position} · {currentUser.course || 'OC'}
                </span>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
                <div className="rounded-lg bg-white border border-gray-100 p-3">
                  <div className="text-[11px] text-gray-500">{t.approvedHours}</div>
                  <div className="mt-1 text-lg font-bold text-emerald-700">
                    {approvedTrainingHours.toFixed(1)}{' '}
                    <span className="text-xs font-medium">{t.hoursUnit}</span>
                  </div>
                </div>
                <div className="rounded-lg bg-white border border-blue-100 p-3">
                  <div className="text-[11px] text-gray-500">{t.actualTrackedHours}</div>
                  <div className="mt-1 text-lg font-bold text-blue-700">
                    {actualTrackedTrainingHours.toFixed(1)}{' '}
                    <span className="text-xs font-medium">{t.hoursUnit}</span>
                  </div>
                </div>
                <div className="rounded-lg bg-white border border-gray-100 p-3">
                  <div className="text-[11px] text-gray-500">{t.pendingHours}</div>
                  <div className="mt-1 text-lg font-bold text-amber-700">
                    {pendingTrainingHours.toFixed(1)}{' '}
                    <span className="text-xs font-medium">{t.hoursUnit}</span>
                  </div>
                </div>
                <div className="rounded-lg bg-white border border-gray-100 p-3">
                  <div className="text-[11px] text-gray-500">{t.approvedSessions}</div>
                  <div className="mt-1 text-lg font-bold text-gray-900">
                    {approvedTrainingSessions.length}
                  </div>
                </div>
                <div className="rounded-lg bg-white border border-gray-100 p-3">
                  <div className="text-[11px] text-gray-500">{t.pendingApproval}</div>
                  <div className="mt-1 text-lg font-bold text-amber-700">
                    {pendingTrainingSessions.length}
                  </div>
                </div>
                <div className="rounded-lg bg-white border border-gray-100 p-3">
                  <div className="text-[11px] text-gray-500">{t.completedModules}</div>
                  <div className="mt-1 text-lg font-bold text-[#4B89F3]">
                    {completedTrainingModules}
                  </div>
                </div>
              </div>
              <p className="text-[11px] leading-relaxed text-gray-500">
                {t.trainingHoursBasis}
              </p>
              <div>
                <h5 className="text-xs font-bold text-gray-800 mb-2">{t.trainingHistory}</h5>
                {myTrainingSessions.length === 0 ? (
                  <p className="rounded-lg bg-white px-3 py-4 text-center text-xs text-gray-400">
                    {t.trainingRecordEmpty}
                  </p>
                ) : (
                  <div className="max-h-52 overflow-y-auto space-y-2">
                    {myTrainingSessions.slice(0, 8).map((post) => {
                      const statusLabel =
                        post.approvalStatus === 'approved'
                          ? t.statusApproved
                          : post.approvalStatus === 'pending'
                          ? t.statusPending
                          : t.statusScheduled;
                      const statusClass =
                        post.approvalStatus === 'approved'
                          ? 'bg-emerald-50 text-emerald-700'
                          : post.approvalStatus === 'pending'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-gray-100 text-gray-600';

                      return (
                        <div
                          key={post.id}
                          className="rounded-lg bg-white border border-gray-100 px-3 py-2.5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-gray-900 break-words">
                                {post.subject || post.content || 'Training'}
                              </div>
                              <div className="mt-1 text-[11px] text-gray-500">
                                {post.date || '-'} · {post.timeRange || '-'} · {post.course || 'OC'}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-[11px] text-gray-600">
                                {getTrainingDurationHours(post).toFixed(1)} {t.hoursUnit}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusClass}`}
                              >
                                {statusLabel}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              <div>
                <h5 className="text-xs font-bold text-gray-800 mb-2">
                  {t.actualSessionHistory}
                </h5>
                {trackedTrainingSessions.length === 0 ? (
                  <p className="rounded-lg bg-white px-3 py-4 text-center text-xs text-gray-400">
                    {t.noTrackedTrainingSessions}
                  </p>
                ) : (
                  <div className="max-h-52 overflow-y-auto space-y-2">
                    {trackedTrainingSessions.slice(0, 8).map((session) => {
                      const statusLabel =
                        session.status === 'completed'
                          ? t.sessionStatusCompleted
                          : session.status === 'paused'
                          ? t.sessionStatusPaused
                          : session.status === 'active'
                          ? t.sessionStatusActive
                          : t.sessionStatusIncomplete;
                      const statusClass =
                        session.status === 'completed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : session.status === 'paused'
                          ? 'bg-amber-50 text-amber-700'
                          : session.status === 'active'
                          ? 'bg-blue-50 text-blue-700'
                          : 'bg-gray-100 text-gray-600';
                      const startedAt = new Date(session.startedAt * 1000).toLocaleString(
                        lang === 'th' ? 'th-TH' : 'en-US',
                        { dateStyle: 'short', timeStyle: 'short' }
                      );

                      return (
                        <div
                          key={session.id}
                          className="rounded-lg bg-white border border-gray-100 px-3 py-2.5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-gray-900 break-words">
                                {session.meetingTitle}
                              </div>
                              <div className="mt-1 text-[11px] text-gray-500">
                                {startedAt} · {session.course}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-[11px] text-gray-600">
                                {(session.creditedSeconds / 3600).toFixed(2)} {t.hoursUnit}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusClass}`}
                              >
                                {statusLabel}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">{t.empIdLabel}</label>
                <input
                  type="text"
                  required
                  value={profEmpId}
                  onChange={(e) => setProfEmpId(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">{t.fullName}</label>
                <input
                  type="text"
                  required
                  value={profName}
                  onChange={(e) => setProfName(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">{t.phone}</label>
                  <input
                    type="text"
                    value={profPhone}
                    onChange={(e) => setProfPhone(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">{t.position}</label>
                  <input
                    type="text"
                    value={/^\d{3}$/.test(profEmpId.trim()) ? 'Caddie' : profPosition}
                    disabled={/^\d{3}$/.test(profEmpId.trim())}
                    onChange={(e) => setProfPosition(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 disabled:bg-gray-100"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">{t.passwordLabel}</label>
                <input
                  type="text"
                  required
                  value={profPassword}
                  onChange={(e) => setProfPassword(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2"
                />
              </div>
            </div>

            <div className="pt-3 flex items-center justify-between">
              <button
                type="button"
                onClick={handleLogout}
                className="text-xs text-rose-600 hover:bg-rose-50 px-3 py-2 rounded-lg font-semibold flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" /> {t.logout}
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setProfileModalOpen(false)}
                  className="px-3 py-1.5 text-xs border border-[#D5D5D5] rounded-lg text-gray-600"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs bg-[#4B89F3] text-white rounded-lg font-semibold"
                >
                  {t.saveChanges}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL: EDIT HOME POST (WITH CALENDAR & CLOCK DROPDOWNS) ==================== */}
      {editingPost && (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setEditingPost(null);
          }}
        >
          <form
            onSubmit={handleSaveEditedPost}
            className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-xl space-y-3"
          >
            <div className="flex justify-between items-center pb-2.5">
              <h3 className="text-sm font-bold text-gray-900">
                {editingPost.type === 'meeting'
                  ? lang === 'th'
                    ? 'แก้ไขโพสต์ประชุม'
                    : 'Edit Meeting Post'
                  : lang === 'th'
                  ? 'แก้ไขโพสต์'
                  : 'Edit Post'}
              </h3>
              <button type="button" onClick={() => setEditingPost(null)}>
                <X className="w-4 h-4 text-gray-400" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={editingPost.subject || ''}
                onChange={(e) => setEditingPost({ ...editingPost, subject: e.target.value })}
                placeholder="Subject"
                className="sm:col-span-2 text-xs border border-gray-200 rounded-lg p-2.5"
              />
              <DearInputDropdown
                value={editingPost.dear || ''}
                onChange={(val) => setEditingPost({ ...editingPost, dear: val })}
                users={users}
                departments={departments}
                lang={lang}
              />
            </div>
            <textarea
              rows={4}
              value={editingPost.content}
              onChange={(e) => setEditingPost({ ...editingPost, content: e.target.value })}
              className="w-full text-xs border border-gray-200 rounded-lg p-2.5"
            />
            {editingPost.type === 'meeting' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  value={editingPost.platform || 'Google Meet'}
                  onChange={(event) =>
                    setEditingPost({ ...editingPost, platform: event.target.value })
                  }
                  className="text-xs border border-emerald-200 rounded-lg bg-white p-2"
                >
                  <option value="Google Meet">Google Meet</option>
                  <option value="Zoom">Zoom</option>
                  <option value="Microsoft Teams">Microsoft Teams</option>
                </select>
                <input
                  type="url"
                  required
                  value={editingPost.meetLink || ''}
                  onChange={(event) =>
                    setEditingPost({ ...editingPost, meetLink: event.target.value })
                  }
                  placeholder="https://meet.google.com/..."
                  className="sm:col-span-2 text-xs border border-emerald-200 rounded-lg p-2"
                />
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <DatePickerDropdown
                value={editingPost.date || ''}
                onChange={(val) => setEditingPost({ ...editingPost, date: val })}
                placeholder={t.selectDate}
                lang={lang}
              />
              <TimeRangePickerDropdown
                value={editingPost.timeRange || ''}
                onChange={(val) => setEditingPost({ ...editingPost, timeRange: val })}
                placeholder={t.selectTime}
                lang={lang}
              />
              <input
                type="text"
                placeholder="Location"
                value={editingPost.location || ''}
                onChange={(e) => setEditingPost({ ...editingPost, location: e.target.value })}
                className="text-xs border border-gray-200 rounded-lg p-2"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingPost(null)}
                className="px-3 py-1.5 text-xs border border-[#D5D5D5] rounded-lg"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs bg-[#4B89F3] text-white rounded-lg font-semibold"
              >
                {t.saveChanges}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL: EDIT MEETING POST (WITH CALENDAR & CLOCK DROPDOWNS) ==================== */}
      {editingMeeting && (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setEditingMeeting(null);
          }}
        >
          <form
            onSubmit={handleSaveEditedMeeting}
            className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-xl space-y-3"
          >
            <div className="flex justify-between items-center pb-2.5">
              <h3 className="text-sm font-bold text-gray-900">Edit Online Meeting</h3>
              <button type="button" onClick={() => setEditingMeeting(null)}>
                <X className="w-4 h-4 text-gray-400" />
              </button>
            </div>
            <input
              type="text"
              required
              value={editingMeeting.subject}
              onChange={(e) => setEditingMeeting({ ...editingMeeting, subject: e.target.value })}
              className="w-full text-xs border border-gray-200 rounded-lg p-2.5"
            />
            <input
              type="url"
              required
              value={editingMeeting.meetLink}
              onChange={(e) => setEditingMeeting({ ...editingMeeting, meetLink: e.target.value })}
              className="w-full text-xs border border-gray-200 rounded-lg p-2.5"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <DatePickerDropdown
                value={editingMeeting.date || ''}
                onChange={(val) => setEditingMeeting({ ...editingMeeting, date: val })}
                placeholder={t.selectDate}
                lang={lang}
              />
              <TimeRangePickerDropdown
                value={editingMeeting.timeRange || ''}
                onChange={(val) => setEditingMeeting({ ...editingMeeting, timeRange: val })}
                placeholder={t.selectTime}
                lang={lang}
              />
            </div>
            <textarea
              rows={3}
              value={editingMeeting.content}
              onChange={(e) => setEditingMeeting({ ...editingMeeting, content: e.target.value })}
              className="w-full text-xs border border-gray-200 rounded-lg p-2.5"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingMeeting(null)}
                className="px-3 py-1.5 text-xs border border-[#D5D5D5] rounded-lg"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs bg-emerald-600 text-white rounded-lg font-semibold"
              >
                {t.saveChanges}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL: CREATE / EDIT E-LEARNING COURSE CARD ==================== */}
      {collectionModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeCollectionModal();
          }}
        >
          <form
            onSubmit={handleSaveCollection}
            className="max-h-[92vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900">
                {editingCollection
                  ? lang === 'th'
                    ? 'แก้ไขการ์ดหัวข้อ'
                    : 'Edit course card'
                  : lang === 'th'
                  ? 'สร้างการ์ดหัวข้อ'
                  : 'Create course card'}
              </h3>
              <button type="button" onClick={closeCollectionModal}>
                <X className="h-4 w-4 text-gray-400" />
              </button>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-gray-700">
                {lang === 'th' ? 'ชื่อหัวข้อ *' : 'Course title *'}
              </label>
              <input
                type="text"
                required
                value={collectionTitle}
                onChange={(event) => setCollectionTitle(event.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-xs focus:border-[#4B89F3] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-gray-700">
                {lang === 'th' ? 'คำอธิบาย' : 'Description'}
              </label>
              <textarea
                rows={2}
                value={collectionDescription}
                onChange={(event) => setCollectionDescription(event.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-xs focus:border-[#4B89F3] focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-gray-700">
                {lang === 'th' ? 'ภาพประกอบบนการ์ด' : 'Card cover image'}
              </label>
              <div className="h-40 overflow-hidden rounded-xl border border-gray-200">
                <TrainingCollectionCover
                  fileStorageId={collectionImageStorageId}
                  title={collectionTitle}
                />
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                <ImageIcon className="h-4 w-4 text-[#4B89F3]" />
                {collectionImageBusy
                  ? lang === 'th'
                    ? 'กำลังอัปโหลด...'
                    : 'Uploading...'
                  : lang === 'th'
                  ? 'เลือกรูปภาพ'
                  : 'Choose image'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadCollectionImage}
                  disabled={collectionImageBusy}
                  className="hidden"
                />
              </label>
              {collectionImageStorageId && (
                <button
                  type="button"
                  onClick={() => {
                    if (collectionImageStorageId !== editingCollection?.imageStorageId) {
                      deleteTrainingFile(collectionImageStorageId).catch((error) =>
                        console.error('Could not remove the e-learning card image:', error)
                      );
                    }
                    setCollectionImageStorageId('');
                  }}
                  className="ml-2 text-xs font-medium text-rose-600 hover:underline"
                >
                  {lang === 'th' ? 'นำรูปออก' : 'Remove image'}
                </button>
              )}
              {collectionImageError && (
                <p className="text-xs text-rose-600">{collectionImageError}</p>
              )}
            </div>

            <div className="space-y-2 rounded-xl border border-gray-200 bg-gray-50 p-3">
              <label className="block text-xs font-semibold text-gray-700">
                {lang === 'th' ? 'ผู้ที่เห็นการ์ดหัวข้อนี้' : 'Who can see this course?'}
              </label>
              <select
                value={collectionVisType}
                onChange={(event) => setCollectionVisType(event.target.value)}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-700 focus:border-[#4B89F3] focus:outline-none"
              >
                <option value="all">{t.visEveryone}</option>
                <option value="specific">
                  {lang === 'th' ? 'เลือกพนักงาน' : 'Select employees'}
                </option>
              </select>
              {collectionVisType === 'specific' && (
                <MultiSelectDropdown
                  options={users.map((user) => ({
                    value: user.id,
                    label: user.fullName,
                    description: `ID: ${user.empId} • ${user.position || ''}`,
                  }))}
                  value={collectionAllowedIds}
                  onChange={setCollectionAllowedIds}
                  placeholder={
                    lang === 'th' ? 'เลือกผู้ที่มีสิทธิ์เห็น' : 'Choose who can view'
                  }
                  lang={lang}
                />
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-gray-100 pt-3">
              <button
                type="button"
                onClick={closeCollectionModal}
                className="rounded-lg border border-gray-200 px-3.5 py-2 text-xs text-gray-600 hover:bg-gray-50"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={collectionImageBusy}
                className="rounded-lg bg-[#4B89F3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3A78E2] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {editingCollection
                  ? t.saveChanges
                  : lang === 'th'
                  ? 'สร้างการ์ด'
                  : t.create}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL: CREATE / EDIT E-LEARNING LESSON + QUIZ BUILDER ==================== */}
      {chapterModalOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setChapterModalOpen(false);
          }}
        >
          <form
            onSubmit={handleSaveChapter}
            className="bg-white rounded-2xl max-w-2xl w-full p-5 shadow-xl max-h-[92vh] flex flex-col space-y-3"
          >
            <div className="flex justify-between items-center pb-2.5">
              <h3 className="text-sm font-bold text-gray-900">
                {editingChapter ? t.editChapterBtn : t.createChapterBtn}
              </h3>
              <button type="button" onClick={() => setChapterModalOpen(false)}>
                <X className="w-4 h-4 text-gray-400" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 space-y-3.5 pr-1 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  {lang === 'th' ? 'ชื่อบทเรียน *' : 'Lesson title *'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={
                    lang === 'th' ? 'เช่น ความปลอดภัยในสนามกอล์ฟ' : 'e.g., Golf Course Safety Rules'
                  }
                  value={chapTitle}
                  onChange={(e) => setChapTitle(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg p-2.5"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  {t.chapterTrainingHours}
                </label>
                <select
                  value={chapTrainingHours}
                  onChange={(event) => setChapTrainingHours(event.target.value)}
                  className="w-full border border-gray-200 rounded-lg bg-white p-2.5"
                >
                  <option value="">{t.chapterNoTrainingHours}</option>
                  {[0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4].map((hours) => (
                    <option key={hours} value={hours}>
                      {hours} {t.hoursUnit}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Lesson Content *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Enter lesson content for caddies..."
                  value={chapDesc}
                  onChange={(e) => setChapDesc(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg p-2.5"
                />
              </div>

              <div className="p-3.5 rounded-xl border border-blue-200/80 bg-blue-50/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block font-bold text-gray-800">
                    {lang === 'th'
                      ? 'วิดีโอและเอกสารประกอบการอบรม'
                      : 'Training Videos and Materials'}
                  </label>
                  <div className="inline-flex rounded-lg bg-white border border-gray-200 p-0.5 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => {
                        setChapAttachTab('upload');
                        setChapAttachError('');
                      }}
                      className={`px-2.5 py-1 rounded-md flex items-center gap-1 cursor-pointer transition ${
                        chapAttachTab === 'upload'
                          ? 'bg-[#4B89F3] text-white'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <Upload className="w-3 h-3" />
                      <span>{lang === 'th' ? 'อัปโหลดไฟล์' : 'Upload File'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setChapAttachTab('google');
                        setChapAttachError('');
                      }}
                      className={`px-2.5 py-1 rounded-md flex items-center gap-1 cursor-pointer transition ${
                        chapAttachTab === 'google'
                          ? 'bg-[#4B89F3] text-white'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <Globe className="w-3 h-3" />
                      <span>{lang === 'th' ? 'ลิงก์ Google / เว็บ' : 'Google / Web Link'}</span>
                    </button>
                  </div>
                </div>

                {chapAttachTab === 'upload' ? (
                  <div className="space-y-1.5">
                    <label className="flex flex-col items-center justify-center border-2 border-dashed border-blue-200 hover:border-[#4B89F3] bg-white rounded-xl p-4 cursor-pointer transition text-center">
                      <Upload className="w-5 h-5 text-[#4B89F3] mb-1" />
                      <span className="text-xs font-semibold text-gray-800">
                        {chapUploadBusy
                          ? lang === 'th'
                            ? 'กำลังบันทึกไฟล์...'
                            : 'Saving files...'
                          : lang === 'th'
                          ? 'คลิกเพื่อเลือกไฟล์ (เลือกได้หลายไฟล์)'
                          : 'Click to select files (multiple supported)'}
                      </span>
                      <span className="text-[11px] text-gray-500 mt-0.5">
                        PDF, Word, Excel, PowerPoint, Text, Image, and video (.mp4, .webm, .mov)
                      </span>
                      <input
                        type="file"
                        multiple
                        accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.txt,.md,.png,.jpg,.jpeg,.webp,.gif,.mp4,.m4v,.mov,.webm,.ogv,.ogg,video/*"
                        onChange={handleUploadChapterFiles}
                        disabled={chapUploadBusy}
                        className="hidden"
                      />
                    </label>
                  </div>
                ) : (
                  <div className="space-y-2 bg-white p-3 rounded-xl border border-gray-200">
                    <input
                      type="text"
                      placeholder={
                        lang === 'th'
                          ? 'ชื่อเอกสาร (ไม่บังคับ) เช่น คู่มือแคดดี้ Google Docs'
                          : 'Display title (optional), e.g. Training Sheet'
                      }
                      value={chapLinkTitle}
                      onChange={(e) => setChapLinkTitle(e.target.value)}
                      className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#4B89F3]"
                    />
                    <div className="flex gap-2">
                      <input
                        type="url"
                        placeholder="https://docs.google.com/document/d/... หรือ sheets / presentation / drive"
                        value={chapLinkInput}
                        onChange={(e) => setChapLinkInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddChapterLink();
                          }
                        }}
                        className="flex-1 text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#4B89F3]"
                      />
                      <button
                        type="button"
                        onClick={handleAddChapterLink}
                        className="px-3.5 py-2 rounded-lg bg-[#4B89F3] hover:bg-[#3A78E2] text-white text-xs font-semibold shrink-0 cursor-pointer"
                      >
                        + {lang === 'th' ? 'เพิ่มลิงก์' : 'Add Link'}
                      </button>
                    </div>
                    <p className="text-[11px] text-gray-500">
                      {lang === 'th'
                        ? 'รองรับ Google Docs, Google Sheets, Google Slides, Google Forms, Google Drive และลิงก์ PDF/YouTube (แนะนำให้ตั้งสิทธิ์แชร์ใน Google เป็น "ทุกคนที่มีลิงก์ดูได้")'
                        : 'Supports Google Docs, Sheets, Slides, Forms, Drive, PDF URLs, and YouTube. Set Google sharing to "Anyone with the link can view".'}
                    </p>
                  </div>
                )}

                {chapAttachError && (
                  <div className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">
                    {chapAttachError}
                  </div>
                )}

                {chapAttachments.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-gray-600">
                      {lang === 'th' ? `ไฟล์และลิงก์ที่แนบไว้ (${chapAttachments.length})` : `Attached Materials (${chapAttachments.length})`}
                    </div>
                    {chapAttachments.map((att) => (
                      <div
                        key={att.id}
                        className="flex items-center justify-between gap-2 bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {att.sourceType === 'link' ? (
                            <Globe className="w-3.5 h-3.5 text-[#4B89F3] shrink-0" />
                          ) : (
                            <FileText className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                          )}
                          <span className="font-medium text-gray-800 truncate">{att.name}</span>
                          {att.size > 0 && (
                            <span className="text-[10px] text-gray-400 shrink-0">
                              ({formatFileSize(att.size)})
                            </span>
                          )}
                          {att.sourceType === 'placeholder' && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                              Sample
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveChapterAttachment(att)}
                          className="p-1 text-gray-400 hover:text-rose-600 rounded cursor-pointer shrink-0"
                          title={lang === 'th' ? 'ลบรายการนี้' : 'Remove'}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Access Control */}
              <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 space-y-2">
                <label className="block font-bold text-gray-800">
                  {lang === 'th' ? 'ผู้ที่เห็นบทเรียนนี้' : 'Who can view this lesson?'}
                </label>
                <select
                  value={chapVisType}
                  onChange={(event) => setChapVisType(event.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-700 focus:border-[#4B89F3] focus:outline-none"
                >
                  <option value="all">{t.visEveryone}</option>
                  <option value="specific">
                    {lang === 'th' ? 'เลือกพนักงาน' : 'Select employees'}
                  </option>
                </select>

                {chapVisType === 'specific' && (
                  <MultiSelectDropdown
                    options={users.map((user) => ({
                      value: user.id,
                      label: user.fullName,
                      description: `ID: ${user.empId} • ${user.position || ''}`,
                    }))}
                    value={chapAllowedIds}
                    onChange={setChapAllowedIds}
                    placeholder={
                      lang === 'th' ? 'เลือกผู้ที่มีสิทธิ์เห็น' : 'Choose who can view'
                    }
                    lang={lang}
                  />
                )}
              </div>

              {/* Post-Test Quiz Builder */}
              <div className="p-3.5 bg-purple-50/40 rounded-xl border border-purple-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-purple-900 flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-purple-600" />
                      {lang === 'th'
                        ? 'แบบทดสอบท้ายบทเรียน'
                        : 'Lesson Post-Test Quiz'}
                    </div>
                    <div className="text-[11px] text-purple-700">
                      {lang === 'th'
                        ? 'ผู้เรียนต้องสอบผ่านเพื่อบันทึกสถานะเรียนจบบทนี้'
                        : 'Learners must pass this quiz to complete the lesson.'}
                    </div>
                  </div>

                  <select
                    value={chapHasQuiz ? 'yes' : 'no'}
                    onChange={(event) => {
                      const enabled = event.target.value === 'yes';
                      setChapHasQuiz(enabled);
                      if (enabled && chapQuestions.length === 0) {
                        setChapQuestions([
                          {
                            id: `q-${Date.now()}`,
                            question: '',
                            options: ['', '', '', ''],
                            correctIndex: 0,
                          },
                        ]);
                      }
                    }}
                    className="rounded-lg border border-purple-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700"
                  >
                    <option value="yes">{t.chapterHasQuiz}</option>
                    <option value="no">{t.chapterNoQuiz}</option>
                  </select>
                </div>

                {chapHasQuiz && (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold text-gray-700">
                        Passing Score %:
                      </span>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        value={chapPassingScore}
                        onChange={(e) => setChapPassingScore(e.target.value)}
                        className="w-16 border border-gray-300 rounded px-2 py-1 text-center bg-white"
                      />
                    </div>
                    {chapQuestions.map((q, qIdx) => (
                      <div
                        key={q.id}
                        className="bg-white p-3 rounded-xl border border-purple-100 space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-purple-800">
                            Question {qIdx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setChapQuestions(chapQuestions.filter((item) => item.id !== q.id))
                            }
                            className="text-rose-500 hover:underline text-[11px]"
                          >
                            Remove
                          </button>
                        </div>
                        <input
                          type="text"
                          placeholder="Enter quiz question..."
                          value={q.question}
                          onChange={(e) =>
                            setChapQuestions(
                              chapQuestions.map((item) =>
                                item.id === q.id ? { ...item, question: e.target.value } : item
                              )
                            )
                          }
                          className="w-full border border-gray-200 rounded-lg p-2"
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt, optIdx) => (
                            <div key={optIdx} className="flex items-center gap-1.5">
                              <input
                                type="radio"
                                name={`correct-${q.id}`}
                                checked={q.correctIndex === optIdx}
                                onChange={() =>
                                  setChapQuestions(
                                    chapQuestions.map((item) =>
                                      item.id === q.id
                                        ? { ...item, correctIndex: optIdx }
                                        : item
                                    )
                                  )
                                }
                                title="Mark as correct answer"
                              />
                              <input
                                type="text"
                                placeholder={`Choice ${String.fromCharCode(65 + optIdx)}`}
                                value={opt}
                                onChange={(e) => {
                                  const updatedOpts = [...q.options];
                                  updatedOpts[optIdx] = e.target.value;
                                  setChapQuestions(
                                    chapQuestions.map((item) =>
                                      item.id === q.id
                                        ? { ...item, options: updatedOpts }
                                        : item
                                    )
                                  );
                                }}
                                className="flex-1 border border-gray-200 rounded-lg px-2.5 py-1.5"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() =>
                        setChapQuestions([
                          ...chapQuestions,
                          {
                            id: `q-${Date.now()}`,
                            question: '',
                            options: ['', '', '', ''],
                            correctIndex: 0,
                          },
                        ])
                      }
                      className="bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-semibold px-3 py-1.5 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Quiz Question
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="pt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setChapterModalOpen(false)}
                className="px-3 py-1.5 text-xs border border-[#D5D5D5] rounded-lg"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs bg-[#4B89F3] text-white rounded-lg font-semibold"
              >
                {t.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL: STUDY CHAPTER & TAKE QUIZ ==================== */}
      {readingChapter && (
        <div className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#f6f7fa]">
          <header className="flex shrink-0 items-center justify-between gap-4 border-b border-gray-200 bg-white px-5 py-4 sm:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <span className="shrink-0 rounded-full bg-rose-50 px-3 py-1 text-[11px] font-bold text-rose-600">
                E-learning
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-gray-500">
                  {studyStep === 'lesson'
                    ? lang === 'th' ? 'บทเรียน' : 'Lesson'
                    : studyStep === 'quiz'
                    ? lang === 'th' ? 'แบบทดสอบท้ายบท' : 'Post-Test Quiz'
                    : lang === 'th' ? 'ผลแบบทดสอบ' : 'Quiz Result'}
                </p>
                <h1 className="truncate text-base font-bold text-gray-900 sm:text-lg">
                  {formatLessonTitle(readingChapter.title)}
                </h1>
              </div>
            </div>
            <button
              type="button"
              onClick={closeStudyChapter}
              aria-label={lang === 'th' ? 'ปิดบทเรียน' : 'Close lesson'}
              className="shrink-0 rounded-lg border border-gray-200 p-2 text-gray-500 hover:bg-gray-50"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            {/* STEP 1: LESSON CONTENT */}
            {studyStep === 'lesson' && (
              <>
                <TrainingDocumentViewer
                  key={readingChapter.id}
                  chapter={currentReadingChapter}
                  lang={lang}
                  lockedVideoIds={lockedVideoIds}
                  watchedVideoIds={watchedVideoIds}
                  studyLayout
                  onVideoWatched={(videoId) =>
                    handleMarkVideoWatched(readingChapter.id, videoId)
                  }
                />

                <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-gray-200 bg-white px-5 py-3.5 sm:px-8">
                  <span className="text-xs text-gray-500">
                    {readingChapter.quizQuestions?.length > 0
                      ? lang === 'th'
                        ? `แบบทดสอบ ${readingChapter.quizQuestions.length} ข้อ (ผ่าน ${readingChapter.passingScore || 70}%)`
                        : `${readingChapter.quizQuestions.length} quiz questions (Pass: ${readingChapter.passingScore || 70}%)`
                      : t.chapterNoQuiz}
                  </span>

                  {readingChapter.quizQuestions?.length > 0 ? (
                    <button
                      onClick={() => setStudyStep('quiz')}
                      className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold px-4 py-2 rounded-xl flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <Award className="w-4 h-4" /> {t.takeQuizBtn} →
                    </button>
                  ) : (
                    <button
                      onClick={() => handleMarkChapterComplete(readingChapter.id, 100)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2 rounded-xl flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <Check className="w-4 h-4" /> {t.markCompleteBtn}
                    </button>
                  )}
                </div>
              </>
            )}

            {/* STEP 2: TAKE QUIZ */}
            {studyStep === 'quiz' && (
              <>
                <div className="p-6 overflow-y-auto flex-1 space-y-5">
                  {readingChapter.quizQuestions.map((q, idx) => (
                    <div
                      key={q.id}
                      className="p-4 rounded-xl border border-gray-200 bg-gray-50/40 space-y-2.5"
                    >
                      <div className="text-xs font-bold text-gray-900">
                        {idx + 1}. {q.question}
                      </div>
                      <div className="space-y-1.5">
                        {q.options.map((opt, oIdx) => {
                          if (!opt.trim()) return null;
                          const selected = quizAnswers[q.id] === oIdx;
                          return (
                            <label
                              key={oIdx}
                              onClick={() => setQuizAnswers({ ...quizAnswers, [q.id]: oIdx })}
                              className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition ${
                                selected
                                  ? 'border-[#4B89F3] bg-blue-50/60 font-semibold text-gray-900'
                                  : 'border-gray-200 bg-white hover:bg-gray-50 text-gray-700'
                              }`}
                            >
                              <input
                                type="radio"
                                checked={selected}
                                onChange={() => setQuizAnswers({ ...quizAnswers, [q.id]: oIdx })}
                              />
                              <span>
                                {String.fromCharCode(65 + oIdx)}. {opt}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="px-5 py-3.5 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
                  <button
                    onClick={() => setStudyStep('lesson')}
                    className="text-xs text-gray-600 hover:underline"
                  >
                    ← Back to Lesson
                  </button>
                  <button
                    onClick={handleSubmitChapterQuiz}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" /> {t.submitQuizBtn}
                  </button>
                </div>
              </>
            )}

            {/* STEP 3: QUIZ RESULT */}
            {studyStep === 'result' && quizResult && (
              <>
                <div className="p-6 overflow-y-auto flex-1 space-y-4">
                  <div
                    className={`p-5 rounded-2xl border text-center space-y-1.5 ${
                      quizResult.passed
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-rose-50 border-rose-200 text-rose-900'
                    }`}
                  >
                    <div className="text-2xl font-extrabold">
                      {quizResult.pct}% ({quizResult.correctCount} / {quizResult.total})
                    </div>
                    <div className="text-xs font-bold">
                      {quizResult.passed ? `✓ ${t.quizPassed}` : t.quizFailed}
                    </div>
                  </div>

                  {/* Answer Review */}
                  <div className="space-y-2.5">
                    {readingChapter.quizQuestions.map((q, idx) => {
                      const userChoice = quizAnswers[q.id];
                      const isCorrect = userChoice === q.correctIndex;
                      return (
                        <div
                          key={q.id}
                          className={`p-3 rounded-xl border text-xs ${
                            isCorrect
                              ? 'border-emerald-200 bg-emerald-50/30'
                              : 'border-rose-200 bg-rose-50/30'
                          }`}
                        >
                          <div className="font-bold text-gray-900">
                            {idx + 1}. {q.question}
                          </div>
                          <div className="mt-1 text-[11px]">
                            Your answer:{' '}
                            <span className={isCorrect ? 'text-emerald-700 font-bold' : 'text-rose-600 font-bold'}>
                              {typeof userChoice === 'number' ? q.options[userChoice] : 'Not answered'}
                            </span>
                          </div>
                          {!isCorrect && (
                            <div className="text-[11px] text-emerald-700 font-medium">
                              Correct answer: {q.options[q.correctIndex]}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="px-5 py-3.5 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
                  <button
                    onClick={() => {
                      setQuizAnswers({});
                      setQuizResult(null);
                      setStudyStep('lesson');
                    }}
                    className="text-xs text-gray-700 border border-gray-300 bg-white px-3.5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> {t.retakeQuizBtn}
                  </button>
                  <button
                    onClick={closeStudyChapter}
                    className="bg-[#4B89F3] text-white text-xs font-semibold px-5 py-2 rounded-xl cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ==================== MODAL: VIEW CADDIE COMPLETION & QUIZ SCORES ==================== */}
      {progressModalChapter && canManageTraining && (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setProgressModalChapter(null);
          }}
        >
          <div className="bg-white rounded-2xl max-w-2xl w-full p-5 shadow-xl space-y-4">
            <div className="flex justify-between items-center pb-2.5">
              <h3 className="text-sm font-bold text-gray-900">
                {lang === 'th' ? 'ผลแบบทดสอบ: ' : 'Quiz results: '}
                {formatLessonTitle(progressModalChapter.title)}
              </h3>
              <button type="button" onClick={() => setProgressModalChapter(null)}>
                <X className="w-4 h-4 text-gray-400" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-gray-500">
                {(progressModalChapter.completedByUserIds || []).length}{' '}
                {lang === 'th' ? 'คนผ่านแบบทดสอบ' : 'learners passed'}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleExportQuizResults(progressModalChapter, 'xlsx')}
                  className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                >
                  {lang === 'th' ? 'ส่งออก Excel' : 'Export Excel'}
                </button>
                <button
                  type="button"
                  onClick={() => handleExportQuizResults(progressModalChapter, 'csv')}
                  className="px-3 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-semibold"
                >
                  {lang === 'th' ? 'ส่งออก Google Sheets (CSV)' : 'Export for Google Sheets (CSV)'}
                </button>
              </div>
            </div>

            {quizExportError && (
              <p role="alert" className="text-xs text-rose-600">
                {quizExportError}
              </p>
            )}

            <div className="max-h-72 overflow-y-auto border border-gray-100 rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-gray-50 text-gray-500 sticky top-0">
                  <tr>
                    <th className="p-2.5 font-semibold">{lang === 'th' ? 'รหัส' : 'Employee ID'}</th>
                    <th className="p-2.5 font-semibold">{lang === 'th' ? 'ชื่อ' : 'Name'}</th>
                    <th className="p-2.5 font-semibold">{lang === 'th' ? 'แผนก' : 'Department'}</th>
                    <th className="p-2.5 font-semibold">{lang === 'th' ? 'สนาม' : 'Course'}</th>
                    <th className="p-2.5 font-semibold">{lang === 'th' ? 'คะแนน' : 'Score'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {users
                    .filter((user) =>
                      (progressModalChapter.completedByUserIds || []).includes(user.id)
                    )
                    .map((user) => {
                      const score = progressModalChapter.quizScores?.[user.id];
                      return (
                        <tr key={user.id}>
                          <td className="p-2.5">{user.empId}</td>
                          <td className="p-2.5 font-medium text-gray-800">{user.fullName}</td>
                          <td className="p-2.5">{user.position}</td>
                          <td className="p-2.5">{user.course}</td>
                          <td className="p-2.5 font-semibold text-emerald-700">
                            {typeof score === 'number'
                              ? `${score}%`
                              : lang === 'th'
                              ? 'ผ่าน'
                              : 'Passed'}
                          </td>
                        </tr>
                      );
                    })}
                  {(progressModalChapter.completedByUserIds || []).length === 0 && (
                    <tr>
                      <td colSpan="5" className="p-6 text-center text-gray-400">
                        {lang === 'th' ? 'ยังไม่มีผู้ผ่านแบบทดสอบ' : 'No passed results yet.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: CALENDAR DATE HIGHLIGHT (WITH CLOCK ICON DROPDOWN) ==================== */}
      {selectedDateKey && (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setSelectedDateKey(null);
          }}
        >
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-xl max-h-[calc(100dvh-2rem)] overflow-y-auto space-y-4">
            <div className="flex justify-between items-center pb-2.5">
              <h3 className="text-sm font-bold text-gray-900">
                Highlight Date: {selectedDateKey}
              </h3>
              <button onClick={() => setSelectedDateKey(null)}>
                <X className="w-4 h-4 text-gray-400" />
              </button>
            </div>

            {visibleHighlights.some((h) => h.dateKey === selectedDateKey) && (
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {visibleHighlights
                  .filter((h) => h.dateKey === selectedDateKey)
                  .map((hl) => {
                    const c = HIGHLIGHT_COLORS[hl.color] || HIGHLIGHT_COLORS.blue;
                    return (
                      <div
                        key={hl.id}
                        className={`p-3 rounded-xl border ${c.border} ${c.bg} flex items-start justify-between gap-2 text-xs`}
                      >
                        <div>
                          <div className={`font-bold ${c.text} flex items-center gap-1.5`}>
                            <span>{hl.title}</span>
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/80 text-gray-700 border border-gray-200">
                              ⛳ {hl.course || 'ALL'}
                            </span>
                          </div>
                          <div className="text-gray-700 text-[11px] mt-0.5">
                            {hl.time && `⏰ ${hl.time} • `}
                            {hl.detail}
                          </div>
                          <div className="text-[10px] text-gray-500 mt-0.5">
                            Visible to:{' '}
                            {hl.visibilityType === 'departments'
                              ? (hl.allowedDepartments || []).join(', ')
                              : hl.visibilityType}
                          </div>
                        </div>
                        {(currentUser.role === 'admin' || hl.createdBy === currentUser.fullName) && (
                          <button
                            onClick={() =>
                              setHighlights(highlights.filter((item) => item.id !== hl.id))
                            }
                            className="text-rose-600 hover:bg-white/60 p-1 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
              </div>
            )}

            <form
              onSubmit={handleAddHighlight}
              className="pt-3 space-y-3 text-xs"
            >
              <div className="font-bold text-gray-800">+ Add Highlight on this Date</div>
              <input
                type="text"
                required
                placeholder="Highlight Title / Event..."
                value={hlTitle}
                onChange={(e) => setHlTitle(e.target.value)}
                className="w-full border border-gray-200 rounded-lg p-2"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <TimeRangePickerDropdown
                  value={hlTime}
                  onChange={setHlTime}
                  placeholder={t.selectTime}
                  lang={lang}
                  portal
                />
                <input
                  type="text"
                  placeholder="Location / Details"
                  value={hlDetail}
                  onChange={(e) => setHlDetail(e.target.value)}
                  className="border border-gray-200 rounded-lg p-2"
                />
              </div>

              <div className="flex items-center gap-2">
                <span className="font-semibold text-gray-700">Highlight Color:</span>
                {Object.entries(HIGHLIGHT_COLORS).map(([key, val]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setHlColor(key)}
                    className={`w-6 h-6 rounded-full ${val.dot} flex items-center justify-center text-white cursor-pointer ${
                      hlColor === key ? 'ring-2 ring-offset-1 ring-gray-800' : ''
                    }`}
                  >
                    {hlColor === key && <Check className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </div>

              <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 space-y-2">
                <label className="block font-bold text-gray-800">
                  Who can see this highlight?
                </label>
                <select
                  value={hlVisType === 'departments' ? `department:${hlDepartment}` : hlVisType}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value.startsWith('department:')) {
                      setHlVisType('departments');
                      setHlDepartment(value.slice('department:'.length));
                    } else {
                      setHlVisType(value);
                      setHlDepartment('');
                    }
                  }}
                  className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs"
                >
                  <option value="all">{t.highlightEveryone}</option>
                  <option value="caddie">{t.highlightCaddies}</option>
                  <option value="staff">{t.highlightStaff}</option>
                  {departments.map((department) => (
                    <option key={department} value={`department:${department}`}>
                      {department}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedDateKey(null)}
                  className="px-3 py-1.5 border border-[#D5D5D5] rounded-lg"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#4B89F3] text-white rounded-lg font-semibold"
                >
                  {t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: ADD DEPARTMENT CHANNEL ==================== */}
      {addChannelOpen && canAddChannel && (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setAddChannelOpen(false);
              setNewChannelName('');
              setNewChannelVisType('all');
              setNewChannelAllowedDepts([]);
              setNewChannelAllowedUserIds([]);
            }
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!canAddChannel || !newChannelName.trim()) return;
              const id = `ch-${Date.now()}`;
              const newCh = {
                id,
                name: newChannelName.trim(),
                visibilityType: newChannelVisType,
                allowedDepartments:
                  newChannelVisType === 'departments' ? newChannelAllowedDepts : [],
                allowedUserIds:
                  newChannelVisType === 'users' ? newChannelAllowedUserIds : [],
              };
              setChannels([...channels, newCh]);
              setActiveChannel(id);
              setNewChannelName('');
              setNewChannelVisType('all');
              setNewChannelAllowedDepts([]);
              setNewChannelAllowedUserIds([]);
              setAddChannelOpen(false);
            }}
            className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900">{t.addChannelTitle}</h3>
              <button
                type="button"
                onClick={() => {
                  setAddChannelOpen(false);
                  setNewChannelName('');
                  setNewChannelVisType('all');
                  setNewChannelAllowedDepts([]);
                  setNewChannelAllowedUserIds([]);
                }}
              >
                <X className="w-4 h-4 text-gray-400" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                {lang === 'th' ? 'ชื่อห้องประกาศ / แผนก *' : 'Channel Name *'}
              </label>
              <input
                type="text"
                required
                placeholder={t.channelPlaceholder}
                value={newChannelName}
                onChange={(e) => setNewChannelName(e.target.value)}
                className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2.5 focus:outline-none focus:border-[#4B89F3]"
              />
            </div>

            {/* Channel Visibility Setting */}
            <div className="space-y-2 pt-1 border-t border-gray-100">
              <label className="block text-xs font-semibold text-gray-700">
                {t.channelVisLabel}
              </label>
              <select
                value={
                  newChannelVisType === 'departments'
                    ? `department:${newChannelAllowedDepts[0] || ''}`
                    : newChannelVisType
                }
                onChange={(event) => {
                  const value = event.target.value;
                  if (value.startsWith('department:')) {
                    setNewChannelVisType('departments');
                    setNewChannelAllowedDepts(
                      value.slice('department:'.length)
                        ? [value.slice('department:'.length)]
                        : []
                    );
                  } else {
                    setNewChannelVisType(value);
                    setNewChannelAllowedDepts([]);
                  }
                }}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-700 focus:outline-none focus:border-[#4B89F3]"
              >
                <option value="all">{t.visEveryone}</option>
                <optgroup label={t.visDept}>
                  <option value="department:" disabled>
                    {lang === 'th' ? 'เลือกแผนก' : 'Select department'}
                  </option>
                  {channelDepartmentOptions.map((dept) => (
                    <option key={dept} value={`department:${dept}`}>
                      {dept}
                    </option>
                  ))}
                </optgroup>
                <option value="users">{t.visUsers}</option>
              </select>

              {newChannelVisType === 'users' && (
                <div className="p-2.5 rounded-lg border border-blue-200 bg-blue-50/30 space-y-2 mt-2">
                  <div className="text-[11px] font-semibold text-gray-700">
                    {t.selectUsersHelp}
                  </div>
                  <div className="grid grid-cols-1 gap-1 max-h-36 overflow-y-auto">
                    {users.map((u) => {
                      const checked = newChannelAllowedUserIds.includes(u.id);
                      return (
                        <label
                          key={u.id}
                          className="flex items-center gap-2 text-xs text-gray-700 p-1.5 rounded hover:bg-white cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              if (checked) {
                                setNewChannelAllowedUserIds(
                                  newChannelAllowedUserIds.filter((id) => id !== u.id)
                                );
                              } else {
                                setNewChannelAllowedUserIds([...newChannelAllowedUserIds, u.id]);
                              }
                            }}
                            className="rounded text-[#4B89F3]"
                          />
                          <span>{u.fullName}</span>
                          <span className="text-[10px] text-gray-400">
                            (ID: {u.empId} • {u.position})
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => {
                  setAddChannelOpen(false);
                  setNewChannelName('');
                  setNewChannelVisType('all');
                  setNewChannelAllowedDepts([]);
                  setNewChannelAllowedUserIds([]);
                }}
                className="px-3.5 py-1.5 text-xs border border-[#D5D5D5] rounded-lg hover:bg-gray-50 cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs bg-[#4B89F3] hover:bg-[#3A78E2] text-white rounded-lg font-semibold shadow-xs cursor-pointer"
              >
                {t.create}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL: EDIT DEPARTMENT CHANNEL ==================== */}
      {editingChannel && (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setEditingChannel(null);
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!editingChannel.name.trim()) return;
              setChannels(
                channels.map((ch) =>
                  ch.id === editingChannel.id
                    ? {
                        ...ch,
                        name: editingChannel.name.trim(),
                        visibilityType: editingChannel.visibilityType || 'all',
                        allowedDepartments:
                          editingChannel.visibilityType === 'departments'
                            ? editingChannel.allowedDepartments || []
                            : [],
                        allowedUserIds:
                          editingChannel.visibilityType === 'users'
                            ? editingChannel.allowedUserIds || []
                            : [],
                      }
                    : ch
                )
              );
              setEditingChannel(null);
            }}
            className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900">{t.editChannelTitle}</h3>
              <button type="button" onClick={() => setEditingChannel(null)}>
                <X className="w-4 h-4 text-gray-400" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                {lang === 'th' ? 'ชื่อห้องประกาศ / แผนก *' : 'Channel Name *'}
              </label>
              <input
                type="text"
                required
                value={editingChannel.name}
                onChange={(e) =>
                  setEditingChannel({ ...editingChannel, name: e.target.value })
                }
                className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2.5 focus:outline-none focus:border-[#4B89F3]"
              />
            </div>

            {/* Edit Channel Visibility */}
            <div className="space-y-2 pt-1 border-t border-gray-100">
              <label className="block text-xs font-semibold text-gray-700">
                {t.channelVisLabel}
              </label>
              <select
                value={
                  editingChannel.visibilityType === 'departments'
                    ? `department:${editingChannel.allowedDepartments?.[0] || ''}`
                    : editingChannel.visibilityType || 'all'
                }
                onChange={(event) => {
                  const value = event.target.value;
                  if (value.startsWith('department:')) {
                    const department = value.slice('department:'.length);
                    setEditingChannel({
                      ...editingChannel,
                      visibilityType: 'departments',
                      allowedDepartments: department ? [department] : [],
                    });
                  } else {
                    setEditingChannel({
                      ...editingChannel,
                      visibilityType: value,
                      allowedDepartments: [],
                    });
                  }
                }}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-700 focus:outline-none focus:border-[#4B89F3]"
              >
                <option value="all">{t.visEveryone}</option>
                <optgroup label={t.visDept}>
                  <option value="department:" disabled>
                    {lang === 'th' ? 'เลือกแผนก' : 'Select department'}
                  </option>
                  {channelDepartmentOptions.map((dept) => (
                    <option key={dept} value={`department:${dept}`}>
                      {dept}
                    </option>
                  ))}
                </optgroup>
                <option value="users">{t.visUsers}</option>
              </select>

              {editingChannel.visibilityType === 'users' && (
                <div className="p-2.5 rounded-lg border border-blue-200 bg-blue-50/30 space-y-2 mt-2">
                  <div className="text-[11px] font-semibold text-gray-700">
                    {t.selectUsersHelp}
                  </div>
                  <div className="grid grid-cols-1 gap-1 max-h-36 overflow-y-auto">
                    {users.map((u) => {
                      const allowed = editingChannel.allowedUserIds || [];
                      const checked = allowed.includes(u.id);
                      return (
                        <label
                          key={u.id}
                          className="flex items-center gap-2 text-xs text-gray-700 p-1.5 rounded hover:bg-white cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              if (checked) {
                                setEditingChannel({
                                  ...editingChannel,
                                  allowedUserIds: allowed.filter((id) => id !== u.id),
                                });
                              } else {
                                setEditingChannel({
                                  ...editingChannel,
                                  allowedUserIds: [...allowed, u.id],
                                });
                              }
                            }}
                            className="rounded text-[#4B89F3]"
                          />
                          <span>{u.fullName}</span>
                          <span className="text-[10px] text-gray-400">
                            (ID: {u.empId} • {u.position})
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setEditingChannel(null)}
                className="px-3.5 py-1.5 text-xs border border-[#D5D5D5] rounded-lg hover:bg-gray-50 cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs bg-[#4B89F3] hover:bg-[#3A78E2] text-white rounded-lg font-semibold shadow-xs cursor-pointer"
              >
                {t.saveChanges}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL: CADDIE TRAINING PERMISSIONS & EDITORS ==================== */}
      {caddiePermModalOpen && currentUser.role === 'admin' && (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setCaddiePermModalOpen(false);
          }}
        >
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#4B89F3]" />
                <h3 className="text-sm font-bold text-gray-900">{t.caddiePermTitle}</h3>
              </div>
              <button
                type="button"
                onClick={() => setCaddiePermModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Section 1: Who can see E-learning */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-rose-500" />
                <span>{t.caddieVisibilityLabel}</span>
              </h4>
              <p className="text-[11px] text-gray-500">
                {lang === 'th'
                  ? 'เฉพาะแผนกหรือบุคคลที่ถูกเลือกเท่านั้นที่จะเห็นเมนู E-learning'
                  : 'Only selected departments or users can see E-learning.'}
              </p>

              <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 space-y-2">
                <div className="text-[11px] font-semibold text-gray-700">
                  {lang === 'th' ? 'เลือกแผนกที่มีสิทธิ์มองเห็น:' : 'Departments with view access:'}
                </div>
                <MultiSelectDropdown
                  options={departments.map((department) => ({
                    value: department,
                    label: department,
                  }))}
                  value={caddieSettings.visibleDepartments || []}
                  onChange={(visibleDepartments) =>
                    setCaddieSettings((current) => ({ ...current, visibleDepartments }))
                  }
                  placeholder={lang === 'th' ? 'เลือกแผนก' : 'Choose departments'}
                  lang={lang}
                />

                <div className="pt-2 border-t border-gray-200">
                  <div className="text-[11px] font-semibold text-gray-700 mb-1">
                    {lang === 'th' ? 'เลือกบุคคลเพิ่มเติม:' : 'Additional individual users:'}
                  </div>
                  <MultiSelectDropdown
                    options={users.map((user) => ({
                      value: user.id,
                      label: user.fullName,
                      description: `ID: ${user.empId} • ${user.position || ''}`,
                    }))}
                    value={caddieSettings.visibleUserIds || []}
                    onChange={(visibleUserIds) =>
                      setCaddieSettings((current) => ({ ...current, visibleUserIds }))
                    }
                    placeholder={lang === 'th' ? 'เลือกบุคคล' : 'Choose employees'}
                    lang={lang}
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Who can update training content */}
            <div className="space-y-2 pt-2 border-t border-gray-100">
              <h4 className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                <Edit3 className="w-4 h-4 text-blue-600" />
                <span>{t.caddieEditorsLabel}</span>
              </h4>
              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-800 font-medium">
                {t.caddieReadOnlyNote}
              </div>

              <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 space-y-2">
                <div className="text-[11px] font-semibold text-gray-700">
                  {lang === 'th' ? 'แผนกที่มีสิทธิ์จัดการเนื้อหา (Admin / IT / HR):' : 'Departments authorized to manage content:'}
                </div>
                <MultiSelectDropdown
                  options={departments
                    .filter((department) => department.toLowerCase() !== 'caddie')
                    .map((department) => ({ value: department, label: department }))}
                  value={caddieSettings.editorDepartments || []}
                  onChange={(editorDepartments) =>
                    setCaddieSettings((current) => ({ ...current, editorDepartments }))
                  }
                  placeholder={lang === 'th' ? 'เลือกแผนก' : 'Choose departments'}
                  lang={lang}
                />

                <div className="pt-2 border-t border-gray-200">
                  <div className="text-[11px] font-semibold text-gray-700 mb-1">
                    {lang === 'th' ? 'บุคคลที่มีสิทธิ์จัดการเนื้อหาเพิ่มเติม:' : 'Individual content managers:'}
                  </div>
                  <MultiSelectDropdown
                    options={users
                      .filter(
                        (user) =>
                          user.role !== 'caddie' &&
                          (user.position || '').toLowerCase() !== 'caddie'
                      )
                      .map((user) => ({
                        value: user.id,
                        label: user.fullName,
                        description: `ID: ${user.empId} • ${user.position || ''}`,
                      }))}
                    value={caddieSettings.editorUserIds || []}
                    onChange={(editorUserIds) =>
                      setCaddieSettings((current) => ({ ...current, editorUserIds }))
                    }
                    placeholder={lang === 'th' ? 'เลือกผู้จัดการเนื้อหา' : 'Choose content managers'}
                    lang={lang}
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setCaddiePermModalOpen(false)}
                className="px-4 py-2 text-xs bg-[#4B89F3] hover:bg-[#3A78E2] text-white font-semibold rounded-lg shadow-xs cursor-pointer"
              >
                {t.saveChanges}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
