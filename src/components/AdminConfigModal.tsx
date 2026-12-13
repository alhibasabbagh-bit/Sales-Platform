import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Plus,
  RotateCcw,
  Trash2,
  X,
  ListChecks,
  PlusCircle,
  Users,
  Calendar,
  CheckCircle2,
  Clock,
  MessageCircle,
  Phone,
  Filter,
} from 'lucide-react';
import { Lead, Project, ProjectIconKey, Reminder } from '../types';
import { isOwnerEmail } from '../firebase';
import {
  BILLING_CYCLE_SHORT_LABELS,
  getCurrencyShort,
} from '../data/projects';
import {
  buildClientWhatsAppReminderUrl,
  buildLeadWhatsAppUrl,
  formatArabicTimeLabel,
  getTodayDateStr,
  REMINDER_TASK_TYPES,
} from '../utils/reminderHelpers';
import { ProjectIcon } from './IconMap';

interface AdminConfigModalProps {
  isOpen: boolean;
  projects: Project[];
  reminders: Reminder[];
  leads: Lead[];
  currentUserEmail: string;
  onClose: () => void;
  onSave: (updatedProjects: Project[]) => void;
  onResetDefaults: () => void;
}

const GRADIENT_OPTIONS: { label: string; value: string; swatch: string }[] = [
  { label: 'نيلي', value: 'from-indigo-600 to-blue-800', swatch: 'bg-indigo-600' },
  { label: 'برتقالي', value: 'from-amber-600 to-orange-700', swatch: 'bg-amber-600' },
  { label: 'وردي', value: 'from-rose-600 to-pink-700', swatch: 'bg-rose-600' },
  { label: 'أزرق سماوي', value: 'from-sky-600 to-indigo-700', swatch: 'bg-sky-600' },
  { label: 'زمردي', value: 'from-emerald-600 to-teal-800', swatch: 'bg-emerald-600' },
  { label: 'بنفسجي', value: 'from-violet-600 to-purple-800', swatch: 'bg-violet-600' },
];

const ICON_OPTIONS: { label: string; value: ProjectIconKey }[] = [
  { label: 'متجر', value: 'shopping-bag' },
  { label: 'تسويق', value: 'megaphone' },
  { label: 'فيديو AI', value: 'video' },
  { label: 'إعلانات جوجل', value: 'trending-up' },
  { label: 'أتمتة', value: 'bot' },
  { label: 'تصميم', value: 'palette' },
  { label: 'برمجة', value: 'code' },
  { label: 'موقع', value: 'globe' },
  { label: 'إطلاق', value: 'rocket' },
  { label: 'مطاعم', value: 'utensils' },
  { label: 'تعليم', value: 'graduation-cap' },
  { label: 'جرد ومستودعات', value: 'package' },
  { label: 'أعمال', value: 'briefcase' },
];

