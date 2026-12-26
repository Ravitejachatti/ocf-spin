# Organic Carbon Farming — Expo Mobile App Implementation Plan

**Status**: In Progress
**Created**: 2026-12-17
**Mode**: Existing platform extension

## 1. Project Overview

Build a new Expo/React Native app for the Organic Carbon Farming platform. This is a native mobile client alongside (not a replacement for) the existing React PWA and NestJS API. The primary audience is Telugu-speaking farmers using budget Android phones with intermittent connectivity; iOS is supported, but Android is the first pilot target.

The mobile app will use the existing `/api/v1` API, PostgreSQL-backed domain services and Supabase Storage. It must not duplicate business rules or bypass server-side membership and role authorization. Keep the existing web app and its installable PWA operational throughout.

**Repository target**: `app/mobile/`. Existing applications remain in `app/web/` and `app/backend/`.

**Outcome**: A bilingual, role-safe mobile client that supports the farmer trust loop—manage farm parcels, submit and follow cases, and access trusted knowledge—then adds learning, soil samples, notifications and marketplace workflows in sequenced releases.

## 2. Scope, Users & Requirements

### Primary users and release boundary

- **MVP: MEMBER (farmer)** — public landing/catalog, registration and login, dashboard, membership-gated farm/advisory features, case lifecycle, knowledge browsing, in-app notifications and account/password flows.
- **Staff roles** — recognize `MODERATOR`, `EXPERT`, `ADMINISTRATOR`, `VENDOR` and `SUPPORT_AGENT` at sign-in and route each only to its authorized experience. In the first release, provide a clear, secure hand-off to the corresponding existing web portal for staff-only screens; never show a member screen as a staff home or treat hidden navigation as authorization.
- **Later mobile scope** — validate demand before building expert/moderator case queues natively. Administration, vendor operations and support remain web-first, consistent with the desktop/tablet personas.

### Member workflows

1. Browse the public catalog and product information without signing in.
2. Register with name, mobile number and password; complete activation using the configured verification channel. Log in, refresh/rotate tokens, log out, and follow the existing temporary-password change and administrator-assisted recovery rules.
3. View membership status and dashboard; manage farm/land parcels, crops and optional location.
4. Create and submit a case with category/crop/parcel, photos, optional voice evidence and minimal typing; view status/history, answer follow-up questions, record practice, confirm a resolution or dispute it.
5. Browse published knowledge, bookmarks/recently viewed and feedback; open courses and track lesson progress; create and track soil samples.
6. Browse products, manage cart/wishlist/addresses, use the existing checkout/payment contract, and view orders. Preserve membership gates and server-calculated totals.

### Mobile-specific requirements

- Preserve the existing PWA’s installability and case-draft behavior without claiming the whole platform works offline. On mobile, persist drafts and media in encrypted app-private storage, isolate data by account on shared devices, expose queue/sync state, and resume interrupted uploads. Do not silently duplicate a case if a request times out.
- Support photo capture/library selection, client-side image resizing, optional location permission with a manual/skip path, native audio recording/playback for case evidence, and OS speech dictation as an optional editable text aid.
- Use push notifications only after device-token registration and delivery are implemented end-to-end. In-app notifications remain the baseline; notification permission is requested in context and is optional.
- Make low-bandwidth operation, accessible touch targets, readable status cues and recoverable errors acceptance criteria, not polish.

### Explicitly out of scope for the first release

- Replacing or modifying the web PWA’s user experience; web/PWA parity for every admin page.
- AI diagnosis, server-side speech-to-text, offline checkout/payment, or offline access to protected content.
- A new mobile-owned business database, a new identity provider, or changes to domain ownership. Only API/schema additions required for safe mobile capabilities are in scope.

## 3. Architecture & Platform Design

