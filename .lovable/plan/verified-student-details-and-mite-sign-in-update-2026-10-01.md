# Verified student details and MITE sign-in update

## What will change

- Remove student editing of  parent mobile details. The verified parent number remains sourced from the Chief Warden’s imported student record.
- Let students upload only their profile photograph during setup, while showing their assigned block and room as read-only information and only the block, room number and year be changed  rest cant be replaced and if they have to must ask the cheif warden permission.
- Add Chief Warden controls in the Students section to edit only a student’s photograph, hostel block, and room. Parent and other verified details remain read-only.
- Add a **View** action to every permission-history row. Its details window will show the unique QR pass when one exists, the student photograph, pass status, destination, and timings—including completed passes.
- Keep the security verification view tied to the stored student photograph so staff can compare the person with the record before recording OUT or IN and when scaed once it will record as out and again scanned will record it as in and will immidiately be updated to the student and the overall record .
- Preserve unique QR generation for every approval and keep the parent-message log as a working example until the SMS provider is connected.
- Simplify the sign-in screen to the MITE campus photograph, HPMS identity, and sign-in form only.

## Data and safety rules

- Student-side updates will never write parent contact, mobile, block, or room values.
- Chief Warden room choices will be constrained to the selected block, and updates will use existing role protections.
- Profile photographs remain in private app storage and are displayed through temporary secure links.
- Existing QR lifecycle and uniqueness remain unchanged: approval creates a fresh pass, first scan records OUT, second records IN, and used or cancelled passes cannot be reused.

## Verification

- Check student setup shows only photograph upload plus read-only block and room.
- Check Chief Warden can edit photo/block/room and cannot edit parent details from the Students section.
- Check permission-history View opens the matching photo and QR for approved, outside, completed, and cancelled records where a QR exists.
- Check the MITE photograph appears clearly on desktop and mobile sign-in views.
- Run the app checks and inspect the updated screens in the browser.