export function AdminConfigModal({
  isOpen,
  projects,
  reminders,
  leads,
  currentUserEmail,
  onClose,
  onSave,
  onResetDefaults,
}: AdminConfigModalProps) {
  const [draft, setDraft] = useState<Project[]>(projects);
  const [activeTab, setActiveTab] = useState<'team' | 'manage' | 'add'>('team');
  const [teamFilter, setTeamFilter] = useState<string>('all');
  const [recordTypeFilter, setRecordTypeFilter] = useState<
    'all' | 'reminders' | 'leads'
  >('all');

  // Add New Service form state
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('خدمة رقمية');
  const [newDesc, setNewDesc] = useState('');
  const [newGradient, setNewGradient] = useState(GRADIENT_OPTIONS[0].value);
  const [newIcon, setNewIcon] = useState<ProjectIconKey>('megaphone');
  const [newPkgName, setNewPkgName] = useState('الباقة الأساسية');
  const [newPrice, setNewPrice] = useState('150');
  const [newBilling, setNewBilling] = useState('دفعة واحدة');
  const [newAnnualPaymentLabel, setNewAnnualPaymentLabel] = useState('');
  const [newCommission, setNewCommission] = useState('35');
  const [newAnnualCommission, setNewAnnualCommission] = useState('0');
  const [newFeaturesText, setNewFeaturesText] = useState('');
  const [newDemoTitle, setNewDemoTitle] = useState('');
  const [newDemoUrl, setNewDemoUrl] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setDraft(JSON.parse(JSON.stringify(projects)));
      setActiveTab('team');
      setTeamFilter('all');
      setRecordTypeFilter('all');
      setFormError('');
    }
  }, [isOpen, projects]);

  const todayStr = getTodayDateStr();

  // Unique non-owner marketer emails across reminders & leads
  const marketerEmailsList = useMemo(() => {
    const set = new Set<string>();
    reminders.forEach((r) => {
      if (r.marketerEmail && !isOwnerEmail(r.marketerEmail)) {
        set.add(r.marketerEmail.trim().toLowerCase());
      }
    });
    leads.forEach((l) => {
      if (l.marketerEmail && !isOwnerEmail(l.marketerEmail)) {
        set.add(l.marketerEmail.trim().toLowerCase());
      }
    });
    return Array.from(set).sort();
  }, [reminders, leads]);

  // Unified KPI Summary Metrics
  const hubMetrics = useMemo(() => {
    const totalReminders = reminders.length;
    const todayReminders = reminders.filter((r) => r.date === todayStr).length;
    const closedLeadsCount = leads.filter(
      (l) => l.status === 'تم الإغلاق'
    ).length;
    const closedDealReminders = reminders.filter(
      (r) => r.taskType === 'closing' && r.status === 'تم التواصل'
    ).length;
    const closedDeals = closedLeadsCount + closedDealReminders;

    const activeMarketersSet = new Set<string>();
    reminders.forEach((r) => {
      if (r.marketerEmail)
        activeMarketersSet.add(r.marketerEmail.trim().toLowerCase());
    });
    leads.forEach((l) => {
      if (l.marketerEmail)
        activeMarketersSet.add(l.marketerEmail.trim().toLowerCase());
    });

    return {
      totalReminders,
      todayReminders,
      closedDeals,
      activeMarketers: activeMarketersSet.size,
    };
  }, [reminders, leads, todayStr]);

  // Unified Table Rows (Reminders + Leads)
  const unifiedRows = useMemo(() => {
    type UnifiedRow = {
      id: string;
      kind: 'reminder' | 'lead';
      marketerEmail: string;
      clientName: string;
      clientPhone: string;
      project: string;
      typeLabel: string;
      dateTimeLabel: string;
      status: string;
      notes: string;
      whatsappUrl: string;
      sortKey: number;
    };

    const rows: UnifiedRow[] = [];

    if (recordTypeFilter === 'all' || recordTypeFilter === 'reminders') {
      reminders.forEach((rem) => {
        const meta = REMINDER_TASK_TYPES[rem.taskType];
        const ts =
          Date.parse(`${rem.date}T${rem.time}:00`) || rem.createdAtMs || 0;
        rows.push({
          id: `rem_${rem.id}`,
          kind: 'reminder',
          marketerEmail: rem.marketerEmail || 'غير محدد',
          clientName: rem.clientName,
          clientPhone: rem.clientPhone,
          project: rem.project,
          typeLabel: `موعد · ${meta.label}`,
          dateTimeLabel: `${rem.date} · ${formatArabicTimeLabel(rem.time)}`,
          status: rem.status,
          notes: rem.notes,
          whatsappUrl: buildClientWhatsAppReminderUrl(rem),
          sortKey: ts,
        });
      });
    }

    if (recordTypeFilter === 'all' || recordTypeFilter === 'leads') {
      leads.forEach((lead) => {
        rows.push({
          id: `lead_${lead.id}`,
          kind: 'lead',
          marketerEmail: lead.marketerEmail || 'غير محدد',
          clientName: lead.name,
          clientPhone: lead.phone,
          project: lead.project,
          typeLabel: 'عميل / صفقة مسجّلة',
          dateTimeLabel: lead.date || '-',
          status: lead.status,
          notes: lead.notes,
          whatsappUrl: buildLeadWhatsAppUrl(
            lead.name,
            lead.phone,
            lead.project
          ),
          sortKey: lead.createdAtMs || 0,
        });
      });
    }

    const filtered = rows.filter((row) => {
      const normalized = row.marketerEmail.trim().toLowerCase();
      if (teamFilter === 'all') return true;
      if (teamFilter === 'owner') return isOwnerEmail(normalized);
      return normalized === teamFilter;
    });

    filtered.sort((a, b) => b.sortKey - a.sortKey);
    return filtered;
  }, [reminders, leads, teamFilter, recordTypeFilter]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const updatePackageField = (
    projectIndex: number,
    packageIndex: number,
    field: 'price' | 'commissionAmount' | 'annualRenewalCommission',
    rawValue: string
  ) => {
    const num = parseFloat(rawValue);
    if (Number.isNaN(num) || num < 0) return;

    setDraft((prev) =>
      prev.map((proj, pIdx) => {
        if (pIdx !== projectIndex) return proj;
        return {
          ...proj,
          packages: proj.packages.map((pkg, pkgIdx) =>
            pkgIdx === packageIndex ? { ...pkg, [field]: num } : pkg
          ),
        };
      })
    );
  };

  const updatePackageText = (
    projectIndex: number,
    packageIndex: number,
    field: 'name' | 'billing' | 'annualPaymentLabel',
    value: string
  ) => {
    setDraft((prev) =>
      prev.map((proj, pIdx) => {
        if (pIdx !== projectIndex) return proj;
        return {
          ...proj,
          packages: proj.packages.map((pkg, pkgIdx) =>
            pkgIdx === packageIndex ? { ...pkg, [field]: value } : pkg
          ),
        };
      })
    );
  };

  const handleAddPackageToProject = (projectIndex: number) => {
    setDraft((prev) =>
      prev.map((proj, pIdx) => {
        if (pIdx !== projectIndex) return proj;
        const pkgId = `pkg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        return {
          ...proj,
          packages: [
            ...proj.packages,
            {
              id: pkgId,
              name: `باقة إضافية ${proj.packages.length + 1}`,
              price: 100,
              currency: proj.currency,
              billing: 'دفعة واحدة',
              annualPaymentLabel: '',
              commissionAmount: 25,
              annualRenewalCommission: 0,
              popular: false,
              perks: ['تنفيذ متكامل حسب احتياج العميل', 'دعم فني ومتابعة مستمرة'],
            },
          ],
        };
      })
    );
  };

  const handleRemovePackage = (projectIndex: number, packageIndex: number) => {
    setDraft((prev) =>
      prev.map((proj, pIdx) => {
        if (pIdx !== projectIndex || proj.packages.length <= 1) return proj;
        return {
          ...proj,
          packages: proj.packages.filter((_, idx) => idx !== packageIndex),
        };
      })
    );
  };

  const updateDemoUrl = (
    projectIndex: number,
    demoIndex: number,
    url: string
  ) => {
    setDraft((prev) =>
      prev.map((proj, pIdx) => {
        if (pIdx !== projectIndex) return proj;
        return {
          ...proj,
          demos: proj.demos.map((d, dIdx) =>
            dIdx === demoIndex ? { ...d, url } : d
          ),
        };
      })
    );
  };

  const handleDeleteProject = (projectIndex: number) => {
    if (draft.length <= 1) return;
    setDraft((prev) => prev.filter((_, idx) => idx !== projectIndex));
  };

  const handleAddService = (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    const title = newTitle.trim();
    const desc = newDesc.trim();
    const priceNum = parseFloat(newPrice);
    const commNum = parseFloat(newCommission);
    const annualCommNum = parseFloat(newAnnualCommission) || 0;

    if (!title || !desc) {
      setFormError('يرجى إدخال اسم الخدمة ووصفها المختصر.');
      return;
    }
    if (Number.isNaN(priceNum) || priceNum < 0) {
      setFormError('يرجى إدخال سعر بيع صحيح.');
      return;
    }
    if (Number.isNaN(commNum) || commNum < 0) {
      setFormError('يرجى إدخال قيمة عمولة صحيحة.');
      return;
    }
    if (draft.length >= 30) {
      setFormError('تم الوصول إلى الحد الأقصى لعدد الخدمات (30 خدمة).');
      return;
    }

    const parsedFeatures = newFeaturesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const featuresList =
      parsedFeatures.length > 0
        ? parsedFeatures
        : [
            'تنفيذ احترافي مخصص وفق هوية العميل',
            'تسليم سريع ومتابعة مستمرة لضمان الجودة',
            'دعم فني وتوجيه كامل لفريق العمل',
          ];

    const serviceId = `srv_${Date.now()}`;
    const demos = newDemoUrl.trim()
      ? [
          {
            id: `${serviceId}_demo_1`,
            title: newDemoTitle.trim() || `نموذج حي لـ ${title}`,
            desc: `استعرض مثالاً عملياً لخدمة ${title}.`,
            url: newDemoUrl.trim(),
            icon: 'link' as const,
          },
        ]
      : [];

    const newProject: Project = {
      id: serviceId,
      title,
      categoryLabel: newCategory.trim() || 'خدمة رقمية',
      icon: newIcon,
      gradient: newGradient,
      shortDesc: desc,
      problemSolution: desc,
      pricingNote: `${title}: السعر ${priceNum} دينار (${newBilling.trim() || 'دفعة واحدة'}).`,
      features: featuresList,
      demos,
      packages: [
        {
          id: `${serviceId}_pkg_1`,
          name: newPkgName.trim() || 'الباقة الأساسية',
          price: priceNum,
          billing: newBilling.trim() || 'دفعة واحدة',
          annualPaymentLabel: newAnnualPaymentLabel.trim(),
          commissionAmount: commNum,
          annualRenewalCommission: Math.max(0, annualCommNum),
          popular: true,
          perks: featuresList,
        },
      ],
    };

    setDraft((prev) => [...prev, newProject]);

    // Reset Add Service form and return to manage tab so owner can review & save
    setNewTitle('');
    setNewCategory('خدمة رقمية');
    setNewDesc('');
    setNewPkgName('الباقة الأساسية');
    setNewPrice('150');
    setNewBilling('دفعة واحدة');
    setNewAnnualPaymentLabel('');
    setNewCommission('35');
    setNewAnnualCommission('0');
    setNewFeaturesText('');
    setNewDemoTitle('');
    setNewDemoUrl('');
    setActiveTab('manage');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm overflow-y-auto"
    >
      <div className="modal-animate w-full max-w-5xl bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-2xl my-auto">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3
              id="admin-modal-title"
              className="text-lg font-extrabold text-slate-900 dark:text-white"
            >
              لوحة تحكم المالك: متابعة الفريق وإدارة الخدمات والأسعار
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              حساب المالك المعتمد: <span dir="ltr">{currentUserEmail}</span> ·
              تابع مواعيد وعملاء المسوّقين أو عدّل الأسعار والخدمات من مكان واحد.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 hover:text-slate-800 dark:hover:text-white shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex flex-wrap items-center gap-2 pt-4 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('team')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === 'team'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>متابعة المسوّقين والمواعيد</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('manage')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === 'manage'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <ListChecks className="w-4 h-4" />
            <span>الخدمات والأسعار ({draft.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('add')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === 'add'
                ? 'bg-emerald-600 text-white'
                : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
            }`}
          >
            <PlusCircle className="w-4 h-4" />
            <span>إضافة خدمة جديدة</span>
          </button>
        </div>

        {/* Tab 0: Unified Marketers Hub */}
        {activeTab === 'team' ? (
          <div className="py-3 space-y-4 max-h-[62vh] overflow-y-auto">
            {/* 4 KPI Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
                  <span>إجمالي مواعيد الفريق</span>
                  <Calendar className="w-4 h-4 text-indigo-500" />
                </div>
                <p className="text-2xl font-black text-slate-900 dark:text-white mt-2 tabular-nums">
                  {hubMetrics.totalReminders}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
                  <span>مواعيد اليوم</span>
                  <Clock className="w-4 h-4 text-amber-500" />
                </div>
                <p className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-2 tabular-nums">
                  {hubMetrics.todayReminders}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
                  <span>الصفقات المغلقة</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                </div>
                <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-2 tabular-nums">
                  {hubMetrics.closedDeals}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
                  <span>المسوّقون النشطون</span>
                  <Users className="w-4 h-4 text-sky-500" />
                </div>
                <p className="text-2xl font-black text-slate-900 dark:text-white mt-2 tabular-nums">
                  {hubMetrics.activeMarketers}
                </p>
              </div>
            </div>

            {/* Filter Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300 inline-flex items-center gap-1.5">
                  <Filter className="w-3.5 h-3.5 text-indigo-500" />
                  <span>عرض نشاط:</span>
                </span>
                <select
                  value={teamFilter}
                  onChange={(e) => setTeamFilter(e.target.value)}
                  aria-label="تصفية نشاط المسوّقين"
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="all">جميع المسوّقين والفريق</option>
                  <option value="owner">مواعيد المالك الخاصة</option>
                  {marketerEmailsList.map((email) => (
                    <option key={email} value={email}>
                      المسوّق: {email}
                    </option>
                  ))}
                </select>
              </div>

              <div className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setRecordTypeFilter('all')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                    recordTypeFilter === 'all'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  الكل
                </button>
                <button
                  type="button"
                  onClick={() => setRecordTypeFilter('reminders')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                    recordTypeFilter === 'reminders'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  المواعيد ({reminders.length})
                </button>
                <button
                  type="button"
                  onClick={() => setRecordTypeFilter('leads')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                    recordTypeFilter === 'leads'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  العملاء والصفقات ({leads.length})
                </button>
              </div>
            </div>

            {/* Unified Marketers Activity Table */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900">
              {unifiedRows.length === 0 ? (
                <div className="py-12 px-4 text-center text-sm font-bold text-slate-500 dark:text-slate-400">
                  لا توجد مواعيد أو سجلات عملاء مطابقة للتصفية الحالية.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-right border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 text-xs font-extrabold border-b border-slate-200 dark:border-slate-800">
                        <th className="py-3 px-3.5 whitespace-nowrap">المسوّق</th>
                        <th className="py-3 px-3.5 whitespace-nowrap">
                          العميل ورقم الهاتف
                        </th>
                        <th className="py-3 px-3.5 whitespace-nowrap">
                          المشروع والنوع
                        </th>
                        <th className="py-3 px-3.5 whitespace-nowrap">
                          التاريخ والوقت
                        </th>
                        <th className="py-3 px-3.5 whitespace-nowrap">الحالة</th>
                        <th className="py-3 px-3.5 whitespace-nowrap">
                          تواصل مباشر
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                      {unifiedRows.map((row) => (
                        <tr
                          key={row.id}
                          className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="py-3 px-3.5">
                            <p
                              dir="ltr"
                              className="font-bold text-slate-800 dark:text-slate-200 text-right truncate max-w-[180px]"
                            >
                              {row.marketerEmail}
                            </p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              {isOwnerEmail(row.marketerEmail)
                                ? 'حساب المالك'
                                : 'فريق المسوّقين'}
                            </p>
                          </td>
                          <td className="py-3 px-3.5">
                            <p className="font-bold text-slate-900 dark:text-white">
                              {row.clientName}
                            </p>
                            <p
                              dir="ltr"
                              className="text-[11px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 tabular-nums mt-0.5"
                            >
                              <Phone className="w-3 h-3 text-indigo-500" />
                              {row.clientPhone}
                            </p>
                          </td>
                          <td className="py-3 px-3.5">
                            <p className="font-bold text-indigo-600 dark:text-indigo-400">
                              {row.project}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {row.typeLabel}
                            </p>
                          </td>
                          <td className="py-3 px-3.5 font-semibold text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                            {row.dateTimeLabel}
                          </td>
                          <td className="py-3 px-3.5 whitespace-nowrap">
                            <span
                              className={`font-extrabold ${
                                row.status === 'تم الإغلاق' ||
                                row.status === 'تم التواصل'
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : row.status === 'مؤجل'
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-indigo-600 dark:text-indigo-400'
                              }`}
                            >
                              {row.status}
                            </span>
                          </td>
                          <td className="py-3 px-3.5 whitespace-nowrap">
                            <a
                              href={row.whatsappUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>واتساب</span>
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : activeTab === 'manage' ? (
          <div className="py-3 space-y-4 max-h-[58vh] overflow-y-auto">
            {draft.map((proj, pIdx) => (
              <div
                key={proj.id}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-700 pb-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg bg-gradient-to-br ${proj.gradient} text-white flex items-center justify-center shrink-0`}
                    >
                      <ProjectIcon icon={proj.icon} className="w-4 h-4" />
                    </div>
                    <h4 className="text-sm font-black text-slate-900 dark:text-white truncate">
                      {proj.title}
                    </h4>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleAddPackageToProject(pIdx)}
                      className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>إضافة باقة</span>
                    </button>

                    {draft.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteProject(pIdx)}
                        title="حذف الخدمة"
                        aria-label={`حذف خدمة ${proj.title}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {proj.packages.map((pkg, pkgIdx) => {
                  const unitShort = getCurrencyShort(
                    pkg.currency ?? proj.currency
                  );
                  const cycleLabel = pkg.billingCycle
                    ? BILLING_CYCLE_SHORT_LABELS[pkg.billingCycle]
                    : null;

                  return (
                    <div
                      key={pkg.id}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end bg-white dark:bg-slate-900/60 p-3 rounded-xl border border-slate-200/70 dark:border-slate-700/70"
                    >
                      <div className="sm:col-span-4">
                        <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                          اسم الباقة{' '}
                          {cycleLabel && (
                            <span className="text-indigo-600 dark:text-indigo-400">
                              ({cycleLabel})
                            </span>
                          )}
                        </label>
                        <input
                          type="text"
                          value={pkg.name}
                          onChange={(e) =>
                            updatePackageText(
                              pIdx,
                              pkgIdx,
                              'name',
                              e.target.value
                            )
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-xs font-bold outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                          السعر ({unitShort})
                        </label>
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={pkg.price}
                          onChange={(e) =>
                            updatePackageField(
                              pIdx,
                              pkgIdx,
                              'price',
                              e.target.value
                            )
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-sm font-bold tabular-nums outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-bold text-emerald-600 dark:text-emerald-400 mb-1">
                          ربح المسوّق (تكلفته{' '}
                          {Math.max(0, pkg.price - pkg.commissionAmount)}{' '}
                          {unitShort})
                        </label>
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={pkg.commissionAmount}
                          onChange={(e) =>
                            updatePackageField(
                              pIdx,
                              pkgIdx,
                              'commissionAmount',
                              e.target.value
                            )
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-emerald-400/60 text-sm font-bold text-emerald-700 dark:text-emerald-300 tabular-nums outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-bold text-indigo-600 dark:text-indigo-400 mb-1">
                          عمولة التجديد (سنوياً · {unitShort})
                        </label>
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={pkg.annualRenewalCommission ?? 0}
                          onChange={(e) =>
                            updatePackageField(
                              pIdx,
                              pkgIdx,
                              'annualRenewalCommission',
                              e.target.value
                            )
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-indigo-400/60 text-sm font-bold text-indigo-700 dark:text-indigo-300 tabular-nums outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div className="sm:col-span-1 flex justify-end">
                        {proj.packages.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemovePackage(pIdx, pkgIdx)}
                            title="حذف الباقة"
                            className="p-2 rounded-lg text-slate-400 hover:text-red-500"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                      <div className="sm:col-span-12 pt-1 border-t border-slate-100 dark:border-slate-800/80">
                        <label className="block text-[11px] font-bold text-amber-700 dark:text-amber-400 mb-1">
                          الدفعة / الاشتراك السنوي (تظهر للمسوّق — اتركها فارغة إذا لا يوجد)
                        </label>
                        <input
                          type="text"
                          value={pkg.annualPaymentLabel ?? ''}
                          onChange={(e) =>
                            updatePackageText(
                              pIdx,
                              pkgIdx,
                              'annualPaymentLabel',
                              e.target.value
                            )
                          }
                          placeholder="مثال: 45 دينار / سنوياً (استضافة ودومين ودعم) — أو اتركه فارغاً"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-amber-300/70 dark:border-amber-700/60 text-xs font-semibold outline-none focus:border-amber-500"
                        />
                      </div>
                    </div>
                  );
                })}

                {proj.demos.length > 0 && (
                  <div className="space-y-2 pt-1">
                    {proj.demos.map((demo, dIdx) => (
                      <div key={demo.id}>
                        <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                          رابط الديمو ({demo.title})
                        </label>
                        <input
                          type="url"
                          dir="ltr"
                          value={demo.url}
                          onChange={(e) =>
                            updateDemoUrl(pIdx, dIdx, e.target.value)
                          }
                          className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-xs font-mono text-slate-700 dark:text-slate-200 outline-none focus:border-indigo-500"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          /* Tab 2: Add New Service Form */
          <form
            onSubmit={handleAddService}
            className="py-3 space-y-4 max-h-[58vh] overflow-y-auto"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  اسم الخدمة الجديدة *
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="مثال: إدارة حسابات السوشيال ميديا"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  التصنيف المختصر
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  placeholder="مثال: تسويق رقمي · باقة شهرية"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                وصف مختصر للخدمة *
              </label>
              <textarea
                rows={2}
                required
                maxLength={400}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="اشرح باختصار ماذا تشمل هذه الخدمة وكيف تفيد العميل..."
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-indigo-500 resize-none"
              />
            </div>

            {/* Pricing & Commission Row */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3">
              <p className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">
                تفاصيل السعر وعمولة المسوّق
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div className="lg:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    اسم الباقة
                  </label>
                  <input
                    type="text"
                    value={newPkgName}
                    onChange={(e) => setNewPkgName(e.target.value)}
                    placeholder="الباقة الأساسية"
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-xs font-bold outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    السعر (دينار) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-sm font-bold tabular-nums outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-emerald-600 dark:text-emerald-400 mb-1">
                    عمولة البيع (د.أ) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={newCommission}
                    onChange={(e) => setNewCommission(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-emerald-400/60 text-sm font-bold text-emerald-700 dark:text-emerald-300 tabular-nums outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-indigo-600 dark:text-indigo-400 mb-1">
                    عمولة التجديد/سنة
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newAnnualCommission}
                    onChange={(e) => setNewAnnualCommission(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-indigo-400/60 text-sm font-bold text-indigo-700 dark:text-indigo-300 tabular-nums outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    طبيعة الدفع
                  </label>
                  <input
                    type="text"
                    value={newBilling}
                    onChange={(e) => setNewBilling(e.target.value)}
                    placeholder="دفعة واحدة / شهرياً / سنوياً"
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-xs font-semibold outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-amber-700 dark:text-amber-400 mb-1">
                    الدفعة السنوية (اختياري)
                  </label>
                  <input
                    type="text"
                    value={newAnnualPaymentLabel}
                    onChange={(e) => setNewAnnualPaymentLabel(e.target.value)}
                    placeholder="مثال: 45 دينار / سنوياً (أو فارغ)"
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-amber-300/70 dark:border-amber-700/60 text-xs font-semibold outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    عنوان نموذج الأعمال (اختياري)
                  </label>
                  <input
                    type="text"
                    value={newDemoTitle}
                    onChange={(e) => setNewDemoTitle(e.target.value)}
                    placeholder="مثال: نموذج أعمال سابقة"
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    رابط الديمو أو الأعمال (اختياري)
                  </label>
                  <input
                    type="url"
                    dir="ltr"
                    value={newDemoUrl}
                    onChange={(e) => setNewDemoUrl(e.target.value)}
                    placeholder="https://example.com"
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-xs font-mono outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            </div>

            {/* Features & Styling */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  مميزات الخدمة (ميزة في كل سطر)
                </label>
                <textarea
                  rows={3}
                  value={newFeaturesText}
                  onChange={(e) => setNewFeaturesText(e.target.value)}
                  placeholder={
                    'إدارة كاملة للحسابات\nتصميم 12 منشور شهرياً\nتقرير أداء شهري'
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs leading-relaxed outline-none focus:border-indigo-500 resize-none"
                />
              </div>

              <div className="space-y-3">
                <div>
                  <span className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    لون بطاقة الخدمة
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {GRADIENT_OPTIONS.map((g) => (
                      <button
                        key={g.value}
                        type="button"
                        onClick={() => setNewGradient(g.value)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 border transition-colors ${
                          newGradient === g.value
                            ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <span className={`w-3 h-3 rounded-full ${g.swatch}`} />
                        <span>{g.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    أيقونة الخدمة
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {ICON_OPTIONS.map((ic) => (
                      <button
                        key={ic.value}
                        type="button"
                        onClick={() => setNewIcon(ic.value)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 border transition-colors ${
                          newIcon === ic.value
                            ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <ProjectIcon icon={ic.value} className="w-3.5 h-3.5" />
                        <span>{ic.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {formError && (
              <p className="text-xs font-bold text-red-500">{formError}</p>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              <span>إضافة الخدمة إلى القائمة</span>
            </button>
          </form>
        )}

        {/* Modal Footer */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          {activeTab === 'team' ? (
            <>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                يتم تحديث بيانات المواعيد والعملاء تلقائياً ولحظياً من قاعدة
                البيانات.
              </span>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-xs font-bold transition-colors whitespace-nowrap"
              >
                إغلاق لوحة المالك
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onResetDefaults}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-red-50 dark:bg-slate-800 dark:hover:bg-red-950/40 text-slate-600 hover:text-red-600 dark:text-slate-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>استعادة الإعدادات الافتراضية</span>
              </button>

              <button
                type="button"
                onClick={() => onSave(draft)}
                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors whitespace-nowrap"
              >
                حفظ وتطبيق التعديلات ({draft.length} خدمات)
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
