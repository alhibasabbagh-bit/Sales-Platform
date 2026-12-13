# Security Specification — منصة المسوّق (الهبة)

## 1. Data Invariants

1. **Owner-Only Catalog Control (`/settings/catalog`)**: Only the verified platform owner (`rawia302021@gmail.com` with `email_verified == true` or a trusted document in `/admins/{uid}`) may create or update `/settings/catalog`. Regular marketers and anonymous visitors may only `get` `/settings/catalog` and never list or mutate settings.
2. **Admin Registry Immutability (`/admins/{uid}`)**: No client may create, update, delete, or list `/admins`.
3. **Self-Assigned Role Prevention (`/users/{uid}`)**: Authenticated verified users may create only their own `/users/{uid}` document with `role == 'marketer'` and may only update `displayName`. They can never escalate `role` to `'admin'` or read another user's profile (PII isolation).
4. **Lead Ownership & PII Isolation (`/leads/{leadId}`)**: Every lead contains customer PII (`name`, `phone`). Only verified users may create leads with `ownerUid == request.auth.uid`, initial `status == 'قيد المتابعة'`, and server timestamps (`createdAt == request.time`, `updatedAt == request.time`). Reading (`get`/`list`), updating, and deleting leads are strictly scoped to `ownerUid == request.auth.uid || isAdmin()`.
5. **Terminal State Locking (`/leads/{leadId}`)**: Once a lead reaches `status == 'تم الإغلاق'`, a marketer cannot modify it further; only `isAdmin()` may override or reopen a closed lead.
6. **Strict Schema & Bounds**: All IDs match `^[a-zA-Z0-9_\-]+$` with max 128 chars; all strings and arrays enforce strict max lengths; no shadow/ghost fields allowed (`hasAll` + `hasOnly` + `affectedKeys().hasOnly()`).

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Marketer Mutating Catalog Pricing**: Non-admin authenticated marketer writes `{ "projects": [...], "updatedBy": "marketer1", "updatedAt": SERVER_TIMESTAMP }` to `/settings/catalog`.
2. **Unverified Admin Email Spoof**: User with `email: "rawia302021@gmail.com"` and `email_verified: false` writes to `/settings/catalog`.
3. **Admin Privilege Escalation on Signup**: User creates `/users/uid1` with `{ "uid": "uid1", "displayName": "Hacker", "email": "h@x.com", "role": "admin", "createdAt": SERVER_TIMESTAMP }`.
4. **Admin Self-Insert**: User writes `{ "email": "attacker@x.com" }` to `/admins/attackerUid`.
5. **Cross-User Profile PII Read**: Marketer A calls `get(/users/marketerB)`.
6. **Cross-Marketer Lead PII Scrape (List)**: Marketer A queries `/leads` without filtering to `ownerUid == uidA`.
7. **Lead Identity Spoofing**: Marketer A creates `/leads/lead1` with `ownerUid: "marketerB"`.
8. **Lead Shadow Field Injection**: Marketer A creates `/leads/lead1` with valid fields plus ghost field `"isApproved": true`.
9. **Lead Initial State Shortcutting**: Marketer A creates `/leads/lead1` with `status: "تم الإغلاق"` instead of `"قيد المتابعة"`.
10. **Lead Terminal State Tampering**: Marketer A updates an already closed lead (`status == "تم الإغلاق"`) back to `"قيد المتابعة"`.
11. **Lead Value Poisoning on Update**: Marketer A updates `status` to a 1MB string or boolean `true`.
12. **Client-Forged Timestamp / ID Poisoning**: Marketer A creates `/leads/../../evil` or supplies a client timestamp instead of `request.time`.
