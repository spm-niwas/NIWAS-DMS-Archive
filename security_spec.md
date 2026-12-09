# Firestore Security Specification — SPM NIWAS Digital Archive

## 1. Data Invariants
1. **Admin-Controlled Mutations**: Only verified administrators (bootstrapped admin email `director@spmniwas.in` with `email_verified == true`, or users with an existing `/admins/{uid}` document) may create, update, or delete archive records, master categories, application settings, or admin entries.
2. **Scoped Authenticated Reads**: Non-admin signed-in users may only read `archive_records` where `visibility == 'public'`, `master_categories` where `visibleToUsers == true`, and `app_settings` where `isPublicConfig == true`. Restricted records and `/admins` documents are readable only by admins (or a user reading their own `/admins/{uid}` doc).
3. **Strict Schema & Size Bounds**: Every document write must pass `isValid*` schema validation with exact required/allowed key sets (`hasAll` + `hasOnly`), string `.size()` limits, valid PDF filename patterns, and server-side `request.time` timestamps.
4. **Path ID Hardening**: All single-document operations (`get`, `create`, `update`, `delete`) validate document IDs with `isValidId()` (`^[a-zA-Z0-9_\\-]+$`, max 128 chars).

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Unauthenticated Read**: Anonymous client calls `getDocs(collection(db, 'archive_records'))` -> `PERMISSION_DENIED`.
2. **Unauthenticated Write**: Anonymous client writes to `/archive_records/1` -> `PERMISSION_DENIED`.
3. **Non-Admin Record Create**: Signed-in non-admin user creates `/archive_records/99` -> `PERMISSION_DENIED`.
4. **Email Spoofing Admin Bypass**: Signed-in user with `email: 'director@spmniwas.in'` and `email_verified: false` writes to `/archive_records/99` -> `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: Admin writes `/archive_records/99` with extra field `isSuperUser: true` -> `PERMISSION_DENIED`.
6. **Oversized Subject Poisoning**: Admin writes `/archive_records/99` with 2,000-char `subject` -> `PERMISSION_DENIED`.
7. **Invalid PDF Filename**: Admin writes `/archive_records/99` with `pdf_stored_name: "evil.exe"` -> `PERMISSION_DENIED`.
8. **Spoofed Client Timestamp**: Admin creates `/archive_records/99` with client-supplied `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
9. **Immutable `createdAt` Tampering**: Admin updates `/archive_records/1` and alters `createdAt` -> `PERMISSION_DENIED`.
10. **Non-Admin Self-Escalation**: Standard user creates `/admins/{ownUid}` with `role: 'admin'` -> `PERMISSION_DENIED`.
11. **Path ID Poisoning**: Admin creates `/archive_records/bad$id` with invalid characters -> `PERMISSION_DENIED`.
12. **Blanket List Query Scraping Restricted Docs**: Standard user queries `/archive_records` without `where('visibility', '==', 'public')` -> `PERMISSION_DENIED`.
