import {
  Layers,
  Moon,
  Sun,
  PieChart,
  ExternalLink,
  LogOut,
  Eye,
  Bell,
} from 'lucide-react';
import { MainView } from '../types';
import { OFFICIAL_SITE_URL } from '../data/projects';

interface HeaderProps {
  currentView: MainView;
  isDark: boolean;
  todayRemindersCount: number;
  hasImminentReminder: boolean;
  onToggleTheme: () => void;
  onSwitchView: (view: MainView) => void;
  onOpenCalendar: () => void;
  onLogout: () => void;
}

export function Header({
  currentView,
  isDark,
  todayRemindersCount,
  hasImminentReminder,
  onToggleTheme,
  onSwitchView,
  onOpenCalendar,
  onLogout,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-white/90 dark:bg-slate-900/90 border-b border-slate-200/80 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-6 h-18 sm:h-20">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => onSwitchView('showcase')}
            className="flex items-center gap-3 text-right shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-xl"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-800 flex items-center justify-center text-white shadow-sm">
              <Layers className="w-5 h-5" />
            </div>
            <span className="text-lg sm:text-xl font-black tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
              منصة المسوّق - الهبة
            </span>
          </button>

          {/* Zone 2: Clean Single-Line Navigation Links */}
          <nav className="hidden md:flex items-center gap-8">
            <a
              href="#projects-section"
              onClick={() => onSwitchView('showcase')}
              className="text-sm font-bold text-slate-600 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0"
            >
              المشاريع والخدمات
            </a>
            <a
              href={OFFICIAL_SITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-bold text-slate-600 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <span>الموقع الرسمي - الهبة</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-75" />
            </a>
            <a
              href="#contact-section"
              onClick={() => onSwitchView('showcase')}
              className="text-sm font-bold text-slate-600 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0"
            >
              تواصل معنا
            </a>
          </nav>

          {/* Zone 3: Reminders Counter, Theme Toggle, Portal Switch & Logout */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenCalendar}
              aria-label={`مواعيد اليوم: ${todayRemindersCount}`}
              title={`التقويم والمواعيد — مواعيد اليوم المتبقية: ${todayRemindersCount}`}
              className={`relative w-10 h-10 rounded-xl flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                hasImminentReminder
                  ? 'bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 dark:hover:bg-amber-900/70 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
                  : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Bell className="w-4 h-4" />
              {todayRemindersCount > 0 && (
                <span className="absolute -top-1.5 -left-1.5 min-w-[20px] h-5 px-1 rounded-full bg-red-600 text-white text-[10px] font-black tabular-nums flex items-center justify-center shadow-xs">
                  {todayRemindersCount > 99 ? '99+' : todayRemindersCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                isDark ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن'
              }
              className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                onSwitchView(currentView === 'portal' ? 'showcase' : 'portal')
              }
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-xs sm:text-sm font-bold shadow-sm transition-all active:scale-95 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              {currentView === 'portal' ? (
                <>
                  <Eye className="w-4 h-4 text-indigo-300 dark:text-white" />
                  <span>عرض المشاريع</span>
                </>
              ) : (
                <>
                  <PieChart className="w-4 h-4 text-emerald-400" />
                  <span>لوحة المسوّق</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onLogout}
              aria-label="تسجيل الخروج"
              title="تسجيل الخروج"
              className="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-red-100 dark:bg-slate-800 dark:hover:bg-red-950/60 text-slate-700 hover:text-red-600 dark:text-slate-200 dark:hover:text-red-400 text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">تسجيل الخروج</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
