import { useState } from 'react';
import {
  ArrowLeft,
  Play,
  Layers,
  MessageCircle,
  Briefcase,
  Globe,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import {
  BillingCycle,
  CurrencyCode,
  FilterCategory,
  ModalTab,
  Project,
  ProjectId,
} from '../types';
import {
  buildGeneralWhatsAppUrl,
  getCurrencyLabel,
  getCurrencyShort,
  getProjectAnnualSummary,
  OFFICIAL_SITE_URL,
} from '../data/projects';
import { DemoIcon, ProjectIcon } from './IconMap';

interface ShowcaseViewProps {
  projects: Project[];
  currentFilter: FilterCategory;
  ecomBillingCycle: 'annual' | 'monthly';
  onEcomBillingCycleChange: (cycle: 'annual' | 'monthly') => void;
  onFilterChange: (category: FilterCategory) => void;
  onOpenProjectModal: (
    projectId: ProjectId,
    defaultTab?: ModalTab,
    preferredCycle?: BillingCycle,
    preferredCurrency?: CurrencyCode
  ) => void;
  onPortalClick: () => void;
}

const WHY_US_PILLARS = [
  {
    number: '01.',
    title: 'سرعة فائقة وتجربة مستخدم سلسة',
    description:
      'أنظمة مصممة لتعمل بكفاءة عالية على الهواتف الذكية والأجهزة اللوحية، مما يضمن سرعة التصفح وعدم خسارة أي عميل أثناء الطلب.',
  },
  {
    number: '02.',
    title: 'لوحات تحكم عربية سهلة الإدارة',
    description:
      'تحكم كامل بمنتجاتك، دوراتك التدريبية، أو قائمة طعامك بضغطة زر واحدة وبواجهة عربية واضحة بدون الحاجة لأي خبرة برمجية مسبقة.',
  },
  {
    number: '03.',
    title: 'دعم فني وتدريب مستمر لفريقك',
    description:
      'نرافقك من لحظة إطلاق المشروع وتجهيزه وحتى تدريب فريق عملك بالكامل مع متابعة تقنية مستمرة لضمان أفضل النتائج.',
  },
];

export function ShowcaseView({
  projects,
  currentFilter,
  ecomBillingCycle,
  onEcomBillingCycleChange,
  onFilterChange,
  onOpenProjectModal,
  onPortalClick,
}: ShowcaseViewProps) {
  const [lmsCycle, setLmsCycle] = useState<BillingCycle>('monthly');
  const [lmsCurrency, setLmsCurrency] = useState<CurrencyCode>('JOD');

  const filteredProjects =
    currentFilter === 'all'
      ? projects
      : projects.filter((p) => p.id === currentFilter);

  return (
    <main>
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-14 sm:pt-16 sm:pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <p className="text-xs sm:text-sm font-bold text-indigo-600 dark:text-indigo-400 tracking-wide mb-4">
            الهبة للحلول الرقمية والتسويق · منصة العرض التفاعلي للحلول البرمجية
            والتسويقية
          </p>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-slate-900 dark:text-white tracking-tight leading-[1.2] max-w-4xl mx-auto">
            حلول رقمية متكاملة لنمو أعمالك{' '}
            <span className="text-indigo-600 dark:text-indigo-400">
              ومضاعفة مبيعاتك
            </span>
          </h1>

          <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed">
            استكشف أنظمتنا الذكية المصممة بأعلى معايير الجودة. جرّب النسخ الحية
            (Live Demo) لكل مشروع، وتعرّف على الميزات والباقات السعرية بكل
            شفافية ووضوح.
          </p>

          {/* Dynamic Interactive Filter Bar */}
          <div
            id="projects-section"
            className="mt-10 pt-2 flex flex-wrap items-center justify-center gap-2"
            role="tablist"
            aria-label="تصفية المشاريع والخدمات"
          >
            <button
              type="button"
              role="tab"
              aria-selected={currentFilter === 'all'}
              onClick={() => onFilterChange('all')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                currentFilter === 'all'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
              }`}
            >
              <span>الكل ({projects.length} حلول)</span>
            </button>

            {projects.map((project) => {
              const isActive = currentFilter === project.id;
              return (
                <button
                  key={project.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onFilterChange(project.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <ProjectIcon
                    icon={project.icon}
                    className={`w-4 h-4 ${isActive ? 'text-white' : 'text-indigo-500 dark:text-indigo-400'}`}
                  />
                  <span>{project.title}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Projects Showcase Grid */}
      <section className="pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            className={`grid grid-cols-1 gap-7 ${
              filteredProjects.length === 1
                ? 'max-w-xl mx-auto'
                : 'md:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {filteredProjects.map((project) => {
              const hasAnnualAndMonthly =
                project.id === 'ecommerce' &&
                project.packages.some((p) => p.billingCycle === 'annual') &&
                project.packages.some((p) => p.billingCycle === 'monthly');

              const hasLmsThreeCycles =
                project.id === 'lms' &&
                project.packages.some((p) => p.billingCycle === 'monthly') &&
                project.packages.some((p) => p.billingCycle === 'annual') &&
                project.packages.some((p) => p.billingCycle === 'lifetime');

              const activePackages = hasAnnualAndMonthly
                ? project.packages.filter(
                    (pkg) => pkg.billingCycle === ecomBillingCycle
                  )
                : hasLmsThreeCycles
                ? project.packages.filter(
                    (pkg) => pkg.billingCycle === lmsCycle
                  )
                : project.packages;

              const cheapestPkg =
                activePackages.length > 0
                  ? activePackages.reduce((min, pkg) =>
                      pkg.price < min.price ? pkg : min
                    )
                  : null;
              const useLmsUsd =
                hasLmsThreeCycles &&
                lmsCurrency === 'USD' &&
                typeof cheapestPkg?.priceUsd === 'number';
              const startingPrice = cheapestPkg
                ? useLmsUsd
                  ? (cheapestPkg.priceUsd as number)
                  : cheapestPkg.price
                : 0;
              const startingCurrency = getCurrencyLabel(
                useLmsUsd ? 'USD' : cheapestPkg?.currency ?? project.currency
              );
              const startingCurrencyShort = getCurrencyShort(
                useLmsUsd ? 'USD' : cheapestPkg?.currency ?? project.currency
              );
              const billingSample = (cheapestPkg?.billing ?? '')
                .split('(')[0]
                .trim();
              const annualSummary = getProjectAnnualSummary(
                project,
                activePackages
              );

              return (
                <article
                  key={project.id}
                  className="group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 transition-all duration-200 flex flex-col overflow-hidden"
                >
                  {/* Card Visual Top */}
                  <div
                    className={`relative h-44 bg-gradient-to-br ${project.gradient} p-6 flex flex-col justify-between text-white overflow-hidden`}
                  >
                    <div
                      aria-hidden="true"
                      className="absolute -left-5 -bottom-5 text-white/10 pointer-events-none transition-transform duration-300 group-hover:scale-105"
                    >
                      <ProjectIcon icon={project.icon} className="w-28 h-28" />
                    </div>

                    <div className="flex items-center justify-between relative z-10">
                      <span className="text-xs font-bold text-white/90 tracking-wide">
                        {project.categoryLabel}
                      </span>
                      <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
                        <ProjectIcon icon={project.icon} className="w-5 h-5" />
                      </div>
                    </div>

                    <div className="relative z-10">
                      <h2 className="text-xl font-black tracking-tight">
                        {project.title}
                      </h2>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-5">
                        {project.shortDesc}
                      </p>

                      {/* Interactive Annual / Monthly Toggle directly on E-Commerce Card */}
                      {hasAnnualAndMonthly && (
                        <div className="mb-5 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-3">
                          <div
                            role="tablist"
                            aria-label="تبديل أسعار المتاجر الإلكترونية"
                            className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                          >
                            <button
                              type="button"
                              role="tab"
                              aria-selected={ecomBillingCycle === 'annual'}
                              onClick={() => onEcomBillingCycleChange('annual')}
                              className={`py-1.5 px-2.5 rounded-lg text-xs font-extrabold transition-colors whitespace-nowrap ${
                                ecomBillingCycle === 'annual'
                                  ? 'bg-indigo-600 text-white'
                                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                              }`}
                            >
                              الأسعار السنوية
                            </button>
                            <button
                              type="button"
                              role="tab"
                              aria-selected={ecomBillingCycle === 'monthly'}
                              onClick={() =>
                                onEcomBillingCycleChange('monthly')
                              }
                              className={`py-1.5 px-2.5 rounded-lg text-xs font-extrabold transition-colors whitespace-nowrap ${
                                ecomBillingCycle === 'monthly'
                                  ? 'bg-indigo-600 text-white'
                                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                              }`}
                            >
                              الأسعار الشهرية
                            </button>
                          </div>

                          <div className="space-y-1.5">
                            {activePackages.map((pkg) => (
                              <div
                                key={pkg.id}
                                className="flex items-center justify-between gap-2 text-xs"
                              >
                                <span className="font-bold text-slate-700 dark:text-slate-200 truncate">
                                  {pkg.name}
                                  {pkg.popular && (
                                    <span className="mr-1.5 text-[10px] font-extrabold text-amber-600 dark:text-amber-400">
                                      (الأكثر طلباً)
                                    </span>
                                  )}
                                </span>
                                <span className="font-black text-indigo-600 dark:text-indigo-400 tabular-nums whitespace-nowrap shrink-0">
                                  {pkg.price} {startingCurrencyShort}
                                  {ecomBillingCycle === 'monthly'
                                    ? '/شهر'
                                    : '/سنة'}
                                </span>
                              </div>
                            ))}
                          </div>

                          {ecomBillingCycle === 'annual' ? (
                            <p className="text-[11px] font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/50 rounded-lg px-2.5 py-1.5 leading-snug">
                              التجديد السنوي: 50 د.أ فقط (للدومين والاستضافة
                              والدعم الفني)
                            </p>
                          ) : (
                            <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/50 rounded-lg px-2.5 py-1.5 leading-snug">
                              الاشتراك الشهري شامل الاستضافة والدعم الفني بالكامل
                            </p>
                          )}
                        </div>
                      )}

                      {/* Interactive 3-Cycle + JOD/USD Switcher directly on Ta'allamo LMS Card */}
                      {hasLmsThreeCycles && (
                        <div className="mb-5 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-3">
                          <div className="flex items-center justify-between gap-1.5">
                            <div
                              role="tablist"
                              aria-label="مدة اشتراك تَعلُّمو"
                              className="flex-1 grid grid-cols-3 gap-1 p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                            >
                              {(
                                [
                                  { key: 'monthly', label: 'شهري' },
                                  { key: 'annual', label: 'سنوي' },
                                  { key: 'lifetime', label: 'مدى الحياة' },
                                ] as const
                              ).map((tab) => (
                                <button
                                  key={tab.key}
                                  type="button"
                                  role="tab"
                                  aria-selected={lmsCycle === tab.key}
                                  onClick={() => setLmsCycle(tab.key)}
                                  className={`py-1.5 px-1.5 rounded-lg text-[11px] font-extrabold transition-colors whitespace-nowrap ${
                                    lmsCycle === tab.key
                                      ? 'bg-emerald-600 text-white'
                                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                                  }`}
                                >
                                  {tab.label}
                                </button>
                              ))}
                            </div>

                            <div
                              role="tablist"
                              aria-label="عملة تَعلُّمو"
                              className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shrink-0"
                            >
                              <button
                                type="button"
                                role="tab"
                                aria-selected={lmsCurrency === 'JOD'}
                                onClick={() => setLmsCurrency('JOD')}
                                className={`py-1.5 px-2 rounded-lg text-[11px] font-extrabold transition-colors ${
                                  lmsCurrency === 'JOD'
                                    ? 'bg-slate-900 dark:bg-indigo-600 text-white'
                                    : 'text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                د.أ
                              </button>
                              <button
                                type="button"
                                role="tab"
                                aria-selected={lmsCurrency === 'USD'}
                                onClick={() => setLmsCurrency('USD')}
                                className={`py-1.5 px-2 rounded-lg text-[11px] font-extrabold transition-colors ${
                                  lmsCurrency === 'USD'
                                    ? 'bg-slate-900 dark:bg-indigo-600 text-white'
                                    : 'text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                $
                              </button>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            {activePackages.map((pkg) => {
                              const displayedPrice =
                                lmsCurrency === 'USD' &&
                                typeof pkg.priceUsd === 'number'
                                  ? pkg.priceUsd
                                  : pkg.price;
                              const unitText =
                                lmsCurrency === 'USD' ? 'دولار' : 'د.أ';
                              return (
                                <div
                                  key={pkg.id}
                                  className="flex items-center justify-between gap-2 text-xs"
                                >
                                  <span className="font-bold text-slate-700 dark:text-slate-200 truncate">
                                    {pkg.name}
                                    {pkg.popular && (
                                      <span className="mr-1.5 text-[10px] font-extrabold text-amber-600 dark:text-amber-400">
                                        (الأكثر طلباً)
                                      </span>
                                    )}
                                  </span>
                                  <span className="font-black text-emerald-700 dark:text-emerald-400 tabular-nums whitespace-nowrap shrink-0">
                                    {displayedPrice.toLocaleString()} {unitText}
                                  </span>
                                </div>
                              );
                            })}
                          </div>

                          {lmsCycle === 'lifetime' && (
                            <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/50 rounded-lg px-2.5 py-1.5 leading-snug">
                              دفعة واحدة + تجديد سنوي للاستضافة والدعم (35 / 45
                              / 75 دينار سنوياً حسب الباقة)
                            </p>
                          )}
                        </div>
                      )}

                      {/* Real Clickable Live Demos List */}
                      {project.demos.length > 0 && (
                        <div className="mb-6">
                          <p className="text-xs font-bold text-slate-400 dark:text-slate-500 mb-2.5">
                            النماذج التجريبية المتاحة ({project.demos.length})
                          </p>
                          <ul className="space-y-2">
                            {project.demos.map((demo) => (
                              <li key={demo.id}>
                                <a
                                  href={demo.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400 transition-colors max-w-full"
                                >
                                  <DemoIcon
                                    icon={demo.icon}
                                    className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400 shrink-0"
                                  />
                                  <span className="truncate">{demo.title}</span>
                                  <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
                                </a>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    {/* Card Footer */}
                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                      {/* Annual Payment / Subscription Indicator */}
                      <div
                        className={`mb-3.5 px-3 py-2 rounded-xl border text-xs flex items-start justify-between gap-2 ${
                          annualSummary.hasAnnual
                            ? 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-200/80 dark:border-amber-800/50'
                            : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200/70 dark:border-slate-700/70'
                        }`}
                      >
                        <span
                          className={`inline-flex items-center gap-1.5 font-extrabold whitespace-nowrap shrink-0 ${
                            annualSummary.hasAnnual
                              ? 'text-amber-800 dark:text-amber-300'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                          <span>الدفعة السنوية:</span>
                        </span>
                        <span
                          className={`font-bold text-left leading-snug tabular-nums ${
                            annualSummary.hasAnnual
                              ? 'text-amber-900 dark:text-amber-200'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {annualSummary.label}
                        </span>
                      </div>

                      <div className="flex items-baseline justify-between mb-4">
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                          السعر يبدأ من
                        </span>
                        <div className="tabular-nums">
                          <span className="text-2xl font-black text-slate-900 dark:text-white">
                            {startingPrice.toLocaleString()}
                          </span>{' '}
                          <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                            {startingCurrency}{' '}
                            {billingSample ? `(${billingSample})` : ''}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-5 gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenProjectModal(
                              project.id,
                              hasAnnualAndMonthly || hasLmsThreeCycles
                                ? 'pricing'
                                : 'overview',
                              hasAnnualAndMonthly
                                ? ecomBillingCycle
                                : hasLmsThreeCycles
                                ? lmsCycle
                                : undefined,
                              hasLmsThreeCycles ? lmsCurrency : undefined
                            )
                          }
                          className={`${
                            project.demos.length > 0
                              ? 'col-span-3'
                              : 'col-span-5'
                          } py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500`}
                        >
                          <span>التفاصيل والأسعار</span>
                          <ArrowLeft className="w-3.5 h-3.5" />
                        </button>
                        {project.demos.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenProjectModal(project.id, 'demos')
                            }
                            className="col-span-2 py-2.5 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60 text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>الديمو</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Why Us Section */}
      <section
        id="why-us-section"
        className="py-16 sm:py-20 bg-white dark:bg-slate-900 border-y border-slate-200/80 dark:border-slate-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400 mb-2">
              مزايا العمل معنا
            </p>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              لماذا تختار حلول منصة المسوّق - الهبة؟
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-400 text-sm sm:text-base">
              نجمع بين الخبرة البرمجية والفهم العميق لاحتياجات السوق المحلي
              والعربي لبناء أنظمة تحقق مبيعات فعلية.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-10">
            {WHY_US_PILLARS.map((pillar) => (
              <div
                key={pillar.number}
                className="pt-6 border-t border-slate-200 dark:border-slate-800"
              >
                <span className="block text-sm font-black text-indigo-600 dark:text-indigo-400 tabular-nums mb-3">
                  {pillar.number}
                </span>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mb-2.5">
                  {pillar.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {pillar.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact / Footer Section */}
      <footer id="contact-section" className="bg-slate-900 text-slate-300 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white">
                <Layers className="w-5 h-5" />
              </div>
              <span className="text-lg sm:text-xl font-extrabold text-white">
                منصة المسوّق - الهبة
              </span>
            </div>
            <p className="mt-2.5 text-sm text-slate-400">
              شريكك التقني لبناء وتطوير المشاريع الرقمية الحديثة.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={OFFICIAL_SITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-bold inline-flex items-center gap-2 border border-slate-700 transition-colors whitespace-nowrap"
            >
              <Globe className="w-4 h-4 text-indigo-400" />
              <span>زيارة موقع الهبة</span>
            </a>
            <a
              href={buildGeneralWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              <span>تواصل معنا عبر واتساب</span>
            </a>
            <button
              type="button"
              onClick={onPortalClick}
              className="px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Briefcase className="w-4 h-4 text-amber-300" />
              <span>لوحة المسوّق</span>
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 pt-8 border-t border-slate-800 text-center text-xs text-slate-500">
          جميع الحقوق محفوظة &copy; 2026 منصة المسوّق - الهبة
        </div>
      </footer>
    </main>
  );
}
