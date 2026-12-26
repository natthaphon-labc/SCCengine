import { useState } from 'react';
import {
  ArrowUpDown,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Edit3,
  Eye,
  EyeOff,
  LogOut,
  Menu,
  Plus,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { COURSE_DETAILS } from '../constants/courses';
import { addTrainingCompletionSample } from '../utils/notifications';
import BrandLogo from '../components/BrandLogo';
import LanguageToggle from '../components/LanguageToggle';
import MultiSelectDropdown from '../components/MultiSelectDropdown';
import { getTrainingRole } from '../utils/trainingPermissions';
import { getCourseFromEmpId, hasDuplicateUserIdentity, isCaddieEmpId, isStaffEmpId, resolveUserCourse, validateEmpIdFormat } from '../utils/employeeId';
import { useApp } from '../context/AppContext';

export default function AdminPortal() {
  const {
    adminActiveMenu,
    adminEditUserId,
    adminSelectedCourse,
    adminSelectedDept,
    adminSelectedRole,
    adminSidebarOpen,
    adminSortDir,
    adminSortField,
    adminUserSearch,
    caddieSettings,
    courses,
    currentUser,
    departments,
    editCourseInputName,
    editDeptInputName,
    handleLogout,
    lang,
    loginEmpId,
    loginError,
    loginPassword,
    navigateTo,
    newCourseInputName,
    newDeptInputName,
    setAdminActiveMenu,
    setAdminEditUserId,
    setAdminSelectedCourse,
    setAdminSelectedDept,
    setAdminSelectedRole,
    setAdminSidebarOpen,
    setAdminSortDir,
    setAdminSortField,
    setAdminUserSearch,
    setCaddieSettings,
    setChapters,
    setChannels,
    setCourses,
    setCurrentUserId,
    setDepartments,
    setEditCourseInputName,
    setEditDeptInputName,
    setHighlights,
    setLang,
    setLoginEmpId,
    setLoginError,
    setLoginPassword,
    setNewCourseInputName,
    setNewDeptInputName,
    setNotifications,
    setShowAddCourseInput,
    setShowAddDeptInput,
    setShowEditCourseInput,
    setShowEditDeptInput,
    setUApprovalLevel,
    setUCourse,
    setUEmpId,
    setUFullName,
    setUIsAdmin,
    setUIsTrainingEditor,
    setUPassword,
    setUPhone,
    setUPosition,
    setUsers,
    showAddCourseInput,
    showAddDeptInput,
    showEditCourseInput,
    showEditDeptInput,
    t,
    uApprovalLevel,
    uCourse,
    uEmpId,
    uFullName,
    uIsAdmin,
    uIsTrainingEditor,
    uPassword,
    uPhone,
    uPosition,
    users,
  } = useApp();

    const [accessDraft, setAccessDraft] = useState(null);
    const [visiblePasswords, setVisiblePasswords] = useState({});
    const [showFormPassword, setShowFormPassword] = useState(false);
    const [employeeIdError, setEmployeeIdError] = useState(false);
    const [deleteUserTarget, setDeleteUserTarget] = useState(null);
    const [orgDialog, setOrgDialog] = useState(null);
    const [orgDialogValue, setOrgDialogValue] = useState('');
    const [orgDialogError, setOrgDialogError] = useState('');

    if (!currentUser || currentUser.role !== 'admin') {
      return (
        <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-gray-200 max-w-md w-full p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <BrandLogo />
              <div className="flex items-center gap-2">
                <LanguageToggle lang={lang} onChange={setLang} />
                <span className="text-xs bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full font-semibold">
                  {lang === 'th' ? 'ระบบผู้ดูแล' : 'Admin Portal'}
                </span>
              </div>
            </div>
            <h1 className="text-lg font-bold text-gray-900">
              {lang === 'th' ? 'เข้าสู่ระบบจัดการสิทธิ์ผู้ใช้' : 'Admin User Management Sign In'}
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
                    String(u.empId || '').trim() === loginEmpId.trim() &&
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

    const isAutoCaddie = isCaddieEmpId(uEmpId);
    const isCaddieForm = isAutoCaddie || (!isStaffEmpId(uEmpId) && uPosition.trim().toLowerCase() === 'caddie');

    const resolveBaseRole = (empId, position) =>
      isCaddieEmpId(empId) ? 'caddie' : isStaffEmpId(empId) ? 'staff' :
      String(position || '').trim().toLowerCase() === 'caddie' ? 'caddie' : 'staff';

    const renameDepartmentReferences = (oldName, newName) => {
      const rename = (items) => items.map((item) => item === oldName ? newName : item);
      setChapters((current) => current.map((chapter) => Array.isArray(chapter.allowedDepartments) ? { ...chapter, allowedDepartments: rename(chapter.allowedDepartments) } : chapter));
      setChannels((current) => current.map((channel) => Array.isArray(channel.allowedDepartments) ? { ...channel, allowedDepartments: rename(channel.allowedDepartments) } : channel));
      setHighlights((current) => current.map((highlight) => ({ ...highlight, ...(Array.isArray(highlight.allowedDepartments) ? { allowedDepartments: rename(highlight.allowedDepartments) } : {}), ...(highlight.department === oldName ? { department: newName } : {}) })));
      setCaddieSettings((current) => ({ ...current, ...(Array.isArray(current.visibleDepartments) ? { visibleDepartments: rename(current.visibleDepartments) } : {}), ...(Array.isArray(current.editorDepartments) ? { editorDepartments: rename(current.editorDepartments) } : {}) }));
    };

    const openOrgDialog = (action, kind, name, fromForm = false) => {
      setOrgDialog({ action, kind, name, fromForm });
      setOrgDialogValue(name);
      setOrgDialogError('');
    };

    const submitOrgDialog = (event) => {
      event.preventDefault();
      if (!orgDialog) return;
      const { action, kind, name, fromForm } = orgDialog;
      const isDepartment = kind === 'department';
      if (action === 'delete') {
        if (isDepartment) {
          setDepartments((current) => current.filter((item) => item !== name));
          if (fromForm) { setUPosition(''); setShowEditDeptInput(false); }
        } else {
          setCourses((current) => current.filter((item) => item !== name));
          if (fromForm) { setUCourse(''); setShowEditCourseInput(false); }
        }
      } else {
        const nextName = isDepartment ? orgDialogValue.trim() : orgDialogValue.trim().toUpperCase();
        const items = isDepartment ? departments : courses;
        if (!nextName) {
          setOrgDialogError(lang === 'th' ? 'กรุณากรอกชื่อ' : 'Please enter a name.');
          return;
        }
        if (items.some((item) => item !== name && item.toLowerCase() === nextName.toLowerCase())) {
          setOrgDialogError(lang === 'th' ? 'ชื่อนี้มีอยู่แล้ว' : 'This name already exists.');
          return;
        }
        if (isDepartment) {
          setDepartments((current) => current.map((item) => item === name ? nextName : item));
          setUsers((current) => current.map((user) => user.position === name ? { ...user, position: nextName } : user));
          renameDepartmentReferences(name, nextName);
        } else {
          setCourses((current) => current.map((item) => item === name ? nextName : item));
          setUsers((current) => current.map((user) => user.course === name ? { ...user, course: nextName } : user));
        }
      }
      setOrgDialog(null);
    };

    const handleToggleAdminRole = (targetUser) => {
      if (targetUser.id === 'u-1' || targetUser.id === currentUser.id) return;
      if (isCaddieEmpId(targetUser.empId) && targetUser.role !== 'admin') return;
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
      const originalUser = users.find((user) => user.id === adminEditUserId);
      const unchangedId = Boolean(originalUser && String(originalUser.empId).trim() === uEmpId.trim());
      if (isCaddieEmpId(uEmpId) && uIsAdmin && !(unchangedId && originalUser?.role === 'admin')) {
        setEmployeeIdError('caddieCannotBeAdmin');
        return;
      }
      const validation = validateEmpIdFormat(uEmpId, { allowLegacy: unchangedId });
      if (!validation.isValid && !(unchangedId && validation.errorKey === 'invalidStaffPrefix')) {
        setEmployeeIdError(validation.errorKey);
        return;
      }
      if (isCaddieEmpId(uEmpId) && !uCourse) { setEmployeeIdError('chooseCaddieCourse'); return; }
      if (hasDuplicateUserIdentity(users, { empId: uEmpId, course: uCourse, excludeUserId: adminEditUserId })) {
        setEmployeeIdError(isCaddieEmpId(uEmpId) ? 'duplicateCaddieId' : 'duplicateEmpId');
        return;
      }
      setEmployeeIdError(false);
      const autoCaddie = isCaddieEmpId(uEmpId);
      const finalPosition = autoCaddie ? 'Caddie' : uPosition.trim() || 'Staff';
      const baseRole = autoCaddie ? 'caddie' : getCourseFromEmpId(uEmpId) ? 'staff' : unchangedId && originalUser.role !== 'admin' ? originalUser.role : resolveBaseRole(uEmpId, finalPosition);
      const preserveLegacyAdmin = unchangedId && originalUser?.role === 'admin';
      const finalRole = uIsAdmin && (!autoCaddie || preserveLegacyAdmin) ? 'admin' : baseRole;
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
                  ...((u.id === 'u-1' || finalRole === 'admin') && baseRole !== 'caddie'
                    ? {}
                    : { isTrainingEditor: baseRole === 'caddie' ? false : uIsTrainingEditor }),
                  approvalLevel: finalApprovalLevel,
                }
              : u
          )
        );
        setAdminEditUserId(null);
      } else {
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
            ...(finalRole === 'admin' && baseRole !== 'caddie'
              ? {}
              : { isTrainingEditor: baseRole === 'caddie' ? false : uIsTrainingEditor }),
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
      setUIsTrainingEditor(false);
      setShowFormPassword(false);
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
      setUIsTrainingEditor(false);
      setShowFormPassword(false);
      setEmployeeIdError(false);
      setUApprovalLevel('');
      setShowAddDeptInput(false);
      setShowEditDeptInput(false);
      setShowAddCourseInput(false);
      setShowEditCourseInput(false);
    };

    // Filtered & sorted users for Data Table
    const filteredAdminUsers = users.filter((u) => {
      if (adminSelectedCourse !== 'ALL' && resolveUserCourse(u) !== adminSelectedCourse) {
        return false;
      }
      if (
        adminSelectedDept !== 'ALL' &&
        (u.position || '').toLowerCase() !== adminSelectedDept.toLowerCase()
      ) {
        return false;
      }
      if (adminSelectedRole !== 'ALL' && (adminSelectedRole === 'editor'
        ? getTrainingRole(u, caddieSettings) !== 'editor'
        : u.role !== adminSelectedRole)) {
        return false;
      }
      if (adminUserSearch.trim()) {
        const q = adminUserSearch.toLowerCase().trim();
        return (
          u.empId.toLowerCase().includes(q) ||
          u.fullName.toLowerCase().includes(q) ||
          (u.phone && u.phone.includes(q)) ||
          (u.position && u.position.toLowerCase().includes(q)) ||
          (resolveUserCourse(u) || '').toLowerCase().includes(q)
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

    const handleSortColumn = (field) => {
      if (adminSortField === field) {
        setAdminSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
      } else {
        setAdminSortField(field);
        setAdminSortDir('asc');
      }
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
        label: lang === 'th' ? 'รายชื่อผู้ใช้งาน' : 'User Directory',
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
        badge: null,
      },
      {
        id: 'training-access',
        label: lang === 'th' ? 'สิทธิ์เข้าถึงบทเรียนออนไลน์' : 'E-learning access',
        icon: ShieldCheck,
        badge: null,
      },
    ];

    const previewPosition = isAutoCaddie ? (lang === 'th' ? 'แคดดี้' : 'Caddie') : uPosition || (lang === 'th' ? 'พนักงาน' : 'Staff');
    const previewRole = uIsAdmin ? 'admin' : isCaddieForm ? 'caddie' : 'staff';


    return (
      <div className="h-screen flex flex-col overflow-hidden bg-[#F7F8FA] text-[#1F2328]">
        {/* Admin Top Header */}
        <header className="bg-white border-b border-gray-200 px-4 sm:px-6 h-16 flex items-center justify-between sticky top-0 z-30 shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setAdminSidebarOpen(!adminSidebarOpen)}
              className="lg:hidden p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 cursor-pointer"
              aria-label={lang === 'th' ? 'เปิดหรือปิดเมนู' : 'Toggle Sidebar'}
            >
              <Menu className="w-4 h-4" />
            </button>
            <BrandLogo />
            <span className="text-xs font-bold bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full hidden sm:inline-block">
              {t.adminPortalBadge}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <LanguageToggle lang={lang} onChange={setLang} />
            <button
              onClick={() => navigateTo('#/')}
              className="bg-[#4B89F3] hover:bg-[#3A78E2] text-white text-xs font-medium px-3.5 py-2 rounded-lg transition cursor-pointer"
            >
              {t.backToWorkspace}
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
                          if (item.id === 'training-access') {
                            setAccessDraft({
                              visibleDepartments: [...(caddieSettings.visibleDepartments || [])],
                              visibleUserIds: [...(caddieSettings.visibleUserIds || [])],
                            });
                            setAdminSidebarOpen(false);
                            return;
                          }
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
                    <div className="text-[10px] text-gray-400">{lang === 'th' ? 'ผู้ดูแลระบบ' : 'Admin'}</div>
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
                    <div className="text-[10px] text-gray-400">{t.trainingEditor}</div>
                    <div className="text-sm font-bold text-blue-700">{users.filter((u) => getTrainingRole(u, caddieSettings) === 'editor').length}</div>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-gray-100">
                    <div className="text-[10px] text-gray-400">{lang === 'th' ? 'พนักงาน' : 'Staff'}</div>
                    <div className="text-sm font-bold text-gray-700">{users.filter((u) => u.role === 'staff').length}</div>
                  </div>
                  <div className="col-span-2 bg-white p-2 rounded-lg border border-gray-100">
                    <div className="text-[10px] text-gray-400">
                      {lang === 'th' ? 'แผนก / สนาม' : 'Depts / Courses'}
                    </div>
                    <div className="text-xs font-bold text-[#1D63ED]">
                      {departments.length} {lang === 'th' ? 'แผนก' : 'Depts'} · {courses.length} {lang === 'th' ? 'สนาม' : 'Courses'}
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
                    {lang === 'th' ? 'รหัส' : 'ID'}: {currentUser.empId} · {lang === 'th' ? 'ผู้ดูแลระบบ' : 'Admin'}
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
                        <span>{lang === 'th' ? 'รายชื่อผู้ใช้งานในระบบ' : 'Registered Users Data Table'}</span>
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1D63ED] border border-blue-200">
                          {filteredAdminUsers.length} / {users.length} {lang === 'th' ? 'คน' : (users.length === 1 ? 'user' : 'users')}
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
                          }}
                          className="w-full text-xs border border-gray-200 rounded-lg pl-8 pr-7 py-2 focus:outline-none focus:border-[#4B89F3] bg-white"
                        />
                        {adminUserSearch && (
                          <button
                            type="button"
                            onClick={() => {
                              setAdminUserSearch('');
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
                          }}
                          className="text-xs border border-gray-200 rounded-lg px-2.5 py-2 bg-white text-gray-800 font-medium focus:outline-none focus:border-[#4B89F3]"
                        >
                          <option value="ALL">
                            🏢 {lang === 'th' ? 'ทุกแผนก' : 'All Departments'}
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
                          }}
                          className="text-xs border border-gray-200 rounded-lg px-2.5 py-2 bg-white text-gray-800 font-medium focus:outline-none focus:border-[#4B89F3]"
                        >
                          <option value="ALL">
                            🛡️ {lang === 'th' ? 'ทุกสิทธิ์' : 'All Roles'}
                          </option>
                          <option value="admin">
                            ⭐ {lang === 'th' ? 'ผู้ดูแลระบบ' : 'Admin'} ({users.filter((u) => u.role === 'admin').length})
                          </option>
                          <option value="editor">{t.trainingEditor} ({users.filter((u) => getTrainingRole(u, caddieSettings) === 'editor').length})</option>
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
                        const count = users.filter((u) => resolveUserCourse(u) === crs).length;
                        const active = adminSelectedCourse === crs;
                        return (
                          <button
                            key={crs}
                            type="button"
                            onClick={() => {
                              setAdminSelectedCourse(active ? 'ALL' : crs);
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
                        ...sortedAdminUsers.map((u) => resolveUserCourse(u) || 'OC'),
                      ])
                    )
                      .filter((crs) => adminSelectedCourse === 'ALL' || crs === adminSelectedCourse)
                      .map((courseCode) => {
                        const courseUsers = sortedAdminUsers.filter(
                          (u) => (resolveUserCourse(u) || 'OC') === courseCode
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
                                {courseUsers.length} {lang === 'th' ? 'คน' : (courseUsers.length === 1 ? 'user' : 'users')}
                              </span>
                            </div>

                            {/* Course Data Table */}
                            <div className="overflow-x-auto">
                              <table className="w-full min-w-[1320px] table-fixed text-left border-collapse text-xs">
                                <colgroup><col className="w-12" /><col className="w-28" /><col className="w-52" /><col className="w-32" /><col className="w-36" /><col className="w-36" /><col className="hidden w-36 md:table-column" /><col className="w-36" /><col className="w-64" /></colgroup>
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
                                    <th className="py-2.5 px-4 text-right">{lang === 'th' ? 'จัดการ' : 'Actions'}</th>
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
                                            <span>{lang === 'th' ? 'ผู้ดูแลระบบ' : 'Admin'}</span>
                                          </span>
                                        ) : getTrainingRole(u, caddieSettings) === 'editor' ? (
                                          <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">{t.trainingEditor}</span>
                                        ) : u.role === 'caddie' ? (
                                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                                            {lang === 'th' ? 'แคดดี้' : 'Caddie'}
                                          </span>
                                        ) : (
                                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-gray-100 text-gray-600 border border-gray-200">
                                            {lang === 'th' ? 'พนักงาน' : 'Staff'}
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
                                            {u.approvalLevel === 'manager' ? (lang === 'th' ? 'ผู้จัดการ' : 'Manager') : (lang === 'th' ? 'หัวหน้างาน' : 'Supervisor')}
                                          </span>
                                        ) : (
                                          <span className="text-gray-400">-</span>
                                        )}
                                      </td>
                                      <td className="py-2.5 px-4 text-gray-500 hidden md:table-cell">
                                        {u.phone || '-'}
                                      </td>
                                      <td className="py-2.5 px-4 font-mono text-gray-600">
                                        <div className="flex items-center gap-2">
                                          <span className="max-w-20 truncate">{visiblePasswords[u.id] ? u.password : '••••'}</span>
                                          <button type="button" onClick={() => setVisiblePasswords((current) => ({ ...current, [u.id]: !current[u.id] }))} aria-label={visiblePasswords[u.id] ? (lang === 'th' ? 'ซ่อนรหัสผ่าน' : 'Hide password') : (lang === 'th' ? 'แสดงรหัสผ่าน' : 'Show password')} title={visiblePasswords[u.id] ? (lang === 'th' ? 'ซ่อนรหัสผ่าน' : 'Hide password') : (lang === 'th' ? 'แสดงรหัสผ่าน' : 'Show password')} className="rounded p-1 text-gray-500 hover:bg-gray-100">{visiblePasswords[u.id] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
                                        </div>
                                      </td>
                                      <td className="py-2.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                                        {u.id !== 'u-1' && u.id !== currentUser.id && (!isCaddieEmpId(u.empId) || u.role === 'admin') && (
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
                                                  ? 'ถอดสิทธิ์ผู้ดูแลระบบ'
                                                  : 'Revoke Admin'
                                                : lang === 'th'
                                                ? 'เพิ่มสิทธิ์ผู้ดูแลระบบ'
                                                : 'Grant Admin'
                                            }
                                          >
                                            <ShieldCheck className="w-3 h-3" />
                                            <span>
                                              {u.role === 'admin'
                                                ? lang === 'th'
                                                  ? 'ถอดสิทธิ์ผู้ดูแล'
                                                  : 'Revoke Admin'
                                                : lang === 'th'
                                                ? '+ ผู้ดูแลระบบ'
                                                : '+ Admin'}
                                            </span>
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setAdminEditUserId(u.id);
                                            setEmployeeIdError(false);
                                            setShowFormPassword(false);
                                            setUEmpId(u.empId);
                                            setUFullName(u.fullName);
                                            setUPhone(u.phone || '');
                                            setUPosition(u.position);
                                            setUCourse(resolveUserCourse(u) || '');
                                            setUPassword(u.password);
                                            setUIsAdmin(u.role === 'admin');
                                            setUIsTrainingEditor(getTrainingRole(u.role === 'admin' ? { ...u, role: 'staff', isAdmin: false } : u, caddieSettings) === 'editor');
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
                                        {u.id !== 'u-1' && u.id !== currentUser.id && (
                                          <button
                                            type="button"
                                            onClick={() => setDeleteUserTarget(u)}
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
                          setEmployeeIdError(false);
                          if (isCaddieEmpId(val)) {
                            setUPosition('Caddie');
                            setUApprovalLevel('');
                            if (!adminEditUserId || users.find((user) => user.id === adminEditUserId)?.role !== 'admin') setUIsAdmin(false);
                          } else if (getCourseFromEmpId(val)) {
                            setUCourse(getCourseFromEmpId(val));
                            if (uPosition.toLowerCase() === 'caddie') setUPosition('');
                          }
                        }}
                        className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#4B89F3]"
                      />
                      <p className="mt-1 text-[11px] text-gray-500">{t.empIdHelp}</p>
                      {employeeIdError && <p role="alert" className="mt-1 text-[11px] text-rose-600">{t[employeeIdError]}</p>}
                      {isAutoCaddie && (
                        <div className="mt-1.5 text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-md font-medium">
                          ✓ {lang === 'th' ? 'ตรวจพบเลข 3 หลัก: กำหนดสิทธิ์เป็นแคดดี้อัตโนมัติ' : '3-digit ID detected: Auto Caddie'}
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
                        placeholder={lang === 'th' ? 'เช่น สมหญิง ใจงาม' : 'e.g., Somying Jaingam'}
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
                      <div className="relative">
                        <input type={showFormPassword ? 'text' : 'password'} required placeholder={t.passwordPlaceholder} value={uPassword} onChange={(e) => setUPassword(e.target.value)} className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 pr-10 focus:outline-none focus:border-[#4B89F3]" />
                        <button type="button" onClick={() => setShowFormPassword((current) => !current)} aria-label={showFormPassword ? (lang === 'th' ? 'ซ่อนรหัสผ่าน' : 'Hide password') : (lang === 'th' ? 'แสดงรหัสผ่าน' : 'Show password')} className="absolute inset-y-0 right-0 px-3 text-gray-500">{showFormPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
                      </div>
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
                        value={lang === 'th' ? 'แคดดี้' : 'Caddie'}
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
                          <span>{lang === 'th' ? 'เพิ่ม' : 'Add'}</span>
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
                          <span>{t.edit}</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Select Golf Course with Add & Edit Pop-up Buttons */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      {lang === 'th' ? 'สนามกอล์ฟที่สังกัด *' : 'Assigned Golf Course *'}
                    </label>
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5">
                      <select
                        value={uCourse}
                        onChange={(e) => {
                          setUCourse(e.target.value);
                          setEmployeeIdError(false);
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
                            {crs} - {(lang === 'th' ? COURSE_DETAILS[crs]?.nameTh : COURSE_DETAILS[crs]?.name) || crs}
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
                        <span>{lang === 'th' ? 'เพิ่ม' : 'Add'}</span>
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
                        <span>{t.edit}</span>
                      </button>
                    </div>
                    {getCourseFromEmpId(uEmpId) && uCourse && getCourseFromEmpId(uEmpId) !== uCourse && <p className="mt-1 text-[11px] text-amber-700" role="status">{t.coursePrefixMismatch}</p>}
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
                        {lang === 'th' ? 'หัวหน้างาน' : 'Supervisor'}
                      </option>
                      <option value="manager">
                        {lang === 'th' ? 'ผู้จัดการ' : 'Manager'}
                      </option>
                    </select>
                    <p className="mt-1 text-[11px] text-gray-500">
                      {lang === 'th'
                        ? 'ผู้จัดการมีระดับสูงกว่าหัวหน้างาน'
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
                        disabled={adminEditUserId === 'u-1' || adminEditUserId === currentUser.id || (isAutoCaddie && users.find((user) => user.id === adminEditUserId)?.role !== 'admin')}
                        onChange={(e) => setUIsAdmin(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-amber-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                          <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
                          <span>
                            {lang === 'th'
                              ? 'เพิ่มสิทธิ์ผู้ดูแลระบบ'
                              : 'Grant Admin Permission'}
                          </span>
                        </div>
                        <p className="text-[11px] text-amber-800/80 mt-0.5 leading-relaxed">
                          {adminEditUserId === 'u-1'
                            ? lang === 'th'
                              ? 'บัญชีผู้ดูแลระบบหลักไม่สามารถถอดสิทธิ์ผู้ดูแลได้'
                              : 'Primary Admin account cannot have Admin permission removed.'
                            : adminEditUserId === currentUser.id
                            ? lang === 'th'
                              ? 'ไม่สามารถถอดสิทธิ์ผู้ดูแลของบัญชีที่กำลังใช้งานอยู่ได้'
                              : 'Cannot revoke Admin permission from your own active account.'
                            : lang === 'th'
                            ? 'อนุญาตให้เข้าหน้าผู้ดูแล เห็นข้อมูลทุกสนาม และจัดการผู้ใช้และเนื้อหาได้ทุกแผนก'
                            : 'Allow this user to access the Admin Portal, view all golf courses, and manage users and content regardless of department.'}
                        </p>
                      </div>
                    </label>
                  </div>

                  <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3.5">
                    <label className="flex items-start gap-3 text-xs text-blue-900">
                      <input type="checkbox" checked={uIsAdmin || (!isCaddieForm && uIsTrainingEditor)} disabled={uIsAdmin || isCaddieForm} onChange={(event) => setUIsTrainingEditor(event.target.checked)} className="mt-0.5 h-4 w-4" />
                      <span><span className="block font-bold">{t.trainingEditorPermission}</span><span className="mt-1 block text-[11px]">{uIsAdmin ? (lang === 'th' ? 'ผู้ดูแลระบบมีสิทธิ์นี้โดยอัตโนมัติ' : 'Admins have this permission automatically.') : isCaddieForm ? (lang === 'th' ? 'บัญชีแคดดี้ไม่สามารถกำหนดสิทธิ์นี้ได้' : 'This permission is unavailable for caddie accounts.') : (lang === 'th' ? 'สร้างและแก้ไขเนื้อหาการอบรมได้' : 'Create and edit training content.')}</span></span>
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
                    <span>{lang === 'th' ? 'ตัวอย่างบัตรผู้ใช้งาน' : 'Account Preview'}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                      {lang === 'th' ? 'ตัวอย่าง' : 'Live'}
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
                          {lang === 'th' ? 'รหัส' : 'ID'}: <span className="font-mono font-semibold text-gray-700">{uEmpId.trim() || '---'}</span>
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
                          <span>{lang === 'th' ? 'ผู้ดูแลระบบ' : 'Admin'}</span>
                        </span>
                      )}
                      {(uIsAdmin || (!isCaddieForm && uIsTrainingEditor)) && <span className="rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">{t.trainingEditor}</span>}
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
                              ? 'เห็นทุกสนาม (ผู้ดูแลระบบ)'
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
                      🏢 {lang === 'th' ? 'จัดการแผนก' : 'Manage Departments'}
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
                      <span>{lang === 'th' ? 'เพิ่ม' : 'Add'}</span>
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
                              ({count} {lang === 'th' ? 'คน' : (count === 1 ? 'user' : 'users')})
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openOrgDialog('rename', 'department', dept)}
                              className="px-2 py-1 rounded bg-amber-50 text-amber-700 hover:bg-amber-100 font-medium cursor-pointer"
                            >
                              {t.edit}
                            </button>
                            <button
                              type="button"
                              onClick={() => openOrgDialog('delete', 'department', dept)}
                              aria-label={lang === 'th' ? `ลบแผนก ${dept}` : `Delete department ${dept}`}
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
                      ⛳ {lang === 'th' ? 'จัดการสนามกอล์ฟ' : 'Manage Golf Courses'}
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
                      <span>{lang === 'th' ? 'เพิ่ม' : 'Add'}</span>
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
                              ({count} {lang === 'th' ? 'คน' : (count === 1 ? 'user' : 'users')})
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openOrgDialog('rename', 'course', crs)}
                              className="px-2 py-1 rounded bg-amber-50 text-amber-700 hover:bg-amber-100 font-medium cursor-pointer"
                            >
                              {t.edit}
                            </button>
                            <button
                              type="button"
                              onClick={() => openOrgDialog('delete', 'course', crs)}
                              aria-label={lang === 'th' ? `ลบสนาม ${crs}` : `Delete course ${crs}`}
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

        {deleteUserTarget && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-labelledby="delete-user-title" onClick={(event) => { if (event.target === event.currentTarget) setDeleteUserTarget(null); }}>
            <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
              <h2 id="delete-user-title" className="text-sm font-bold text-gray-900">{lang === 'th' ? 'ยืนยันการลบผู้ใช้' : 'Delete user?'}</h2>
              <p className="mt-2 text-xs leading-relaxed text-gray-600">{lang === 'th' ? `ต้องการลบบัญชี “${deleteUserTarget.fullName}” (${deleteUserTarget.empId}) หรือไม่?` : `Delete the account for “${deleteUserTarget.fullName}” (${deleteUserTarget.empId})?`}</p>
              <div className="mt-5 flex justify-end gap-2">
                <button type="button" onClick={() => setDeleteUserTarget(null)} className="min-h-11 rounded-lg border border-gray-200 px-4 text-xs">{t.cancel}</button>
                <button type="button" onClick={() => { if (deleteUserTarget.id !== 'u-1' && deleteUserTarget.id !== currentUser.id) setUsers((current) => current.filter((user) => user.id !== deleteUserTarget.id)); setDeleteUserTarget(null); }} className="min-h-11 rounded-lg bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700">{t.delete}</button>
              </div>
            </div>
          </div>
        )}

        {orgDialog && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-labelledby="org-dialog-title" onClick={(event) => { if (event.target === event.currentTarget) setOrgDialog(null); }}>
            <form onSubmit={submitOrgDialog} className="w-full max-w-md space-y-4 rounded-2xl bg-white p-5 shadow-xl">
              <h2 id="org-dialog-title" className="text-sm font-bold text-gray-900">
                {orgDialog.action === 'rename'
                  ? (orgDialog.kind === 'department' ? (lang === 'th' ? 'แก้ไขชื่อแผนก' : 'Rename department') : (lang === 'th' ? 'แก้ไขรหัสสนาม' : 'Rename course'))
                  : (orgDialog.kind === 'department' ? (lang === 'th' ? 'ยืนยันการลบแผนก' : 'Delete department?') : (lang === 'th' ? 'ยืนยันการลบสนาม' : 'Delete course?'))}
              </h2>
              {orgDialog.action === 'rename' ? (
                <label className="block text-xs font-semibold text-gray-700">
                  {orgDialog.kind === 'department' ? (lang === 'th' ? 'ชื่อแผนก' : 'Department name') : (lang === 'th' ? 'รหัสสนาม' : 'Course code')}
                  <input autoFocus value={orgDialogValue} onChange={(event) => { setOrgDialogValue(event.target.value); setOrgDialogError(''); }} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 font-normal" />
                  {orgDialogError && <span role="alert" className="mt-1 block text-rose-600">{orgDialogError}</span>}
                </label>
              ) : (
                <>
                  <p className="text-xs text-gray-600">{lang === 'th' ? `ต้องการลบ “${orgDialog.name}” หรือไม่?` : `Delete “${orgDialog.name}”?`}</p>
                  {(() => {
                    const count = users.filter((user) => orgDialog.kind === 'department' ? String(user.position || '').toLowerCase() === orgDialog.name.toLowerCase() : user.course === orgDialog.name).length;
                    return count > 0 && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">{lang === 'th' ? `มีผู้ใช้ ${count} คนอยู่ในรายการนี้ การลบจะไม่เปลี่ยนข้อมูลสังกัดของผู้ใช้โดยอัตโนมัติ` : `${count} ${count === 1 ? 'user is' : 'users are'} assigned here. Deleting this entry will not automatically change their assignment.`}</p>;
                  })()}
                </>
              )}
              <div className="flex justify-end gap-2 border-t border-gray-100 pt-3">
                <button type="button" onClick={() => setOrgDialog(null)} className="min-h-11 rounded-lg border border-gray-200 px-4 text-xs">{t.cancel}</button>
                <button type="submit" className={`min-h-11 rounded-lg px-4 text-xs font-semibold text-white ${orgDialog.action === 'delete' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#4B89F3] hover:bg-blue-700'}`}>{orgDialog.action === 'delete' ? t.delete : t.saveChanges}</button>
              </div>
            </form>
          </div>
        )}
        {accessDraft && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-labelledby="training-access-title" onClick={(event) => { if (event.target === event.currentTarget) setAccessDraft(null); }}>
            <div className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl">
              <div className="flex items-center justify-between gap-3">
                <h2 id="training-access-title" className="text-sm font-bold text-gray-900">{lang === 'th' ? 'สิทธิ์เข้าถึงบทเรียนออนไลน์' : 'E-learning access'}</h2>
                <button type="button" onClick={() => setAccessDraft(null)} aria-label={lang === 'th' ? 'ปิด' : 'Close'}><X className="h-5 w-5 text-gray-500" /></button>
              </div>
              <p className="text-xs text-gray-600">{lang === 'th' ? 'เลือกแผนกและบุคคลเพิ่มเติมที่สามารถเข้าถึงบทเรียนออนไลน์' : 'Select departments and additional employees who can access E-learning.'}</p>
              <p className="text-[11px] text-gray-500">{lang === 'th' ? 'ผู้ดูแล ผู้จัดการเนื้อหา และแคดดี้ยังคงเข้าถึงได้ตามสิทธิ์เดิม' : 'Admins, content editors, and caddies retain their existing access.'}</p>
              <div className="space-y-2 text-xs font-semibold text-gray-700">
                <span>{lang === 'th' ? 'แผนกที่เข้าถึงได้' : 'Departments with access'}</span>
                <MultiSelectDropdown options={departments.map((department) => ({ value: department, label: department }))} value={accessDraft.visibleDepartments} onChange={(visibleDepartments) => setAccessDraft((current) => ({ ...current, visibleDepartments }))} placeholder={lang === 'th' ? 'เลือกแผนก' : 'Choose departments'} lang={lang} />
                <span className="block pt-2">{lang === 'th' ? 'บุคคลเพิ่มเติม' : 'Additional employees'}</span>
                <MultiSelectDropdown options={users.map((user) => ({ value: user.id, label: user.fullName, description: `${lang === 'th' ? 'รหัสพนักงาน' : 'Employee ID'}: ${user.empId} • ${user.position || ''} • ⛳ ${resolveUserCourse(user) || '—'}` }))} value={accessDraft.visibleUserIds} onChange={(visibleUserIds) => setAccessDraft((current) => ({ ...current, visibleUserIds }))} placeholder={lang === 'th' ? 'เลือกบุคคล' : 'Choose employees'} lang={lang} />
              </div>
              <div className="flex justify-end gap-2 border-t border-gray-100 pt-3">
                <button type="button" onClick={() => setAccessDraft(null)} className="min-h-11 rounded-lg border border-gray-200 px-4 text-xs">{t.cancel}</button>
                <button type="button" onClick={() => { setCaddieSettings((current) => ({ ...current, ...accessDraft })); setAccessDraft(null); }} className="min-h-11 rounded-lg bg-[#4B89F3] px-4 text-xs font-semibold text-white">{t.saveChanges}</button>
              </div>
            </div>
          </div>
        )}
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
                  {lang === 'th' ? 'ชื่อแผนก' : 'Department Name'}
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
                  onClick={() => openOrgDialog('delete', 'department', uPosition, true)}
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
                      renameDepartmentReferences(oldDept, trimmed);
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
                  placeholder={lang === 'th' ? 'เช่น OC, PL, WS, RH...' : 'e.g. OC, PL, WS, RH...'}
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
                  onClick={() => openOrgDialog('delete', 'course', uCourse, true)}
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
