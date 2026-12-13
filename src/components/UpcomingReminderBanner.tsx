import { BellRing, Calendar, Check, MessageCircle, X } from 'lucide-react';
import { Reminder } from '../types';
import {
  buildClientWhatsAppReminderUrl,
  formatArabicTimeLabel,
  getMinutesUntilReminder,
  REMINDER_TASK_TYPES,
} from '../utils/reminderHelpers';

interface UpcomingReminderBannerProps {
  reminders: Reminder[];
  onDismiss: (reminderId: string) => void;
  onMarkContacted: (reminder: Reminder) => void;
  onOpenCalendar: () => void;
}

export function UpcomingReminderBanner({
  reminders,
  onDismiss,
  onMarkContacted,
  onOpenCalendar,
}: UpcomingReminderBannerProps) {
  if (reminders.length === 0) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed top-20 left-4 right-4 sm:left-6 sm:right-auto sm:w-[440px] z-50 space-y-2.5"
    >
      {reminders.slice(0, 2).map((reminder) => {
        const minsLeft = getMinutesUntilReminder(reminder);
        const taskMeta = REMINDER_TASK_TYPES[reminder.taskType];
        const timeText =
          minsLeft <= 0
            ? 'حان وقت الموعد الآن'
            : `متبقي ${minsLeft} دقيقة على الموعد`;

        return (
          <div
            key={reminder.id}
            className="modal-animate bg-white dark:bg-slate-900 border-2 border-amber-500 dark:border-amber-500/80 rounded-2xl shadow-2xl p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <BellRing className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black text-amber-700 dark:text-amber-400 tabular-nums">
                    {timeText} · {formatArabicTimeLabel(reminder.time)}
                  </p>
                  <h4 className="text-sm font-black text-slate-900 dark:text-white truncate mt-0.5">
                    {reminder.clientName} ({taskMeta.shortLabel})
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                    {reminder.project}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onDismiss(reminder.id)}
                aria-label="إخفاء التنبيه"
                className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
              <a
                href={buildClientWhatsAppReminderUrl(reminder)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>تذكير واتساب</span>
              </a>
              <button
                type="button"
                onClick={() => onMarkContacted(reminder)}
                className="px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold inline-flex items-center gap-1 transition-colors whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                <span>تم التواصل</span>
              </button>
              <button
                type="button"
                onClick={onOpenCalendar}
                className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1 transition-colors whitespace-nowrap"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>التقويم</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
