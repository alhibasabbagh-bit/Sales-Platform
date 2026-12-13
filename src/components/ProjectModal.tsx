import { useEffect, useState } from 'react';
import {
  X,
  Info,
  Monitor,
  Tag,
  Check,
  CheckCircle2,
  Lightbulb,
  ExternalLink,
  Copy,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import { BillingCycle, CurrencyCode, ModalTab, Project } from '../types';
import {
  BILLING_CYCLE_LABELS,
  buildPackageWhatsAppUrl,
  getCurrencyLabel,
} from '../data/projects';
import { DemoIcon } from './IconMap';

const BILLING_CYCLE_ORDER: BillingCycle[] = ['monthly', 'annual', 'lifetime'];
const TWO_CYCLE_ORDER: BillingCycle[] = ['annual', 'monthly'];

interface ProjectModalProps {
  project: Project | null;
  activeTab: ModalTab;
  preferredBillingCycle?: BillingCycle;
  preferredCurrency?: CurrencyCode;
  onBillingCycleChange?: (cycle: BillingCycle) => void;
  onTabChange: (tab: ModalTab) => void;
  onClose: () => void;
  onCopyUrl: (url: string) => void;
}

export function ProjectModal({
  project,
  activeTab,
  preferredBillingCycle,
  preferredCurrency,
  onBillingCycleChange,
  onTabChange,
  onClose,
  onCopyUrl,
}: ProjectModalProps) {
  const [selectedCycle, setSelectedCycle] = useState<BillingCycle>('lifetime');
  const [displayCurrency, setDisplayCurrency] = useState<CurrencyCode>('JOD');

  useEffect(() => {
    if (!project) return;
    setDisplayCurrency(preferredCurrency ?? project.currency ?? 'JOD');
    const hasLifetime = project.packages.some(
      (pkg) => pkg.billingCycle === 'lifetime'
    );
    const order = hasLifetime ? BILLING_CYCLE_ORDER : TWO_CYCLE_ORDER;
    const cycles = order.filter((cycle) =>
      project.packages.some((pkg) => pkg.billingCycle === cycle)
    );
    if (cycles.length > 0) {
      if (preferredBillingCycle && cycles.includes(preferredBillingCycle)) {
        setSelectedCycle(preferredBillingCycle);
      } else {
        setSelectedCycle(
          hasLifetime
            ? 'lifetime'
            : cycles.includes('annual')
            ? 'annual'
            : cycles[0]
        );
      }
    }
  }, [project?.id, preferredBillingCycle, preferredCurrency]);

  useEffect(() => {
    if (!project) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [project, onClose]);

  if (!project) return null;

  const hasLifetimeCycle = project.packages.some(
    (pkg) => pkg.billingCycle === 'lifetime'
  );
  const cycleOrder = hasLifetimeCycle ? BILLING_CYCLE_ORDER : TWO_CYCLE_ORDER;
  const availableCycles = cycleOrder.filter((cycle) =>
    project.packages.some((pkg) => pkg.billingCycle === cycle)
  );
  const hasBillingCycles = availableCycles.length > 1;
  const visiblePackages = hasBillingCycles
    ? project.packages.filter(
        (pkg) => !pkg.billingCycle || pkg.billingCycle === selectedCycle
      )
    : project.packages;
  const hasDualCurrency = visiblePackages.some(
    (pkg) => typeof pkg.priceUsd === 'number'
  );

  const getCycleButtonLabel = (cycle: BillingCycle): string => {
    if (!hasLifetimeCycle) {
      if (cycle === 'annual') return 'الأسعار السنوية';
      if (cycle === 'monthly') return 'الأسعار الشهرية';
    }
    if (project.id === 'lms') {
      if (cycle === 'monthly') return 'شهري';
      if (cycle === 'annual') return 'سنوي';
      if (cycle === 'lifetime') return 'مدى الحياة';
    }
    return BILLING_CYCLE_LABELS[cycle];
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-sm overflow-y-auto"
    >
      <div className="modal-animate relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-auto">
        {/* Modal Header Banner */}
        <div
          className={`relative p-6 sm:p-8 bg-gradient-to-l ${project.gradient} text-white`}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="absolute top-5 left-5 w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <p className="text-xs font-bold text-white/85 mb-2">
            {project.categoryLabel}
          </p>
          <h2
            id="project-modal-title"
            className="text-2xl sm:text-3xl font-black"
          >
            {project.title}
          </h2>
          <p className="mt-2 text-sm text-white/90 max-w-2xl leading-relaxed">
            {project.shortDesc}
          </p>
        </div>

        {/* Navigation Tabs */}
        <div
          role="tablist"
          className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-4 sm:px-8 overflow-x-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'overview'}
            onClick={() => onTabChange('overview')}
            className={`inline-flex items-center gap-2 py-4 px-4 text-sm font-bold border-b-2 whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'overview'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Info className="w-4 h-4" />
            <span>نظرة عامة والمميزات</span>
          </button>

          {project.demos.length > 0 && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'demos'}
              onClick={() => onTabChange('demos')}
              className={`inline-flex items-center gap-2 py-4 px-4 text-sm font-bold border-b-2 whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'demos'
                  ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Monitor className="w-4 h-4" />
              <span>التجربة الحية (Live Demo)</span>
            </button>
          )}

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'pricing'}
            onClick={() => onTabChange('pricing')}
            className={`inline-flex items-center gap-2 py-4 px-4 text-sm font-bold border-b-2 whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'pricing'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Tag className="w-4 h-4" />
            <span>باقات الأسعار</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 sm:p-8 max-h-[65vh] overflow-y-auto">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="p-5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50">
                <h3 className="text-base font-extrabold text-indigo-900 dark:text-indigo-300 mb-2">
                  لماذا يحتاج عميلك لهذا النظام؟
                </h3>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {project.problemSolution}
                </p>
              </div>

              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white mb-4">
                  أبرز المميزات والخصائص التقنية
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {project.features.map((feat, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70"
                    >
                      <div className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                        {feat}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'demos' && (
            <div className="space-y-5">
              <div className="flex items-start gap-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 p-4 rounded-2xl">
                <Lightbulb className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm text-amber-900 dark:text-amber-200 font-medium leading-relaxed">
                  نصيحة للمسوق: يمكنك فتح الديمو الحي مباشرة أمام الزبون أو نسخ
                  الرابط وإرساله له عبر واتساب لتجربته على هاتفه.
                </p>
              </div>

              <div
                className={`grid grid-cols-1 gap-4 ${
                  project.demos.length > 1 ? 'sm:grid-cols-2' : 'max-w-xl'
                }`}
              >
                {project.demos.map((demo) => (
                  <div
                    key={demo.id}
                    className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="w-11 h-11 rounded-xl bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-3">
                        <DemoIcon icon={demo.icon} className="w-5 h-5" />
                      </div>
                      <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                        {demo.title}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                        {demo.desc}
                      </p>
                      <p
                        dir="ltr"
                        className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400 mt-2.5 truncate text-right"
                      >
                        {demo.url}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                      <a
                        href={demo.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>فتح الديمو الحي الآن</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => onCopyUrl(demo.url)}
                        aria-label="نسخ الرابط"
                        title="نسخ الرابط"
                        className="py-2.5 px-3.5 rounded-xl bg-white dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600 text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>نسخ</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'pricing' && (
            <div className="space-y-6">
              {project.pricingNote && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 leading-relaxed font-medium">
                  <div className="flex items-start gap-3">
                    <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-1" />
                    <span>{project.pricingNote}</span>
                  </div>
                  {project.id === 'tabello' && project.demos[0] && (
                    <a
                      href={project.demos[0].url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold whitespace-nowrap shrink-0 self-start sm:self-center transition-colors"
                    >
                      <span>حاسبة باقات Tabellio</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              )}

              {(hasBillingCycles || hasDualCurrency) && (
                <div className="flex flex-wrap items-center justify-center gap-3">
                  {hasBillingCycles && (
                    <div
                      role="tablist"
                      aria-label="خطة الاشتراك"
                      className="inline-flex flex-wrap items-center justify-center gap-1 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
                    >
                      {availableCycles.map((cycle) => {
                        const isActive = selectedCycle === cycle;
                        return (
                          <button
                            key={cycle}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            onClick={() => {
                              setSelectedCycle(cycle);
                              onBillingCycleChange?.(cycle);
                            }}
                            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all whitespace-nowrap ${
                              isActive
                                ? 'bg-slate-900 dark:bg-indigo-600 text-white shadow-sm'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            {getCycleButtonLabel(cycle)}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {hasDualCurrency && (
                    <div
                      role="tablist"
                      aria-label="تبديل العملة"
                      className="inline-flex items-center gap-1 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={displayCurrency === 'JOD'}
                        onClick={() => setDisplayCurrency('JOD')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all whitespace-nowrap ${
                          displayCurrency === 'JOD'
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        دينار أردني (د.أ)
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={displayCurrency === 'USD'}
                        onClick={() => setDisplayCurrency('USD')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all whitespace-nowrap ${
                          displayCurrency === 'USD'
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        دولار ($)
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div
                className={`grid grid-cols-1 gap-5 ${
                  visiblePackages.length >= 3
                    ? 'md:grid-cols-3'
                    : visiblePackages.length === 2
                    ? 'md:grid-cols-2'
                    : 'max-w-xl'
                }`}
              >
                {visiblePackages.map((pkg) => {
                  const useUsd =
                    displayCurrency === 'USD' &&
                    typeof pkg.priceUsd === 'number';
                  const activeCurrency: CurrencyCode = useUsd
                    ? 'USD'
                    : pkg.currency ?? project.currency ?? 'JOD';
                  const activePrice = useUsd
                    ? (pkg.priceUsd as number)
                    : pkg.price;
                  const currencyText = getCurrencyLabel(
                    activeCurrency,
                    activeCurrency !== 'USD'
                  );
                  const isLifetime =
                    pkg.billingCycle === 'lifetime' ||
                    pkg.billing.startsWith('مدى الحياة');
                  const activeRenewalNote = useUsd
                    ? pkg.renewalNoteUsd ?? pkg.renewalNote
                    : pkg.renewalNote;
                  const waBilling = pkg.billingCycle
                    ? BILLING_CYCLE_LABELS[pkg.billingCycle]
                    : pkg.billing;

                  return (
                    <div
                      key={pkg.id}
                      className={`relative p-6 rounded-2xl flex flex-col justify-between ${
                        pkg.popular
                          ? 'bg-slate-900 text-white border-2 border-amber-400/90 shadow-lg'
                          : 'bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <h4
                            className={`text-lg font-extrabold ${
                              pkg.popular
                                ? 'text-white'
                                : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {pkg.name}
                          </h4>
                          {pkg.popular && (
                            <span className="text-xs font-extrabold text-amber-400 whitespace-nowrap shrink-0">
                              الأكثر طلباً
                            </span>
                          )}
                        </div>

                        {pkg.subtitle && (
                          <p
                            className={`text-xs leading-relaxed mb-4 ${
                              pkg.popular
                                ? 'text-slate-300'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {pkg.subtitle}
                          </p>
                        )}

                        <div className="mt-2 mb-1.5 flex flex-wrap items-baseline gap-1.5 tabular-nums">
                          <span
                            className={`text-3xl font-black ${
                              pkg.popular
                                ? 'text-white'
                                : 'text-indigo-600 dark:text-indigo-400'
                            }`}
                          >
                            {activePrice.toLocaleString()}
                          </span>
                          <span
                            className={`text-sm font-extrabold ${
                              pkg.popular
                                ? 'text-slate-100'
                                : 'text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {currencyText}
                          </span>
                          <span
                            className={`text-xs font-semibold ${
                              pkg.popular
                                ? 'text-amber-400'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {isLifetime ? pkg.billing : `/ ${pkg.billing}`}
                          </span>
                        </div>

                        {typeof pkg.priceUsd === 'number' && (
                          <p
                            className={`text-[11px] font-bold mb-4 tabular-nums ${
                              pkg.popular
                                ? 'text-slate-300'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {useUsd
                              ? `ما يعادل ${pkg.price.toLocaleString()} دينار أردني`
                              : `ما يعادل ${pkg.priceUsd.toLocaleString()} دولار`}
                          </p>
                        )}

                        {!pkg.priceUsd && <div className="mb-3" />}

                        {activeRenewalNote && (
                          <div
                            className={`mb-5 p-3 rounded-xl text-xs leading-relaxed font-semibold border ${
                              pkg.popular
                                ? 'bg-slate-800/80 border-amber-400/40 text-amber-200'
                                : 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-200/80 dark:border-indigo-800/50 text-indigo-900 dark:text-indigo-200'
                            }`}
                          >
                            {activeRenewalNote}
                          </div>
                        )}

                        <ul className="space-y-2.5 mb-6">
                          {pkg.perks.map((perk, idx) => (
                            <li
                              key={idx}
                              className={`flex items-start gap-2.5 text-xs sm:text-sm ${
                                pkg.popular
                                  ? 'text-slate-200'
                                  : 'text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              <CheckCircle2
                                className={`w-4 h-4 mt-0.5 shrink-0 ${
                                  pkg.popular
                                    ? 'text-amber-400'
                                    : 'text-emerald-500'
                                }`}
                              />
                              <span>{perk}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <a
                        href={buildPackageWhatsAppUrl(
                          project.title,
                          pkg.name,
                          activePrice,
                          activeCurrency,
                          waBilling
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`w-full py-3 rounded-xl text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                          pkg.popular
                            ? 'bg-indigo-600 hover:bg-indigo-500'
                            : 'bg-emerald-600 hover:bg-emerald-500'
                        }`}
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>اطلب الباقة الآن عبر واتساب</span>
                      </a>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            الأسعار قابلة للتخصيص حسب الطلبات الإضافية
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-white text-xs font-bold transition-colors whitespace-nowrap"
          >
            إغلاق النافذة
          </button>
        </div>
      </div>
    </div>
  );
}
