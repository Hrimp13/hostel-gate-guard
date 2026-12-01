# MITE Hostel Permission Management System (HPMS)

A digital hostel permission and student movement management system developed for **Mangalore Institute of Technology & Engineering (MITE)**.

HPMS streamlines hostel outing permissions through digital request submission, Warden approvals, parent notifications, and QR-code-based entry and exit verification at the hostel main gate.

## Overview

The Hostel Permission Management System (HPMS) aims to replace traditional paper-based permission registers with a centralized digital platform.

Students can submit permission requests online, Wardens can review and approve requests, and Security staff can verify approved permissions using a dedicated QR-scanning application.

The system maintains digital records of student permissions, hostel departures, returns, and administrative activities.

## Key Features

- **Role-Based Authentication:** Separate access for Chief Warden, Warden, Student, and Security.
- **Student Management:** Student profiles, hostel block allocation, room details, and account management.
- **Excel Bulk Upload:** Import student information and provision accounts.
- **Digital Permission Requests:** Submit outing, home-going, medical, and other permission requests.
- **Warden Approval:** Approve or reject requests with recorded decisions.
- **Parent Notifications:** Notify parents or guardians when permission is approved.
- **QR Code Generation:** Generate unique QR passes for approved permissions.
- **QR Gate Verification:** Scan QR codes at the hostel main gate to record student OUT and IN movements.
- **Late Return Monitoring:** Track late returns and maintain student permission history.
- **Dashboard & Reports:** Monitor hostel activities and generate reports.
- **Audit Logs:** Maintain records of important system activities.

## User Roles

| Role | Responsibilities |
|---|---|
| Chief Warden | Manage users, hostel blocks, student records, reports, and system activities. |
| Warden | Review permission requests, approve or reject requests, and monitor student movements. |
| Student | Manage profile, submit permission requests, view QR passes, and track request history. |
| Security / Watchman | Scan QR passes at the main gate and record student exit and return times. |

## System Workflow

1. Student logs into the application and submits a hostel permission request.
2. The request is forwarded to the assigned Warden.
3. The Warden reviews and approves or rejects the request.
4. Once approved, a unique QR pass is generated and the parent/guardian is notified.
5. If a parent wishes to cancel the permission, they can contact the Warden, who can revoke the approval.
6. At the hostel main gate, Security scans the student's QR pass to verify the permission and record the OUT time.
7. When the student returns, Security scans the same QR pass again to record the IN time.
8. The system updates the permission status and maintains the complete movement history.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js |
| Programming Language | TypeScript |
| Styling | Tailwind CSS |
| Backend | Supabase |
| Database | PostgreSQL |
| Authentication | Supabase Auth |
| File Storage | Supabase Storage |
| Real-time Updates | Supabase Realtime |
| QR Functionality | QR Code Generation and Scanning |
| Development Platform | Lovable |

## Application Architecture

The application consists of four role-specific interfaces connected to a centralized backend.

- Student Portal
- Warden Portal
- Chief Warden Dashboard
- Security QR Scanner Application

Supabase provides authentication, database management, file storage, and real-time communication for the application.

## Project Links

- **Live Application:** https://hostel-gate-guard.lovable.app
- **Development Platform:** https://lovable.dev

## Future Enhancements

- Integration with the institutional ERP system.
- Single Sign-On (SSO) using college credentials.
- Dedicated parent portal.
- WhatsApp and push notifications.
- Advanced hostel analytics and reporting.
- Improved offline QR verification.
- Multi-hostel and multi-campus support.

