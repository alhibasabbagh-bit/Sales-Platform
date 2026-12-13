import { FormEvent, useMemo, useState } from 'react';
import {
  SlidersHorizontal,
  Eye,
  LogOut,
  Coins,
  Calculator,
  UserPlus,
  Save,
  BookUser,
  FolderOpen,
  Phone,
  Trash2,
  Lock,
  Mail,
  Calendar,
  RefreshCw,
} from 'lucide-react';
import {
  Lead,
  PortalTab,
  Project,
  ProjectPackage,
  Reminder,
  ReminderStatus,
  ReminderTaskType,
} from '../types';
import {
  BILLING_CYCLE_SHORT_LABELS,
  getCurrencyLabel,
  getCurrencyShort,
} from '../data/projects';
import { CalendarRemindersSection } from './CalendarRemindersSection';
import { BrowserNotificationState } from '../utils/reminderHelpers';

function getCalculatorPackage(
  project: Project,
  ecomBillingCycle: 'annual' | 'monthly',
  ecomCalcTierIndex: number
): ProjectPackage | undefined {
  if (project.id === 'ecommerce') {
    const cyclePkgs = project.packages.filter(
      (pkg) => pkg.billingCycle === ecomBillingCycle
    );
    if (cyclePkgs.length > 0) {
      return (
        cyclePkgs[ecomCalcTierIndex] ??
        cyclePkgs.find((pkg) => pkg.popular) ??
        cyclePkgs[0]
      );
    }
  }
  return (
    project.packages.find(
      (pkg) => pkg.billingCycle === 'lifetime' && pkg.popular
    ) ??
    project.packages.find((pkg) => pkg.popular) ??
    project.packages[0]
  );
}

interface MarketerPortalProps {
  projects: Project[];
  ecomBillingCycle: 'annual' | 'monthly';
  onEcomBillingCycleChange: (cycle: 'annual' | 'monthly') => void;
  leads: Lead[];
  leadsLoading: boolean;
  reminders: Reminder[];
  remindersLoading: boolean;
  todayRemindersCount: number;
  activeTab: PortalTab;
  onTabChange: (tab: PortalTab) => void;
  soundEnabled: boolean;
  notificationPermission: BrowserNotificationState;
  onToggleSound: () => void;
  onTestBell: () => void;
  userUid: string;
  userEmail: string;
  userDisplayName: string;
  isOwner: boolean;
  onBackToShowcase: () => void;
  onLogout: () => void;
  onOpenAdminConfig: () => void;
  onAddLead: (lead: {
    name: string;
    phone: string;
    project: string;
    notes: string;
  }) => Promise<void>;
  onToggleLeadStatus: (lead: Lead) => Promise<void>;
  onDeleteLead: (leadId: string) => Promise<void>;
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

export function MarketerPortal({
  projects,
  ecomBillingCycle,
  onEcomBillingCycleChange,
  leads,
  leadsLoading,
  reminders,
  remindersLoading,
  todayRemindersCount,
  activeTab,
  onTabChange,
  soundEnabled,
  notificationPermission,
  onToggleSound,
  onTestBell,
  userUid,
  userEmail,
  userDisplayName,
  isOwner,
  onBackToShowcase,
  onLogout,
  onOpenAdminConfig,
  onAddLead,
  onToggleLeadStatus,
  onDeleteLead,
  onAddReminder,
  onUpdateReminderStatus,
  onDeleteReminder,
}: MarketerPortalProps) {
  const [salesCounts, setSalesCounts] = useState<Record<string, number>>({});
  const [ecomCalcTierIndex, setEcomCalcTierIndex] = useState<number>(1);

  const [leadName, setLeadName] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadProject, setLeadProject] = useState(
    () => projects[0]?.title ?? ''
  );
  const [leadNotes, setLeadNotes] = useState('');
  const [savingLead, setSavingLead] = useState(false);

