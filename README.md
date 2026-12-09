# SSACITC Website — Updated Project

This project contains the SSACITC website, its Firebase client application, QR generator, images, and Firestore security rules.

## Project files

- `index.html` — public pages, navigation, and private-area page containers
- `style.css` — responsive public layout, home-page effects, and mobile side drawer
- `panel.css` — dashboard, member list, panelist profile, fees, QR and application components
- `script.js` — Firebase Auth/Firestore integration, registration, members, panelists, applications, decisions and role routing
- `qr.js` — browser QR generator
- `boot.js` — loading/error fallback
- `logo.jpg`, `hero.jpg` — SSACITC visual assets
- `firestore.rules` — security rules for the updated collections and workflows

## Updated UI and workflows

- Member-list avatars use fixed-size image elements and consistent circular cropping.
- The mobile public navigation opens as a left-side drawer. Its controls switch between compact icon-only mode and expanded mode; the selection is remembered on that browser.
- The Home page has reordered calls to action, floating topic tags, and expanded club information, mission, vision, site features and membership steps.
- Teachers, Executive and Organizing panel cards open a dedicated panelist profile page. Public panelist profiles can display their photo, post, role description, contribution, email, mobile number and social usernames/links.
- Panelists can submit leave applications and (when enabled) higher-position applications. Approved and rejected decisions can be printed or saved as PDF with the Admin signature.
- Members can apply for panelist positions when Admin opens that option. Admin approval creates a committee profile and an Admin-managed staff permission record tied to the applicant's existing Firebase UID; the same member login can transition to panelist access.
- Admin controls registration and the two application windows. Admin can review requests in the Applications inbox and approve or reject them.
- The Member Fees Classic Mode has no Scholarship column or Scholarship total.

## Application data and security

- Application documents are stored in Firestore `applications`. Applicants can read only their own applications; the verified Admin can read and decide all applications.
- Admin signature data is stored in `privateSettings/approvalSignature`, which is Admin-only. The public `settings` collection is not used for signatures.
- Role and permission data remain in `staff`; only Admin can write staff records.
- For a member promoted to panelist, the Admin-created staff record includes the applicant UID. Firestore rules use that UID binding for the approved transition, so the member's original ID/password account can keep working without creating a second login.
- Supporting images are compressed in the browser and stored as bounded image data in the application document. Keep uploads small; large files are rejected.

## Deployment instructions

1. Upload all files in this folder to the same GitHub Pages root. Do not rename the files. `index.html` must remain in the root.
2. Confirm the Firebase project configuration in `script.js` is still the intended SSACITC project.
3. Review `firestore.rules` against your existing live rules, then publish it in Firebase Console → Firestore Database → Rules. The new workflows will not work until matching rules are published.
4. In the Admin account, open the relevant application windows from the Admin home page. Upload the Admin signature image from the Applications inbox if signed PDF decisions are required.
5. Test with designated test accounts for Admin, an existing panelist, an approved member and a pending registration before publishing to all students.

## Validation performed in this build

- JavaScript syntax checked with Node.js.
- QR and boot scripts syntax checked.
- HTML section IDs checked for duplicates and all local `#anchor` links checked for existing targets.
- Required local files and page asset references checked.
- CSS brace balance checked.
- Firestore rules were reviewed statically for the new application, private signature, UID-bound promotion and notification paths.

## Important testing limitation

This environment does not have access to the live Firebase test accounts or the right to publish project rules. The Firebase login, Firestore permissions, approval transitions, QR camera access and actual print dialog therefore have not been verified end-to-end against the live project. Do not treat static checks as a substitute for that production test. The site bundle is ready for staging, but publish the rules and complete the test-account checklist before announcing the release.
