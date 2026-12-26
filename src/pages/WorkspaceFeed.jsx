import {
  Edit3,
  ExternalLink,
  Image as ImageIcon,
  MoreVertical,
  Paperclip,
  Plus,
  Smile,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { getTrainingDurationHours } from '../utils/trainingHelpers';
import { formatFileSize } from '../utils/trainingFileStore';
import { normalizeMeetingUrl } from '../api/trainingApi';
import PostAttachment from '../components/PostAttachment';
import DatePickerDropdown from '../components/DatePickerDropdown';
import DearInputDropdown from '../components/DearInputDropdown';
import TimeRangePickerDropdown from '../components/TimeRangePickerDropdown';
import { useApp } from '../context/AppContext';

export default function WorkspaceFeed() {
  const {
    POST_EMOJIS,
    activeChannel,
    activeEmojiPickerPostId,
    activeReplyMenuId,
    activeTrainingSession,
    addChannelOpen,
    attendanceTrackingError,
    canAddChannel,
    canManageWorkspaceItem,
    channelDepartmentOptions,
    channelFeedItems,
    channelMeetings,
    channelMenuOpenId,
    channels,
    clearPostComposer,
    composerMode,
    currentChannel,
    currentUser,
    departments,
    editingChannel,
    editingMeeting,
    editingPost,
    editingReply,
    expandedReplies,
    formAttachments,
    formContent,
    formDate,
    formDear,
    formLocation,
    formSubject,
    formTime,
    handleDeletePost,
    handleDeleteMeeting,
    handleDeleteReply,
    handleFinishTraining,
    handleJoinMeeting,
    handlePostFileSelection,
    handlePublishMeeting,
    handlePublishPost,
    handleRejoinMeeting,
    handleReplyPost,
    handleResumeMeeting,
    handleSaveEditedMeeting,
    handleSaveEditedPost,
    handleSaveEditedReply,
    handleTogglePostEmoji,
    handleToggleReplyLike,
    handleToggleTrainingAttendance,
    lang,
    meetComposerOpen,
    meetContent,
    meetDate,
    meetLink,
    meetPlatform,
    meetSubject,
    meetTimeRange,
    newChannelAllowedDepts,
    newChannelAllowedUserIds,
    newChannelName,
    newChannelVisType,
    openDropdownId,
    postAttachmentError,
    postFileInputRef,
    postUploadBusy,
    railView,
    replyTexts,
    setActiveChannel,
    setActiveEmojiPickerPostId,
    setActiveReplyMenuId,
    setAddChannelOpen,
    setChannelMenuOpenId,
    setChannels,
    setComposerMode,
    setEditingChannel,
    setEditingMeeting,
    setEditingPost,
    setEditingReply,
    setExpandedReplies,
    setFormAttachments,
    setFormContent,
    setFormDate,
    setFormDear,
    setFormLocation,
    setFormSubject,
    setFormTime,
    setMeetComposerOpen,
    setMeetContent,
    setMeetDate,
    setMeetLink,
    setMeetPlatform,
    setMeetSubject,
    setMeetTimeRange,
    setNewChannelAllowedDepts,
    setNewChannelAllowedUserIds,
    setNewChannelName,
    setNewChannelVisType,
    setOpenDropdownId,
    setReplyTexts,
    t,
    trackedTrainingSessions,
    users,
    visibleChannels,
  } = useApp();

  return (
    <>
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
                      {canManageWorkspaceItem(ch) && <div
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
                                  if (!canManageWorkspaceItem(ch)) return;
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
                      </div>}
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
                      const canManage = canManageWorkspaceItem(post);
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
                                            handleDeleteMeeting(post);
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
                                        href={normalizeMeetingUrl(post.meetLink) || undefined}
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
                      const canManage = canManageWorkspaceItem(meet);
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
                                        if (meet.isLegacyMeeting) setEditingMeeting({ ...meet });
                                        else setEditingPost({ ...meet });
                                        setOpenDropdownId(null);
                                      }}
                                      className="w-full text-left px-3.5 py-2 hover:bg-gray-50 flex items-center gap-2 text-gray-700"
                                    >
                                      <Edit3 className="w-3.5 h-3.5 text-blue-600" />
                                      {t.edit}
                                    </button>
                                    <button
                                      onClick={() => {
                                        if (meet.isLegacyMeeting) handleDeleteMeeting(meet);
                                        else handleDeletePost(meet);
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
                createdByUserId: currentUser.id,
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
              const savedChannel = channels.find((channel) => channel.id === editingChannel.id);
              if (!savedChannel || !canManageWorkspaceItem(savedChannel)) return;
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
    </>
  );
}
