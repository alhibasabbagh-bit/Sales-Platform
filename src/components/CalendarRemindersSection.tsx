import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  BellRing,
  Calendar as CalendarIcon,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Clock,
  Mail,
  MessageCircle,
  Phone,
  Plus,
  Send,
  Trash2,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { isOwnerEmail } from '../firebase';
import {
  Lead,
  Project,
  Reminder,
  ReminderStatus,
  ReminderTaskType,
} from '../types';
import {
  ARABIC_MONTHS,
  ARABIC_WEEKDAYS,
  buildClientWhatsAppReminderUrl,
  buildEmailReminderUrl,
  buildGoogleCalendarUrl,
  buildSelfWhatsAppReminderUrl,
  BrowserNotificationState,
  formatArabicDateLabel,
  formatArabicTimeLabel,
  formatDateToYMD,
  getMinutesUntilReminder,
  getTodayDateStr,
  parseReminderDateTime,
  REMINDER_STATUS_OPTIONS,
  REMINDER_TASK_TYPES,
} from '../utils/reminderHelpers';

interface CalendarRemindersSectionProps {
  projects: Project[];
  leads: Lead[];
  reminders: Reminder[];
  remindersLoading: boolean;
  isOwner: boolean;
  currentUserUid: string;
  currentUserEmail: string;
  soundEnabled: boolean;
  notificationPermission: BrowserNotificationState;
  onToggleSound: () => void;
  onTestBell: () => void;
  onAddReminder: (data: {
    clientName: string;
    clientPhone: string;
    clientEmail: string;
    project: string;
    taskType: ReminderTaskType;
    date: string;
    time: string;
    notes: string;
  }) => Promise<void>;
  onUpdateReminderStatus: (
    reminder: Reminder,
    status: ReminderStatus
  ) => Promise<void>;
  onDeleteReminder: (reminderId: string) => Promise<void>;
}

type CalendarViewMode = 'month' | 'week';
type SideFilterMode = 'today' | 'upcoming' | 'all' | 'selected';
type OwnerViewScope = 'all' | 'mine' | 'marketers';

const TASK_TYPE_LIST: ReminderTaskType[] = [
  'follow_up',
  'meeting',
  'closing',
  'renewal',
];

function getMonthGridDays(year: number, month: number): {
  dateStr: string;
  dayNum: number;
  inCurrentMonth: boolean;
}[] {
  const firstDayOfMonth = new Date(year, month, 1);
  const startWeekday = firstDayOfMonth.getDay(); // 0 = Sunday
  const startDate = new Date(year, month, 1 - startWeekday);

  const cells: { dateStr: string; dayNum: number; inCurrentMonth: boolean }[] =
    [];
  for (let i = 0; i < 42; i++) {
    const dt = new Date(
      startDate.getFullYear(),
      startDate.getMonth(),
      startDate.getDate() + i
    );
    cells.push({
      dateStr: formatDateToYMD(dt),
      dayNum: dt.getDate(),
      inCurrentMonth: dt.getMonth() === month,
    });
  }
  return cells;
}

function getWeekDays(anchorDate: Date): {
  dateStr: string;
  dayNum: number;
  weekdayName: string;
  monthName: string;
}[] {
  const startOfWeek = new Date(
    anchorDate.getFullYear(),
    anchorDate.getMonth(),
    anchorDate.getDate() - anchorDate.getDay()
  );

  return Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(
      startOfWeek.getFullYear(),
      startOfWeek.getMonth(),
      startOfWeek.getDate() + i
    );
    return {
      dateStr: formatDateToYMD(dt),
      dayNum: dt.getDate(),
      weekdayName: ARABIC_WEEKDAYS[dt.getDay()],
      monthName: ARABIC_MONTHS[dt.getMonth()],
    };
  });
}

function getStatusClasses(status: ReminderStatus): string {
  switch (status) {
    case 'تم التواصل':
      return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
    case 'مؤجل':
      return 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800';
    case 'قيد الانتظار':
    default:
      return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800';
  }
}