  const calculatorTotals = useMemo(() => {
    let totalSalesJod = 0;
    let totalCommissionJod = 0;
    let totalAnnualRecurringJod = 0;
    let totalSalesUsd = 0;
    let totalCommissionUsd = 0;
    let totalAnnualRecurringUsd = 0;

    projects.forEach((project) => {
      const count = salesCounts[project.id] || 0;
      const mainPkg = getCalculatorPackage(
        project,
        ecomBillingCycle,
        ecomCalcTierIndex
      );
      if (!mainPkg || count <= 0) return;
      const isUsd = (mainPkg.currency ?? project.currency) === 'USD';
      if (isUsd) {
        totalSalesUsd += count * mainPkg.price;
        totalCommissionUsd += count * mainPkg.commissionAmount;
        totalAnnualRecurringUsd +=
          count * (mainPkg.annualRenewalCommission || 0);
      } else {
        totalSalesJod += count * mainPkg.price;
        totalCommissionJod += count * mainPkg.commissionAmount;
        totalAnnualRecurringJod +=
          count * (mainPkg.annualRenewalCommission || 0);
      }
    });

    return {
      totalSalesJod,
      totalCommissionJod,
      totalAnnualRecurringJod,
      totalSalesUsd,
      totalCommissionUsd,
      totalAnnualRecurringUsd,
    };
  }, [projects, salesCounts, ecomBillingCycle, ecomCalcTierIndex]);

  const handleResetCalculator = () => {
    setSalesCounts({});
  };

  const handleLeadFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = leadName.trim();
    const trimmedPhone = leadPhone.trim();
    if (!trimmedName || trimmedPhone.length < 5) return;

