/**
 * Security rules test specification covering the "Dirty Dozen" adversarial payloads
 * documented in security_spec.md.
 *
 * Designed to run against the Firebase Firestore Emulator with @firebase/rules-unit-testing.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  actor: {
    uid: string;
    email: string;
    email_verified: boolean;
  } | null;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Marketer mutating /settings/catalog pricing',
    actor: { uid: 'marketer1', email: 'm1@example.com', email_verified: true },
    operation: 'update',
    path: '/settings/catalog',
    payload: { projects: [{ id: 'ecommerce' }], updatedBy: 'marketer1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified admin email spoof on /settings/catalog',
    actor: {
      uid: 'spoof1',
      email: 'rawia302021@gmail.com',
      email_verified: false,
    },
    operation: 'update',
    path: '/settings/catalog',
    payload: { projects: [{ id: 'ecommerce' }], updatedBy: 'spoof1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Self-assigned admin role on /users/{uid} signup',
    actor: { uid: 'uid1', email: 'h@x.com', email_verified: true },
    operation: 'create',
    path: '/users/uid1',
    payload: {
      uid: 'uid1',
      displayName: 'Hacker',
      email: 'h@x.com',
      role: 'admin',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Client self-insert into /admins/{uid}',
    actor: { uid: 'attacker1', email: 'a@x.com', email_verified: true },
    operation: 'create',
    path: '/admins/attacker1',
    payload: { email: 'a@x.com' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Cross-user PII read on /users/{otherUid}',
    actor: { uid: 'marketerA', email: 'a@x.com', email_verified: true },
    operation: 'get',
    path: '/users/marketerB',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Unfiltered list scrape on /leads',
    actor: { uid: 'marketerA', email: 'a@x.com', email_verified: true },
    operation: 'list',
    path: '/leads',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Lead ownerUid identity spoofing',
    actor: { uid: 'marketerA', email: 'a@x.com', email_verified: true },
    operation: 'create',
    path: '/leads/lead1',
    payload: {
      ownerUid: 'marketerB',
      marketerEmail: 'a@x.com',
      name: 'Client',
      phone: '0790000000',
      project: 'المتاجر الإلكترونية المتكاملة',
      notes: '',
      status: 'قيد المتابعة',
      date: '2026-12-06',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Lead shadow field injection',
    actor: { uid: 'marketerA', email: 'a@x.com', email_verified: true },
    operation: 'create',
    path: '/leads/lead2',
    payload: {
      ownerUid: 'marketerA',
      marketerEmail: 'a@x.com',
      name: 'Client',
      phone: '0790000000',
      project: 'المتاجر الإلكترونية المتكاملة',
      notes: '',
      status: 'قيد المتابعة',
      date: '2026-12-06',
      isApproved: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Lead initial state shortcutting to closed',
    actor: { uid: 'marketerA', email: 'a@x.com', email_verified: true },
    operation: 'create',
    path: '/leads/lead3',
    payload: {
      ownerUid: 'marketerA',
      marketerEmail: 'a@x.com',
      name: 'Client',
      phone: '0790000000',
      project: 'المتاجر الإلكترونية المتكاملة',
      notes: '',
      status: 'تم الإغلاق',
      date: '2026-12-06',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Lead terminal state tampering by non-admin marketer',
    actor: { uid: 'marketerA', email: 'a@x.com', email_verified: true },
    operation: 'update',
    path: '/leads/closedLead1',
    payload: { status: 'قيد المتابعة' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Lead value poisoning with invalid status type',
    actor: { uid: 'marketerA', email: 'a@x.com', email_verified: true },
    operation: 'update',
    path: '/leads/openLead1',
    payload: { status: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Poisoned document ID exceeding regex/size guard',
    actor: { uid: 'marketerA', email: 'a@x.com', email_verified: true },
    operation: 'create',
    path: '/leads/bad$id!space',
    payload: { ownerUid: 'marketerA' },
    expected: 'PERMISSION_DENIED',
  },
];
