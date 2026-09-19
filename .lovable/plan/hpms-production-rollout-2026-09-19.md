# HPMS production rollout

## Outcome
Replace the static dashboard with a real role-based hostel permission system using the existing Lovable Cloud database, authentication, storage, and realtime capabilities.

## Product phases
1. **Foundation and access**
   - Add public sign-in with no signup.
   - Resolve the signed-in user’s role from the existing `user_roles` table.
   - Enforce protected route access and session-aware sign-out.
   - Add first-login password-change and student onboarding states.

2. **Role workspaces**
   - Chief Warden: operational dashboard, students, wardens, security staff, blocks, reports, and audit log views.
   - Student: profile, photo upload, permission request form, request history, notifications, and QR passes.
   - Warden: assigned-block requests, approval/rejection, parent cancellation, risk indicators, and student profiles.
   - Watchman: scan-only workspace with recent scans and verification states.

3. **Workflow operations**
   - Add secure server functions for permission submission, approval, rejection, cancellation, QR creation/revocation, and OUT/IN scan transitions.
   - Add database-side validation and audit records for state-changing operations.
   - Add realtime subscriptions for requests, QR passes, scan logs, and notifications with cleanup on unmount.

4. **Administration and exports**
   - Add protected Excel import workflows for students, wardens, and security staff.
   - Add credential export and permission/warden reports.
   - Add storage-backed student photos and supporting documents.
   - Replace seeded demo rows with the requested Hrithik MP / block / role dataset only where the backend can create accounts safely.

5. **Production verification**
   - Test every role boundary, empty state, error state, mobile layout, QR lifecycle, and late-return path.
   - Run database security checks and verify preview builds and browser flows.

## Technical safeguards
- Keep roles in `user_roles`; never store authorization roles on profiles.
- Use authenticated server functions for private reads/writes; do not expose service credentials.
- Use the existing grants and RLS as the access boundary, tightening policies where needed.
- Do not place protected server functions in public route loaders.
- Do not seed plaintext passwords into database tables or source files; account provisioning must use Auth’s password handling.
- Keep user-facing pages responsive and use design tokens rather than hardcoded theme colors.