- **Client**: Expo managed React Native app in TypeScript. Select a currently supported Expo SDK at implementation kickoff, pin compatible dependencies, and use Expo development builds/EAS builds for native modules and store-ready binaries.
- **Navigation**: Expo Router with typed route groups for signed-out, member and staff hand-off flows. Apply role and membership-aware UX guards as a mirror of—not a substitute for—NestJS guards. Deep links must resolve to a safe sign-in or authorized screen.
- **API boundary**: A mobile-only typed client configured by an Expo public API URL. Do not import the Vite client (`import.meta.env`, browser `localStorage`, `File`, or browser-only IndexedDB) into the native app. Keep request/response types and adapters in the mobile client initially; evaluate a shared contract package only if it can remain platform-neutral.
- **Network**: Use HTTPS in deployed builds, bounded timeouts, JSON error normalization, cancellation for stale reads, and single-flight refresh-token rotation. Configure local Android emulator, iOS simulator and physical-device API URLs explicitly; never ship `localhost` as the API endpoint.
- **Storage**: Keep authoritative user, membership, case, commerce and learning data in existing backend/PostgreSQL services. Continue using existing Supabase Storage through authenticated backend upload endpoints. Use platform-protected secure storage for credentials and encrypted local storage for drafts/outbox only.
- **Backend integration**: Extend existing NestJS modules where the current contract does not support a required native capability. Add migrations only for idempotent queued submissions and push-device registrations if approved during implementation; do not create a parallel API/backend.
- **PWA coexistence**: The Vite PWA uses `vite-plugin-pwa`, `autoUpdate` and an installable manifest. Its current durable offline capability is the case draft/outbox in IndexedDB, not blanket offline caching. Keep its deployment and URL separate from the Expo binary and test both clients against the same API.

## 4. Existing API Contract & Required Backend Work

### Existing contract to reuse

- API prefix: `/api/v1`; browser client defaults to port `7000`. Authentication is bearer JWT.
- Auth routes: `POST /auth/register`, `/auth/login`, `/auth/otp/request`, `/auth/otp/verify`, `/auth/password/reset`, `/auth/refresh`, `/auth/logout`. Access tokens default to 15 minutes; refresh tokens default to 30 days and rotate on refresh. Preserve role normalization (`FARMER`/`CUSTOMER` to `MEMBER`), `mustChangePassword`, account-active checks and the API’s validation/error semantics.
- Domain endpoints already cover farms; member/assigned/queue case lists and case transitions; configuration/taxonomy; published knowledge and feedback/bookmarks; notifications; published courses/progress; soil samples; public marketplace catalog; cart, address, checkout and orders. Follow the existing `app/web/src/api/*.ts` request shapes and `app/backend/src/modules/*/*.controller.ts` authorization rather than reimplementing domain logic.
- Membership is enforced in `MembershipGuard` for member farm/advisory/LMS/soil functions; role access is enforced by `RolesGuard` and route-level roles. The mobile UI must handle `401`, `403` membership denial, expired sessions, deactivated accounts and server validation errors without assuming client-side checks are sufficient.
- Existing upload endpoints accept multipart `file` uploads with a 25 MB server limit and MIME allow-lists. Native uploads must send a proper multipart boundary, filename and MIME type; resize/compress photos before upload and surface partial upload failures.

### Contract gaps and release gates

1. **Farmer voice evidence:** the web `VoiceInput` uses browser speech recognition to produce editable text; its recording remains on-device. `VoiceRecorder` uploads a voice file only for an expert response. Case evidence currently accepts photos/video, not farmer audio. Before advertising voice notes as case evidence, extend the cases/upload contract and validation to accept supported audio formats for MEMBER evidence and return/store the media reference in the case history. Until then, ship editable speech-to-text/keyboard dictation only and label the limitation.
2. **Offline submission retries:** the current case flow creates a server draft, uploads evidence, then submits; there is no client idempotency key in the observed contract. Add idempotent create/submission semantics (stable client submission ID, server-side uniqueness/replay response) before automatically replaying queued submissions. Until that is live, retain local drafts and require an explicit retry when the result of a network-timeout submission is uncertain.
3. **Push delivery:** `GET /notifications`, unread count and read actions exist, but no device-token registration or push-delivery contract was found. Add authenticated token upsert/removal, platform/environment tracking, opt-out and a backend dispatch path; do not put sensitive case details in lock-screen payloads.
4. **Authentication delivery/security:** the inspected auth implementation documents that SMS is not wired and emits/logs `devOtp`; the register response includes `devOtp` when returned by the service. Audit this against production configuration and correct it before real-user release: production must deliver verification through an approved channel and never return/log OTPs. Password recovery currently informs administrators and uses temporary-password rules; preserve that workflow until a real verified delivery flow is approved.
5. **Session semantics:** refresh tokens are single-use/rotated. Verify concurrent refresh handling and account-switch behavior on mobile. Current logout revokes all active refresh tokens for that user, not just this device; communicate this behavior or change the backend contract if per-device logout is required.

Keep all backend additions covered by DTO validation, role/membership guards, audit/privacy requirements and existing NestJS tests. Update the web client only where an API contract change must preserve PWA behavior.

## 5. Delivery Plan & Acceptance Criteria

### Phase 0 — Contract and release readiness