    setSavingLead(true);
    try {
      await onAddLead({
        name: trimmedName,
        phone: trimmedPhone,
        project: leadProject,
        notes: leadNotes.trim(),
      });
      setLeadName('');
      setLeadPhone('');
      setLeadNotes('');
    } finally {
      setSavingLead(false);
    }
  };

  return (
    <section className="min-h-screen pb-20 pt-8 bg-slate-100/70 dark:bg-slate-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Portal Header Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 mb-8">
          <div>
            <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
              {isOwner ? 'حساب مالك المنصة' : 'حساب مسوق معتمد'} ·{' '}
              <span dir="ltr">{userEmail}</span>
            </p>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              أهلاً بك{userDisplayName ? `، ${userDisplayName}` : ''} في بوابة
              المسوقين
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              تابع نسب عمولاتك، احسب أرباحك المتوقعة، وسجّل بيانات عملائك
              المهتمين لحفظ حقوقك.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {isOwner && (
              <button
                type="button"
                onClick={onOpenAdminConfig}
                className="px-4 py-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-500/30 text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <Lock className="w-3.5 h-3.5" />
                <SlidersHorizontal className="w-4 h-4" />
                <span>لوحة تحكم المالك (المسوّقين والأسعار)</span>
              </button>
            )}

            <button
              type="button"
              onClick={onBackToShowcase}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Eye className="w-4 h-4" />
              <span>العودة لواجهة عرض المشاريع</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              aria-label="تسجيل خروج"
              title="تسجيل خروج"
              className="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-red-100 dark:bg-slate-800 dark:hover:bg-red-950/60 text-slate-700 hover:text-red-600 dark:text-slate-300 dark:hover:text-red-400 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>

        {/* Portal Section Tabs */}
        <div
          role="tablist"
          aria-label="أقسام لوحة المسوّق"
          className="flex flex-wrap items-center gap-2 mb-6"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'overview'}
            onClick={() => onTabChange('overview')}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
              activeTab === 'overview'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Coins className="w-4 h-4" />
            <span>العمولات والحاسبة والعملاء</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'calendar'}
            onClick={() => onTabChange('calendar')}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap tabular-nums ${
              activeTab === 'calendar'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>
              التقويم والمواعيد
              {todayRemindersCount > 0 ? ` (اليوم: ${todayRemindersCount})` : ''}
            </span>
          </button>
        </div>

        {activeTab === 'calendar' ? (
          <CalendarRemindersSection
            projects={projects}
            leads={leads}
            reminders={reminders}
            remindersLoading={remindersLoading}
            isOwner={isOwner}
            currentUserUid={userUid}
            currentUserEmail={userEmail}
            soundEnabled={soundEnabled}
            notificationPermission={notificationPermission}
            onToggleSound={onToggleSound}
            onTestBell={onTestBell}
            onAddReminder={onAddReminder}
            onUpdateReminderStatus={onUpdateReminderStatus}
            onDeleteReminder={onDeleteReminder}
          />
        ) : (
          <>
        {/* Row 1: Commission Table & Profit Calculator */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          {/* Commission Table */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-6 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Coins className="w-5 h-5 text-amber-500" />
                <span>جدول الأسعار ونسب العمولات</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                العمولات المعتمدة لكل باقة عند إتمام البيع وتحصيل الدفعة
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 text-xs font-bold border-b border-slate-200 dark:border-slate-800">
                    <th className="py-3.5 px-4 whitespace-nowrap">المشروع</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">الباقة</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">
                      سعر البيع للزبون
                    </th>
                    <th className="py-3.5 px-4 whitespace-nowrap text-amber-700 dark:text-amber-400">
                      الدفعة / الاشتراك السنوي
                    </th>
                    <th className="py-3.5 px-4 whitespace-nowrap text-slate-700 dark:text-slate-200">
                      سعر المسوّق
                    </th>
                    <th className="py-3.5 px-4 whitespace-nowrap">
                      نسبة العمولة
                    </th>
                    <th className="py-3.5 px-4 whitespace-nowrap text-emerald-600 dark:text-emerald-400">
                      صافي ربحك
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {projects.flatMap((project) =>
                    project.packages.map((pkg) => {
                      const profit = pkg.commissionAmount;
                      const marketerPrice = Math.max(0, pkg.price - profit);
                      const percent =
                        pkg.price > 0
                          ? Math.round((profit / pkg.price) * 100)
                          : 0;
                      const unit = getCurrencyLabel(
                        pkg.currency ?? project.currency
                      );
                      const cycleLabel = pkg.billingCycle
                        ? BILLING_CYCLE_SHORT_LABELS[pkg.billingCycle]
                        : null;
                      const annualLabel = (pkg.annualPaymentLabel ?? '').trim();
                      const isMonthlyBilling =
                        pkg.billingCycle === 'monthly' ||
                        pkg.billing.includes('شهري');

                      return (
                        <tr
                          key={pkg.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="py-3.5 px-4 font-bold text-slate-800 dark:text-slate-200">
                            {project.title}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400 text-xs sm:text-sm">
                            <div>{pkg.name}</div>
                            {cycleLabel && (
                              <div className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 mt-0.5">
                                {cycleLabel}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                            <div>
                              {pkg.price.toLocaleString()} {unit}
                            </div>
                            {typeof pkg.priceUsd === 'number' && (
                              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                                ({pkg.priceUsd.toLocaleString()} دولار)
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 min-w-[175px]">
                            {annualLabel ? (
                              <div className="space-y-0.5">
                                <div className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-700 dark:text-amber-400">
                                  <RefreshCw className="w-3 h-3 shrink-0" />
                                  <span>يوجد اشتراك سنوي</span>
                                </div>
                                <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 leading-snug tabular-nums">
                                  {annualLabel}
                                </div>
                              </div>
                            ) : (
                              <div>
                                <div className="text-xs font-bold text-slate-400 dark:text-slate-500">
                                  لا يوجد
                                </div>
                                {isMonthlyBilling && (
                                  <div className="text-[11px] font-medium text-slate-400 dark:text-slate-500 mt-0.5">
                                    اشتراك شهري
                                  </div>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-bold text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                            {marketerPrice === 0 && pkg.commissionNote ? (
                              <span className="text-emerald-600 dark:text-emerald-400 text-xs">
                                0 {unit} ({pkg.commissionNote})
                              </span>
                            ) : (
                              <>
                                {marketerPrice.toLocaleString()} {unit}
                              </>
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-bold text-indigo-600 dark:text-indigo-400 tabular-nums whitespace-nowrap">
                            {percent}%
                          </td>
                          <td className="py-3.5 px-4 font-black text-emerald-600 dark:text-emerald-400 tabular-nums whitespace-nowrap">
                            <div>
                              {profit.toLocaleString()} {unit}
                            </div>
                            {pkg.commissionNote ? (
                              <div className="text-[11px] font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                                {pkg.commissionNote}
                              </div>
                            ) : null}
                            {pkg.annualRenewalCommission &&
                            pkg.annualRenewalCommission > 0 ? (
                              <div className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 mt-0.5">
                                + {pkg.annualRenewalCommission.toLocaleString()}{' '}
                                {unit} سنوياً (تجديد)
                              </div>
                            ) : null}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Interactive Profit Calculator */}
          <div className="bg-slate-900 text-white rounded-2xl p-6 border border-slate-800 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-extrabold flex items-center gap-2">
                  <Calculator className="w-5 h-5 text-emerald-400" />
                  <span>حاسبة الأرباح المتوقعة</span>
                </h2>
                <button
                  type="button"
                  onClick={handleResetCalculator}
                  className="text-xs font-bold text-indigo-300 hover:text-white underline"
                >
                  تصفير
                </button>
              </div>
              <p className="text-xs text-slate-300 mb-6 leading-relaxed">
                حرّك المؤشرات لتحديد عدد المبيعات الشهرية المتوقعة وشاهد صافي
                عمولتك فوراً:
              </p>

              <div className="space-y-4">
                {projects.map((project) => {
                  const mainPkg = getCalculatorPackage(
                    project,
                    ecomBillingCycle,
                    ecomCalcTierIndex
                  );
                  const profitPerSale = mainPkg ? mainPkg.commissionAmount : 0;
                  const unitShort = getCurrencyShort(
                    mainPkg?.currency ?? project.currency
                  );
                  const count = salesCounts[project.id] || 0;
                  const isEcomWithCycles =
                    project.id === 'ecommerce' &&
                    project.packages.some((p) => p.billingCycle === 'annual') &&
                    project.packages.some((p) => p.billingCycle === 'monthly');
                  const ecomCyclePackages = isEcomWithCycles
                    ? project.packages.filter(
                        (p) => p.billingCycle === ecomBillingCycle
                      )
                    : [];

                  return (
                    <div
                      key={project.id}
                      className={
                        isEcomWithCycles
                          ? 'p-3.5 rounded-xl bg-slate-800/80 border border-indigo-500/35 space-y-2.5'
                          : undefined
                      }
                    >
                      <div className="flex justify-between items-baseline gap-2 text-xs font-bold mb-1">
                        <span className="truncate">{project.title}</span>
                        <span className="text-emerald-400 tabular-nums whitespace-nowrap shrink-0">
                          {count} مبيعات ({profitPerSale} {unitShort}
                          {isEcomWithCycles && ecomBillingCycle === 'monthly'
                            ? '/شهرياً'
                            : '/بيعة'}
                          )
                        </span>
                      </div>

                      {isEcomWithCycles && (
                        <div className="space-y-2">
                          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-900 border border-slate-700">
                            <button
                              type="button"
                              onClick={() => onEcomBillingCycleChange('annual')}
                              className={`py-1 px-2 rounded-md text-[11px] font-extrabold transition-colors whitespace-nowrap ${
                                ecomBillingCycle === 'annual'
                                  ? 'bg-indigo-600 text-white'
                                  : 'text-slate-300 hover:text-white'
                              }`}
                            >
                              الأسعار السنوية
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onEcomBillingCycleChange('monthly')
                              }
                              className={`py-1 px-2 rounded-md text-[11px] font-extrabold transition-colors whitespace-nowrap ${
                                ecomBillingCycle === 'monthly'
                                  ? 'bg-indigo-600 text-white'
                                  : 'text-slate-300 hover:text-white'
                              }`}
                            >
                              الأسعار الشهرية
                            </button>
                          </div>

                          <div className="grid grid-cols-3 gap-1">
                            {ecomCyclePackages.map((tierPkg, idx) => {
                              const active =
                                (ecomCyclePackages[ecomCalcTierIndex]?.id ??
                                  ecomCyclePackages[0]?.id) === tierPkg.id;
                              const shortTitle =
                                idx === 0
                                  ? 'الأساسية'
                                  : idx === 1
                                  ? 'النمو Pro'
                                  : 'الذكي AI';
                              return (
                                <button
                                  key={tierPkg.id}
                                  type="button"
                                  onClick={() => setEcomCalcTierIndex(idx)}
                                  className={`py-1.5 px-1.5 rounded-lg text-[10px] font-bold border transition-colors text-center tabular-nums ${
                                    active
                                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                                      : 'bg-slate-900/70 border-slate-700 text-slate-300 hover:border-slate-500'
                                  }`}
                                >
                                  <div className="truncate">{shortTitle}</div>
                                  <div className="text-[10px] font-black text-white mt-0.5">
                                    {tierPkg.commissionAmount} د.أ
                                  </div>
                                </button>
                              );
                            })}
                          </div>

                          <p className="text-[10px] text-slate-300 leading-snug">
                            {ecomBillingCycle === 'annual'
                              ? 'التجديد السنوي للباقات السنوية: 50 د.أ · عمولة تجديد +10 د.أ/سنة'
                              : 'الاشتراك الشهري شامل الاستضافة والدعم · عمولتك 25% شهرياً طوال استمرار العميل'}
                          </p>
                        </div>
                      )}

                      <input
                        type="range"
                        min={0}
                        max={15}
                        value={count}
                        aria-label={`عدد مبيعات ${project.title}`}
                        onChange={(e) =>
                          setSalesCounts((prev) => ({
                            ...prev,
                            [project.id]: parseInt(e.target.value, 10) || 0,
                          }))
                        }
                        className="w-full accent-emerald-400 cursor-pointer h-2 bg-slate-700 rounded-lg"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-white/15">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-300 mb-2">
                <span>إجمالي المبيعات المحققة:</span>
                <span className="font-bold text-white tabular-nums text-left">
                  {calculatorTotals.totalSalesJod.toLocaleString()} دينار
                  {calculatorTotals.totalSalesUsd > 0 && (
                    <span className="text-sky-300">
                      {' '}
                      + {calculatorTotals.totalSalesUsd.toLocaleString()} دولار
                    </span>
                  )}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2 mt-2">
                <span className="text-sm font-bold text-emerald-300">
                  صافي عمولتك الفورية:
                </span>
                <div className="text-left tabular-nums">
                  <span className="text-3xl font-black text-emerald-400">
                    {calculatorTotals.totalCommissionJod.toLocaleString()}
                  </span>{' '}
                  <span className="text-xs font-bold text-emerald-300">
                    دينار
                  </span>
                  {calculatorTotals.totalCommissionUsd > 0 && (
                    <div className="text-sm font-black text-sky-300 mt-0.5">
                      + {calculatorTotals.totalCommissionUsd.toLocaleString()}{' '}
                      دولار
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs text-indigo-200 mt-3 pt-3 border-t border-white/10">
                <span>عمولة التجديد السنوية المتكررة:</span>
                <span className="font-extrabold text-amber-300 tabular-nums text-left">
                  + {calculatorTotals.totalAnnualRecurringJod.toLocaleString()}{' '}
                  دينار
                  {calculatorTotals.totalAnnualRecurringUsd > 0 && (
                    <span>
                      {' '}
                      +{' '}
                      {calculatorTotals.totalAnnualRecurringUsd.toLocaleString()}{' '}
                      دولار
                    </span>
                  )}{' '}
                  / سنوياً
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: Lead Registration Form & My Leads List */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Register New Lead Form */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2 mb-1">
              <UserPlus className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <span>تسجيل عميل جديد (حفظ الحقوق)</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
              سجّل بيانات الزبون المهتم في قاعدة البيانات لضمان حفظ عمولتك عند
              تواصله معنا.
            </p>

            <form onSubmit={handleLeadFormSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="lead-name"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  اسم العميل أو النشاط التجاري *
                </label>
                <input
                  id="lead-name"
                  type="text"
                  required
                  maxLength={120}
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  placeholder="مثال: مطعم الشام / أحمد محمد"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="lead-phone"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  رقم الهاتف / واتساب *
                </label>
                <input
                  id="lead-phone"
                  type="tel"
                  required
                  minLength={5}
                  maxLength={30}
                  dir="ltr"
                  value={leadPhone}
                  onChange={(e) => setLeadPhone(e.target.value)}
                  placeholder="079XXXXXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-right focus:ring-2 focus:ring-indigo-500 outline-none tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="lead-project"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  المشروع المهتم به *
                </label>
                <select
                  id="lead-project"
                  value={leadProject || projects[0]?.title || ''}
                  onChange={(e) => setLeadProject(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.title}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="lead-notes"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  ملاحظات إضافية
                </label>
                <textarea
                  id="lead-notes"
                  rows={2}
                  maxLength={600}
                  value={leadNotes}
                  onChange={(e) => setLeadNotes(e.target.value)}
                  placeholder="مثال: مهتم بمتجر ملابس ويريد عرض سعر..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingLead}
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>
                  {savingLead ? 'جاري الحفظ...' : 'حفظ العميل في قائمتي'}
                </span>
              </button>
            </form>
          </div>

          {/* Registered Leads List */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col">
            <div className="flex items-center justify-between gap-4 mb-5">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <BookUser className="w-5 h-5 text-emerald-500" />
                  <span>
                    {isOwner ? 'جميع العملاء المسجلين (عرض المالك)' : 'عملائي المسجلين'}
                  </span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {isOwner
                    ? 'سجل كافة العملاء المسجلين عبر المسوقين مع إمكانية المتابعة'
                    : 'سجل العملاء الذين قمت بإضافتهم ومتابعة حالتهم بشكل محفوظ وسحابي'}
                </p>
              </div>
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                الإجمالي: {leads.length} عملاء
              </span>
            </div>

            {leadsLoading ? (
              <div className="flex-1 flex items-center justify-center py-12 text-sm font-bold text-slate-400">
                جاري تحميل قائمة العملاء...
              </div>
            ) : leads.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-12 px-4 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                <FolderOpen className="w-9 h-9 text-slate-300 dark:text-slate-700 mb-3" />
                <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
                  لا يوجد عملاء مسجلين حالياً
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  استخدم النموذج المجاور لتسجيل أول عميل مهتم وحفظ عمولتك.
                </p>
              </div>
            ) : (
              <div className="flex-1 space-y-3 overflow-y-auto max-h-[400px] pl-1">
                {leads.map((lead) => {
                  const isClosed = lead.status === 'تم الإغلاق';
                  const canToggleStatus = !isClosed || isOwner;

                  return (
                    <div
                      key={lead.id}
                      className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm">
                          <h3 className="font-bold text-slate-900 dark:text-white truncate">
                            {lead.name}
                          </h3>
                          <span className="text-xs text-slate-400 shrink-0">
                            · {lead.date}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                          <span
                            dir="ltr"
                            className="inline-flex items-center gap-1 tabular-nums"
                          >
                            <Phone className="w-3 h-3 text-indigo-500" />
                            {lead.phone}
                          </span>
                          <span className="text-slate-300 dark:text-slate-600">
                            /
                          </span>
                          <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                            {lead.project}
                          </span>
                          {isOwner && lead.marketerEmail && (
                            <>
                              <span className="text-slate-300 dark:text-slate-600">
                                /
                              </span>
                              <span
                                dir="ltr"
                                className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400"
                              >
                                <Mail className="w-3 h-3" />
                                {lead.marketerEmail}
                              </span>
                            </>
                          )}
                        </div>

                        {lead.notes && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                            &ldquo;{lead.notes}&rdquo;
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                        <button
                          type="button"
                          disabled={!canToggleStatus}
                          onClick={() => void onToggleLeadStatus(lead)}
                          title={
                            isClosed && !isOwner
                              ? 'تم إغلاق هذا العميل (للمالك فقط إعادة الفتح)'
                              : 'تغيير حالة العميل'
                          }
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap disabled:cursor-not-allowed ${
                            isClosed
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                              : 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300 hover:bg-amber-200 dark:hover:bg-amber-900/70'
                          }`}
                        >
                          {lead.status}
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteLead(lead.id)}
                          aria-label="حذف العميل"
                          title="حذف"
                          className="w-8 h-8 rounded-lg bg-white dark:bg-slate-700 text-slate-400 hover:text-red-500 flex items-center justify-center border border-slate-200 dark:border-slate-600 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
          </>
        )}
      </div>
    </section>
  );
}
