# MITE Hostel

Hostel Permission Management System (HPMS)

Build a production-ready, responsive web application called Hostel Permission Management System (HPMS) using React, TypeScript, Tailwind CSS, Supabase (Authentication + PostgreSQL + Storage + Realtime), QR code generation, and role-based authentication.

The system has 4 user roles: Chief Warden (Super Admin), Warden, Student, and Watchman (Security).

Overall Workflow

1. Chief Warden (Super Admin)

The Chief Warden is the highest authority and controls the complete hostel system. The administration panel must support user management and operational monitoring.

Draft SRS HPMS (2).pdf

Draft SRS HPMS (2).pdf



Dashboard Features

Total Students

Total Wardens

Students Outside Hostel

Pending Requests

Late Returns Today

QR Scans Today

Live activity feed

Analytics charts

Excel Import (Most Important)

Create an Upload Excel page.

Accepted columns:

Column

Required

USN

Yes

Student Name

Yes

Email

Yes

Mobile

Yes

Parent Mobile

Yes

Branch

Yes

Year

Yes

Block

Yes

Floor

Yes

Room

Yes

Assigned Warden

Yes

After upload the system automatically:

Creates student accounts

Generates username = USN

Generates secure temporary password

Maps block + room to assigned warden

Sends credentials by email (or downloadable list)

The Chief Warden can download:

Student credentials PDF

Student credentials Excel

Warden list

Permission reports

Warden Permission Management

Chief Warden can:

Add Warden

Edit Warden

Disable Warden

Delete Warden

Reset Warden password

Assign hostel blocks

Every action must be stored in an Audit Log with timestamp.

2. Student Portal

Students receive login credentials generated from Excel. On first login they must change their password and complete their profile before submitting requests.

Procurement Document_ Hostel Outing Permission System (7).pdf

Draft SRS HPMS (2).pdf



Student Dashboard

Show:

Profile

New Permission

My Requests

QR Pass

Notifications

History

New Permission Form

Fields:

Permission Type

Outing

Home Going

Others

Destination / Address

Reason

Out Date & Time

Expected Return Date & Time

Emergency Contact

Auto Assigned Warden

Validation:

Minimum 4 hours before outing

Weekend outing default return = 7:00 PM

Student cannot submit duplicate approved request

After submission:

Status = Pending

3. Warden Portal

Wardens only see students belonging to their assigned hostel blocks and can approve, reject, or cancel requests.

Draft SRS HPMS (2).pdf

Draft SRS HPMS (2).pdf



Dashboard

Cards:

Pending

Approved

Rejected

Students Outside

Late Students

Request Details

Display:

Student photo

Face image

USN

Branch

Year

Block

Room

Parent number (only Home Going)

Reason

Dates

Buttons:

Approve

Reject (mandatory reason)

Cancel by Parent

On Approval

Automatically:

Generate unique Permission ID

Generate secure QR Code

Timestamp approval

Notify student

Notify parent by SMS

Notify watchman database

4. Watchman (Security Portal)

This is NOT an admin dashboard.

Watchman has only:

Username

Password

QR Scanner

Recent Scans

After login the homepage opens directly into the QR scanner.

QR Scan Screen

When QR is scanned show a full verification screen with:

Student Photo (large)

Live profile image

Student Name

USN

Block

Room

Warden Name

Permission Type

Destination

Approved Time

Expected Return Time

Status = Approved (Green)

Buttons:

Verify OUT

Verify IN

QR Lifecycle

First Scan = Exit

Record Out Time

Status → Outside Hostel

QR changes to "OUT SCANNED"

Second Scan = Return

Record In Time

Status → Completed

QR becomes inactive forever

The same QR cannot be reused after completion.

Late Return Logic (Critical Feature)

Hostel outing deadline = 7:00 PM

When student returns:

If In Time ≤ 7:00 PM

Status = On Time

Complete request

If In Time > 7:00 PM

Automatically:

Status = Late Return

Send SMS to Parent

Send notification to Warden

Increase Late Count by 1

Add misconduct entry

Student receives warning

If Late Count ≥ 3

Student cannot instantly get approval.

Next outing request shows:

High Risk Student — Previous Late Returns: 3

Warden sees warning before approving.

Notification System

Student

Request Submitted

Approved

Rejected

QR Ready

Late Warning

Parent (SMS)

Example:

Your ward Rahul (USN 4MT22AI041) has left the hostel at 3:15 PM. Expected return: 7:00 PM. Warden: Mr. Kumar (9876543210)

If late:

ALERT: Your ward Rahul returned at 8:24 PM. This has been recorded in the hostel system.

Warden

New request

Student late

Parent cancellation

Chief Warden

Daily report

Critical late cases

System activity

Database Tables

Create relational Supabase tables:

users

students

wardens

chief_warden

watchmen

hostel_blocks

rooms

permission_requests

qr_permissions

scan_logs

notifications

misconduct_history

audit_logs

Use UUID primary keys.

Roles & RBAC

Role

Permissions

Chief Warden

Full access

Warden

Assigned students only

Student

Own profile & requests

Watchman

Scan QR only

No role can access another role's dashboard.

UI Design

Style:

Modern university ERP

Blue + White theme

Tailwind CSS

Rounded cards

Responsive

Dark mode support

Glassmorphism login page

Icons:

QR

Hostel

Student

Shield

Bell

Clock

Additional Smart Features

Live badge showing Students Currently Outside.

Export reports to PDF & Excel.

Search student by USN or Room.

QR expires after permission completion.

Every scan stores GPS timestamp (optional field).

Audit every login and approval.

Real-time updates using Supabase Realtime.

Chief Warden can manually revoke any QR instantly.

Pages to Generate

Authentication

Login

Forgot Password

Change Password

Chief Warden

Dashboard

Excel Upload

Student Management

Warden Management

Reports

Audit Logs

Settings

Warden

Dashboard

Pending Requests

Approved

Late Students

Student Profiles

Student

Dashboard

Profile

New Request

QR Pass

Notifications

History

Watchman

Login

QR Scanner

Verification Screen

Recent Scan Logs

This application should be fully functional with Supabase backend, role-based authentication, QR generation and scanning, Excel bulk import, late-return automation, parent notification workflow, and responsive production-quality UI.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://hostel-gate-guard.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/0873a860-6596-4c9a-a4e0-3ccc551e0388).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
