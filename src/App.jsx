import { useState, useEffect, useRef } from 'react';
import {
  BookOpen,
  Calendar as CalendarIcon,
  Bell,
  ShieldCheck,
  Users,
  Megaphone,
  BarChart3,
} from 'lucide-react';

import { normalizeMeetingUrl, requestTrainingApi } from './api/trainingApi';
import { TRANSLATIONS } from './constants/translations';
import { INITIAL_COURSES } from './constants/courses';
import {
  DEFAULT_CHAPTER_COLLECTION,
  INITIAL_CADDIE_SETTINGS,
  INITIAL_CHANNELS,
  INITIAL_CHAPTERS,
  INITIAL_DEPARTMENTS,
  INITIAL_HIGHLIGHTS,
  INITIAL_MEETINGS,
  INITIAL_POSTS,
  INITIAL_USERS,
} from './constants/seedData';
import {
  formatLessonTitle,
  getTrainingDurationHours,
  getTrainingEndTimestamp,
} from './utils/trainingHelpers';
import { compressPngLosslessly } from './utils/imageCompression';
import { findLoginUser, isCaddieEmpId, resolveUserCourse } from './utils/employeeId';
import {
  addTrainingCompletionNotification,
  addTrainingCompletionSample,
  buildMentionNotifications,
  createTrainingCompletionSample,
  ensureTrainingCompletionSample,
} from './utils/notifications';
import {
  deleteTrainingFile,
  detectDocumentKind,
  normalizeChapterAttachments,
  parseTrainingExternalUrl,
  saveTrainingFile,
} from './utils/trainingFileStore';
import {
  canDeleteCourse,
  canDeleteLesson,
  canDownloadLessonMedia,
  canEditLesson,
  canManageAccess,
  canManageCourses,
  canManageAnnouncementItem,
  canViewQuizReview,
  getTrainingRole,
  scopeTrainingUsers,
} from './utils/trainingPermissions';
import { canRecordLessonProgress, canUserSeeItem, eligibleLessonUsers } from './utils/editorMetrics';
import BrandLogo from './components/BrandLogo';
import LanguageToggle from './components/LanguageToggle';
import { AppContext } from './context/AppContext';
import AdminPortal from './pages/AdminPortal';
import LoginPage from './pages/LoginPage';
import WorkspaceFeed from './pages/WorkspaceFeed';
import ElearningView from './pages/ElearningView';
import CalendarView from './pages/CalendarView';
import ManagerDashboard from './pages/ManagerDashboard';
import EditorDashboard from './pages/EditorDashboard';
import NotificationsView from './pages/NotificationsView';
import ProfileModal from './pages/ProfileModal';

