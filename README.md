# SSACITC Website — Home & Admin Upgrade

This update is based on the current SSACITC project bundle, including its member/panelist application workflows.

## Included files

- `index.html` — public pages, navigation and page containers
- `style.css` — responsive layout, home page, hero and floating topic tags
- `panel.css` — dashboards, application inbox and admin controls
- `script.js` — Firebase app, homepage data rendering, event manager, video manager and existing club workflows
- `boot.js` — loading/error fallback
- `qr.js` — QR generator
- `logo.jpg`, `hero.jpg` — site visual assets
- `firestore.rules` — Firestore security rules, including public event details and aggregate homepage stats
- `storage.rules` — Admin-only video uploads to Firebase Storage

## Home page changes

- Hero headline: **Build. Break. Learn. Together.**
- Join SSACITC is the first hero action; Explore the club is second.
- Login / My account is visible in the top header.
- Floating Build, AI · Create, Robotics and Web · Design tags remain around the logo.
- “What we do” shows workshop, student project and video-learning cards.
- Homepage stat strip shows approved members, shared projects and workshops. Member totals are exposed only as aggregate counts through `publicStats`, not by making member records public. Admin dashboard visits refresh this aggregate.
- Upcoming event card displays a confirmed event's date, time, venue and description.
- Member spotlight shows current committee profiles and their role descriptions.
- Featured videos are rendered on the homepage when Admin selects **Home page** in the video manager.

## Admin controls and content

- Registration open/close and application-window controls are moved below the dashboard stats and quick-action cards.
- Application inbox tabs use a mobile-friendly two-column segmented layout and four columns on wider screens.
- Admin has a new **Upcoming events** page to publish or delete confirmed workshops, meetings, competitions, orientations and other events.
- In Admin → Videos, choose **Home page** to feature a YouTube link or direct video. Admin can also upload a video file from a device (up to 300 MB); Firebase Storage rules restrict uploads/deletes to the verified Admin account.

## Firebase deployment

1. Replace the website files in the GitHub Pages root with the files in this folder. Keep `index.html`, `script.js`, `style.css`, `panel.css`, `boot.js`, `qr.js`, `logo.jpg` and `hero.jpg` together in the root.
2. In Firebase Console → Firestore Database → Rules, review and publish `firestore.rules`.
3. In Firebase Console → Storage → Rules, review and publish `storage.rules`.
4. Sign in as the verified Admin and open the Admin dashboard once. This refreshes the public aggregate counts in `publicStats/main`.
5. Open Admin → Upcoming events and publish real event dates, times and venues. Do not publish placeholder event details.
6. Open Admin → Videos, add a YouTube URL or upload a video file, and choose **Home page** to show it on the homepage.
7. Test with designated Admin, panelist, approved member and pending-registration accounts before announcing the update.

## Validation performed

- JavaScript syntax checked with Node.js for `script.js`, `boot.js` and `qr.js`.
- HTML parsed; no duplicate IDs or missing internal hash targets found.
- CSS brace balance checked for `style.css` and `panel.css`.
- Static checks only: live Firebase authentication, Firestore/Storage rules, video playback/upload, Admin event publishing and print flows still need testing in the actual Firebase project.
