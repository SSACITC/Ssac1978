# SSACITC Website — Updated Project

This folder contains the complete set of website files supplied or recovered for the current SSACITC project, including the updated registration workflow, styles, QR generator, logo, hero image, and the latest Firestore rules available in the project Library.

## Files

- `index.html` — public website structure and all page containers
- `style.css` — main responsive website styles
- `panel.css` — panel, member, fees, QR and dashboard styles
- `script.js` — Firebase authentication, Firestore data, registration, member/panelist UI and interactions
- `qr.js` — QR code generator used by member cards and attendance scanning
- `boot.js` — loading/error fallback
- `logo.jpg` — SSACITC logo
- `hero.jpg` — home-page hero artwork
- `firestore.rules` — latest Firestore security rules available in the project Library

## Registration form PDF

After a successful registration, the page displays a unique registration number and a **Download Registration Form (PDF)** button. The button opens a print-ready A4 registration record. Choose **Save as PDF** in the browser print dialog. The form includes the full club name, registration number, submitted student details, application date, application status, and signature spaces. Pending applications and applications matched against the panelist/admin member roster both receive the form.

## Fees

The Member Fees Classic Mode no longer displays a Scholarship column or Total Scholarship row. Other fee calculations and the General view remain unchanged.

## Home page

The Home page now includes an expanded club introduction, mission, vision, website features, membership steps and calls to action. New home content has Bangla translations for the site's language toggle.

## Deployment

1. Upload all website files (`index.html`, CSS, JS, `logo.jpg`, and `hero.jpg`) together to the same hosting directory. Keep filenames unchanged.
2. The app uses the Firebase project configuration already present in `script.js`.
3. The provided `firestore.rules` is included for reference. If you need to update rules, review them in Firebase Console → Firestore Database → Rules before publishing. Do not replace working production rules without checking the project's current rules first.
4. The website uses GitHub Pages-compatible relative asset paths. The QR links in `script.js` still point to the configured site URL.

## Checks performed

- JavaScript syntax check passed for `script.js`, `qr.js`, and `boot.js` using Node.js.
- Local asset references from `index.html` were checked.
- CSS opening/closing brace counts were checked.
- The Classic Mode source was checked to confirm that Scholarship labels and totals are absent.

A live Firebase registration/login and role-permission test was not completed because it requires access to the deployed Firebase project and a test account. Test those workflows on the live site before announcing the update.