const MAX_TRAINING_ATTACHMENT_BYTES = 250 * 1024 * 1024;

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
          course: resolveUserCourse(u) || (u.id === 'u-2' ? 'PL' : u.id === 'u-4' ? 'WS' : 'OC'),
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

  const [chapterStorage] = useState(() => {
    const s = localStorage.getItem('scc_v3_chapters');
    try {
      const source = s ? JSON.parse(s) : INITIAL_CHAPTERS;
      return { invalid: false, chapters: source.map((chapter) => ({
        status: 'published',
        allowDownload: false,
        ...chapter,
        attachments: normalizeChapterAttachments(chapter),
      })) };
    } catch {
      return { invalid: true, chapters: INITIAL_CHAPTERS.map((chapter) => ({
        status: 'published',
        allowDownload: false,
        ...chapter,
        attachments: normalizeChapterAttachments(chapter),
      })) };
    }
  });
  const [chapters, setChapters] = useState(chapterStorage.chapters);
  const chapterStorageInvalid = chapterStorage.invalid;
  const [chapterCollections, setChapterCollections] = useState(() => {
    const stored = localStorage.getItem('scc_v3_training_collections');
    return stored
      ? JSON.parse(stored)
      : [DEFAULT_CHAPTER_COLLECTION];
  });

  const [highlights, setHighlights] = useState(() => {
    const s = localStorage.getItem('scc_v3_highlights');
    return s ? JSON.parse(s) : INITIAL_HIGHLIGHTS;
  });

  const [notifications, setNotifications] = useState(() => {
    const s = localStorage.getItem('scc_v3_notifications');
    const stored = s ? JSON.parse(s) : [];
    const userId = localStorage.getItem('scc_v3_current_user') || '';
    if (!import.meta.env.DEV || !userId) return stored;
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
    if (!chapterStorageInvalid) localStorage.setItem('scc_v3_chapters', JSON.stringify(chapters));
  }, [chapters, chapterStorageInvalid]);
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
  const [loginCourse, setLoginCourse] = useState('');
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
  const [chapSummary, setChapSummary] = useState('');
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
  const [chapAllowedDepartments, setChapAllowedDepartments] = useState([]);
  const [chapStatus, setChapStatus] = useState('published');
  const [chapAllowDownload, setChapAllowDownload] = useState(false);
  const [trainingRolePreview, setTrainingRolePreview] = useState('actual');
  const [previewWatchedVideos, setPreviewWatchedVideos] = useState({});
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
  const [calYear, setCalYear] = useState(() => new Date().getFullYear());
  const [calMonth, setCalMonth] = useState(() => new Date().getMonth());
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
  const [uIsTrainingEditor, setUIsTrainingEditor] = useState(false);

  // Admin User List Category, Search, Sidebar & Data Table State
  const [adminActiveMenu, setAdminActiveMenu] = useState('users'); // 'users' | 'user-form' | 'org'
  const [adminSidebarOpen, setAdminSidebarOpen] = useState(false);
  const [adminSelectedCourse, setAdminSelectedCourse] = useState('ALL');
  const [adminSelectedDept, setAdminSelectedDept] = useState('ALL');
  const [adminSelectedRole, setAdminSelectedRole] = useState('ALL');
  const [adminUserSearch, setAdminUserSearch] = useState('');
  const [adminSortField, setAdminSortField] = useState('empId');
  const [adminSortDir, setAdminSortDir] = useState('asc');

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

  const actualTrainingRole = getTrainingRole(currentUser, caddieSettings);
  const isTrainingPreview = actualTrainingRole !== 'user' && trainingRolePreview !== 'actual' && trainingRolePreview !== actualTrainingRole;
  const effectiveTrainingRole = isTrainingPreview ? trainingRolePreview : actualTrainingRole;
  const scopedTrainingUsers = scopeTrainingUsers(users, currentUser, effectiveTrainingRole);
  const trainingPermissionUser = isTrainingPreview
    ? {
        ...currentUser,
        id: '',
        position: '',
        isAdmin: false,
        isTrainingEditor: effectiveTrainingRole === 'editor',
        role: effectiveTrainingRole === 'editor' ? 'editor' : effectiveTrainingRole,
      }
    : currentUser;
  const hasTrainingEditorAccess = actualTrainingRole === 'editor';

  const canSeeCaddieTraining =
    currentUser?.role === 'admin' ||
    isCaddieUser ||
    (caddieSettings.visibleDepartments || []).some(
      (d) => d.toLowerCase() === (currentUser?.position || '').toLowerCase()
    ) ||
    (caddieSettings.visibleUserIds || []).includes(currentUser?.id) ||
    hasTrainingEditorAccess;

  const canViewTrainingDashboard = currentUser?.approvalLevel === 'manager';
  const canViewEditorDashboard = !chapterStorageInvalid && canManageCourses(trainingPermissionUser, caddieSettings);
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
    if (railView === 'editor-dashboard' && !canViewEditorDashboard) setRailView('home');
  }, [railView, canSeeCaddieTraining, canViewTrainingDashboard, canViewEditorDashboard]);

  const canManageTraining = !chapterStorageInvalid && canManageCourses(trainingPermissionUser, caddieSettings);
  const canEditTrainingLesson = !chapterStorageInvalid && canEditLesson(trainingPermissionUser, caddieSettings);
  const canDeleteTrainingLesson = !chapterStorageInvalid && canDeleteLesson(trainingPermissionUser, caddieSettings);
  const canDeleteTrainingCourse = !chapterStorageInvalid && canDeleteCourse(trainingPermissionUser, caddieSettings);
  const canManageTrainingAccess = canManageAccess(trainingPermissionUser, caddieSettings);
  const canReviewTrainingQuiz = canViewQuizReview(trainingPermissionUser, caddieSettings);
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
  const canManageWorkspaceItem = (item) =>
    canManageAnnouncementItem(currentUser, caddieSettings, item);
  const channelDepartmentOptions = Array.from(
    new Set([
      ...departments,
      ...users.map((user) => user.position).filter(Boolean),
    ])
  );


  const triggerMentionNotifications = (textToScan, sourceLabel, targetRailView, itemCourse = 'ALL') => {
    const newNotifs = buildMentionNotifications({
      textToScan,
      sourceLabel,
      targetRailView,
      itemCourse,
      currentUser,
      users,
      departments,
    });
    if (newNotifs.length > 0) {
      setNotifications((prev) => [...newNotifs, ...prev]);
    }
  };


  // ==================== AUTH HANDLERS ====================
  const handleLogin = (e) => {
    e.preventDefault();
    const empId = loginEmpId.trim();
    if (isCaddieEmpId(empId) && !loginCourse) {
      setLoginError(t.chooseCaddieCourse);
      return;
    }
    const found = findLoginUser(users, { empId, password: loginPassword, course: loginCourse });
    if (!found) {
      setLoginError(t.invalidLogin);
      return;
    }
    setCurrentUserId(found.id);
    addTrainingCompletionSample(setNotifications, found.id, lang);
    setLoginError('');
    setLoginEmpId('');
    setLoginPassword('');
    setLoginCourse('');
  };

  const handleLogout = () => {
    setCurrentUserId('');
    setTrainingRolePreview('actual');
    setProfileModalOpen(false);
    navigateTo('#/');
  };

  const openProfileModal = () => {
    if (!currentUser) return;
    setProfEmpId(currentUser.empId);
    setProfName(currentUser.fullName);
    setProfPhone(currentUser.phone || '');
    setProfPosition(currentUser.position);
    setProfileModalOpen(true);
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    if (!currentUser) return;
    setUsers(
      users.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              fullName: profName.trim(),
              phone: profPhone.trim(),
            }
          : u
      )
    );
    setProfileModalOpen(false);
  };


  if (routeHash === '#/admin') {
    const adminCtx = {
      activeChannel, activeEmojiPickerPostId, activeReplyMenuId, activeTrainingSession, addChannelOpen, adminActiveMenu, adminEditUserId, adminSelectedCourse, adminSelectedDept, adminSelectedRole, adminSidebarOpen, adminSortDir, adminSortField, adminUserSearch, attendanceTrackingError, caddiePermModalOpen, caddieSettings, calMonth, calYear, canAddChannel, canManageTraining, canViewTrainingDashboard, channelDepartmentOptions, channelMenuOpenId, channels, chapAllowedIds, chapAttachError, chapAttachTab, chapAttachments, chapDesc, chapHasQuiz, chapLinkInput, chapLinkTitle, chapPassingScore, chapQuestions, chapTitle, chapTrainingHours, chapUploadBusy, chapVisType, chapterModalOpen, chapters, collectionAllowedIds, collectionDescription, collectionImageBusy, collectionImageError, collectionImageStorageId, collectionModalOpen, collectionTitle, collectionVisType, composerMode, courses, currentUser, departments, editCourseInputName, editDeptInputName, editingChannel, editingChapter, editingCollection, editingMeeting, editingPost, editingReply, expandedReplies, formAttachments, formContent, formDate, formDear, formLocation, formSubject, formTime, handleLogin, handleLogout, handleSaveProfile, highlights, hlColor, hlDepartment, hlDetail, hlTime, hlTitle, hlVisType, lang, loginEmpId, loginError, loginPassword, managerCourseUsers, meetComposerOpen, meetContent, meetDate, meetLink, meetPlatform, meetSubject, meetTimeRange, meetings, navigateTo, newChannelAllowedDepts, newChannelAllowedUserIds, newChannelName, newChannelVisType, newCourseInputName, newDeptInputName, notifications, openDropdownId, postAttachmentError, postFileInputRef, postUploadBusy, profEmpId, profName, profPassword, profPhone, profPosition, profileModalOpen, progressModalChapter, quizAnswers, quizExportError, quizResult, railView, readingChapter, replyTexts, selectedDateKey, setActiveChannel, setActiveEmojiPickerPostId, setActiveReplyMenuId, setAddChannelOpen, setAdminActiveMenu, setAdminEditUserId, setAdminSelectedCourse, setAdminSelectedDept, setAdminSelectedRole, setAdminSidebarOpen, setAdminSortDir, setAdminSortField, setAdminUserSearch, setCaddiePermModalOpen, setCaddieSettings, setCalMonth, setCalYear, setChannelMenuOpenId, setChannels, setChapAllowedIds, setChapAttachError, setChapAttachTab, setChapDesc, setChapHasQuiz, setChapLinkInput, setChapLinkTitle, setChapPassingScore, setChapQuestions, setChapTitle, setChapTrainingHours, setChapVisType, setChapterModalOpen, setChapters, setCollectionAllowedIds, setCollectionDescription, setCollectionImageStorageId, setCollectionTitle, setCollectionVisType, setComposerMode, setCourses, setCurrentUserId, setDepartments, setEditCourseInputName, setEditDeptInputName, setEditingChannel, setEditingMeeting, setEditingPost, setEditingReply, setExpandedReplies, setFormAttachments, setFormContent, setFormDate, setFormDear, setFormLocation, setFormSubject, setFormTime, setHighlights, setHlColor, setHlDepartment, setHlDetail, setHlTime, setHlTitle, setHlVisType, setLang, setLoginEmpId, setLoginError, setLoginPassword, setMeetComposerOpen, setMeetContent, setMeetDate, setMeetLink, setMeetPlatform, setMeetSubject, setMeetTimeRange, setMeetings, setNewChannelAllowedDepts, setNewChannelAllowedUserIds, setNewChannelName, setNewChannelVisType, setNewCourseInputName, setNewDeptInputName, setNotifications, setOpenCollectionId, setOpenDropdownId, setProfEmpId, setProfName, setProfPassword, setProfPhone, setProfPosition, setProfileModalOpen, setProgressModalChapter, setQuizAnswers, setQuizExportError, setQuizResult, setRailView, setReplyTexts, setSelectedDateKey, setShowAddCourseInput, setShowAddDeptInput, setShowEditCourseInput, setShowEditDeptInput, setStudyStep, setTrainingDashboardReloadKey, setUApprovalLevel, setUCourse, setUEmpId, setUFullName, setUIsAdmin, setUPassword, setUPhone, setUPosition, setUsers, showAddCourseInput, showAddDeptInput, showEditCourseInput, showEditDeptInput, studyStep, t, trackedTrainingSessions, trainingDashboardError, trainingDashboardLoading, uApprovalLevel, uCourse, uEmpId, uFullName, uIsAdmin, uPassword, uPhone, uPosition, users, visibleChannels,
    };
    adminCtx.uIsTrainingEditor = uIsTrainingEditor;
    adminCtx.setUIsTrainingEditor = setUIsTrainingEditor;
    return (
      <AppContext.Provider value={adminCtx}>
        <AdminPortal />
      </AppContext.Provider>
    );
  }

  if (!currentUser) {
    const loginCtx = {
      activeChannel, activeEmojiPickerPostId, activeReplyMenuId, activeTrainingSession, addChannelOpen, adminActiveMenu, adminEditUserId, adminSelectedCourse, adminSelectedDept, adminSelectedRole, adminSidebarOpen, adminSortDir, adminSortField, adminUserSearch, attendanceTrackingError, caddiePermModalOpen, caddieSettings, calMonth, calYear, canAddChannel, canManageTraining, canViewTrainingDashboard, channelDepartmentOptions, channelMenuOpenId, channels, chapAllowedIds, chapAttachError, chapAttachTab, chapAttachments, chapDesc, chapHasQuiz, chapLinkInput, chapLinkTitle, chapPassingScore, chapQuestions, chapTitle, chapTrainingHours, chapUploadBusy, chapVisType, chapterModalOpen, chapters, collectionAllowedIds, collectionDescription, collectionImageBusy, collectionImageError, collectionImageStorageId, collectionModalOpen, collectionTitle, collectionVisType, composerMode, courses, currentUser, departments, editCourseInputName, editDeptInputName, editingChannel, editingChapter, editingCollection, editingMeeting, editingPost, editingReply, expandedReplies, formAttachments, formContent, formDate, formDear, formLocation, formSubject, formTime, handleLogin, handleLogout, handleSaveProfile, highlights, hlColor, hlDepartment, hlDetail, hlTime, hlTitle, hlVisType, lang, loginEmpId, loginError, loginPassword, managerCourseUsers, meetComposerOpen, meetContent, meetDate, meetLink, meetPlatform, meetSubject, meetTimeRange, meetings, navigateTo, newChannelAllowedDepts, newChannelAllowedUserIds, newChannelName, newChannelVisType, newCourseInputName, newDeptInputName, notifications, openDropdownId, postAttachmentError, postFileInputRef, postUploadBusy, profEmpId, profName, profPassword, profPhone, profPosition, profileModalOpen, progressModalChapter, quizAnswers, quizExportError, quizResult, railView, readingChapter, replyTexts, selectedDateKey, setActiveChannel, setActiveEmojiPickerPostId, setActiveReplyMenuId, setAddChannelOpen, setAdminActiveMenu, setAdminEditUserId, setAdminSelectedCourse, setAdminSelectedDept, setAdminSelectedRole, setAdminSidebarOpen, setAdminSortDir, setAdminSortField, setAdminUserSearch, setCaddiePermModalOpen, setCaddieSettings, setCalMonth, setCalYear, setChannelMenuOpenId, setChannels, setChapAllowedIds, setChapAttachError, setChapAttachTab, setChapDesc, setChapHasQuiz, setChapLinkInput, setChapLinkTitle, setChapPassingScore, setChapQuestions, setChapTitle, setChapTrainingHours, setChapVisType, setChapterModalOpen, setChapters, setCollectionAllowedIds, setCollectionDescription, setCollectionImageStorageId, setCollectionTitle, setCollectionVisType, setComposerMode, setCourses, setCurrentUserId, setDepartments, setEditCourseInputName, setEditDeptInputName, setEditingChannel, setEditingMeeting, setEditingPost, setEditingReply, setExpandedReplies, setFormAttachments, setFormContent, setFormDate, setFormDear, setFormLocation, setFormSubject, setFormTime, setHighlights, setHlColor, setHlDepartment, setHlDetail, setHlTime, setHlTitle, setHlVisType, setLang, setLoginEmpId, setLoginError, setLoginPassword, setMeetComposerOpen, setMeetContent, setMeetDate, setMeetLink, setMeetPlatform, setMeetSubject, setMeetTimeRange, setMeetings, setNewChannelAllowedDepts, setNewChannelAllowedUserIds, setNewChannelName, setNewChannelVisType, setNewCourseInputName, setNewDeptInputName, setNotifications, setOpenCollectionId, setOpenDropdownId, setProfEmpId, setProfName, setProfPassword, setProfPhone, setProfPosition, setProfileModalOpen, setProgressModalChapter, setQuizAnswers, setQuizExportError, setQuizResult, setRailView, setReplyTexts, setSelectedDateKey, setShowAddCourseInput, setShowAddDeptInput, setShowEditCourseInput, setShowEditDeptInput, setStudyStep, setTrainingDashboardReloadKey, setUApprovalLevel, setUCourse, setUEmpId, setUFullName, setUIsAdmin, setUPassword, setUPhone, setUPosition, setUsers, showAddCourseInput, showAddDeptInput, showEditCourseInput, showEditDeptInput, studyStep, t, trackedTrainingSessions, trainingDashboardError, trainingDashboardLoading, uApprovalLevel, uCourse, uEmpId, uFullName, uIsAdmin, uPassword, uPhone, uPosition, users, visibleChannels,
    };
    loginCtx.loginCourse = loginCourse;
    loginCtx.setLoginCourse = setLoginCourse;
    return (
      <AppContext.Provider value={loginCtx}>
        <LoginPage />
      </AppContext.Provider>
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
    (canManageTraining || item.status !== 'draft') &&
    (canManageTraining || canUserSeeItem(currentUser, item));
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
          (Number(first.sortOrder ?? first.chapterNumber) || 0) -
          (Number(second.sortOrder ?? second.chapterNumber) || 0)
      )
    : [];
  const managerDashboardRows = managerCourseUsers.map((user) => {
    const canUserViewTrainingItem = (item) => canUserSeeItem(user, item);
    const userCollectionIds = new Set(
      chapterCollections.filter(canUserViewTrainingItem).map((collection) => collection.id)
    );
    const assignedChapters = chapters.filter(
      (chapter) =>
        chapter.status !== 'draft' &&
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
  const canDownloadTrainingMedia = canDownloadLessonMedia(
    trainingPermissionUser,
    caddieSettings,
    currentReadingChapter
  );
  const watchedVideoIds = isTrainingPreview
    ? previewWatchedVideos[currentReadingChapter?.id] || []
    : currentReadingChapter?.watchedVideoIdsByUserId?.[currentUser.id] || [];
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
                  (isTrainingPreview
                    ? previewWatchedVideos[previousChapter.id]
                    : previousChapter.watchedVideoIdsByUserId?.[currentUser.id]) || []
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

    let validatedMeetLink;
    if (composerMode === 'meeting') {
      validatedMeetLink = normalizeMeetingUrl(meetLink);
      if (!validatedMeetLink) {
        setPostAttachmentError(
          lang === 'th'
            ? 'ลิงก์ประชุมไม่ถูกต้อง กรุณาใช้ลิงก์ที่ขึ้นต้นด้วย http:// หรือ https://'
            : 'Invalid meeting URL. Please use a valid http:// or https:// link.'
        );
        return;
      }
    }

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
      meetLink: composerMode === 'meeting' ? validatedMeetLink : undefined,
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
    const savedPost = posts.find((item) => item.id === post?.id);
    if (!savedPost || !canManageWorkspaceItem(savedPost)) return;
    try {
      await Promise.all(
        (savedPost.attachments || [])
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
    const savedPost = posts.find((post) => post.id === editingPost.id);
    if (!savedPost || !canManageWorkspaceItem(savedPost)) return;
    let nextPost = editingPost;
    if (editingPost.type === 'meeting') {
      const validatedMeetLink = normalizeMeetingUrl(editingPost.meetLink);
      if (!validatedMeetLink) {
        window.alert(
          lang === 'th'
            ? 'ลิงก์ประชุมไม่ถูกต้อง กรุณาใช้ลิงก์ที่ขึ้นต้นด้วย http:// หรือ https://'
            : 'Invalid meeting URL. Please use a valid http:// or https:// link.'
        );
        return;
      }
      nextPost = { ...editingPost, meetLink: validatedMeetLink };
    }
    setPosts(posts.map((p) => (p.id === nextPost.id ? nextPost : p)));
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

    const safeMeetingUrl = normalizeMeetingUrl(meet.meetLink);
    if (!safeMeetingUrl) {
      setAttendanceTrackingError(
        lang === 'th'
          ? 'ลิงก์ประชุมไม่ถูกต้อง (รองรับเฉพาะ http:// และ https://)'
          : 'Invalid meeting URL (only http:// and https:// are allowed).'
      );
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
      meetingWindow.location.replace(safeMeetingUrl);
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
    const safeMeetingUrl = normalizeMeetingUrl(meet.meetLink);
    if (!safeMeetingUrl) {
      setAttendanceTrackingError(
        lang === 'th'
          ? 'ลิงก์ประชุมไม่ถูกต้อง (รองรับเฉพาะ http:// และ https://)'
          : 'Invalid meeting URL (only http:// and https:// are allowed).'
      );
      return;
    }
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
      meetingWindow.location.replace(safeMeetingUrl);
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
    const safeMeetingUrl = normalizeMeetingUrl(meet.meetLink);
    if (!safeMeetingUrl) {
      setAttendanceTrackingError(
        lang === 'th'
          ? 'ลิงก์ประชุมไม่ถูกต้อง (รองรับเฉพาะ http:// และ https://)'
          : 'Invalid meeting URL (only http:// and https:// are allowed).'
      );
      return;
    }
    const meetingWindow = window.open(safeMeetingUrl, '_blank');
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
    const formattedUrl = normalizeMeetingUrl(meetLink);
    if (!formattedUrl) {
      window.alert(
        lang === 'th'
          ? 'ลิงก์ประชุมไม่ถูกต้อง กรุณาใช้ลิงก์ที่ขึ้นต้นด้วย http:// หรือ https://'
          : 'Invalid meeting URL. Please use a valid http:// or https:// link.'
      );
      return;
    }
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
  };

  const handleSaveEditedMeeting = (e) => {
    e.preventDefault();
    if (!editingMeeting) return;
    const savedMeeting = meetings.find((meeting) => meeting.id === editingMeeting.id);
    if (!savedMeeting || !canManageWorkspaceItem(savedMeeting)) return;
    const formattedUrl = normalizeMeetingUrl(editingMeeting.meetLink);
    if (!formattedUrl) {
      window.alert(
        lang === 'th'
          ? 'ลิงก์ประชุมไม่ถูกต้อง กรุณาใช้ลิงก์ที่ขึ้นต้นด้วย http:// หรือ https://'
          : 'Invalid meeting URL. Please use a valid http:// or https:// link.'
      );
      return;
    }
    const nextMeeting = { ...editingMeeting, meetLink: formattedUrl };
    setMeetings(meetings.map((m) => (m.id === nextMeeting.id ? nextMeeting : m)));
    setEditingMeeting(null);
  };

  const handleDeleteMeeting = (meeting) => {
    const savedMeeting = meetings.find((item) => item.id === meeting?.id);
    if (!savedMeeting || !canManageWorkspaceItem(savedMeeting)) return;
    setMeetings((current) => current.filter((item) => item.id !== savedMeeting.id));
    setOpenDropdownId(null);
  };

  const openCreateCollection = () => {
    if (!canManageTraining) return;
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
    if (!canManageTraining) return;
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
    if (!canManageTraining) return;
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
    if (!canDeleteTrainingCourse) return;
    const childChapters = chapters.filter(
      (chapter) =>
        (chapter.collectionId || 'collection-default') === collection.id
    );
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

  const handleDeleteChapter = (chapter) => {
    if (!canDeleteTrainingLesson || !chapter) return;
    normalizeChapterAttachments(chapter)
      .map((attachment) => attachment.fileStorageId)
      .filter(Boolean)
      .forEach((fileId) => deleteTrainingFile(fileId).catch(() => {}));
    setChapters((current) => current.filter((item) => item.id !== chapter.id));
  };

  // ==================== HANDLERS: BOOK (CADDIE CHAPTERS + QUIZ) ====================
  const openCreateChapter = (collectionId = openCollectionId) => {
    if (!canEditTrainingLesson) return;
    setEditingChapter(null);
    setChapTitle('');
    setChapSummary('');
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
    setChapAllowedDepartments([]);
    setChapStatus('published');
    setChapAllowDownload(false);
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
    if (!canEditTrainingLesson) return;
    setEditingChapter(ch);
    setOpenCollectionId(ch.collectionId || 'collection-default');
    setChapTitle(formatLessonTitle(ch.title));
    setChapSummary(ch.summary || ch.description || '');
    setChapDesc(ch.description);
    setChapTrainingHours(
      Number(ch.trainingHours) > 0 ? String(ch.trainingHours) : ''
    );
    setChapHasQuiz(ch.hasQuiz ?? (ch.quizQuestions || []).length > 0);
    setChapAttachments(normalizeChapterAttachments(ch));
    setChapAttachTab('upload');
    setChapLinkInput('');
    setChapLinkTitle('');
    setChapAttachError('');
    setChapVisType(ch.visibilityType || 'all');
    setChapAllowedIds(ch.allowedUserIds || []);
    setChapAllowedDepartments(ch.allowedDepartments || []);
    setChapStatus(ch.status || 'published');
    setChapAllowDownload(ch.allowDownload === true);
    setChapPassingScore(ch.passingScore || 70);
    setChapQuestions(ch.quizQuestions ? JSON.parse(JSON.stringify(ch.quizQuestions)) : []);
    setChapterModalOpen(true);
  };

  const handleUploadChapterFiles = async (e) => {
    const fileList = Array.from(e.target?.files || e.dataTransfer?.files || []);
    if (e.target && 'value' in e.target) e.target.value = '';
    if (fileList.length === 0) return;

    const tooLarge = fileList.find((file) => file.size > MAX_TRAINING_ATTACHMENT_BYTES);
    if (tooLarge) {
      setChapAttachError(
        lang === 'th'
          ? `ไฟล์ “${tooLarge.name}” มีขนาดเกิน 250 MB ต่อไฟล์`
          : `“${tooLarge.name}” exceeds the 250 MB limit per file.`
      );
      return;
    }

    setChapUploadBusy(true);
    setChapAttachError('');
    const uploaded = [];
    try {
      for (const f of fileList) {
        const saved = await saveTrainingFile(f);
        uploaded.push({
          id: saved.id,
          name: saved.name,
          displayTitle: saved.name,
          sortOrder: chapAttachments.length + uploaded.length,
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
      await Promise.all(uploaded.map((attachment) => deleteTrainingFile(attachment.fileStorageId).catch(() => {})));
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
    if (!canEditTrainingLesson) return;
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
                summary: chapSummary.trim(),
                description: chapDesc.trim(),
                trainingHours,
                fileName: primaryAtt?.name || '',
                fileUrl: primaryAtt?.url || '',
                fileStorageId: primaryAtt?.fileStorageId || '',
                fileMimeType: primaryAtt?.mimeType || '',
                fileSize: primaryAtt?.size || 0,
                attachmentsVersion: 1,
                attachments: chapAttachments.map((attachment, index) => ({
                  ...attachment,
                  displayTitle: attachment.displayTitle || attachment.name,
                  sortOrder: index,
                })),
                status: chapStatus,
                allowDownload: chapAllowDownload,
                visibilityType: chapVisType,
                allowedUserIds: chapAllowedIds,
                allowedDepartments: chapAllowedDepartments,
                passingScore: Number(chapPassingScore) || 70,
                hasQuiz: chapHasQuiz,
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
        summary: chapSummary.trim(),
        description: chapDesc.trim(),
        trainingHours,
        sortOrder: chapters.length,
        fileName: primaryAtt?.name || '',
        fileUrl: primaryAtt?.url || '',
        fileStorageId: primaryAtt?.fileStorageId || '',
        fileMimeType: primaryAtt?.mimeType || '',
        fileSize: primaryAtt?.size || 0,
        attachmentsVersion: 1,
        attachments: chapAttachments.map((attachment, index) => ({
          ...attachment,
          displayTitle: attachment.displayTitle || attachment.name,
          sortOrder: index,
        })),
        status: chapStatus,
        allowDownload: chapAllowDownload,
        visibilityType: chapVisType,
        allowedUserIds: chapAllowedIds,
        allowedDepartments: chapAllowedDepartments,
        passingScore: Number(chapPassingScore) || 70,
        hasQuiz: chapHasQuiz,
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

  const mayRecordLessonProgress = (chapter) => {
    const collection = chapterCollections.find((item) => item.id === (chapter.collectionId || 'collection-default'));
    return canRecordLessonProgress(currentUser, chapter, collection);
  };
  const openStudyChapter = (chap) => {
    if (!isTrainingPreview && mayRecordLessonProgress(chap)) {
      setChapters((current) => current.map((chapter) => {
        if (chapter.id !== chap.id || (chapter.startedByUserIds || []).includes(currentUser.id)) return chapter;
        return { ...chapter, startedByUserIds: [...(chapter.startedByUserIds || []), currentUser.id] };
      }));
    }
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
    } else if (!isTrainingPreview && mayRecordLessonProgress(readingChapter)) {
      setChapters((current) => current.map((chapter) => chapter.id === readingChapter.id && !(chapter.completedByUserIds || []).includes(currentUser.id)
        ? { ...chapter, quizScores: { ...(chapter.quizScores || {}), [currentUser.id]: pct } } : chapter));
    }
  };

  const handleMarkChapterComplete = (chapId, scorePct = 100, closeModal = true) => {
    if (isTrainingPreview || !mayRecordLessonProgress(chapters.find((ch) => ch.id === chapId) || {})) {
      if (closeModal) setReadingChapter(null);
      return;
    }
    setChapters((current) =>
      current.map((ch) => {
        if (ch.id !== chapId) return ch;
        const completedByUserIds = ch.completedByUserIds || [];
        const already = completedByUserIds.includes(currentUser.id);
        return {
          ...ch,
          completedByUserIds: already
            ? completedByUserIds
            : [...completedByUserIds, currentUser.id],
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
    if (isTrainingPreview) {
      setPreviewWatchedVideos((current) => ({ ...current, [chapterId]: [...new Set([...(current[chapterId] || []), videoId])] }));
      return;
    }
    if (!mayRecordLessonProgress(chapters.find((chapter) => chapter.id === chapterId) || {})) return;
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
      const eligibleUsers = eligibleLessonUsers(chapter, chapterCollections, scopedTrainingUsers, caddieSettings);
      const rows = (chapter.completedByUserIds || []).filter((userId) => eligibleUsers.some((user) => user.id === userId)).map((userId) => {
        const user = eligibleUsers.find((item) => item.id === userId);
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


  const appCtx = {
    activeChannel, activeEmojiPickerPostId, activeReplyMenuId, activeTrainingSession, addChannelOpen, adminActiveMenu, adminEditUserId, adminSelectedCourse, adminSelectedDept, adminSelectedRole, adminSidebarOpen, adminSortDir, adminSortField, adminUserSearch, attendanceTrackingError, caddiePermModalOpen, caddieSettings, calMonth, calYear, canAddChannel, canManageTraining, canEditTrainingLesson, canDeleteTrainingLesson, canDeleteTrainingCourse, canManageTrainingAccess, canReviewTrainingQuiz, canViewTrainingDashboard, channelDepartmentOptions, channelMenuOpenId, channels, chapAllowedIds, chapAllowDownload, chapAttachError, chapAttachTab, chapAttachments, chapDesc, chapHasQuiz, chapLinkInput, chapLinkTitle, chapPassingScore, chapQuestions, chapStatus, chapTitle, chapTrainingHours, chapUploadBusy, chapVisType, chapterModalOpen, chapters, collectionAllowedIds, collectionDescription, collectionImageBusy, collectionImageError, collectionImageStorageId, collectionModalOpen, collectionTitle, collectionVisType, composerMode, courses, currentUser, departments, editCourseInputName, editDeptInputName, editingChannel, editingChapter, editingCollection, editingMeeting, editingPost, editingReply, effectiveTrainingRole, expandedReplies, formAttachments, formContent, formDate, formDear, formLocation, formSubject, formTime, handleLogin, handleLogout, handleSaveProfile, highlights, hlColor, hlDepartment, hlDetail, hlTime, hlTitle, hlVisType, lang, loginEmpId, loginError, loginPassword, managerCourseUsers, meetComposerOpen, meetContent, meetDate, meetLink, meetPlatform, meetSubject, meetTimeRange, meetings, navigateTo, newChannelAllowedDepts, newChannelAllowedUserIds, newChannelName, newChannelVisType, newCourseInputName, newDeptInputName, notifications, openDropdownId, postAttachmentError, postFileInputRef, postUploadBusy, profEmpId, profName, profPassword, profPhone, profPosition, profileModalOpen, progressModalChapter, quizAnswers, quizExportError, quizResult, railView, readingChapter, replyTexts, selectedDateKey, setActiveChannel, setActiveEmojiPickerPostId, setActiveReplyMenuId, setAddChannelOpen, setAdminEditUserId, setAdminSelectedCourse, setAdminSelectedDept, setAdminSelectedRole, setAdminSidebarOpen, setAdminSortDir, setAdminSortField, setAdminUserSearch, setCaddiePermModalOpen, setCaddieSettings, setCalMonth, setCalYear, setChannelMenuOpenId, setChannels, setChapAllowedIds, setChapAllowDownload, setChapAttachError, setChapAttachTab, setChapAttachments, setChapDesc, setChapHasQuiz, setChapLinkInput, setChapLinkTitle, setChapPassingScore, setChapQuestions, setChapStatus, setChapTitle, setChapTrainingHours, setChapVisType, setChapterModalOpen, setChapters, setCollectionAllowedIds, setCollectionDescription, setCollectionImageStorageId, setCollectionTitle, setCollectionVisType, setComposerMode, setCourses, setCurrentUserId, setDepartments, setEditCourseInputName, setEditDeptInputName, setEditingChannel, setEditingMeeting, setEditingPost, setEditingReply, setExpandedReplies, setFormAttachments, setFormContent, setFormDate, setFormDear, setFormLocation, setFormSubject, setFormTime, setHighlights, setHlColor, setHlDepartment, setHlDetail, setHlTime, setHlTitle, setHlVisType, setLang, setLoginEmpId, setLoginError, setLoginPassword, setMeetComposerOpen, setMeetContent, setMeetDate, setMeetLink, setMeetPlatform, setMeetSubject, setMeetTimeRange, setMeetings, setNewChannelAllowedDepts, setNewChannelAllowedUserIds, setNewChannelName, setNewChannelVisType, setNewCourseInputName, setNewDeptInputName, setNotifications, setOpenCollectionId, setOpenDropdownId, setProfEmpId, setProfName, setProfPassword, setProfPhone, setProfPosition, setProfileModalOpen, setProgressModalChapter, setQuizAnswers, setQuizExportError, setQuizResult, setRailView, setReplyTexts, setSelectedDateKey, setShowAddCourseInput, setShowAddDeptInput, setShowEditCourseInput, setShowEditDeptInput, setStudyStep, setTrainingDashboardReloadKey, setTrainingRolePreview, setUApprovalLevel, setUCourse, setUEmpId, setUFullName, setUIsAdmin, setUPassword, setUPhone, setUPosition, setUsers, showAddCourseInput, showAddDeptInput, showEditCourseInput, showEditDeptInput, studyStep, t, trackedTrainingSessions, trainingDashboardError, trainingDashboardLoading, trainingRolePreview, uApprovalLevel, uCourse, uEmpId, uFullName, uIsAdmin, uPassword, uPhone, uPosition, users, visibleChannels, POST_EMOJIS, activeCollection, activeCollectionChapters, actualTrackedTrainingHours, approvedTrainingHours, approvedTrainingSessions, calendarCells, channelFeedItems, channelMeetings, clearPostComposer, closeCollectionModal, closeStudyChapter, completedTrainingModules, currentChannel, currentReadingChapter, formatDateKey, handleAddChapterLink, handleAddHighlight, handleApproveTraining, handleDeleteChapter, handleDeleteCollection, handleDeletePost, handleDeleteReply, handleExportQuizResults, handleFinishTraining, handleJoinMeeting, handleMarkChapterComplete, handleMarkVideoWatched, handlePostFileSelection, handlePublishMeeting, handlePublishPost, handleRejoinMeeting, handleRemoveChapterAttachment, handleReplyPost, handleResumeMeeting, handleSaveChapter, handleSaveCollection, handleSaveEditedMeeting, handleSaveEditedPost, handleSaveEditedReply, handleSubmitChapterQuiz, handleTogglePostEmoji, handleToggleReplyLike, handleToggleTrainingAttendance, handleUploadChapterFiles, handleUploadCollectionImage, lockedVideoIds, managerDashboardRows, myNotifications, myTrainingSessions, openCreateChapter, openCreateCollection, openEditChapter, openEditCollection, openStudyChapter, pendingTrainingHours, pendingTrainingSessions, visibleChapters, visibleCollections, visibleHighlights, watchedVideoIds,
  };
  appCtx.chapSummary = chapSummary;
  appCtx.setChapSummary = setChapSummary;
  appCtx.canDownloadTrainingMedia = canDownloadTrainingMedia;
  appCtx.actualTrainingRole = actualTrainingRole;
  appCtx.isTrainingPreview = isTrainingPreview;
  appCtx.chapterStorageInvalid = chapterStorageInvalid;
  appCtx.canManageWorkspaceItem = canManageWorkspaceItem;
  appCtx.handleDeleteMeeting = handleDeleteMeeting;
  appCtx.chapterCollections = chapterCollections;
  appCtx.chapAllowedDepartments = chapAllowedDepartments;
  appCtx.setChapAllowedDepartments = setChapAllowedDepartments;
  appCtx.scopedTrainingUsers = scopedTrainingUsers;
  appCtx.mayRecordLessonProgress = mayRecordLessonProgress;
  appCtx.canViewEditorDashboard = canViewEditorDashboard;

  return (
    <AppContext.Provider value={appCtx}>

      <div className="flex flex-col h-screen bg-[#F7F8FA] text-[#1F2328] font-sans overflow-hidden">
      {/* ==================== TOP HEADER BAR ==================== */}
      <header className="h-14 bg-white border-b border-gray-200/90 px-4 sm:px-5 flex items-center justify-between shrink-0 z-20">
        {/* Left: Brand Logo */}
        <div className="flex items-center">
          <BrandLogo />
        </div>

        {/* Right: Language Switcher + Admin Button + User Full Name + Profile Avatar */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <LanguageToggle lang={lang} onChange={setLang} />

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
            ...(canViewEditorDashboard ? [{ id: 'editor-dashboard', icon: BarChart3, color: 'text-purple-600', label: t.navEditorDashboard }] : []),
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

        <WorkspaceFeed />
        <ElearningView />
        <CalendarView />
        <ManagerDashboard />
        <EditorDashboard />
        <NotificationsView />
      </div>

      <ProfileModal />
    </div>
    </AppContext.Provider>
  );
}