- Confirm product owner priority for Android-first member MVP, supported staff hand-off, payment scope, supported languages and production OTP/push providers.
- Inventory endpoint DTOs, response envelopes, error codes, upload MIME types, environment configuration and existing auth/member test accounts. Resolve the contract gaps above and agree which are MVP blockers.
- Establish app identifiers, signing ownership, bundle/package IDs, API environment strategy, privacy disclosures, analytics/consent policy, app-store targets and crash reporting/data-retention policy.
- **Exit:** signed-off mobile scope and API changes, production-safe account activation plan, and a working authenticated Expo proof against a non-production backend.

### Phase 1 — Native foundation and farmer trust loop

- Create `app/mobile/` with Expo/TypeScript, navigation, environment handling, typed API client, secure token storage, refresh coordination, role routing, bilingual string primitives, error/loading/empty states and automated CI checks.
- Build registration/login/activation/password-change/recovery, member dashboard, membership state, farm parcel CRUD, case list/detail/history, case draft/edit/submit, photo evidence, follow-up, resolution confirmation/dispute and in-app notification list.
- Implement encrypted, account-scoped draft persistence and reliable upload queue. Gate automatic submission replay on the backend idempotency change; otherwise expose safe manual retry.
- **Exit:** a MEMBER can complete sign-in and the core case loop on supported Android and iOS devices; a non-member role cannot enter member-only screens; server-side authorization remains authoritative; Telugu/English and offline interruption acceptance tests pass.

### Phase 2 — Advisory, learning and field workflows

- Add knowledge search/browse, article detail, bookmarks/recently viewed and feedback; courses, lesson playback/progress; soil sample creation/tracking/report viewing; optional location capture.
- Add native voice recording and playback only after the backend audio-evidence contract is released. Provide edit-before-submit speech dictation with clear platform-permission and privacy messaging.
- Add opt-in Expo push registration/delivery, deep-link routing and device-token revocation only after backend support and provider credentials are configured. Keep in-app notifications usable when push is denied or unavailable.
- **Exit:** each feature uses existing API permissions and DTOs, survives app background/foreground transitions, and is verified on low-memory Android hardware with weak-network simulation.

### Phase 3 — Commerce and pilot hardening

- Implement public marketplace browsing, product details/reviews, member cart/wishlist, address management, existing checkout/payment UX, orders and receipts. Validate any UPI/app-link flow on physical devices; do not collect/store card data in the app.
- Complete accessibility, performance, privacy/security review, analytics consent, app lifecycle/deep-link coverage, crash monitoring, release signing and pilot rollout documentation. Test PWA regression against the same backend release.
- **Exit:** pilot builds meet the release checklist in Section 8, payments are verified in provider test mode, and no critical/high security issue or unresolved OTP delivery gap remains.

### Phase 4 — Staff mobile discovery (not an MVP commitment)

- Use observed pilot demand to decide whether to add Expert case response and Moderator triage on mobile. Implement only workflows supported by existing guarded endpoints; preserve the complete web consoles for administrative/vendor/support work unless separately approved.
- **Exit:** separate role-specific scope and acceptance sign-off before implementation.

## 6. Design System & UI

**Component Library**: React Native Paper, using native React Native components and platform conventions; do not embed web components or assume CSS/DOM behavior.

- Align with existing brand colors and the PWA’s earthy palette (`#2F6D4F` primary green, `#EFF1E6` light background), subject to contrast/accessibility checks and final token extraction from `docs/earthy-agritech-design-system.md`.
- Preserve the platform’s farmer-facing bilingual pattern: show English and Telugu together for labels, instructions, errors, confirmations and status; do not silently omit Telugu when a translation is missing. Staff-only content may follow the existing English-first operational UX.
- Design mobile-first for small screens and low literacy: photo/voice affordances prominent, minimal required typing, plain-language confirmation, clear case/status progression, short forms, large touch targets, text scaling and screen-reader labels.
- Keep error, permission-denied, offline, queued, uploading, partial-upload, expired-session, membership-required and empty states explicit and actionable. Never display success until the corresponding API transition succeeds.
- Support Android back navigation, safe areas/notches, keyboard-aware forms, dark/light system accessibility where feasible, and a predictable bottom-tab/navigation model for the MEMBER experience. Avoid overly dense staff dashboards on phones.

## 7. Security, Privacy & Non-Functional Requirements

