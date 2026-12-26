import { isCaddieEmpId, resolveUserCourse } from './employeeId.js';

export function addTrainingCompletionNotification(setNotifications, session, trainee, lang) {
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

export function createTrainingCompletionSample(userId, lang) {
  return {
    id: `notif-training-completed-sample-${userId}`,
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

export function ensureTrainingCompletionSample(current, sample) {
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

export function addTrainingCompletionSample(setNotifications, userId, lang) {
  if (!import.meta.env.DEV) return;
  const sample = createTrainingCompletionSample(userId, lang);
  setNotifications((current) => ensureTrainingCompletionSample(current, sample));
}

export function buildMentionNotifications({
  textToScan,
  sourceLabel,
  targetRailView,
  itemCourse = 'ALL',
  currentUser,
  users,
  departments,
}) {
  if (!textToScan || !currentUser) return [];
  const lower = textToScan.toLowerCase();
  const isAll = lower.includes('@all');

  const mentionedDepts = (departments || []).filter((dept) =>
    lower.includes(`@${dept.toLowerCase()}`)
  );

  const newNotifs = [];
  users.forEach((targetUser) => {
    if (targetUser.id === currentUser.id) return;
    if (itemCourse !== 'ALL' && resolveUserCourse(targetUser) !== itemCourse && targetUser.role !== 'admin') {
      return;
    }
    const matchName = lower.includes(`@${targetUser.fullName.toLowerCase()}`);
    const matchFirstName = lower.includes(`@${targetUser.fullName.split(' ')[0].toLowerCase()}`);
    const empId = String(targetUser.empId || '').trim().toLowerCase();
    const ambiguousCaddieId = isCaddieEmpId(empId) && users.filter((user) => String(user.empId || '').trim() === empId).length > 1;
    const matchEmpId = !ambiguousCaddieId && Boolean(empId) && (isCaddieEmpId(empId)
      ? new RegExp(`@${empId}(?!\\d)`).test(lower)
      : lower.includes(`@${empId}`));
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

  return newNotifs;
}
