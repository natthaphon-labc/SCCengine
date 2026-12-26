import {
  AtSign,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function NotificationsView() {
  const {
    currentUser,
    handleApproveTraining,
    lang,
    myNotifications,
    notifications,
    railView,
    setNotifications,
    setRailView,
    t,
    users,
  } = useApp();

  return (
    <>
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
    </>
  );
}