export function CalendarRemindersSection({
  projects,
  leads,
  reminders,
  remindersLoading,
  isOwner,
  currentUserUid,
  currentUserEmail,
  soundEnabled,
  notificationPermission,
  onToggleSound,
  onTestBell,
  onAddReminder,
  onUpdateReminderStatus,
  onDeleteReminder,
}: CalendarRemindersSectionProps) {
  const todayStr = getTodayDateStr();
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
  const [selectedDateStr, setSelectedDateStr] = useState<string>(todayStr);
  const [sideFilter, setSideFilter] = useState<SideFilterMode>('upcoming');
  const [ownerViewScope, setOwnerViewScope] = useState<OwnerViewScope>('all');
  const [ownerMarketerFilter, setOwnerMarketerFilter] = useState<string>('all');

  // Add Reminder Modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [projectName, setProjectName] = useState(() => projects[0]?.title ?? '');
  const [taskType, setTaskType] = useState<ReminderTaskType>('follow_up');
  const [formDate, setFormDate] = useState(todayStr);
  const [formTime, setFormTime] = useState('11:00');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Close modal on Escape
  useEffect(() => {
    if (!isAddModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsAddModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAddModalOpen]);

  const normalizedCurrentEmail = currentUserEmail.trim().toLowerCase();

  const isOwnReminder = (r: Reminder) =>
    r.marketerUid === currentUserUid ||
    r.marketerEmail.trim().toLowerCase() === normalizedCurrentEmail;

  const isTeamMarketerReminder = (r: Reminder) =>
    !isOwnerEmail(r.marketerEmail);

  const uniqueMarketers = useMemo(() => {
    const emails = new Set<string>();
    reminders.forEach((r) => {
      if (r.marketerEmail && !isOwnerEmail(r.marketerEmail)) {
        emails.add(r.marketerEmail);
      }
    });
    return Array.from(emails).sort();
  }, [reminders]);

  const ownerCounts = useMemo(() => {
    let mine = 0;
    let marketers = 0;
    reminders.forEach((r) => {
      if (isOwnReminder(r)) mine += 1;
      if (isTeamMarketerReminder(r)) marketers += 1;
    });
    return { all: reminders.length, mine, marketers };
  }, [reminders, currentUserUid, normalizedCurrentEmail]);

  const visibleReminders = useMemo(() => {
    if (!isOwner) return reminders;
    let list = reminders;
    if (ownerViewScope === 'mine') {
      list = list.filter(isOwnReminder);
    } else if (ownerViewScope === 'marketers') {
      list = list.filter(isTeamMarketerReminder);
    }
    if (ownerViewScope !== 'mine' && ownerMarketerFilter !== 'all') {
      list = list.filter((r) => r.marketerEmail === ownerMarketerFilter);
    }
    return list;
  }, [
    reminders,
    isOwner,
    ownerViewScope,
    ownerMarketerFilter,
    currentUserUid,
    normalizedCurrentEmail,
  ]);

  const remindersByDate = useMemo(() => {
    const map: Record<string, Reminder[]> = {};
    visibleReminders.forEach((r) => {
      if (!map[r.date]) map[r.date] = [];
      map[r.date].push(r);
    });
    Object.keys(map).forEach((key) => {
      map[key].sort((a, b) => a.time.localeCompare(b.time));
    });
    return map;
  }, [visibleReminders]);

  const todayReminders = useMemo(
    () =>
      visibleReminders
        .filter((r) => r.date === todayStr)
        .sort((a, b) => a.time.localeCompare(b.time)),
    [visibleReminders, todayStr]
  );

  const upcomingReminders = useMemo(() => {
    return visibleReminders
      .filter((r) => r.date >= todayStr && r.status !== 'تم التواصل')
      .sort((a, b) => {
        const dtA = parseReminderDateTime(a.date, a.time).getTime();
        const dtB = parseReminderDateTime(b.date, b.time).getTime();
        return dtA - dtB;
      });
  }, [visibleReminders, todayStr]);

  const sideListReminders = useMemo(() => {
    if (sideFilter === 'today') return todayReminders;
    if (sideFilter === 'upcoming') return upcomingReminders;
    if (sideFilter === 'selected') return remindersByDate[selectedDateStr] || [];
    return [...visibleReminders].sort((a, b) => {
      const dtA = parseReminderDateTime(a.date, a.time).getTime();
      const dtB = parseReminderDateTime(b.date, b.time).getTime();
      return dtB - dtA;
    });
  }, [
    sideFilter,
    todayReminders,
    upcomingReminders,
    remindersByDate,
    selectedDateStr,
    visibleReminders,
  ]);

  const monthCells = useMemo(
    () => getMonthGridDays(anchorDate.getFullYear(), anchorDate.getMonth()),
    [anchorDate]
  );

  const weekDays = useMemo(() => getWeekDays(anchorDate), [anchorDate]);

  const periodHeading = useMemo(() => {
    if (viewMode === 'month') {
      return `${ARABIC_MONTHS[anchorDate.getMonth()]} ${anchorDate.getFullYear()}`;
    }
    const first = weekDays[0];
    const last = weekDays[6];
    if (first.monthName === last.monthName) {
      return `${first.dayNum} - ${last.dayNum} ${first.monthName} ${anchorDate.getFullYear()}`;
    }
    return `${first.dayNum} ${first.monthName} - ${last.dayNum} ${last.monthName}`;
  }, [viewMode, anchorDate, weekDays]);

  const handleNavigate = (direction: -1 | 1) => {
    setAnchorDate((prev) => {
      if (viewMode === 'month') {
        return new Date(prev.getFullYear(), prev.getMonth() + direction, 1);
      }
      return new Date(
        prev.getFullYear(),
        prev.getMonth(),
        prev.getDate() + direction * 7
      );
    });
  };

  const handleGoToday = () => {
    setAnchorDate(new Date());
    setSelectedDateStr(todayStr);
    setSideFilter('today');
  };

  const openAddModalForDate = (dateStr: string) => {
    setFormDate(dateStr);
    setSelectedDateStr(dateStr);
    if (!projectName && projects[0]) {
      setProjectName(projects[0].title);
    }
    setIsAddModalOpen(true);
  };

  const handleLeadQuickFill = (leadId: string) => {
    const found = leads.find((l) => l.id === leadId);
    if (!found) return;
    setClientName(found.name);
    setClientPhone(found.phone);
    if (found.project) setProjectName(found.project);
    if (found.notes && !notes) setNotes(found.notes);
  };

  const handleSubmitReminder = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = clientName.trim();
    const cleanPhone = clientPhone.trim();
    if (!cleanName || cleanPhone.length < 5 || !formDate || !formTime) return;

    setSaving(true);
    try {
      await onAddReminder({
        clientName: cleanName,
        clientPhone: cleanPhone,
        clientEmail: clientEmail.trim(),
        project: projectName || projects[0]?.title || 'استشارة عامة',
        taskType,
        date: formDate,
        time: formTime,
        notes: notes.trim(),
      });
      setClientName('');
      setClientPhone('');
      setClientEmail('');
      setNotes('');
      setSelectedDateStr(formDate);
      setSideFilter('selected');
      setIsAddModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div id="calendar-reminders-section" className="space-y-6">
      {/* Top Calendar Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
              <CalendarIcon className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <span>التقويم والمواعيد</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              {isOwner
                ? 'متابعة جميع مواعيد المسوّقين وتذكيرات العملاء مع إشعارات تلقائية قبل الموعد بـ 15 دقيقة.'
                : 'نظّم مواعيد متابعة عملائك، فعّل التذكير الصوتي قبل 15 دقيقة، وأرسل تذكيرات واتساب وإيميل بضغطة زر.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Sound Alert & Browser Notifications Toggle */}
            <button
              type="button"
              onClick={onToggleSound}
              title={
                soundEnabled
                  ? 'كتم صوت التذكير قبل 15 دقيقة وعند الموعد'
                  : 'تفعيل صوت التذكير وإشعارات المتصفح'
              }
              className={`px-3 py-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                soundEnabled
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
              <span>
                {soundEnabled ? 'التنبيه الصوتي مفعّل' : 'الصوت مكتوم'}
                {soundEnabled && notificationPermission === 'granted'
                  ? ' · إشعارات مفعّلة'
                  : ''}
              </span>
            </button>

            {/* Test Bell & Request Notification Permission Button */}
            <button
              type="button"
              onClick={onTestBell}
              title="تجربة نغمة جرس التذكير وتفعيل إشعارات المتصفح"
              className="px-3 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 border border-amber-200 dark:border-amber-800/70 text-amber-800 dark:text-amber-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <BellRing className="w-3.5 h-3.5" />
              <span>تجربة صوت الجرس</span>
            </button>

            {/* View Mode Segmented Switch */}
            <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setViewMode('month')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  viewMode === 'month'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                عرض شهري
              </button>
              <button
                type="button"
                onClick={() => setViewMode('week')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  viewMode === 'week'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                عرض أسبوعي
              </button>
            </div>

            {/* Primary Add Button */}
            <button
              type="button"
              onClick={() => openAddModalForDate(selectedDateStr || todayStr)}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة موعد جديد</span>
            </button>
          </div>
        </div>

        {/* Owner-Only Quick View Filter Bar */}
        {isOwner && (
          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-extrabold text-amber-700 dark:text-amber-400 inline-flex items-center gap-1.5 ml-1">
                <Users className="w-3.5 h-3.5" />
                <span>تصفية المالك:</span>
              </span>

              <button
                type="button"
                onClick={() => {
                  setOwnerViewScope('mine');
                  setOwnerMarketerFilter('all');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap tabular-nums ${
                  ownerViewScope === 'mine'
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                مواعيدي الخاصة فقط ({ownerCounts.mine})
              </button>

              <button
                type="button"
                onClick={() => {
                  setOwnerViewScope('marketers');
                  setOwnerMarketerFilter('all');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap tabular-nums ${
                  ownerViewScope === 'marketers'
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                مواعيد المسوّقين ({ownerCounts.marketers})
              </button>

              <button
                type="button"
                onClick={() => {
                  setOwnerViewScope('all');
                  setOwnerMarketerFilter('all');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap tabular-nums ${
                  ownerViewScope === 'all'
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                الكل ({ownerCounts.all})
              </button>
            </div>

            {ownerViewScope !== 'mine' && uniqueMarketers.length > 0 && (
              <select
                value={ownerMarketerFilter}
                onChange={(e) => setOwnerMarketerFilter(e.target.value)}
                aria-label="تصفية حسب إيميل المسوّق"
                className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="all">جميع المسوّقين</option>
                {uniqueMarketers.map((email) => (
                  <option key={email} value={email}>
                    {email}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        {/* Navigation & Color Legend Row */}
        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleNavigate(-1)}
              aria-label="الفترة السابقة"
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleGoToday}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors whitespace-nowrap"
            >
              اليوم
            </button>
            <button
              type="button"
              onClick={() => handleNavigate(1)}
              aria-label="الفترة التالية"
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mr-2 tabular-nums">
              {periodHeading}
            </h3>
          </div>

          {/* Task-Type Color Legend (clean unboxed text with color swatch) */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
            {TASK_TYPE_LIST.map((key) => {
              const meta = REMINDER_TASK_TYPES[key];
              return (
                <span key={key} className="inline-flex items-center gap-1.5">
                  <span className={`w-2.5 h-2.5 rounded-sm ${meta.dotClass}`} />
                  <span>{meta.label}</span>
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main 2-Column Workspace: Calendar Grid + Today/Upcoming Sidebar */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Calendar Grid Column */}
        <div className="xl:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          {viewMode === 'month' ? (
            <div>
              {/* Weekday Headers */}
              <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
                {ARABIC_WEEKDAYS.map((day) => (
                  <div
                    key={day}
                    className="py-3 px-2 text-center text-xs font-extrabold text-slate-600 dark:text-slate-300"
                  >
                    {day}
                  </div>
                ))}
              </div>

              {/* Monthly 6x7 Cells */}
              <div className="grid grid-cols-7 divide-x divide-x-reverse divide-slate-100 dark:divide-slate-800/80">
                {monthCells.map((cell) => {
                  const dayEvents = remindersByDate[cell.dateStr] || [];
                  const isToday = cell.dateStr === todayStr;
                  const isSelected = cell.dateStr === selectedDateStr;

                  return (
                    <div
                      key={cell.dateStr}
                      onClick={() => openAddModalForDate(cell.dateStr)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openAddModalForDate(cell.dateStr);
                        }
                      }}
                      className={`group min-h-[96px] sm:min-h-[114px] p-1.5 sm:p-2 border-b border-slate-100 dark:border-slate-800/80 text-right cursor-pointer transition-colors flex flex-col justify-between ${
                        !cell.inCurrentMonth
                          ? 'bg-slate-50/60 dark:bg-slate-950/40 text-slate-400 dark:text-slate-600'
                          : isSelected
                          ? 'bg-indigo-50/40 dark:bg-indigo-950/20'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span
                          className={`w-7 h-7 rounded-lg text-xs font-black tabular-nums flex items-center justify-center ${
                            isToday
                              ? 'bg-indigo-600 text-white'
                              : cell.inCurrentMonth
                              ? 'text-slate-800 dark:text-slate-200'
                              : 'text-slate-400 dark:text-slate-600'
                          }`}
                        >
                          {cell.dayNum}
                        </span>
                        <span
                          title="إضافة موعد في هذا اليوم"
                          className="w-6 h-6 rounded-md text-slate-400 opacity-0 group-hover:opacity-100 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 hover:text-indigo-600 dark:hover:text-indigo-300 flex items-center justify-center transition-opacity"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </span>
                      </div>

                      {/* Event Chips inside Cell */}
                      <div className="space-y-1 flex-1">
                        {dayEvents.slice(0, 3).map((ev) => {
                          const meta = REMINDER_TASK_TYPES[ev.taskType];
                          return (
                            <button
                              key={ev.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDateStr(cell.dateStr);
                                setSideFilter('selected');
                              }}
                              className={`w-full text-right px-1.5 py-1 rounded-md border text-[10px] sm:text-[11px] font-bold truncate flex items-center gap-1 transition-opacity ${
                                meta.chipClass
                              } ${ev.status === 'تم التواصل' ? 'opacity-60 line-through' : ''}`}
                              title={`${ev.time} - ${ev.clientName} (${meta.label})`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full shrink-0 ${meta.dotClass}`}
                              />
                              <span className="tabular-nums shrink-0 hidden sm:inline">
                                {ev.time}
                              </span>
                              <span className="truncate">{ev.clientName}</span>
                            </button>
                          );
                        })}
                        {dayEvents.length > 3 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedDateStr(cell.dateStr);
                              setSideFilter('selected');
                            }}
                            className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline px-1 tabular-nums"
                          >
                            +{dayEvents.length - 3} مواعيد أخرى
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Weekly Schedule View */
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {weekDays.map((day) => {
                const dayEvents = remindersByDate[day.dateStr] || [];
                const isToday = day.dateStr === todayStr;

                return (
                  <div
                    key={day.dateStr}
                    className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start gap-4 ${
                      isToday ? 'bg-indigo-50/40 dark:bg-indigo-950/20' : ''
                    }`}
                  >
                    {/* Day Label Column */}
                    <div className="sm:w-36 shrink-0 flex sm:flex-col items-center sm:items-start justify-between gap-2">
                      <div>
                        <p
                          className={`text-xs font-extrabold ${
                            isToday
                              ? 'text-indigo-600 dark:text-indigo-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {day.weekdayName} {isToday ? '· اليوم' : ''}
                        </p>
                        <p className="text-base font-black text-slate-900 dark:text-white tabular-nums mt-0.5">
                          {day.dayNum} {day.monthName}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openAddModalForDate(day.dateStr)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-indigo-100 dark:bg-slate-800 dark:hover:bg-indigo-950/60 text-slate-700 hover:text-indigo-700 dark:text-slate-300 dark:hover:text-indigo-300 text-[11px] font-bold inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                      >
                        <Plus className="w-3 h-3" />
                        <span>إضافة موعد</span>
                      </button>
                    </div>

                    {/* Day Appointments List */}
                    <div className="flex-1 space-y-2.5">
                      {dayEvents.length === 0 ? (
                        <p className="text-xs text-slate-400 dark:text-slate-500 py-2">
                          لا توجد مواعيد مسجلة في هذا اليوم — اضغط «إضافة موعد»
                          لجدولة متابعة.
                        </p>
                      ) : (
                        dayEvents.map((ev) => {
                          const meta = REMINDER_TASK_TYPES[ev.taskType];
                          return (
                            <div
                              key={ev.id}
                              onClick={() => {
                                setSelectedDateStr(day.dateStr);
                                setSideFilter('selected');
                              }}
                              className={`p-3 rounded-xl border cursor-pointer transition-colors flex flex-wrap items-center justify-between gap-2 ${meta.chipClass}`}
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 text-xs font-black">
                                  <span className="tabular-nums">
                                    {formatArabicTimeLabel(ev.time)}
                                  </span>
                                  <span>·</span>
                                  <span>{ev.clientName}</span>
                                  <span>·</span>
                                  <span className="font-bold opacity-85">
                                    {meta.label}
                                  </span>
                                </div>
                                <p className="text-[11px] opacity-80 mt-0.5 truncate">
                                  {ev.project}
                                  {isOwner && ev.marketerEmail
                                    ? ` · ${ev.marketerEmail}`
                                    : ''}
                                </p>
                              </div>
                              <span className="text-[11px] font-extrabold whitespace-nowrap">
                                {ev.status}
                              </span>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Side Panel: Today & Upcoming Appointments */}
        <aside className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col">
          <div className="mb-4">
            <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>مواعيد اليوم والمواعيد القادمة</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              إدارة الحالة وإرسال التذكيرات الفورية بضغطة زر
            </p>
          </div>

          {/* Side Filter Segmented Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 mb-4">
            <button
              type="button"
              onClick={() => setSideFilter('today')}
              className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap tabular-nums ${
                sideFilter === 'today'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              اليوم ({todayReminders.length})
            </button>
            <button
              type="button"
              onClick={() => setSideFilter('upcoming')}
              className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap tabular-nums ${
                sideFilter === 'upcoming'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              القادمة ({upcomingReminders.length})
            </button>
            <button
              type="button"
              onClick={() => setSideFilter('all')}
              className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap tabular-nums ${
                sideFilter === 'all'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              الكل ({visibleReminders.length})
            </button>
          </div>

          {sideFilter === 'selected' && (
            <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-slate-100 dark:border-slate-800 text-xs">
              <span className="font-bold text-indigo-600 dark:text-indigo-400">
                مواعيد يوم: {formatArabicDateLabel(selectedDateStr)}
              </span>
              <button
                type="button"
                onClick={() => setSideFilter('upcoming')}
                className="text-slate-500 hover:text-slate-800 dark:hover:text-white font-bold underline"
              >
                عرض القادمة
              </button>
            </div>
          )}

          {/* Appointments List */}
          {remindersLoading ? (
            <div className="py-12 text-center text-xs font-bold text-slate-400">
              جاري تحميل المواعيد والتذكيرات...
            </div>
          ) : sideListReminders.length === 0 ? (
            <div className="py-10 px-4 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
              <CalendarIcon className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto mb-2.5" />
              <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
                لا توجد مواعيد في هذا العرض
              </p>
              <p className="text-xs text-slate-400 mt-1 mb-4">
                اضغط على أي يوم في التقويم أو أضف موعد متابعة جديد الآن.
              </p>
              <button
                type="button"
                onClick={() => openAddModalForDate(selectedDateStr || todayStr)}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة موعد جديد</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3.5 max-h-[640px] overflow-y-auto pl-1">
              {sideListReminders.map((reminder) => {
                const meta = REMINDER_TASK_TYPES[reminder.taskType];
                const minsLeft = getMinutesUntilReminder(reminder);
                const isSoon =
                  reminder.status !== 'تم التواصل' &&
                  minsLeft >= -5 &&
                  minsLeft <= 15;
                const isLocked =
                  reminder.status === 'تم التواصل' && !isOwner;

                return (
                  <div
                    key={reminder.id}
                    className={`p-4 rounded-xl border transition-colors ${
                      isSoon
                        ? 'bg-amber-50/60 dark:bg-amber-950/25 border-amber-300 dark:border-amber-700'
                        : 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-700/80'
                    }`}
                  >
                    {/* Top Metadata Line */}
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold text-slate-600 dark:text-slate-300">
                          <span
                            className={`w-2 h-2 rounded-sm shrink-0 ${meta.dotClass}`}
                          />
                          <span>{meta.label}</span>
                          <span className="text-slate-300 dark:text-slate-600">
                            ·
                          </span>
                          <span className="tabular-nums text-indigo-600 dark:text-indigo-400">
                            {formatArabicTimeLabel(reminder.time)}
                          </span>
                          {isSoon && (
                            <span className="text-amber-700 dark:text-amber-300 font-black">
                              ·{' '}
                              {minsLeft <= 0
                                ? 'حان الموعد الآن'
                                : `خلال ${minsLeft} د`}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          {formatArabicDateLabel(reminder.date)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => void onDeleteReminder(reminder.id)}
                        aria-label="حذف الموعد"
                        title="حذف الموعد"
                        className="w-7 h-7 rounded-lg bg-white dark:bg-slate-800 text-slate-400 hover:text-red-500 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Client Info */}
                    <div className="space-y-1 mb-3">
                      <h4 className="text-sm font-black text-slate-900 dark:text-white">
                        {reminder.clientName}
                      </h4>
                      <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                        {reminder.project}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                        <span
                          dir="ltr"
                          className="inline-flex items-center gap-1 tabular-nums"
                        >
                          <Phone className="w-3 h-3 text-slate-400" />
                          {reminder.clientPhone}
                        </span>
                        {reminder.clientEmail && (
                          <span
                            dir="ltr"
                            className="inline-flex items-center gap-1 truncate max-w-full"
                          >
                            <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">
                              {reminder.clientEmail}
                            </span>
                          </span>
                        )}
                      </div>
                      {isOwner && reminder.marketerEmail && (
                        <p
                          dir="ltr"
                          className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 text-right"
                        >
                          المسوّق: {reminder.marketerEmail}
                        </p>
                      )}
                      {reminder.notes && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 pt-1 leading-relaxed">
                          &ldquo;{reminder.notes}&rdquo;
                        </p>
                      )}
                    </div>

                    {/* Status Selector */}
                    <div className="flex items-center justify-between gap-2 mb-3 pb-3 border-b border-slate-200/70 dark:border-slate-700/70">
                      <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        حالة الموعد:
                      </span>
                      <select
                        value={reminder.status}
                        disabled={isLocked}
                        onChange={(e) =>
                          void onUpdateReminderStatus(
                            reminder,
                            e.target.value as ReminderStatus
                          )
                        }
                        title={
                          isLocked
                            ? 'تم التواصل (للمالك فقط تعديل الحالة بعد الإتمام)'
                            : 'تغيير حالة الموعد'
                        }
                        className={`px-2.5 py-1 rounded-lg border text-xs font-bold outline-none cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed ${getStatusClasses(
                          reminder.status
                        )}`}
                      >
                        {REMINDER_STATUS_OPTIONS.map((st) => (
                          <option
                            key={st}
                            value={st}
                            className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                          >
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* 4 Smart Quick-Action Reminder Buttons */}
                    <div className="grid grid-cols-2 gap-1.5">
                      <a
                        href={buildClientWhatsAppReminderUrl(reminder)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>واتساب للعميل</span>
                      </a>

                      <a
                        href={buildSelfWhatsAppReminderUrl(reminder)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <Send className="w-3.5 h-3.5 shrink-0" />
                        <span>واتساب لنفسي</span>
                      </a>

                      <a
                        href={buildEmailReminderUrl(reminder)}
                        className="px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/70 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <Mail className="w-3.5 h-3.5 shrink-0" />
                        <span>تذكير بالإيميل</span>
                      </a>

                      <a
                        href={buildGoogleCalendarUrl(reminder)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 hover:bg-sky-50 dark:hover:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800/70 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <CalendarPlus className="w-3.5 h-3.5 shrink-0" />
                        <span>تقويم جوجل</span>
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </aside>
      </div>

      {/* Add New Reminder Modal */}
      {isAddModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-reminder-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsAddModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm overflow-y-auto"
        >
          <div className="modal-animate w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-800 shadow-2xl my-auto">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800 mb-5">
              <div>
                <h3
                  id="add-reminder-title"
                  className="text-lg font-black text-slate-900 dark:text-white"
                >
                  إضافة موعد متابعة وتذكير جديد
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  سيتم حفظ الموعد في حسابك وتفعيل التذكير المرئي والصوتي قبل
                  الموعد بـ 15 دقيقة.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitReminder} className="space-y-4">
              {/* Optional Quick-Fill from Registered Leads */}
              {leads.length > 0 && (
                <div>
                  <label
                    htmlFor="reminder-lead-import"
                    className="block text-xs font-bold text-indigo-600 dark:text-indigo-400 mb-1.5 flex items-center gap-1.5"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>استيراد سريع من عملائي المسجلين (اختياري)</span>
                  </label>
                  <select
                    id="reminder-lead-import"
                    defaultValue=""
                    onChange={(e) => handleLeadQuickFill(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/70 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">-- اختر عميلاً مسجلاً لتعبئة البيانات تلقائياً --</option>
                    {leads.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name} ({l.phone}) — {l.project}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Task Type Selector */}
              <div>
                <span className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  نوع المهمة *
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {TASK_TYPE_LIST.map((key) => {
                    const meta = REMINDER_TASK_TYPES[key];
                    const active = taskType === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setTaskType(key)}
                        className={`px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 transition-colors ${
                          active
                            ? meta.activeBorderClass
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span
                          className={`w-2.5 h-2.5 rounded-sm shrink-0 ${meta.dotClass}`}
                        />
                        <span className="truncate">{meta.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="rem-client-name"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    اسم العميل أو النشاط *
                  </label>
                  <input
                    id="rem-client-name"
                    type="text"
                    required
                    maxLength={120}
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="مثال: أحمد خليل / مطعم الريف"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="rem-client-phone"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    رقم الهاتف / واتساب *
                  </label>
                  <input
                    id="rem-client-phone"
                    type="tel"
                    required
                    minLength={5}
                    maxLength={30}
                    dir="ltr"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="079XXXXXXX"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-left tabular-nums outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="rem-client-email"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    البريد الإلكتروني للعميل (اختياري)
                  </label>
                  <input
                    id="rem-client-email"
                    type="email"
                    maxLength={200}
                    dir="ltr"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="client@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-left outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="rem-project"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    المشروع / الخدمة المهتم بها *
                  </label>
                  <select
                    id="rem-project"
                    value={projectName || projects[0]?.title || ''}
                    onChange={(e) => setProjectName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.title}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="rem-date"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    تاريخ الموعد *
                  </label>
                  <input
                    id="rem-date"
                    type="date"
                    required
                    dir="ltr"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-left tabular-nums outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="rem-time"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    وقت الموعد *
                  </label>
                  <input
                    id="rem-time"
                    type="time"
                    required
                    dir="ltr"
                    value={formTime}
                    onChange={(e) => setFormTime(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-left tabular-nums outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="rem-notes"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
                >
                  ملاحظات المتابعة
                </label>
                <textarea
                  id="rem-notes"
                  rows={2}
                  maxLength={600}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="مثال: إرسال عرض سعر باقة المتاجر ومناقشة الدومين..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors"
                >
                  <CalendarPlus className="w-4 h-4" />
                  <span>{saving ? 'جاري الحفظ...' : 'حفظ الموعد في التقويم'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
