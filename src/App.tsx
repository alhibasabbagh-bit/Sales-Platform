import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { Layers } from 'lucide-react';
import {
  BillingCycle,
  CurrencyCode,
  FilterCategory,
  Lead,
  LeadStatus,
  MainView,
  ModalTab,
  PortalTab,
  Project,
  ProjectId,
  Reminder,
  ReminderStatus,
  ReminderTaskType,
  ToastItem,
} from './types';
import { INITIAL_PROJECTS } from './data/projects';
import {
  auth,
  db,
  handleFirestoreError,
  isOwnerUser,
  OperationType,
} from './firebase';
import {
  BrowserNotificationState,
  formatArabicTimeLabel,
  getBrowserNotificationPermission,
  getMinutesUntilReminder,
  getTodayDateStr,
  parseReminderDateTime,
  playReminderAlertSound,
  REMINDER_TASK_TYPES,
  requestBrowserNotificationPermission,
  showBrowserReminderNotification,
} from './utils/reminderHelpers';
import { LoginScreen } from './components/LoginScreen';
import { Header } from './components/Header';
import { ShowcaseView } from './components/ShowcaseView';
import { MarketerPortal } from './components/MarketerPortal';
import { ProjectModal } from './components/ProjectModal';
import { AuthModal } from './components/AuthModal';
import { AdminConfigModal } from './components/AdminConfigModal';
import { ToastContainer } from './components/ToastContainer';
import { UpcomingReminderBanner } from './components/UpcomingReminderBanner';

const STORAGE_KEYS = {
  THEME: 'alhiba_theme',
  CATALOG_CACHE: 'sales_alhiba_catalog_v12',
  LEADS_FALLBACK: 'sales_alhiba_leads_fallback_v1',
  REMINDERS_FALLBACK: 'sales_alhiba_reminders_fallback_v1',
  SOUND_ENABLED: 'sales_alhiba_reminder_sound_v1',
};

const NEW_V2_SERVICE_IDS = [
  'meta-marketing',
  'ai-videos',
  'google-ads',
  'manychat-automation',
] as const;

const LEGACY_LMS_PKG_IDS = new Set(['lms-solo', 'lms-academy']);
const LEGACY_ECOM_PKG_IDS = new Set(['ecom-basic', 'ecom-pro']);

function upgradeLegacyCatalog(loaded: Project[]): Project[] {
  const existingIds = new Set(loaded.map((p) => p.id));
  const hasAnyV2 = loaded.some((p) =>
    (NEW_V2_SERVICE_IDS as readonly string[]).includes(p.id)
  );
  const withV2 =
    !hasAnyV2 && loaded.length <= 5
      ? [
          ...loaded,
          ...INITIAL_PROJECTS.filter(
            (p) =>
              (NEW_V2_SERVICE_IDS as readonly string[]).includes(p.id) &&
              !existingIds.has(p.id)
          ),
        ]
      : loaded;

  const latestLms = INITIAL_PROJECTS.find((p) => p.id === 'lms');
  const latestEcom = INITIAL_PROJECTS.find((p) => p.id === 'ecommerce');
  const latestInventory = INITIAL_PROJECTS.find(
    (p) => p.id === 'inventory-system'
  );

  const upgraded = withV2.map((proj) => {
    if (
      latestLms &&
      proj.id === 'lms' &&
      (proj.currency === 'USD' ||
        proj.packages.some(
          (pkg) =>
            LEGACY_LMS_PKG_IDS.has(pkg.id) ||
            (pkg.id === 'lms-starter-monthly' && pkg.price === 14) ||
            (pkg.id === 'lms-starter-annual' &&
              (pkg.price === 141 || pkg.price === 45)) ||
            (pkg.id === 'lms-starter-lifetime' && pkg.price === 499) ||
            (pkg.id === 'lms-pro-lifetime' && pkg.price === 749) ||
            (pkg.id === 'lms-whitelabel-lifetime' && pkg.price === 1749)
        ))
    ) {
      return latestLms;
    }
    if (latestEcom && proj.id === 'ecommerce') {
      const hasLegacyIds = proj.packages.some((pkg) =>
        LEGACY_ECOM_PKG_IDS.has(pkg.id)
      );
      const hasOldEcomPricing = proj.packages.some(
        (pkg) =>
          (pkg.id === 'ecom-basic-monthly' && pkg.commissionAmount === 25) ||
          (pkg.id === 'ecom-pro-monthly' && pkg.commissionAmount === 35) ||
          (pkg.id === 'ecom-ai-monthly' && pkg.commissionAmount === 55) ||
          (pkg.id === 'ecom-ai-annual' && pkg.price === 435) ||
          pkg.commissionNote === '25% أول شهر' ||
          pkg.commissionNote === 'أول شهر'
      );
      if (hasLegacyIds || hasOldEcomPricing) {
        return latestEcom;
      }
    }
    return proj;
  });

  const withInventory =
    latestInventory && !upgraded.some((proj) => proj.id === 'inventory-system')
      ? [...upgraded, latestInventory]
      : upgraded;

  const defaultAnnualByPkgId = new Map<string, string>();
  INITIAL_PROJECTS.forEach((p) => {
    p.packages.forEach((pkg) => {
      defaultAnnualByPkgId.set(pkg.id, pkg.annualPaymentLabel ?? '');
    });
  });

  return withInventory.map((proj) => ({
    ...proj,
    packages: proj.packages.map((pkg) => {
      if (pkg.annualPaymentLabel !== undefined) return pkg;
      const fallbackAnnual = defaultAnnualByPkgId.get(pkg.id);
      return fallbackAnnual !== undefined
        ? { ...pkg, annualPaymentLabel: fallbackAnnual }
        : pkg;
    }),
  }));
}

