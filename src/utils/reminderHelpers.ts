import { Reminder, ReminderStatus, ReminderTaskType } from '../types';

export interface TaskTypeMeta {
  key: ReminderTaskType;
  label: string;
  shortLabel: string;
  dotClass: string;
  chipClass: string;
  activeBorderClass: string;
}

export const REMINDER_TASK_TYPES: Record<ReminderTaskType, TaskTypeMeta> = {
  follow_up: {
    key: 'follow_up',
    label: 'اتصال متابعة',
    shortLabel: 'متابعة',
    dotClass: 'bg-indigo-500',
    chipClass:
      'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/70',
    activeBorderClass: 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40',
  },
  meeting: {
    key: 'meeting',
    label: 'اجتماع / عرض تقديمي',
    shortLabel: 'اجتماع',
    dotClass: 'bg-violet-500',
    chipClass:
      'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/70',
    activeBorderClass: 'border-violet-500 bg-violet-50/70 dark:bg-violet-950/40',
  },
  closing: {
    key: 'closing',
    label: 'إغلاق صفقة',
    shortLabel: 'إغلاق صفقة',
    dotClass: 'bg-emerald-500',
    chipClass:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70',
    activeBorderClass:
      'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40',
  },
  renewal: {
    key: 'renewal',
    label: 'تجديد اشتراك',
    shortLabel: 'تجديد',
    dotClass: 'bg-amber-500',
    chipClass:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
    activeBorderClass: 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/40',
  },
};

export const REMINDER_STATUS_OPTIONS: ReminderStatus[] = [
  'قيد الانتظار',
  'تم التواصل',
  'مؤجل',
];

export const ARABIC_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

export const ARABIC_WEEKDAYS = [
  'الأحد',
  'الإثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

export function formatDateToYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayDateStr(): string {
  return formatDateToYMD(new Date());
}

export function parseReminderDateTime(dateStr: string, timeStr: string): Date {
  const [y, m, d] = dateStr.split('-').map((n) => parseInt(n, 10) || 0);
  const [hh, mm] = timeStr.split(':').map((n) => parseInt(n, 10) || 0);
  return new Date(y, Math.max(0, m - 1), d || 1, hh, mm, 0, 0);
}

export function getMinutesUntilReminder(
  reminder: Reminder,
  now: Date = new Date()
): number {
  const target = parseReminderDateTime(reminder.date, reminder.time);
  return Math.round((target.getTime() - now.getTime()) / 60000);
}

export function formatArabicDateLabel(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map((n) => parseInt(n, 10) || 0);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  const weekday = ARABIC_WEEKDAYS[dt.getDay()] || '';
  const monthName = ARABIC_MONTHS[m - 1] || '';
  return `${weekday} ${d} ${monthName} ${y}`;
}

export function formatArabicTimeLabel(timeStr: string): string {
  const [hhRaw, mmRaw] = timeStr.split(':');
  const hh = parseInt(hhRaw, 10);
  const mm = mmRaw ?? '00';
  if (Number.isNaN(hh)) return timeStr;
  const period = hh >= 12 ? 'م' : 'ص';
  const hour12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${hour12}:${mm} ${period}`;
}

/**
 * Normalize phone numbers for wa.me links.
 * Converts local Jordan 07XXXXXXXX to 9627XXXXXXXX while preserving international numbers.
 */
export function normalizeWhatsAppPhone(rawPhone: string): string {
  let digits = rawPhone.replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) {
    digits = digits.slice(1);
  }
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (digits.startsWith('07') && digits.length === 10) {
    return `962${digits.slice(1)}`;
  }
  if (digits.startsWith('7') && digits.length === 9) {
    return `962${digits}`;
  }
  return digits.replace(/\D/g, '');
}

export function buildClientWhatsAppReminderUrl(reminder: Reminder): string {
  const phone = normalizeWhatsAppPhone(reminder.clientPhone);
  const taskLabel = REMINDER_TASK_TYPES[reminder.taskType]?.label ?? 'متابعة';
  const dateLabel = formatArabicDateLabel(reminder.date);
  const timeLabel = formatArabicTimeLabel(reminder.time);

  const lines = [
    `مرحباً أستاذ/ة ${reminder.clientName}،`,
    `نود تذكيركم بموعدنا القادم (${taskLabel}) بخصوص خدمة: *${reminder.project}*`,
    `التاريخ: ${dateLabel}`,
    `الوقت: ${timeLabel}`,
    reminder.notes ? `ملاحظات: ${reminder.notes}` : '',
    `نسعد بتواصلكم معنا — فريق منصة المسوّق - الهبة.`,
  ].filter(Boolean);

  return `https://wa.me/${phone}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildSelfWhatsAppReminderUrl(reminder: Reminder): string {
  const taskLabel = REMINDER_TASK_TYPES[reminder.taskType]?.label ?? 'متابعة';
  const dateLabel = formatArabicDateLabel(reminder.date);
  const timeLabel = formatArabicTimeLabel(reminder.time);

  const lines = [
    `تذكير متابعة عميل (${taskLabel}):`,
    `- العميل: ${reminder.clientName}`,
    `- الهاتف: ${reminder.clientPhone}`,
    reminder.clientEmail ? `- البريد: ${reminder.clientEmail}` : '',
    `- المشروع/الخدمة: ${reminder.project}`,
    `- الموعد: ${dateLabel} الساعة ${timeLabel}`,
    reminder.notes ? `- ملاحظات: ${reminder.notes}` : '',
  ].filter(Boolean);

  return `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildEmailReminderUrl(reminder: Reminder): string {
  const taskLabel = REMINDER_TASK_TYPES[reminder.taskType]?.label ?? 'متابعة';
  const dateLabel = formatArabicDateLabel(reminder.date);
  const timeLabel = formatArabicTimeLabel(reminder.time);

  const subject = `تذكير بموعد ${taskLabel} — ${reminder.project} | الهبة للحلول الرقمية`;
  const bodyLines = [
    `السلام عليكم أستاذ/ة ${reminder.clientName}،`,
    '',
    `نود تذكيركم بموعد (${taskLabel}) بخصوص: ${reminder.project}`,
    `التاريخ: ${dateLabel}`,
    `الوقت: ${timeLabel}`,
    reminder.notes ? `تفاصيل إضافية: ${reminder.notes}` : '',
    '',
    'نتطلع للتواصل معكم، وفي حال رغبتم بتعديل الموعد يسعدنا إبلاغنا.',
    'مع أطيب التحيات،',
    'فريق منصة المسوّق - الهبة للحلول الرقمية',
  ].filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''));

  const recipient = encodeURIComponent(reminder.clientEmail.trim());
  return `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines.join('\n'))}`;
}

function toGoogleCalendarStamp(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${y}${m}${d}T${hh}${mm}00`;
}

