# Phase 6 Checklist — Communications, SMS Billing & Certificates

## Implemented (Code & Automated Tests)

### 1. Communication & Notifications (`communications`)
- [x] MySQL Prisma model `Notice` (`notices`) with tenant-scoped composite InnoDB FKs to `schools`, `academic_terms`, and `school_classes`
- [x] Notice targeting for `all`, `parents`, `teachers`, and `class`, with categories (`general`, `exam`, `fee_reminder`, `event`, `urgent`)
- [x] Lifecycle management (`draft`, `published`, `archived`) via `PATCH /api/v1/communications/:noticeId/status`
- [x] Strict audience & ward-class scoping on `GET /api/v1/communications/my-notices` (teachers see published `all`/`teachers`; parents see published `all`/`parents` + linked wards' classes)
- [x] Wired into School Admin (`Communications`), Teacher (`Notices & Exam Updates`), and Parent (`School & Exam Notices`) portals

### 2. SMS Usage Tracking & Billing (`sms`)
- [x] MySQL Prisma models `SmsWallet` (`sms_wallets`), `SmsTransaction` (`sms_transactions`), and `SmsDispatchLog` (`sms_dispatch_logs`)
- [x] Platform Super Admin wallet oversight (`GET /api/v1/sms/wallets`) and GHS credit top-ups (`POST /api/v1/sms/top-up`, guarded by `platform.sms.manage`)
- [x] School SMS wallet view (`GET /api/v1/sms/my-wallet`) and metered dispatch (`POST /api/v1/sms/dispatch`)
- [x] Atomic credit deduction (`recipientCount * segments`) with overdraft rejection (`409 INSUFFICIENT_SMS_CREDITS`)
- [x] Honest gateway behavior: logs `queued_no_gateway` (`providerName: "unconfigured"`) whenever `SMS_PROVIDER` / `SMS_API_KEY` are unset on the server
- [x] `GET /api/health` reports `smsConfigured` boolean without exposing secrets
- [x] Wired into Platform Super Admin (`SMS Billing`) and School Admin (`SMS & Credits`) portals

### 3. Certificates & Academic Awards (`certificates`)
- [x] MySQL Prisma models `AwardDefinition` (`award_definitions`) and `StudentCertificate` (`student_certificates`) with composite tenant-scoped InnoDB FKs
- [x] School award definitions (`GET / POST /api/v1/certificates/awards`)
- [x] Verifiable certificate issuance (`CERT-YYYY-XXXXXX`) via `POST /api/v1/certificates`
- [x] Non-destructive revocation with required reason and audit log (`POST /api/v1/certificates/:certificateId/revoke`)
- [x] Parent ward-only issued certificate endpoint (`GET /api/v1/certificates/my-certificates`)
- [x] Printable formal certificate component (`CertificateView.tsx` with `window.print()` and revoked watermark banner)
- [x] Wired into School Admin (`Certificates & Awards`) and Parent (`Certificates & Awards`) portals

### 4. Cleanup & Platform Readiness
- [x] All 14 domain modules marked `implemented` in `src/shared/constants.ts`
- [x] Removed obsolete `src/server/routes/placeholderRoutes.ts` (zero `501 NOT_IMPLEMENTED_PHASE_6` routes remain)
- [x] Updated `tests/api.test.ts` to assert `401 AUTHENTICATION_REQUIRED` on Phase 6 routes
- [x] Added end-to-end `tests/phase6.test.ts` covering scoping, isolation, metered deductions, overdrafts, issuance, revocation, and audit logs

## Awaiting Local User Configuration
- [ ] Run MySQL locally on Windows 11 and set `DATABASE_URL` in `.env`
- [ ] Apply the complete schema migration: `npm run prisma:migrate:dev -- --name init_eduvo_complete`
- [ ] *(Optional)* Configure `SMS_PROVIDER`, `SMS_API_KEY`, and `SMS_SENDER_ID` in server `.env` to enable live SMS gateway delivery