function loadCachedCatalog(): Project[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CATALOG_CACHE);
    if (!raw) return INITIAL_PROJECTS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return upgradeLegacyCatalog(parsed as Project[]);
    }
  } catch {
    // Fallback to INITIAL_PROJECTS
  }
  return INITIAL_PROJECTS;
}

function sanitizeProjectsPayload(projects: Project[]): Project[] {
  return projects.slice(0, 30).map((proj) => ({
    ...proj,
    title: proj.title.trim(),
    categoryLabel: proj.categoryLabel.trim(),
    shortDesc: proj.shortDesc.trim(),
    problemSolution: proj.problemSolution.trim(),
    packages: proj.packages.map((pkg) => ({
      ...pkg,
      name: pkg.name.trim(),
      billing: pkg.billing.trim(),
      annualPaymentLabel: (pkg.annualPaymentLabel ?? '').trim(),
      price: Math.max(0, Number(pkg.price) || 0),
      commissionAmount: Math.max(0, Number(pkg.commissionAmount) || 0),
      annualRenewalCommission: Math.max(
        0,
        Number(pkg.annualRenewalCommission ?? 0) || 0
      ),
    })),
    demos: proj.demos.map((demo) => ({
      ...demo,
      title: demo.title.trim(),
      url: demo.url.trim(),
    })),
  }));
}

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.THEME);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      return false;
    }
  });

  // Auth state
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Data state
  const [projects, setProjects] = useState<Project[]>(loadCachedCatalog);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [remindersLoading, setRemindersLoading] = useState(false);

  // Reminder alert state (15-min & exact-time visual + audio + browser notification)
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.SOUND_ENABLED) !== 'false';
    } catch {
      return true;
    }
  });
  const [notificationPermission, setNotificationPermission] =
    useState<BrowserNotificationState>(() =>
      getBrowserNotificationPermission()
    );
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [dismissedAlertIds, setDismissedAlertIds] = useState<string[]>([]);
  const triggeredAlertsRef = useRef<Set<string>>(new Set());

  // View & modal state
  const [currentView, setCurrentView] = useState<MainView>('showcase');
  const [portalTab, setPortalTab] = useState<PortalTab>('overview');
  const [currentFilter, setCurrentFilter] = useState<FilterCategory>('all');
  const [ecomBillingCycle, setEcomBillingCycle] = useState<'annual' | 'monthly'>(
    'annual'
  );
  const [modalPreferredCycle, setModalPreferredCycle] = useState<
    BillingCycle | undefined
  >(undefined);
  const [modalPreferredCurrency, setModalPreferredCurrency] = useState<
    CurrencyCode | undefined
  >(undefined);
  const [activeProjectId, setActiveProjectId] = useState<ProjectId | null>(null);
  const [modalTab, setModalTab] = useState<ModalTab>('overview');
  const [ownerAuthModalOpen, setOwnerAuthModalOpen] = useState(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);

  // Toast notifications
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const isOwner = isOwnerUser(currentUser);

  const showToast = useCallback(
    (message: string, type: 'success' | 'info' = 'success') => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev, { id, message, type }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  // Listen to Firebase Auth state (sales-alhiba)
  useEffect(() => {
    const fallbackTimer = window.setTimeout(() => {
      setAuthReady(true);
    }, 3000);

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      window.clearTimeout(fallbackTimer);
      setCurrentUser(user);
      setAuthReady(true);
      if (!user) {
        setIsAdminModalOpen(false);
        setOwnerAuthModalOpen(false);
        setLeads([]);
        setReminders([]);
        setDismissedAlertIds([]);
        triggeredAlertsRef.current.clear();
        setCurrentView('showcase');
        setPortalTab('overview');
      } else if (!isOwnerUser(user)) {
        setIsAdminModalOpen(false);
        setOwnerAuthModalOpen(false);
      }
    });
    return () => {
      window.clearTimeout(fallbackTimer);
      unsubscribe();
    };
  }, []);

  // Ensure signed-in user profile doc exists in /users/{uid} (best-effort when Firestore is enabled)
  useEffect(() => {
    if (!authReady || !currentUser || !currentUser.email) {
      return;
    }

    const ensureUserProfile = async () => {
      const userRef = doc(db, 'users', currentUser.uid);
      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const fallbackName =
            currentUser.displayName?.trim() ||
            currentUser.email?.split('@')[0] ||
            'مسوق';
          await setDoc(userRef, {
            uid: currentUser.uid,
            displayName: fallbackName.slice(0, 100),
            email: (currentUser.email || '').slice(0, 200),
            role: 'marketer',
            createdAt: serverTimestamp(),
          });
        }
      } catch {
        // Non-fatal if Firestore rules require email verification or Firestore isn't enabled yet
      }
    };

    void ensureUserProfile();
  }, [authReady, currentUser]);

  // Subscribe to /settings/catalog ONLY after user is authenticated
  const currentUid = currentUser?.uid ?? null;

  useEffect(() => {
    if (!authReady || !currentUid) return;

    const catalogRef = doc(db, 'settings', 'catalog');
    const unsubscribe = onSnapshot(
      catalogRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          if (Array.isArray(data.projects) && data.projects.length > 0) {
            const loaded = upgradeLegacyCatalog(data.projects as Project[]);
            setProjects(loaded);
            try {
              localStorage.setItem(
                STORAGE_KEYS.CATALOG_CACHE,
                JSON.stringify(loaded)
              );
            } catch {
              // Ignore storage errors
            }
            return;
          }
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'settings/catalog');
      }
    );
    return unsubscribe;
  }, [authReady, currentUid]);

  // Subscribe to leads ONLY after user is authenticated
  useEffect(() => {
    if (!authReady || !currentUid) {
      setLeads([]);
      setLeadsLoading(false);
      return;
    }

    setLeadsLoading(true);
    const leadsPath = 'leads';
    const leadsQuery = isOwner
      ? query(collection(db, leadsPath), limit(100))
      : query(
          collection(db, leadsPath),
          where('ownerUid', '==', currentUid),
          limit(100)
        );

    const unsubscribe = onSnapshot(
      leadsQuery,
      (snapshot) => {
        const mapped: Lead[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const createdAtTs = data.createdAt as Timestamp | undefined;
          return {
            id: docSnap.id,
            ownerUid: String(data.ownerUid || ''),
            marketerEmail: String(data.marketerEmail || ''),
            name: String(data.name || ''),
            phone: String(data.phone || ''),
            project: String(data.project || ''),
            notes: String(data.notes || ''),
            status:
              data.status === 'تم الإغلاق' ? 'تم الإغلاق' : 'قيد المتابعة',
            date: String(data.date || ''),
            createdAtMs: createdAtTs ? createdAtTs.toMillis() : 0,
          };
        });
        mapped.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        setLeads(mapped);
        setLeadsLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, leadsPath);
        // Load local fallback so UI remains usable if Firestore isn't configured yet in sales-alhiba
        try {
          const raw = localStorage.getItem(
            `${STORAGE_KEYS.LEADS_FALLBACK}_${currentUid}`
          );
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) setLeads(parsed as Lead[]);
          }
        } catch {
          // Ignore storage errors
        }
        setLeadsLoading(false);
      }
    );

    return unsubscribe;
  }, [authReady, currentUid, isOwner]);

  // Subscribe to Firestore /reminders ONLY after user is authenticated
  useEffect(() => {
    if (!authReady || !currentUid) {
      setReminders([]);
      setRemindersLoading(false);
      return;
    }

    setRemindersLoading(true);
    const remindersPath = 'reminders';
    const remindersQuery = isOwner
      ? query(collection(db, remindersPath), limit(200))
      : query(
          collection(db, remindersPath),
          where('marketerUid', '==', currentUid),
          limit(200)
        );

    const unsubscribe = onSnapshot(
      remindersQuery,
      (snapshot) => {
        const mapped: Reminder[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const createdAtTs = data.createdAt as Timestamp | undefined;
          const rawTaskType = String(data.taskType || 'follow_up');
          const taskType: ReminderTaskType =
            rawTaskType === 'meeting' ||
            rawTaskType === 'closing' ||
            rawTaskType === 'renewal'
              ? rawTaskType
              : 'follow_up';
          const rawStatus = String(data.status || 'قيد الانتظار');
          const status: ReminderStatus =
            rawStatus === 'تم التواصل' || rawStatus === 'مؤجل'
              ? rawStatus
              : 'قيد الانتظار';

          return {
            id: docSnap.id,
            marketerUid: String(data.marketerUid || ''),
            marketerEmail: String(data.marketerEmail || ''),
            clientName: String(data.clientName || ''),
            clientPhone: String(data.clientPhone || ''),
            clientEmail: String(data.clientEmail || ''),
            project: String(data.project || ''),
            taskType,
            date: String(data.date || getTodayDateStr()),
            time: String(data.time || '10:00'),
            notes: String(data.notes || ''),
            status,
            createdAtMs: createdAtTs ? createdAtTs.toMillis() : 0,
          };
        });
        mapped.sort((a, b) => {
          const dtA = parseReminderDateTime(a.date, a.time).getTime();
          const dtB = parseReminderDateTime(b.date, b.time).getTime();
          return dtA - dtB;
        });
        setReminders(mapped);
        setRemindersLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, remindersPath);
        try {
          const raw = localStorage.getItem(
            `${STORAGE_KEYS.REMINDERS_FALLBACK}_${currentUid}`
          );
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) setReminders(parsed as Reminder[]);
          }
        } catch {
          // Ignore storage errors
        }
        setRemindersLoading(false);
      }
    );

    return unsubscribe;
  }, [authReady, currentUid, isOwner]);

  // 20-second ticker for 15-minute upcoming appointment alerts
  useEffect(() => {
    if (!currentUid) return;
    const interval = window.setInterval(() => {
      setNowTick(Date.now());
    }, 20000);
    return () => window.clearInterval(interval);
  }, [currentUid]);

  const todayRemindersCount = useMemo(() => {
    const todayStr = getTodayDateStr();
    return reminders.filter(
      (r) => r.date === todayStr && r.status !== 'تم التواصل'
    ).length;
  }, [reminders, nowTick]);

  const imminentReminders = useMemo(() => {
    const nowDate = new Date(nowTick);
    return reminders.filter((r) => {
      if (r.status === 'تم التواصل') return false;
      if (dismissedAlertIds.includes(r.id)) return false;
      const mins = getMinutesUntilReminder(r, nowDate);
      return mins <= 15 && mins >= -5;
    });
  }, [reminders, nowTick, dismissedAlertIds]);

  // Trigger clear bell chime & official Web Browser Notification at 15 min before AND exact appointment time
  useEffect(() => {
    if (imminentReminders.length === 0) return;
    const nowDate = new Date(nowTick);
    let shouldPlaySound = false;

    imminentReminders.forEach((rem) => {
      const mins = getMinutesUntilReminder(rem, nowDate);
      const phaseKey = mins <= 0 ? `${rem.id}_now` : `${rem.id}_15m`;

      if (!triggeredAlertsRef.current.has(phaseKey)) {
        triggeredAlertsRef.current.add(phaseKey);
        shouldPlaySound = true;

        const taskLabel = REMINDER_TASK_TYPES[rem.taskType]?.label ?? 'متابعة';
        const title =
          mins <= 0
            ? `حان وقت الموعد الآن: ${rem.clientName}`
            : `تذكير قبل ${mins} دقيقة: ${rem.clientName}`;
        const body = `${taskLabel} · ${rem.project} — الساعة ${formatArabicTimeLabel(
          rem.time
        )}`;

        showBrowserReminderNotification(title, body, phaseKey, () => {
          setCurrentView('portal');
          setPortalTab('calendar');
        });
      }
    });

    if (shouldPlaySound && soundEnabled) {
      playReminderAlertSound();
    }
  }, [imminentReminders, soundEnabled, nowTick]);

  const handleToggleSound = async () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    try {
      localStorage.setItem(STORAGE_KEYS.SOUND_ENABLED, String(next));
    } catch {
      // Ignore storage errors
    }

    if (next) {
      playReminderAlertSound();
      const perm = await requestBrowserNotificationPermission();
      setNotificationPermission(perm);
      if (perm === 'granted') {
        showToast(
          'تم تفعيل صوت الجرس وإشعارات المتصفح قبل الموعد بـ 15 دقيقة وعند وقته',
          'success'
        );
      } else {
        showToast(
          'تم تفعيل صوت الجرس داخل المنصة (يمكنك السماح بإشعارات المتصفح من إعدادات الموقع)',
          'success'
        );
      }
    } else {
      showToast('تم كتم التنبيه الصوتي للمواعيد', 'info');
    }
  };

  const handleTestBell = async () => {
    playReminderAlertSound();
    const perm = await requestBrowserNotificationPermission();
    setNotificationPermission(perm);

    if (perm === 'granted') {
      showBrowserReminderNotification(
        'تجربة إشعار المواعيد — منصة المسوّق - الهبة',
        'الإشعارات وصوت الجرس يعملان بنجاح! ستصلك تنبيهات قبل كل موعد بـ 15 دقيقة وعند وقت الموعد تماماً.',
        `test_bell_${Date.now()}`,
        () => {
          setCurrentView('portal');
          setPortalTab('calendar');
        }
      );
      showToast(
        'تم تشغيل نغمة الجرس وإرسال إشعار تجريبي للمتصفح بنجاح!',
        'success'
      );
    } else if (perm === 'denied') {
      showToast(
        'تم تشغيل صوت الجرس بنجاح (إشعارات المتصفح محظورة حالياً في إعدادات المتصفح)',
        'info'
      );
    } else {
      showToast('تم تشغيل صوت الجرس بنجاح!', 'success');
    }
  };

  const handleCopyUrl = useCallback(
    async (url: string) => {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(url);
        } else {
          const input = document.createElement('input');
          input.value = url;
          document.body.appendChild(input);
          input.select();
          document.execCommand('copy');
          document.body.removeChild(input);
        }
        showToast(
          'تم نسخ رابط الديمو بنجاح! يمكنك إرساله للزبون الآن',
          'success'
        );
      } catch {
        showToast('تعذر نسخ الرابط، يرجى نسخه يدوياً', 'info');
      }
    },
    [showToast]
  );

  // Owner Config button click -> strictly restricted to the authorized owner emails only
  const handleOpenAdminConfigClick = () => {
    if (!currentUser || !isOwnerUser(currentUser)) {
      setIsAdminModalOpen(false);
      setOwnerAuthModalOpen(false);
      showToast('عذراً، لوحة تحكم المالك مخصصة لحسابات الإدارة المعتمدة فقط', 'info');
      return;
    }
    setIsAdminModalOpen(true);
  };

  const handleOwnerAuthenticated = (user: User) => {
    setCurrentUser(user);
    setOwnerAuthModalOpen(false);
    if (isOwnerUser(user)) {
      setIsAdminModalOpen(true);
      showToast('أهلاً بك، تم التحقق من حساب مالك المنصة بنجاح', 'success');
    } else {
      setIsAdminModalOpen(false);
      showToast('عذراً، هذا القسم مخصص لمالك المنصة فقط', 'info');
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setIsAdminModalOpen(false);
      setOwnerAuthModalOpen(false);
      setCurrentView('showcase');
      showToast('تم تسجيل الخروج بنجاح', 'info');
    } catch {
      showToast('تعذر تسجيل الخروج، حاول مرة أخرى', 'info');
    }
  };

  const handleOpenProjectModal = (
    projectId: ProjectId,
    defaultTab: ModalTab = 'overview',
    preferredCycle?: BillingCycle,
    preferredCurrency?: CurrencyCode
  ) => {
    if (
      projectId === 'ecommerce' &&
      (preferredCycle === 'annual' || preferredCycle === 'monthly')
    ) {
      setEcomBillingCycle(preferredCycle);
    }
    setModalPreferredCycle(preferredCycle);
    setModalPreferredCurrency(preferredCurrency);
    setActiveProjectId(projectId);
    setModalTab(defaultTab);
  };

  const handleAddLead = async (leadData: {
    name: string;
    phone: string;
    project: string;
    notes: string;
  }) => {
    if (!currentUser || !currentUser.email) return;

    const leadId = `lead_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const leadPath = `leads/${leadId}`;
    const dateStr = new Date().toLocaleDateString('ar-JO').slice(0, 40);

    try {
      await setDoc(doc(db, 'leads', leadId), {
        ownerUid: currentUser.uid,
        marketerEmail: currentUser.email.slice(0, 200),
        name: leadData.name.trim().slice(0, 120),
        phone: leadData.phone.trim().slice(0, 30),
        project: leadData.project.trim().slice(0, 120),
        notes: leadData.notes.trim().slice(0, 600),
        status: 'قيد المتابعة',
        date: dateStr,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('تم حفظ بيانات العميل في قاعدة البيانات بنجاح!', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, leadPath);
      const localLead: Lead = {
        id: leadId,
        ownerUid: currentUser.uid,
        marketerEmail: currentUser.email,
        name: leadData.name.trim(),
        phone: leadData.phone.trim(),
        project: leadData.project.trim(),
        notes: leadData.notes.trim(),
        status: 'قيد المتابعة',
        date: dateStr,
        createdAtMs: Date.now(),
      };
      setLeads((prev) => {
        const next = [localLead, ...prev];
        try {
          localStorage.setItem(
            `${STORAGE_KEYS.LEADS_FALLBACK}_${currentUser.uid}`,
            JSON.stringify(next)
          );
        } catch {
          // Ignore storage errors
        }
        return next;
      });
      showToast('تم حفظ بيانات العميل بنجاح!', 'success');
    }
  };

  const handleToggleLeadStatus = async (lead: Lead) => {
    if (!currentUser) return;

    const isClosed = lead.status === 'تم الإغلاق';
    if (isClosed && !isOwner) {
      showToast('تم إغلاق هذا العميل مسبقاً (للمالك فقط إعادة الفتح)', 'info');
      return;
    }

    const nextStatus: LeadStatus = isClosed ? 'قيد المتابعة' : 'تم الإغلاق';
    const leadPath = `leads/${lead.id}`;
    try {
      await updateDoc(doc(db, 'leads', lead.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      showToast(`تم تحديث حالة العميل إلى "${nextStatus}"`, 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, leadPath);
      setLeads((prev) => {
        const next = prev.map((item) =>
          item.id === lead.id ? { ...item, status: nextStatus } : item
        );
        try {
          localStorage.setItem(
            `${STORAGE_KEYS.LEADS_FALLBACK}_${currentUser.uid}`,
            JSON.stringify(next)
          );
        } catch {
          // Ignore storage errors
        }
        return next;
      });
      showToast(`تم تحديث حالة العميل إلى "${nextStatus}"`, 'success');
    }
  };

  const handleDeleteLead = async (leadId: string) => {
    if (!currentUser) return;
    const leadPath = `leads/${leadId}`;
    try {
      await deleteDoc(doc(db, 'leads', leadId));
      showToast('تم حذف السجل بنجاح', 'info');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, leadPath);
      setLeads((prev) => {
        const next = prev.filter((item) => item.id !== leadId);
        try {
          localStorage.setItem(
            `${STORAGE_KEYS.LEADS_FALLBACK}_${currentUser.uid}`,
            JSON.stringify(next)
          );
        } catch {
          // Ignore storage errors
        }
        return next;
      });
      showToast('تم حذف السجل بنجاح', 'info');
    }
  };

  const handleAddReminder = async (data: {
    clientName: string;
    clientPhone: string;
    clientEmail: string;
    project: string;
    taskType: ReminderTaskType;
    date: string;
    time: string;
    notes: string;
  }) => {
    if (!currentUser || !currentUser.email) return;

    const reminderId = `rem_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const reminderPath = `reminders/${reminderId}`;

    try {
      await setDoc(doc(db, 'reminders', reminderId), {
        marketerUid: currentUser.uid,
        marketerEmail: currentUser.email.slice(0, 200),
        clientName: data.clientName.trim().slice(0, 120),
        clientPhone: data.clientPhone.trim().slice(0, 30),
        clientEmail: data.clientEmail.trim().slice(0, 200),
        project: data.project.trim().slice(0, 120),
        taskType: data.taskType,
        date: data.date.slice(0, 10),
        time: data.time.slice(0, 5),
        notes: data.notes.trim().slice(0, 600),
        status: 'قيد الانتظار',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('تم حفظ الموعد في التقويم وتفعيل التذكير بنجاح!', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, reminderPath);
      const localRem: Reminder = {
        id: reminderId,
        marketerUid: currentUser.uid,
        marketerEmail: currentUser.email,
        clientName: data.clientName.trim(),
        clientPhone: data.clientPhone.trim(),
        clientEmail: data.clientEmail.trim(),
        project: data.project.trim(),
        taskType: data.taskType,
        date: data.date,
        time: data.time,
        notes: data.notes.trim(),
        status: 'قيد الانتظار',
        createdAtMs: Date.now(),
      };
      setReminders((prev) => {
        const next = [...prev, localRem].sort(
          (a, b) =>
            parseReminderDateTime(a.date, a.time).getTime() -
            parseReminderDateTime(b.date, b.time).getTime()
        );
        try {
          localStorage.setItem(
            `${STORAGE_KEYS.REMINDERS_FALLBACK}_${currentUser.uid}`,
            JSON.stringify(next)
          );
        } catch {
          // Ignore storage errors
        }
        return next;
      });
      showToast('تم حفظ الموعد في التقويم بنجاح!', 'success');
    }
  };

  const handleUpdateReminderStatus = async (
    reminder: Reminder,
    nextStatus: ReminderStatus
  ) => {
    if (!currentUser) return;
    if (reminder.status === 'تم التواصل' && !isOwner) {
      showToast('تم إتمام هذا الموعد مسبقاً (للمالك فقط إعادة التعديل)', 'info');
      return;
    }

    const reminderPath = `reminders/${reminder.id}`;
    try {
      await updateDoc(doc(db, 'reminders', reminder.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      showToast(`تم تحديث حالة الموعد إلى "${nextStatus}"`, 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, reminderPath);
      setReminders((prev) => {
        const next = prev.map((item) =>
          item.id === reminder.id ? { ...item, status: nextStatus } : item
        );
        try {
          localStorage.setItem(
            `${STORAGE_KEYS.REMINDERS_FALLBACK}_${currentUser.uid}`,
            JSON.stringify(next)
          );
        } catch {
          // Ignore storage errors
        }
        return next;
      });
      showToast(`تم تحديث حالة الموعد إلى "${nextStatus}"`, 'success');
    }
  };

  const handleDeleteReminder = async (reminderId: string) => {
    if (!currentUser) return;
    const reminderPath = `reminders/${reminderId}`;
    try {
      await deleteDoc(doc(db, 'reminders', reminderId));
      showToast('تم حذف الموعد من التقويم', 'info');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, reminderPath);
      setReminders((prev) => {
        const next = prev.filter((item) => item.id !== reminderId);
        try {
          localStorage.setItem(
            `${STORAGE_KEYS.REMINDERS_FALLBACK}_${currentUser.uid}`,
            JSON.stringify(next)
          );
        } catch {
          // Ignore storage errors
        }
        return next;
      });
      showToast('تم حذف الموعد من التقويم', 'info');
    }
  };

  const handleOpenCalendarFromAnywhere = () => {
    setCurrentView('portal');
    setPortalTab('calendar');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveAdminConfig = async (updatedProjects: Project[]) => {
    if (!currentUser || !isOwnerUser(currentUser)) {
      showToast('عذراً، التعديل متاح لحساب مالك المنصة فقط', 'info');
      return;
    }

    const sanitized = sanitizeProjectsPayload(updatedProjects);
    setProjects(sanitized);
    if (
      currentFilter !== 'all' &&
      !sanitized.some((p) => p.id === currentFilter)
    ) {
      setCurrentFilter('all');
    }
    try {
      localStorage.setItem(
        STORAGE_KEYS.CATALOG_CACHE,
        JSON.stringify(sanitized)
      );
    } catch {
      // Ignore storage errors
    }

    const catalogPath = 'settings/catalog';
    try {
      await setDoc(doc(db, 'settings', 'catalog'), {
        projects: sanitized,
        updatedBy: currentUser.uid,
        updatedAt: serverTimestamp(),
      });
      setIsAdminModalOpen(false);
      showToast('تم حفظ وتحديث الخدمات والأسعار والعمولات بنجاح', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, catalogPath);
      setIsAdminModalOpen(false);
      showToast('تم تطبيق التعديلات على المنصة بنجاح', 'success');
    }
  };

  const handleResetAdminConfig = async () => {
    if (!currentUser || !isOwnerUser(currentUser)) {
      showToast('عذراً، هذا الإجراء متاح لحساب مالك المنصة فقط', 'info');
      return;
    }

    setProjects(INITIAL_PROJECTS);
    setCurrentFilter('all');
    try {
      localStorage.setItem(
        STORAGE_KEYS.CATALOG_CACHE,
        JSON.stringify(INITIAL_PROJECTS)
      );
    } catch {
      // Ignore storage errors
    }

    const catalogPath = 'settings/catalog';
    try {
      await setDoc(doc(db, 'settings', 'catalog'), {
        projects: INITIAL_PROJECTS,
        updatedBy: currentUser.uid,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, catalogPath);
    }
    setIsAdminModalOpen(false);
    showToast('تمت استعادة الخدمات والأسعار الافتراضية بنجاح', 'info');
  };

  // GATE 1: Checking Firebase Auth Session (never expose projects while loading)
  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-6">
        <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center mb-4">
          <Layers className="w-6 h-6" />
        </div>
        <p className="text-sm font-bold text-slate-500 dark:text-slate-400">
          جاري التحقق من جلسة الدخول...
        </p>
      </div>
    );
  }

  // GATE 2: Full-Site Email & Password Login Screen (ONLY screen visible before login)
  if (!currentUser) {
    return (
      <>
        <LoginScreen
          isDark={isDark}
          onToggleTheme={() => setIsDark((prev) => !prev)}
          onSignedIn={(user) => {
            setCurrentUser(user);
            showToast('تم تسجيل الدخول بنجاح، أهلاً بك!', 'success');
          }}
        />
        <ToastContainer toasts={toasts} />
      </>
    );
  }

  const activeProject =
    projects.find((p) => p.id === activeProjectId) ?? null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-200">
      <Header
        currentView={currentView}
        isDark={isDark}
        todayRemindersCount={todayRemindersCount}
        hasImminentReminder={imminentReminders.length > 0}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        onSwitchView={(view) => {
          setCurrentView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenCalendar={handleOpenCalendarFromAnywhere}
        onLogout={() => void handleLogout()}
      />

      {currentView === 'showcase' ? (
        <ShowcaseView
          projects={projects}
          currentFilter={currentFilter}
          ecomBillingCycle={ecomBillingCycle}
          onEcomBillingCycleChange={setEcomBillingCycle}
          onFilterChange={setCurrentFilter}
          onOpenProjectModal={handleOpenProjectModal}
          onPortalClick={() => {
            setCurrentView('portal');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      ) : (
        <MarketerPortal
          projects={projects}
          ecomBillingCycle={ecomBillingCycle}
          onEcomBillingCycleChange={setEcomBillingCycle}
          leads={leads}
          leadsLoading={leadsLoading}
          reminders={reminders}
          remindersLoading={remindersLoading}
          todayRemindersCount={todayRemindersCount}
          activeTab={portalTab}
          onTabChange={setPortalTab}
          soundEnabled={soundEnabled}
          notificationPermission={notificationPermission}
          onToggleSound={() => void handleToggleSound()}
          onTestBell={() => void handleTestBell()}
          userUid={currentUser.uid}
          userEmail={currentUser.email || ''}
          userDisplayName={currentUser.displayName || ''}
          isOwner={isOwner}
          onBackToShowcase={() => setCurrentView('showcase')}
          onLogout={() => void handleLogout()}
          onOpenAdminConfig={handleOpenAdminConfigClick}
          onAddLead={handleAddLead}
          onToggleLeadStatus={handleToggleLeadStatus}
          onDeleteLead={handleDeleteLead}
          onAddReminder={handleAddReminder}
          onUpdateReminderStatus={handleUpdateReminderStatus}
          onDeleteReminder={handleDeleteReminder}
        />
      )}

      <UpcomingReminderBanner
        reminders={imminentReminders}
        onDismiss={(id) =>
          setDismissedAlertIds((prev) =>
            prev.includes(id) ? prev : [...prev, id]
          )
        }
        onMarkContacted={(rem) => void handleUpdateReminderStatus(rem, 'تم التواصل')}
        onOpenCalendar={handleOpenCalendarFromAnywhere}
      />

      <ProjectModal
        project={activeProject}
        activeTab={modalTab}
        preferredBillingCycle={
          activeProject?.id === 'ecommerce'
            ? ecomBillingCycle
            : modalPreferredCycle
        }
        preferredCurrency={modalPreferredCurrency}
        onBillingCycleChange={(cycle) => {
          if (
            activeProject?.id === 'ecommerce' &&
            (cycle === 'annual' || cycle === 'monthly')
          ) {
            setEcomBillingCycle(cycle);
          }
        }}
        onTabChange={setModalTab}
        onClose={() => setActiveProjectId(null)}
        onCopyUrl={handleCopyUrl}
      />

      {isOwner && (
        <>
          <AuthModal
            isOpen={ownerAuthModalOpen}
            defaultEmail={currentUser.email || undefined}
            onClose={() => setOwnerAuthModalOpen(false)}
            onOwnerAuthenticated={handleOwnerAuthenticated}
          />

          <AdminConfigModal
            isOpen={isAdminModalOpen}
            projects={projects}
            reminders={reminders}
            leads={leads}
            currentUserEmail={currentUser.email || ''}
            onClose={() => setIsAdminModalOpen(false)}
            onSave={(updated) => void handleSaveAdminConfig(updated)}
            onResetDefaults={() => void handleResetAdminConfig()}
          />
        </>
      )}

      <ToastContainer toasts={toasts} />
    </div>
  );
}