- Store access/refresh tokens using OS-backed secure storage; never use AsyncStorage, logs, analytics or crash reports for tokens, OTPs, passwords or sensitive case data. Protect local drafts/media with app-private encrypted storage and clear account-scoped data on logout/account change according to an approved retention policy.
- Require TLS for deployed API calls. Keep secrets out of the bundle; client-visible Expo environment values are configuration, not secrets. Restrict production builds to approved API origins.
- Request camera, microphone, location and push permissions just in time, explain why, support denial and provide manual alternatives. Record only what the user submits; speech-to-text must be reviewed before use.
- Honor backend DTO validation, role guards, membership guards, rate limiting and audit behavior. Do not treat cached role/membership state as authorization.
- Keep media under existing backend upload validation and size limits. Use image compression, resumable/retry-safe transfer where feasible, and clear user-controlled deletion/removal. Do not cache protected media beyond its necessary task.
- Optimize for low-bandwidth networks and budget devices: lazy-load feature areas, paginate/list incrementally, compress photos before upload, avoid unnecessary polling, and show transfer progress.
- Do not collect location in the background. Avoid sensitive notification preview text and minimize telemetry to approved, consented diagnostic events.

## 8. Verification & Release Checklist

- **Unit/component:** API client serialization/errors; refresh single-flight and rotation; role/member route decisions; bilingual completeness; draft/outbox state transitions; upload MIME/size handling; offline conflict/retry behavior.
- **Backend integration:** auth flows including inactive/deactivated/temporary-password accounts; refresh replay/revocation; membership denial; all case lifecycle actions; multipart images/audio; submission idempotency; push token lifecycle; notification deep links.
- **End-to-end:** signed-out catalog; MEMBER register/login → parcel → case with photo and (when enabled) audio → expert response/follow-up → confirm/dispute; poor-connectivity interrupted upload/resume; change account on shared device; complete existing checkout test-mode flow.
- **Role security:** verify all roles (`MEMBER`, `MODERATOR`, `EXPERT`, `ADMINISTRATOR`, `VENDOR`, `SUPPORT_AGENT`) route safely; direct-link attempts and unauthorized API calls remain denied by the backend.
- **Device matrix:** Android low-end/reference physical device and supported Android version first; iOS simulator and representative physical iPhone; camera/mic/location/push permission states; screen reader/text scaling; cold start/background/restore; small viewport and slow/intermittent network.
- **Regression/release:** build signed preview and store artifacts from documented environments; run app/backend tests and existing web build; confirm PWA installation, case drafts and API compatibility; validate privacy disclosures, OTP behavior, crash reporting and rollback plan before pilot.

## 9. Risks, Decisions & Dependencies

| Item | Impact | Required action / owner decision |
|---|---|---|
| Production OTP delivery is not implemented and `devOtp`/OTP logging appear in the inspected auth service | Account activation is not a production-safe farmer onboarding channel | Backend/security owner must verify deployment behavior, choose a delivery provider and remove production code disclosure before launch |
| Farmer audio evidence is not accepted by current case upload contract | Voice-first case reporting would be a false promise | Product/API owner approves audio format, storage and media presentation; implement guarded API and tests before enabling recording upload |
| Offline queued case submission lacks server idempotency | Timeouts/retries could create duplicate cases | Backend owner adds stable submission identity/replay semantics or mobile uses explicit, conservative manual retry |
| Push token registration/delivery is absent | Native push feature cannot be delivered by the client alone | Choose push delivery provider, consent/retention policy and backend dispatch ownership |
| React PWA and Expo app have separate runtime/platform APIs | Existing web code cannot be reused wholesale | Share only platform-neutral contracts/domain helpers; maintain separate UI, persistence, uploads and routing |
| Full platform scope spans several substantial modules and staff roles | Risk of delaying farmer core workflows | Ship member trust loop first; staff mobile remains a separate post-pilot decision |
| Shared-device phones and land/case PII | Local persistence can expose one farmer’s data to another | Security owner approves encryption/key lifecycle, logout/account-switch cleanup and retention policy |

**Reference evidence inspected:** `app/backend/src/main.ts`; `app/backend/src/modules/auth/`; `app/backend/src/modules/cases/cases.controller.ts`; `app/backend/src/modules/uploads/uploads.service.ts`; `app/backend/src/modules/notifications/notifications.controller.ts`; `app/backend/src/modules/learning/learning.controller.ts`; `app/web/src/App.tsx`; `app/web/src/auth/`; `app/web/src/api/`; `app/web/src/i18n/`; `app/web/src/lib/draftStore.ts`; `app/web/src/lib/caseSend.ts`; `app/web/vite.config.ts`; `000-Project-Charter.md`; `01-Product/05-Target-Users.md`; `16-Appendix/Timeline-Technology-Security.md`.