export function buildGoogleCalendarUrl(reminder: Reminder): string {
  const start = parseReminderDateTime(reminder.date, reminder.time);
  const end = new Date(start.getTime() + 30 * 60000);
  const taskLabel = REMINDER_TASK_TYPES[reminder.taskType]?.label ?? 'متابعة';

  const title = `${taskLabel}: ${reminder.clientName} (${reminder.project})`;
  const details = [
    `نوع المهمة: ${taskLabel}`,
    `العميل: ${reminder.clientName}`,
    `رقم الهاتف: ${reminder.clientPhone}`,
    reminder.clientEmail ? `البريد الإلكتروني: ${reminder.clientEmail}` : '',
    `المشروع / الخدمة: ${reminder.project}`,
    reminder.notes ? `ملاحظات المتابعة: ${reminder.notes}` : '',
    'تم الإنشاء عبر منصة المسوّق - الهبة',
  ]
    .filter(Boolean)
    .join('\n');

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${toGoogleCalendarStamp(start)}/${toGoogleCalendarStamp(end)}`,
    details,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function buildLeadWhatsAppUrl(
  clientName: string,
  clientPhone: string,
  project: string
): string {
  const phone = normalizeWhatsAppPhone(clientPhone);
  const text = `مرحباً أستاذ/ة ${clientName}، نتواصل معكم من منصة المسوّق - الهبة بخصوص استفساركم عن: ${project}. يسعدنا خدمتكم وتقديم كافة التفاصيل.`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

/**
 * Plays a clear, unmistakable dual-strike notification bell chime via Web Audio API.
 */
export function playReminderAlertSound(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const startTime = ctx.currentTime + 0.02;
    // Two crisp bell rings (E5 -> G#5 -> B5 -> E6) for high clarity
    const bellSequence = [
      { freq: 880, offset: 0, duration: 0.42, gain: 0.22 },
      { freq: 1318.51, offset: 0.01, duration: 0.36, gain: 0.14 },
      { freq: 1174.66, offset: 0.24, duration: 0.45, gain: 0.22 },
      { freq: 1760, offset: 0.25, duration: 0.4, gain: 0.14 },
      { freq: 1318.51, offset: 0.5, duration: 0.55, gain: 0.2 },
    ];

    bellSequence.forEach(({ freq, offset, duration, gain: peakGain }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startTime + offset);

      gain.gain.setValueAtTime(0.001, startTime + offset);
      gain.gain.linearRampToValueAtTime(peakGain, startTime + offset + 0.015);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        startTime + offset + duration
      );

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime + offset);
      osc.stop(startTime + offset + duration + 0.03);
    });

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 1500);
  } catch {
    // Ignore audio context errors if autoplay is restricted
  }
}

export type BrowserNotificationState =
  | 'granted'
  | 'denied'
  | 'default'
  | 'unsupported';

export function getBrowserNotificationPermission(): BrowserNotificationState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<BrowserNotificationState> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    if (Notification.permission === 'granted') return 'granted';
    if (Notification.permission === 'denied') return 'denied';
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return Notification.permission;
  }
}

export function showBrowserReminderNotification(
  title: string,
  body: string,
  tag: string,
  onClick?: () => void
): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }
  try {
    const notification = new Notification(title, {
      body,
      tag,
      dir: 'rtl',
      lang: 'ar',
      requireInteraction: true,
    });
    notification.onclick = () => {
      window.focus();
      onClick?.();
      notification.close();
    };
    return true;
  } catch {
    return false;
  }
}
