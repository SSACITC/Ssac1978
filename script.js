// Firebase is loaded safely: if the CDN is blocked or slow, the public pages still open.
const FB = "https://www.gstatic.com/firebasejs/10.12.2/";
let initializeApp, getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, sendPasswordResetEmail, updatePassword, sendEmailVerification, GoogleAuthProvider, signInWithPopup, getFirestore, collection, doc, setDoc, getDoc, deleteDoc, addDoc, onSnapshot, query, where, writeBatch;
let fbOk = true;
try {
  const lim = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("Firebase took too long to load")), 9000))]);
  const [A, B, C] = await lim(Promise.all([import(FB + "firebase-app.js"), import(FB + "firebase-auth.js"), import(FB + "firebase-firestore.js")]));
  ({ initializeApp } = A);
  ({ getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, sendPasswordResetEmail, updatePassword, sendEmailVerification, GoogleAuthProvider, signInWithPopup } = B);
  ({ getFirestore, collection, doc, setDoc, getDoc, deleteDoc, addDoc, onSnapshot, query, where, writeBatch } = C);
} catch (e) {
  fbOk = false; console.error("Firebase failed to load", e);
  const off = async () => { throw Object.assign(new Error("offline"), { code: "auth/network-request-failed" }); };
  initializeApp = () => ({}); getAuth = () => ({}); getFirestore = () => ({}); onAuthStateChanged = (a, cb) => setTimeout(() => cb(null), 0);
  signInWithEmailAndPassword = createUserWithEmailAndPassword = sendPasswordResetEmail = updatePassword = sendEmailVerification = signInWithPopup = off; signOut = async () => {};
  GoogleAuthProvider = class {}; collection = doc = query = where = () => ({}); onSnapshot = () => () => {}; setDoc = getDoc = deleteDoc = addDoc = off; writeBatch = () => ({ set(){}, update(){}, commit: off });
}
// ===== SETTINGS (edit here) =====
const CONFIG = {
  firebase: { apiKey: "AIzaSyDSJnVF78k_2bwO2Q1iN4DxVemG-4EBBVE", authDomain: "ssacitc-1f62f.firebaseapp.com", projectId: "ssacitc-1f62f", storageBucket: "ssacitc-1f62f.firebasestorage.app", messagingSenderId: "730024720349", appId: "1:730024720349:web:551ee0cadb91192c556834" },
  adminEmail: "vlogselectroshial@gmail.com", // whoever logs in with this email (and its password) is the admin
  clubMail: "ssacitc2023@gmail.com",         // member password-reset emails go to this inbox
  facebook: "https://www.facebook.com/ssacitc",
  instagram: "https://www.instagram.com/ssacitc_official/",
  // Default committee. The admin imports this list once, then edits it inside the site.
  panelists: [
    ["Md. Wahid Taosif Ovi","President"],["Fahim Islam","General Secretary"],["Shahriar Rahman","Vice President"],["Maymun Nahar Jeny","Vice President"],["Maliha Sadika Maya","Joint Secretary"],["Fif Fahmidul Islam Fahad","Assistant Joint Secretary"],["Jubair Khan","Membership Secretary"],["Fariha Rahman","Membership Secretary"],["Hasubijjam Olive","Treasurer"],["Srabon","Publication Secretary"],["Md Swoccho Shaik","Public Relation Secretary"],["Riyanur Rahman Riyan","Event Management Secretary"],["Mahim","Sergeant at arms"],["Sinthia Yasmin Seen","Sergeant at arms"],["Mariya","Facilitator"],["Towhid","Facilitator"],["Musfiqur Rahman","Executive"],["Sadikuzzaman Sarib","Executive"],["Ryan Hossain Swoscho","Executive"]
  ].map((p, i) => ({ id: "SSAC-P" + String(i + 1).padStart(2, "0"), name: p[0], post: p[1] })),
  moderator: "Md. Mahfuzur Rahman Utsho",
  depts: { "Programming": ["Programming", "Web Development", "AI", "Robotics", "Cybersecurity"], "Designing": ["Graphic Design", "UI/UX Design", "Video Editing"] },
  steps: ["Attend the club orientation", "Join a workshop", "Build a mini project", "Share your work with the club", "Help another member"]
};
// Data lives in Firebase (Authentication + Firestore). Security rules are in firestore.rules.

const deptOf = m => m.dept || (CONFIG.depts.Designing.includes(m.learn) || m.learn === "Creative Design" ? "Designing" : "Programming");
const RULES = [
  "Only students of Safiuddin Sarker Academy and College (Class 6–12) can apply.",
  "Give true information. Your name, class, roll, ID number, mobile number and email must be correct.",
  "One student, one registration. Use your own 10-digit ID number. Fake or duplicate requests will be rejected.",
  "Write honestly why you want to join and what you want to learn.",
  "Keep your mobile number active (WhatsApp is best) so the club can reach you.",
  "If your ID number is in the club member list, you can log in right after registering. If it is not, a panelist reviews your request and accepts or rejects it.",
  "After approval, log in with your ID number and password. Keep your password private.",
  "Use technology responsibly: no hacking, cheating, bullying or sharing harmful content. Rule breakers can be removed.",
  "Join sessions when you can, respect panelists and other members, and help others learn.",
  "The panelists may update these rules when needed."
];
const rulesList = () => `<ol class="how">${RULES.map(r => `<li>${r}</li>`).join("")}</ol>`;
const ROLE = {
  "Admin": "You manage the whole site: the committee, the gallery, notices, posts, the member list and requests.",
  "President": "You guide the whole club. Set the direction, support every team and make sure each member gets a fair chance to learn and lead.",
  "General Secretary": "You keep the club running day to day. Coordinate the teams, follow up on plans and turn decisions into action.",
  "Vice President": "You support the President, step in when needed and help the teams stay on track.",
  "Joint Secretary": "You work with the General Secretary on coordination, records and follow-ups.",
  "Assistant Joint Secretary": "You assist the secretaries with records, schedules and daily tasks.",
  "Membership Secretary": "You welcome new students. Review registration requests, check the details and approve the right applicants.",
  "Treasurer": "You look after the club’s funds and keep a clear, honest record of income and spending.",
  "Publication Secretary": "You are the voice of the club. Write and publish the notices and news that members read in the feed.",
  "Public Relation Secretary": "You connect SSACITC with the school and the public, and help the club reach more students.",
  "Event Management Secretary": "You plan workshops, competitions and tech events, from the schedule to the wrap-up.",
  "Sergeant at arms": "You help keep every event orderly, disciplined and safe so everyone can learn comfortably.",
  "Facilitator": "You help members learn. Guide sessions, answer questions and support beginners.",
  "Executive": "You are part of the core team. Help in every activity and take on the tasks the committee gives you."
};
const RES = { "AI": [["Elements of AI (free course)", "https://www.elementsofai.com"]], "Robotics": [["Arduino documentation", "https://docs.arduino.cc"]], "Programming": [["CS50 free course", "https://cs50.harvard.edu/x"], ["Python tutorial", "https://docs.python.org/3/tutorial/"]], "Cybersecurity": [["Stay Safe Online", "https://staysafeonline.org"], ["OWASP Top 10", "https://owasp.org/www-project-top-ten/"]], "Web Development": [["MDN: Learn web development", "https://developer.mozilla.org/en-US/docs/Learn_web_development"], ["freeCodeCamp", "https://www.freecodecamp.org"]], "Creative Design": [["Canva Design School", "https://www.canva.com/designschool/"]], "Graphic Design": [["Canva Design School", "https://www.canva.com/designschool/"]], "UI/UX Design": [["Figma: Learn design", "https://www.figma.com/resources/learn-design/"]], "Video Editing": [["DaVinci Resolve training", "https://www.blackmagicdesign.com/products/davinciresolve/training"]] };
const TOPIC = {
  "AI": ["Understand how smart tools learn, and how to use them wisely and honestly.", ["Follow a beginner AI tutorial", "Try a small chatbot or image project", "Learn how to write clear prompts"]],
  "Robotics": ["Learn how sensors, motors and code work together to make machines move.", ["Learn basic circuits and sensors", "Try a simple Arduino project", "Build a small robot with a team"]],
  "Programming": ["Learn to think step by step and turn ideas into working code.", ["Pick a first language (Python or C)", "Solve one small problem every week", "Build a tiny game or tool"]],
  "Cybersecurity": ["Learn how to stay safe online and protect yourself and others.", ["Learn about strong passwords and scams", "Understand how networks work", "Practice safe, ethical security basics"]],
  "Web Development": ["Learn how websites are designed, built and put online.", ["Start with HTML and CSS", "Add life with JavaScript", "Publish your first page"]],
  "Creative Design": ["Learn to shape ideas into clear, beautiful visuals.", ["Learn colour, layout and typography", "Design a poster or logo", "Try UI design or short video editing"]],
  "Graphic Design": ["Learn to communicate ideas with images, colour and type.", ["Learn colour, layout and typography", "Design a poster or logo", "Build a small brand kit"]],
  "UI/UX Design": ["Learn to design apps and websites that are easy and pleasant to use.", ["Learn the basics of user flows", "Sketch and prototype one mobile screen", "Test your design with a friend"]],
  "Video Editing": ["Learn to cut, edit and tell stories with video and motion.", ["Learn timelines and cuts", "Edit a 30-second clip", "Add titles, sound and simple animation"]]
};
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fbApp = initializeApp(CONFIG.firebase), auth = getAuth(fbApp), fs = getFirestore(fbApp);
const PRIV = ["members", "notices", "formal", "roster", "notifs", "staff", "records", "dposts", "qall", "attlist", "feeitems", "applications", "privateSettings"], PUB = ["committee", "gallery", "rank", "settings", "videos", "projects", "qa", "events", "publicStats"], cache = Object.fromEntries([...PRIV, ...PUB].map(k => [k, []]));
const clone = v => typeof structuredClone === "function" ? structuredClone(v) : JSON.parse(JSON.stringify(v));
const fail = e => { console.error(e); toast(e && e.code === "permission-denied" ? "Not allowed. Please log in again." : "Could not save. Check your internet."); };
// db.get returns a copy of the live data; db.set writes only the items that changed to Firestore.
const db = {
  get(k, d = []) { return k in cache ? clone(cache[k]) : d; },
  set(k, v) {
    const old = cache[k] || [], was = new Map(old.map(x => [x.id, JSON.stringify(x)])), ids = new Set(v.map(x => x.id));
    cache[k] = clone(v);
    v.forEach(x => { if (was.get(x.id) !== JSON.stringify(x)) setDoc(doc(fs, k, String(x.id)), JSON.parse(JSON.stringify(x))).catch(fail); });
    old.forEach(x => { if (!ids.has(x.id)) deleteDoc(doc(fs, k, String(x.id))).catch(fail); });
    return true;
  }
};
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const ago = t => { const m = (Date.now() - t) / 6e4 | 0; return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 1440 ? (m / 60 | 0) + " h ago" : (m / 1440 | 0) + " d ago"; };
let tt; const toast = m => { const e = $("#toast"); e.textContent = m; e.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => e.classList.remove("on"), 2600); };
const go = h => { location.hash = h; };
const authState = { ready: false, user: null, role: null, me: null, ref: null, admin: false, pending: null, unmapped: false, settled: false, perms: [] };
let authBusy = false;

// ===== v2: permissions, safety helpers =====
const PERM_LABEL = { members: "Members & requests", notice: "Notices & posts", attendance: "Attendance", fee: "Fees", progress: "Tests, tasks & courses", ranking: "Ranking", gallery: "Gallery", videos: "Videos", projects: "Projects", qa: "Questions & answers" };
const ALLP = Object.keys(PERM_LABEL);
// default access by panel post. The admin can change it for each person in Community.
const PERM_DEF = { "President": ["all"], "General Secretary": ["all"], "Vice President": ["notice", "members", "attendance", "qa", "ranking"], "Joint Secretary": ["notice", "attendance", "qa"], "Assistant Joint Secretary": ["attendance"], "Membership Secretary": ["members", "attendance"], "Treasurer": ["fee"], "Publication Secretary": ["notice", "gallery", "videos", "projects"], "Public Relation Secretary": ["qa", "notice"], "Event Management Secretary": ["notice", "gallery", "attendance"], "Sergeant at arms": ["attendance"], "Facilitator": ["progress", "attendance"], "Executive": [] };
const can = p => authState.admin || (authState.role === "p" && (authState.perms.includes("all") || authState.perms.includes(p)));
const myAccess = () => authState.admin || authState.perms.includes("all") ? "Full access (everything except admin-only settings)" : authState.perms.length ? authState.perms.map(k => PERM_LABEL[k]).filter(Boolean).join(", ") : "Read the feed and manage your own profile";
const DUTY = {
  "President": ["Lead the whole club and take the final decisions.", "Full panelist access: notices, members, attendance, fees, ranking, videos, projects and questions.", "Guide every secretary and keep all teams on track."],
  "General Secretary": ["Run the club day to day and coordinate every team.", "Full panelist access: notices, members, attendance, fees, ranking, videos, projects and questions.", "Turn the committee's decisions into action."],
  "Vice President": ["Support the President and step in when needed.", "Publish notices, review member requests, take attendance, answer questions and update ranking."],
  "Joint Secretary": ["Help the General Secretary with records and follow-ups.", "Publish notices, take attendance and answer questions."],
  "Assistant Joint Secretary": ["Assist the secretaries with records and schedules.", "Take attendance for sessions."],
  "Membership Secretary": ["Welcome new students and check registration details.", "Accept or reject requests, manage the member list and take attendance."],
  "Treasurer": ["Keep an honest record of the club's money.", "Set monthly fees and mark who has paid."],
  "Publication Secretary": ["Be the voice of the club.", "Write notices and posts, add gallery photos, videos and projects."],
  "Public Relation Secretary": ["Connect SSACITC with the school and the public.", "Answer questions from the Contact page and publish notices."],
  "Event Management Secretary": ["Plan workshops, competitions and tech events.", "Publish event notices, add gallery photos and take attendance."],
  "Sergeant at arms": ["Keep events orderly, disciplined and safe.", "Take attendance at events."],
  "Facilitator": ["Guide sessions and support beginners.", "Add tests, tasks and course progress, and take attendance."],
  "Executive": ["Help in every activity and take the tasks the committee gives you."]
};
const dutyHtml = p => `<ul class="plain">${(DUTY[p.post] || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul><p class="muted small">Your access: ${esc(myAccess())}</p>`;
const okUrl = u => /^https:\/\/[^\s<>"']+$/i.test(String(u || "").trim());
const sImg = s => /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(String(s || "")) ? s : "";
const ytId = u => { const m = String(u || "").match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/); return m ? m[1] : ""; };
const strongPw = p => p.length >= 8 && /[a-z]/.test(p) && /[A-Z]/.test(p) && /\d/.test(p);
const PW_HINT = "Password needs 8+ characters with a capital letter, a small letter and a number.";
const thr = { n: 0, until: 0 };
const isMemberMail = e => String(e || "").startsWith(CONFIG.clubMail.split("@")[0] + "+");
const session = () => authState.role ? { role: authState.role, id: authState.user.uid } : null, members = () => db.get("members");
const dg = v => String(v || "").replace(/\D/g, "").slice(-10);
const authEmail = id => { const [u, dom] = CONFIG.clubMail.split("@"); return `${u}+${String(id).trim().toLowerCase().replace(/[^a-z0-9._-]/g, "_")}@${dom}`; };
const waitFor = (fn, ms = 6000) => new Promise(r => { const t0 = Date.now(); (function k() { if (fn() || Date.now() - t0 > ms) r(fn()); else setTimeout(k, 60); })(); });
const curM = () => authState.role === "m" ? members().find(m => m.id === authState.user.uid) || null : null;
const curP = () => authState.role === "p" ? { ...authState.me, id: authState.user.uid } : null;
const msg = (sel, t, c) => { $(sel).innerHTML = `<span class="msg ${c || ""}">${esc(t)}</span>`; };
const notif = (to, type, text) => { const n = db.get("notifs"); n.push({ id: uid(), to, type, text, at: Date.now(), read: false }); db.set("notifs", n); };
const imgPng = (file, max = 480) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => { const i = new Image(); i.onload = () => { const k = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement("canvas"); c.width = i.width * k; c.height = i.height * k; c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); res(c.toDataURL("image/webp", .85)); }; i.onerror = rej; i.src = r.result; }; r.onerror = rej; r.readAsDataURL(file); });
const img = (file, max = 720) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => { const i = new Image(); i.onload = () => { const k = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement("canvas"); c.width = i.width * k; c.height = i.height * k; c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", .72)); }; i.onerror = rej; i.src = r.result; }; r.onerror = rej; r.readAsDataURL(file); });
const logout = () => { signOut(auth).then(() => { toast("Logged out"); go("home"); }); };

// ---------- icons ----------
const P = {
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>', back: '<path d="m15 18-6-6 6-6"/>',
  brain: '<path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z"/><path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z"/><path d="M12 8v10M9 12h3M12 15h3"/>',
  bot: '<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2M20 14h2M15 13v2M9 13v2"/>',
  code: '<path d="m18 16 4-4-4-4"/><path d="m6 8-4 4 4 4"/><path d="m14.5 4-5 16"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  pen: '<path d="M15.7 21.3a1 1 0 0 1-1.4 0l-1.6-1.6a1 1 0 0 1 0-1.4l5.6-5.6a1 1 0 0 1 1.4 0l1.6 1.6a1 1 0 0 1 0 1.4z"/><path d="m18 13-1.4-6.9a1 1 0 0 0-.7-.8L3.2 2a1 1 0 0 0-1.2 1.2l3.3 12.7a1 1 0 0 0 .8.7L13 18"/><path d="m2.3 2.3 7.3 7.3"/><circle cx="11" cy="11" r="2"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  img: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  imgp: '<path d="M16 5h6M19 2v6"/><path d="M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/><circle cx="9" cy="9" r="2"/>',
  fb: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
  ig: '<rect width="20" height="20" x="2" y="2" rx="5"/><path d="M16 11.4A4 4 0 1 1 12.6 8 4 4 0 0 1 16 11.4z"/><path d="M17.5 6.5h.01"/>',
  heart: '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/>',
  comment: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>', bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>', home: '<path d="m3 11 9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  feed: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>', chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  useradd: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
  send: '<path d="m22 2-11 11M22 2l-7 20-4-9-9-4z"/>', camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>', logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'
};
P.caret = '<path d="m6 9 6 6 6-6"/>';
P.dots = '<circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/>';
Object.assign(P, { check: '<path d="M20 6 9 17l-5-5"/>', cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>', help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>', video: '<path d="m22 8-6 4 6 4z"/><rect x="2" y="6" width="14" height="12" rx="2"/>', trophy: '<path d="M6 9H4a2 2 0 0 1-2-2V5h4M18 9h2a2 2 0 0 0 2-2V5h-4M6 3h12v6a6 6 0 0 1-12 0zM12 15v4M8 21h8"/>' });
const ic = n => `<svg class="i" viewBox="0 0 24 24">${P[n] || ""}</svg>`;
$$("[data-ic]").forEach(el => el.innerHTML = ic(el.dataset.ic));
const NAV_ICONS = {"#home":"home","#about":"about","#focus":"focus-areas","#ranking":"ranking","#events":"activities","#projects":"projects","#gallery":"gallery","#notices":"notices","#join":"membership","#contact":"contact"};
[...$("#nav").querySelectorAll(":scope > a, #ddm > a")].forEach(a => { const h=a.getAttribute("href"); if(NAV_ICONS[h]) { const im=document.createElement("img"); im.className="nav-icon"; im.src=`icons2/svg/${NAV_ICONS[h]}.svg`; im.alt=""; im.setAttribute("aria-hidden","true"); a.prepend(im); } });
const setNavCompact = compact => { const n=$("#nav"); if(!n)return; n.classList.toggle("nav-compact",!!compact); try{localStorage.setItem("ssacitc-nav-compact",compact?"1":"0");}catch(e){} };
try{setNavCompact(localStorage.getItem("ssacitc-nav-compact")==="1");}catch(e){}
$("#navCompactBtn").onclick=()=>setNavCompact(true); $("#navExpandBtn").onclick=()=>setNavCompact(false);
const closeDrawer=()=>{ $("#nav").classList.remove("open"); $("#navScrim").classList.remove("on"); document.body.classList.remove("nav-open"); $("#menuBtn").setAttribute("aria-expanded","false"); };
$("#navScrim").onclick=closeDrawer;
$("#nav").addEventListener("click",e=>{if(e.target.closest("a[href^='#']"))closeDrawer();});


// ---------- public page content ----------
const R = {};
const focus = [["brain", "AI", "Explore how intelligent tools work and experiment with thoughtful applications."], ["bot", "Robotics", "Learn about sensors, mechanisms, and the process of bringing ideas to life."], ["code", "Programming", "Practice problem-solving and turn concepts into working code."], ["shield", "Cybersecurity", "Build awareness of digital safety and explore responsible security practices."], ["globe", "Web Development", "Discover the tools and techniques behind useful, accessible websites."], ["pen", "Creative Design", "Shape ideas through visual thinking, digital design, and creative making."]];
$("#tiles").innerHTML = [["about", "Who we are", "What the club stands for."], ["events", "What we do", "Workshops, builds and talks."], ["join", "Join us", "Register and become a member."]].map(t => `<a href="#${t[0]}"><h3>${t[1]}</h3><p>${t[2]}</p>${ic("arrow")}</a>`).join("");
if ($("#homeDetails")) $("#homeDetails").innerHTML = `
  <section class="home-block home-about"><p class="kick">ABOUT THE CLUB</p><h2>More than a club. A place to learn by building.</h2>
    <p class="lead">Safiuddin Sarker Academy and College Information and Technology Club (SSACITC) brings students together to explore technology, exchange ideas and turn curiosity into practical skills.</p>
    <div class="home-two"><article class="panel"><h3>Our mission</h3><p class="muted">Make technology learning practical and welcoming through guided sessions, teamwork, experimentation and student-led projects.</p></article><article class="panel"><h3>Our vision</h3><p class="muted">Grow a creative student community that can confidently explore, build and share responsible technology solutions.</p></article></div>
  </section>
  <section class="home-block"><div class="home-section-heading"><div><p class="kick">REAL WORK. REAL LEARNING.</p><h2>What we do</h2><p class="muted">From the first line of code to a project you can show the world.</p></div><a class="lnk" href="#events">Explore activities →</a></div><div class="home-stats" id="homeStats"></div><div class="home-work-grid" id="homeWorkCards"></div></section>
  <section class="home-block home-feature-row"><article class="home-upcoming panel" id="homeUpcoming"><p class="kick">UP NEXT</p><h2>Upcoming event</h2><p class="muted">Confirmed event details will appear here when the Admin publishes an event notice.</p><a class="btn ghost sm" href="#notices">View notices</a></article><article class="home-spotlight panel"><p class="kick">PEOPLE BEHIND THE IDEAS</p><h2>Member spotlight</h2><p class="muted">Meet the people who help SSACITC learn, create and grow.</p><div id="homeSpotlight" class="home-spotlight-list"></div><a class="lnk" href="#organizing">Meet the team →</a></article></section>
  <section class="home-block"><div class="home-section-heading"><div><p class="kick">WATCH · LEARN · BUILD</p><h2>Featured videos</h2><p class="muted">Tutorials and club videos selected by the Admin.</p></div><a class="lnk" href="#events">More activities →</a></div><div class="vids" data-vp="home"></div><p id="homeVideoEmpty" class="muted small">The Admin can feature YouTube tutorials here by adding a video and selecting “Home page”.</p></section>
  <section class="home-block"><p class="kick">HOW MEMBERSHIP WORKS</p><h2>Start with an idea. Grow through practice.</h2>
    <ol class="home-steps"><li><b>Register</b><span>Submit your student details and choose a learning area.</span></li><li><b>Verification</b><span>Existing member-list matches can proceed; other applications wait for committee review.</span></li><li><b>Explore</b><span>Read club notices, take part in activities and follow your learning path.</span></li><li><b>Create</b><span>Work on a small project, share it and support other learners.</span></li></ol>
    <div class="home-cta"><h3>Ready to explore technology with us?</h3><p class="muted">Join the club, explore what we do, or learn more about the community.</p><div class="btns row"><a class="btn primary" href="#joinus">Join SSACITC</a><a class="btn ghost" href="#about">Explore the club</a></div></div>
  </section>`
$("#focusList").innerHTML = focus.map(f => `<article><h3><span class="ico">${ic(f[0])}</span>${f[1]}</h3><p>${f[2]}</p></article>`).join("");
const ini = n => n.split(" ").filter(w => /^[A-Za-z]/.test(w)).slice(0, 2).map(w => w[0]).join("").toUpperCase();
const RANK = ["Moderator", "Chief Executive", "Executive", "President", "General Secretary", "Vice President", "Joint Secretary", "Assistant Joint Secretary", "Membership Management Secretary", "Treasurer", "Publication Secretary", "Public Relation Secretary", "Event Management Secretary", "Sergeant at arms", "Facilitator"];
const rank = p => { p = String(p || "").trim(); let i = RANK.indexOf(p); if (i < 0 && /chief\s*executive/i.test(p)) i = RANK.indexOf("Chief Executive"); return i < 0 ? 50 : i; };
const byRank = (a, b) => rank(a.post) - rank(b.post) || String(a.name).localeCompare(b.name);
const defaults = () => [...CONFIG.panelists.map(p => ({ ...p, pop: true })), { id: "moderator", pid: "MOD", name: CONFIG.moderator, post: "Moderator", pop: true }];
const committeeList = () => { const c = db.get("committee"); return c.length ? c : defaults(); };
// person photo: body inside the circle, head popping out above it (use a photo with a transparent background)
const popPh = (p, s, flat) => `<span class="pop${flat ? " f" : ""}" style="--s:${s}px">${p.photo ? `<img class="${flat || p.pop === false ? "flat" : ""}" src="${esc(p.photo)}" alt="${esc(p.name)}">` : `<b>${esc(ini(p.name))}</b>`}</span>`;
// Events & activities. To use a real photo: upload it to an "images" folder and set photo: "images/yourfile.jpg"
const EVENTS = [
  { kind: "Workshops", icon: "brain", c: ["#1d4e89", "#6b46c1"], title: "Hands-on Tech Workshops", date: "Dates are announced in the notices feed.", photo: "", desc: "Short, practical sessions where members learn a new tool or skill step by step, from building a first web page to understanding how AI tools work. Beginners are always welcome." },
  { kind: "Coding sessions", icon: "code", c: ["#0e6a86", "#2b3f9e"], title: "Coding Sessions", date: "Dates are announced in the notices feed.", photo: "", desc: "Sit together, solve problems and write real code. Start with the basics of Python or C, then move on to small projects with help from the facilitators." },
  { kind: "Robotics builds", icon: "bot", c: ["#1b8fa6", "#4a3aa7"], title: "Robotics & Electronics Builds", date: "Dates are announced in the notices feed.", photo: "", desc: "Wire up sensors, program an Arduino and watch your idea move. Teams build small robots and smart devices together." },
  { kind: "Talks", icon: "comment", c: ["#5b3fb5", "#2a5fa8"], title: "Tech Talks", date: "Dates are announced in the notices feed.", photo: "", desc: "Short talks and discussions on AI, cybersecurity, careers and emerging technology, with plenty of time for your questions." },
  { kind: "Competitions", icon: "shield", c: ["#2a5fa8", "#7a4fc0"], title: "Competitions & Quizzes", date: "Dates are announced in the notices feed.", photo: "", desc: "Coding contests, tech quizzes and friendly challenges that make learning fun and a little bit competitive." },
  { kind: "Showcases", icon: "globe", c: ["#2b6fb5", "#9b7ee0"], title: "Project Showcases", date: "Dates are announced in the notices feed.", photo: "", desc: "Members present what they have made, such as websites, apps, robots and designs, and get friendly feedback from panelists and friends." }
];
const art = e => "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 225"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${e.c[0]}"/><stop offset="1" stop-color="${e.c[1]}"/></linearGradient></defs><rect width="400" height="225" fill="url(#g)"/><g fill="none" stroke="#ffffff26" stroke-width="2"><circle cx="340" cy="40" r="95"/><circle cx="340" cy="40" r="62"/><path d="M0 178h110l32-32h96"/><path d="M400 190h-90l-26 26"/></g><circle cx="142" cy="146" r="5" fill="#ffffff66"/><circle cx="284" cy="216" r="5" fill="#ffffff66"/><circle cx="200" cy="112" r="64" fill="#ffffff14"/><g transform="translate(149 61) scale(4.25)" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${P[e.icon]}</g></svg>`);
$("#evList").innerHTML = EVENTS.map(e => `<article><span class="chip">${esc(e.kind)}</span><h3>${esc(e.title)}</h3><img class="evimg" loading="lazy" src="${e.photo ? esc(e.photo) : art(e)}" alt="${esc(e.title)}"><p>${esc(e.desc)}</p><p class="d">${esc(e.date)}</p></article>`).join("");
if ($("#rules")) $("#rules").innerHTML = `<h3>Registration rules</h3>${rulesList()}<p class="muted small">By registering you agree to follow these rules.</p>`;
$$("[data-social]").forEach(a => { const u = CONFIG[a.dataset.social]; if (u) { a.href = u; a.target = "_blank"; a.rel = "noopener"; } });

// ---------- registration / login / reset ----------
const ERR = { "auth/invalid-credential": "Wrong ID/email or password.", "auth/wrong-password": "Wrong ID/email or password.", "auth/user-not-found": "No account found.", "auth/invalid-email": "That email does not look right.", "auth/email-already-in-use": "This ID or email already has an account. Please log in.", "auth/weak-password": "Password must be at least 6 characters.", "auth/too-many-requests": "Too many tries. Please wait a few minutes.", "auth/network-request-failed": "No internet connection.", "auth/popup-closed-by-user": "Google sign-in was closed.", "auth/operation-not-allowed": "This sign-in method is not enabled in Firebase yet." };
const eMsg = e => ERR[e.code] || "Something went wrong: " + (e.code || e.message);
let regShown = true;
const regOpen = () => { const x = db.get("settings").find(v => v.id === "reg"); return !x || x.open !== false; };
// Registration confirmation form: open the browser print dialog so the student can save a PDF.
const makeRegistrationNo = () => {
  const y = new Date().getFullYear();
  const token = Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();
  return `SSACITC-REG-${y}-${token}`;
};
const registrationStatus = m => m.status === "approved" ? "Registered / Member-list matched" : "Pending committee review";
function downloadRegistrationForm(m) {
  const w = window.open("", "_blank");
  if (!w) return toast("Allow pop-ups to open your registration form.");
  const date = new Date(m.registeredAt || m.at || Date.now()).toLocaleDateString("en-GB");
  const val = x => esc(x || "—");
  w.document.write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SSACITC Membership Registration</title>
  <style>
  *{box-sizing:border-box}body{font:12px/1.45 Arial,sans-serif;color:#17213d;margin:0;background:#eef1f7}
  .toolbar{max-width:210mm;margin:14px auto;display:flex;justify-content:flex-end;gap:8px}
  button{border:0;border-radius:7px;padding:10px 16px;background:#14234b;color:white;font-weight:700}
  .sheet{width:210mm;min-height:297mm;margin:0 auto 20px;background:#fff;padding:12mm 12mm 10mm;box-shadow:0 8px 30px #0002}
  .head{background:#0c1535;color:white;padding:15px 18px;display:flex;align-items:center;gap:16px;border-bottom:5px solid #77cfe0}
  .head img.logo{width:78px;height:78px;object-fit:contain}.head h1{font-size:20px;line-height:1.2;margin:0 0 5px}.head p{margin:0;color:#9de1ed;font-size:12px}
  .formno{margin-left:auto;align-self:flex-start;font-size:10px;white-space:nowrap}
  .section{background:#101a3c;color:#fff;padding:6px 10px;margin:15px 0 9px;border-left:5px solid #68c9d9;font-weight:bold}
  .personal{display:grid;grid-template-columns:1fr 1fr 92px;gap:8px 12px}.field{min-height:43px}.field.wide{grid-column:span 2}.field label{display:block;color:#59647d;font-size:10px;margin-bottom:3px}.value{min-height:27px;border:1px solid #b9bfd0;border-radius:4px;background:#f4f5fa;padding:5px 7px;overflow-wrap:anywhere}
  .photo{grid-column:3;grid-row:1 / span 4;border:1px dashed #aab2c7;border-radius:6px;min-height:125px;display:flex;align-items:center;justify-content:center;padding:5px;color:#69738a;text-align:center;font-size:10px}.photo img{max-width:100%;max-height:125px;object-fit:contain}
  .two{display:grid;grid-template-columns:1fr 1fr;gap:8px 12px}.why{min-height:74px;white-space:pre-wrap}
  .declaration{display:flex;gap:8px;align-items:flex-start;margin:12px 0 30px}.tick{width:14px;height:14px;border:1px solid #25304c;flex:none}
  .signs{display:grid;grid-template-columns:1fr 1fr 1fr;gap:25px;margin:30px 0 18px}.line{border-top:1px solid #65708a;padding-top:4px;color:#667089;font-size:10px}
  .office{border:1px dashed #9da8c0;background:#f5f6fb;padding:10px;border-radius:6px;font-size:10px}
  .foot{border-top:1px solid #d5d9e4;margin-top:24px;padding-top:8px;color:#667089;font-size:9px;display:flex;justify-content:space-between}
  @page{size:A4;margin:0}@media print{body{background:#fff}.toolbar{display:none}.sheet{margin:0;box-shadow:none;width:210mm;min-height:297mm;page-break-after:avoid}}
  @media screen and (max-width:760px){.sheet{width:100%;min-height:0;padding:16px}.head h1{font-size:16px}.toolbar{padding:0 12px}}
  </style></head><body><div class="toolbar"><button id="savePdf">Download / Save as PDF</button><button id="closePdf">Close</button></div>
  <main class="sheet"><header class="head"><img class="logo" src="logo.jpg" alt="SSACITC"><div><h1>MEMBERSHIP REGISTRATION</h1><p>SSAC Information Technology Club</p><p>Explore ideas. Develop skills. Build alongside others.</p></div><div class="formno">FORM NO: ${val(m.registrationNo)}</div></header>
  <div class="section">1. PERSONAL INFORMATION</div>
  <div class="personal">
   <div class="field wide"><label>Full name</label><div class="value">${val(m.name)}</div></div>
   <div class="photo">${m.photoURL ? `<img src="${esc(m.photoURL)}" alt="Applicant photograph">` : "Applicant photograph"}</div>
   <div class="field"><label>Roll</label><div class="value">${val(m.roll)}</div></div><div class="field"><label>Class</label><div class="value">${val(m.cls)}</div></div>
   <div class="field"><label>ID number (10 digits)</label><div class="value">${val(m.sid)}</div></div><div class="field"><label>Date of birth (DD / MM / YYYY)</label><div class="value">${val(m.birth ? new Date(m.birth+"T00:00:00").toLocaleDateString("en-GB") : "")}</div></div>
   <div class="field"><label>Mobile (WhatsApp)</label><div class="value">${val(m.phone)}</div></div><div class="field"><label>Email</label><div class="value">${val(m.email)}</div></div>
  </div>
  <div class="section">2. CLUB PREFERENCE</div>
  <div class="two"><div class="field"><label>Department</label><div class="value">${val(m.dept)}</div></div><div class="field"><label>Section (what you want to learn)</label><div class="value">${val(m.learn)}</div></div></div>
  <div class="field" style="margin-top:8px"><label>Why do you want to join?</label><div class="value why">${val(m.why)}</div></div>
  <div class="section">3. DECLARATION</div>
  <div class="declaration"><span class="tick">✓</span><span>I have read the rules of SSACITC and agree to follow them. The information above is true to the best of my knowledge.</span></div>
  <div class="signs"><div class="line">Applicant signature</div><div class="line">Date: ${date}</div><div class="line">Authorised by (Club Executive)</div></div>
  <div class="office"><b>FOR OFFICE USE ONLY</b><p>Member ID: __________________ &nbsp;&nbsp; Received on: ${date} &nbsp;&nbsp; Status: ${m.status === "approved" ? "Approved" : "Pending"} / Rejected</p><small>Registration status: ${val(registrationStatus(m))}</small></div>
  <div class="foot"><span>ssacitc.github.io/Ssac1978</span><span>Build | AI & Create | Robotics | Web & Design</span></div></main></body></html>`);
  w.document.close();
  w.document.getElementById("savePdf").addEventListener("click", () => w.print());
  w.document.getElementById("closePdf").addEventListener("click", () => w.close());
}

R.register = pg => {
  regShown = regOpen();
  if (!regShown) { pg.innerHTML = `<header class="ph"><h2>Registration is closed</h2><p class="lead">New registrations are not open right now. Existing members and panelists can log in.</p></header><a class="btn primary" href="#login">Log in</a>`; return; }
  pg.innerHTML = `<header class="ph"><h2>Registration</h2><p class="lead">Use the ID number of your club form. If it is in the member list you can log in at once. Otherwise a panelist reviews your request.</p></header>
  <details class="rule-box"><summary>Read the registration rules</summary>${rulesList()}</details>
  <form id="regF" class="form"><div class="two"><label>Name<input name="name" required></label><label>Roll<input name="roll" inputmode="numeric" required></label></div>
  <div class="two"><label>Class<select name="cls" required><option value="">Select</option>${[6, 7, 8, 9, 10, 11, 12].map(c => `<option value="${c}">Class ${c}</option>`).join("")}</select></label><label>ID number (10 digits)<input name="sid" required inputmode="numeric" maxlength="10" pattern="[0-9]{10}" title="Exactly 10 digits"></label></div>
  <div class="two"><label>Mobile (WhatsApp)<input name="phone" type="tel" required></label><label>Email<input name="email" type="email" required></label></div>
  <label>Date of birth<input name="birth" type="date" required max="${todayStr()}"></label>
  <label>Applicant photo (JPG, PNG or WEBP; maximum 2 MB)<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required><small class="muted">Upload a clear passport-size photograph. Maximum file size: 2 MB.</small></label>
  <label>Why do you want to join?<textarea name="why" rows="4" required placeholder="Write in detail"></textarea></label>
  <div class="two"><label>Department<select name="dept" required><option value="">Select</option>${Object.keys(CONFIG.depts).map(d => `<option>${d}</option>`).join("")}</select></label><label>Section (what you want to learn)<select name="learn" required disabled><option value="">Select department first</option></select></label></div>
  <div class="two"><label>Password<input name="pw" type="password" minlength="8" required></label><label>Confirm password<input name="pw2" type="password" required></label></div>
  <label class="chk"><input type="checkbox" name="agree" required> I have read the rules and agree to follow them.</label><button class="btn primary">Submit registration</button><p id="regMsg"></p></form>`;
  const dsel = $("[name=dept]", pg), lsel = $("[name=learn]", pg);
  dsel.onchange = () => { const L = CONFIG.depts[dsel.value] || []; lsel.innerHTML = `<option value="">${L.length ? "Select" : "Select department first"}</option>` + L.map(l => `<option>${l}</option>`).join(""); lsel.disabled = !L.length; };
  $("#regF").onsubmit = async e => {
    e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f)); const photoFile = f.elements.photo.files[0]; delete d.photo; if (!photoFile || !["image/jpeg","image/png","image/webp"].includes(photoFile.type) || photoFile.size > 2 * 1024 * 1024) return msg("#regMsg", "Choose a JPG, PNG or WEBP photo up to 2 MB.", "err"); d.email = d.email.trim().toLowerCase(); d.sid = d.sid.trim().toLowerCase();
    if (!/^\d{10}$/.test(d.sid)) return msg("#regMsg", "ID number must be exactly 10 digits.", "err");
    if (!strongPw(d.pw)) return msg("#regMsg", PW_HINT, "err");
    if (d.pw !== d.pw2) return msg("#regMsg", "Passwords do not match.", "err");
    const btn = $("button.primary", f); btn.disabled = true; msg("#regMsg", "Please wait…"); authBusy = true;
    try {
      const cred = await createUserWithEmailAndPassword(auth, authEmail(d.sid), d.pw), id = cred.user.uid;
      msg("#regMsg", "Uploading your photo…"); const photoURL = await uploadMemberPhoto(photoFile, id);
      const base = { id, photoURL, sid: d.sid, name: d.name.trim(), roll: d.roll.trim(), cls: d.cls, phone: d.phone.trim(), phone10: dg(d.phone), email: d.email, why: d.why.trim(), birth: okBirth(d.birth) ? d.birth : "", dept: d.dept, learn: d.learn, prog: [], at: Date.now(), registeredAt: Date.now(), registrationNo: makeRegistrationNo() };
      let match = true;
      try { await setDoc(doc(fs, "members", id), { ...base, status: "approved", mid: d.sid, how: "list", decidedAt: Date.now(), decidedBy: "Member list" }); }
      catch (er) { match = false; await setDoc(doc(fs, "members", id), { ...base, status: "pending" }); }
      await addDoc(collection(fs, "notifs"), { to: "p", type: match ? "joined" : "apply", text: match ? `${base.name} joined. The ID matched the member list.` : `${base.name} (Class ${base.cls}) applied to join.`, at: Date.now(), read: false }).catch(() => {});
      base.status = match ? "approved" : "pending";
      pg.innerHTML = `<div class="panel"><h3>Thank you, ${esc(base.name)}!</h3><p class="muted">${match ? "Your ID matched the club member list, so your account is ready." : "Your ID number is not in the member list yet, so your request went to the panelists for review."}</p><p class="msg"><b>Registration No.:</b> ${esc(base.registrationNo)}</p><p class="muted small">Download and keep your official SSACITC registration form. You can save it as a PDF.</p><div class="btns row"><button class="btn primary" id="regPdf">Download Registration Form (PDF)</button><a class="btn ghost" href="#${match ? "m-home" : "home"}">${match ? "Open my account" : "Back to home"}</a></div></div>`;
      $("#regPdf").onclick = () => downloadRegistrationForm(base);
    } catch (er) { btn.disabled = false; msg("#regMsg", eMsg(er), "err"); }
    setTimeout(() => { authBusy = false; }, 900);
  };
};
// ===== Join SSACITC =====
const JT={m:{n:"Member",b:[["Why you will be a member",["Learn coding, design and online safety with friends","Build real projects and show them on this site","Join workshops, contests and tech events"]],["How you can be a member",["Register online with your ID number","The panelists check your request","Log in to read club notices","Join sessions and keep learning"]],["Responsibilities",["Follow the club rules and respect everyone","Join sessions when you can","Use technology safely and honestly"]],["Benefits",["Certificates and recognition","A place on the club ranking","New friends and mentors"]]]}};
R.joinus=pg=>{
  const k=pg.dataset.k||"m",t=JT[k];
  pg.innerHTML=`<header class="ph"><h2>Join SSACITC</h2><p class="lead">You want to be</p></header>
  <div class="opts">${Object.keys(JT).map(x=>`<button type="button" class="opt ${x===k?"on":""}" data-k="${x}"><i></i>${JT[x].n}</button>`).join("")}</div>
  ${t.b.map(b=>`<div class="jcard"><h3>${b[0]}</h3><ol>${b[1].map(x=>`<li>${x}</li>`).join("")}</ol></div>`).join("")}
  <button type="button" class="btn primary jbtn" id="jgo">Join as ${t.n} <span data-ic="arrow"></span></button>`;
  $$("[data-ic]",pg).forEach(el=>el.innerHTML=ic(el.dataset.ic));
  $$(".opt",pg).forEach(b=>b.onclick=()=>{pg.dataset.k=b.dataset.k;R.joinus(pg);});
  $("#jgo",pg).onclick=()=>go("register");
};
let loginMode = "login";
R.login = pg => {
  loginMode = "login";
  const draw = () => {
    const isL = loginMode === "login";
    pg.innerHTML = `<header class="ph"><h2>${isL ? "Log in" : "Panelist account"}</h2><p class="lead">${isL ? "Members: use your ID number and password. Panelists and admin: use your email." : "First time? Create your password with the email the admin added for you."}</p></header>` + (isL
      ? `<form id="lgF" class="form"><label>ID number or email<input name="key" required autocomplete="username"></label><label>Password<input name="pw" type="password" required autocomplete="current-password"></label><button class="btn primary">Log in</button><a href="#forgot" class="lnk">Forgot password?</a><p id="lgMsg"></p></form>
         <button class="btn ghost" id="gBtn" type="button">Continue with Google (panelists &amp; admin)</button>
         <p class="muted small">New member? <a class="lnk" href="#register">Register</a> · New panelist? <a class="lnk" href="#" id="toNew">Create account</a></p>`
      : `<form id="lgF" class="form"><label>Email<input name="key" type="email" required></label><label>New password (min 8)<input name="pw" type="password" minlength="8" required></label><label>Confirm password<input name="pw2" type="password" required></label><button class="btn primary">Create account</button><p id="lgMsg"></p></form><p class="muted small"><a class="lnk" href="#" id="toLogin">Back to log in</a></p>`);
    const finish = async user => {
      await waitFor(() => authState.settled && authState.user && authState.user.uid === user.uid, 8000);
      if (authState.role) { authBusy = false; return go(authState.role + "-home"); }
      const why = authState.pending === "verify" ? "We sent a verification link to your email. Open it, then log in again." : authState.pending === "rejected" ? "Your request was not approved. Please contact a panelist." : authState.pending ? "Your registration is still waiting for approval." : "This email is not added as a panelist yet. Please ask the admin to add it, then log in again.";
      const wait = authState.pending === "pending" || authState.pending === "verify"; await signOut(auth); msg("#lgMsg", why, wait ? "" : "err"); setTimeout(() => { authBusy = false; }, 900);
    };
    const run = async fn => { if (Date.now() < thr.until) return msg("#lgMsg", `Too many tries. Please wait ${Math.ceil((thr.until - Date.now()) / 1000)} seconds.`, "err"); authBusy = true; msg("#lgMsg", "Please wait…"); try { const u = (await fn()).user; thr.n = 0; await finish(u); } catch (er) { authBusy = false; if (++thr.n >= 5) thr.until = Date.now() + Math.min(30 * (thr.n - 4), 600) * 1000; msg("#lgMsg", eMsg(er), "err"); } };
    $("#lgF").onsubmit = e => {
      e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)), key = d.key.trim().toLowerCase();
      if (!isL) { if (d.pw !== d.pw2) return msg("#lgMsg", "Passwords do not match.", "err"); if (!strongPw(d.pw)) return msg("#lgMsg", PW_HINT, "err"); return run(() => createUserWithEmailAndPassword(auth, key, d.pw)); }
      run(() => signInWithEmailAndPassword(auth, key.includes("@") ? key : authEmail(key), d.pw));
    };
    if ($("#gBtn")) $("#gBtn").onclick = () => run(() => signInWithPopup(auth, new GoogleAuthProvider()));
    if ($("#toNew")) $("#toNew").onclick = e => { e.preventDefault(); loginMode = "new"; draw(); };
    if ($("#toLogin")) $("#toLogin").onclick = e => { e.preventDefault(); loginMode = "login"; draw(); };
  };
  draw();
};
R.forgot = pg => {
  pg.innerHTML = `<header class="ph"><h2>Reset password</h2><p class="lead">Panelists and admin: enter your email, and a reset link is sent to it. Members: enter your ID number. The link goes to the club email inbox and a panelist will forward it to you.</p></header>
  <form id="fF" class="form"><label>ID number or email<input name="key" required></label><button class="btn primary">Send reset link</button><p id="fM"></p></form>
  <div class="panel"><h3>Need help faster?</h3><p class="muted">Contact a panelist. They can forward the link to you.</p><a class="btn ghost sm" href="#contact">Contact</a></div>`;
  $("#fF").onsubmit = async e => {
    e.preventDefault(); const key = new FormData(e.target).get("key").trim().toLowerCase(), isMail = key.includes("@");
    try { await sendPasswordResetEmail(auth, isMail ? key : authEmail(key)); msg("#fM", isMail ? "Done. Check your email for the reset link." : "Done. The link was sent to the club email. Ask a panelist to forward it to you.", "ok"); }
    catch (er) { msg("#fM", eMsg(er), "err"); }
  };
};

R.gallery = () => {
  const L = db.get("gallery").slice().sort((a, b) => b.at - a.at);
  $("#gaList").innerHTML = L.length ? L.map(g => `<figure class="gi" data-src="${g.id}"><img loading="lazy" src="${sImg(g.photo)}" alt="${esc(g.caption || "SSACITC photo")}">${g.caption ? `<figcaption>${esc(g.caption)}</figcaption>` : ""}</figure>`).join("") : ["club", "workshop", "project", "event"].map(t => `<div class="pic">${ic("img")}<span>No ${t} photos yet</span></div>`).join("");
  $$(".gi", $("#gallery")).forEach(f => f.onclick = () => { const g = L.find(x => x.id === f.dataset.src); $("#lb").innerHTML = `<img src="${sImg(g.photo)}" alt=""><p>${esc(g.caption || "")}</p>`; $("#lb").hidden = false; });
};
$("#lb").onclick = () => { $("#lb").hidden = true; };

// ---------- feed (notices) ----------
let openId = null;
const postCard = (n, s) => {
  const k = s.role + s.id, mine = s.role === "p" && n.by === s.id;
  return `<article class="post" data-id="${n.id}">${n.photo ? `<img src="${sImg(n.photo)}" alt="">` : ""}<div class="pb"><h3>${esc(n.title)}</h3><p>${esc(n.desc)}</p><small class="muted">${esc(n.byName)} · ${ago(n.at)}</small>
  <div class="pa"><button data-a="like" class="${n.likes.includes(k) ? "on" : ""}">${ic("heart")} ${n.likes.length}</button><button data-a="cm">${ic("comment")} ${n.comments.length}</button><button data-a="sh">${ic("share")} ${n.shares || 0}</button>${mine ? `<button data-a="del">${ic("trash")}</button>` : ""}</div>
  <div class="cms" ${n.id === openId ? "" : "hidden"}>${n.comments.map(c => `<p><b>${esc(c.name)}</b> ${esc(c.text)}</p>`).join("")}<form class="cf"><input placeholder="Write a comment" required><button class="btn primary" aria-label="Send">${ic("send")}</button></form></div></div></article>`;
};
const feed = pg => {
  const s = session(), title = pg.id === "notices" ? "Notices" : "Feed";
  if (!s) { pg.innerHTML = `<header class="ph"><h2>Notices</h2><p class="lead">Club notices and posts are for registered members.</p></header><div class="panel"><p class="muted">Please log in to read the latest posts.</p><div class="btns row"><a class="btn primary" href="#login">Log in</a><a class="btn ghost" href="#register">Register</a></div></div>`; return; }
  const L = db.get("notices").slice().reverse();
  pg.innerHTML = `<header class="ph"><h2>${title}</h2><p class="lead">Latest posts from the panelists.</p></header><div class="feed">${L.length ? L.map(n => postCard(n, s)).join("") : '<p class="muted">No posts yet.</p>'}</div>`;
  pg.onclick = e => {
    const b = e.target.closest("[data-a]"); if (!b) return;
    const art = b.closest(".post"), A = db.get("notices"), n = A.find(x => x.id === art.dataset.id), k = s.role + s.id;
    if (b.dataset.a === "cm") { openId = openId === n.id ? null : n.id; return feed(pg); }
    if (b.dataset.a === "like") n.likes = n.likes.includes(k) ? n.likes.filter(x => x !== k) : [...n.likes, k];
    if (b.dataset.a === "sh") { n.shares = (n.shares || 0) + 1; const t = `${n.title} – SSACITC\n${n.desc}`; navigator.share ? navigator.share({ title: n.title, text: t }).catch(() => {}) : navigator.clipboard && navigator.clipboard.writeText(t).then(() => toast("Copied to share")); }
    if (b.dataset.a === "del") { if (!confirm("Delete this post?")) return; A.splice(A.indexOf(n), 1); }
    db.set("notices", A); feed(pg);
  };
  pg.onsubmit = e => {
    e.preventDefault(); const art = e.target.closest(".post"), A = db.get("notices"), n = A.find(x => x.id === art.dataset.id), txt = $("input", e.target).value.trim(); if (!txt) return;
    const who = s.role === "m" ? curM() : curP(); n.comments.push({ name: who.name, text: txt, at: Date.now() }); openId = n.id; db.set("notices", A);
    notif("p", "comment", `${who.name} commented on “${n.title}”: ${txt.slice(0, 60)}`); feed(pg);
  };
};
R["m-feed"] = R["p-feed"] = feed;

// ---------- member area ----------
R["m-home"] = pg => {
  const m = curM(), n = db.get("notifs").filter(x => x.to === m.id).reverse(), pr = m.prog || [], pct = Math.round(pr.length / CONFIG.steps.length * 100);
  const posts = db.get("notices").slice().reverse().slice(0, 2), t = TOPIC[m.learn] || ["Explore and learn at your own pace.", ["Ask a panelist where to start", "Pick one small project", "Share what you learn"]];
  pg.innerHTML = `<div class="sparks">${Array.from({ length: 10 }, (_, i) => `<i style="left:${i * 10 + 3}%;animation-delay:${i * .45}s"></i>`).join("")}</div>
  <h2 class="wl">${[..."Welcome, " + m.name.split(" ")[0] + "!"].map((c, i) => `<span style="--i:${i}">${c === " " ? "&nbsp;" : esc(c)}</span>`).join("")}</h2>
  <p class="muted">You are now an active member of SSACITC. This is your space to learn, follow club news and track your progress.</p>
  <div class="dcard"><img src="logo.jpg" alt=""><div><small>SSACITC · Digital member card</small><h3>${esc(m.name)}</h3><p>ID ${esc(m.mid || m.sid || "—")} · Class ${esc(m.cls)}</p><p>Roll ${esc(m.roll)}</p></div><em>Active member</em></div>
  ${memStats(m)}
  ${n.length ? `<div class="panel"><h3>Updates</h3>${n.map(x => `<p class="msg">${esc(x.text)}</p>`).join("")}</div>` : ""}
  <div class="panel"><h3>Your learning path: ${esc(m.learn)}</h3><p class="muted">${t[0]}</p><ul class="plain">${t[1].map(x => `<li>${x}</li>`).join("")}</ul><div class="bar"><i style="width:${pct}%"></i></div><p class="muted small">${pct}% of your steps completed</p><div class="btns row"><a class="btn primary sm" href="#m-profile">Update progress</a></div></div>
  <div class="panel"><h3>Free resources to start</h3><p class="muted small">Handpicked places to learn ${esc(m.learn)} on your own.</p>${(RES[m.learn] || []).map(r => `<a class="mp" href="${r[1]}" target="_blank" rel="noopener"><b>${r[0]}</b><small class="muted">${r[1].replace("https://", "")}</small></a>`).join("")}<p class="muted small">Your next step: <b>${esc(CONFIG.steps.find((x, i) => !pr.includes(i)) || "You finished every step. Great work!")}</b></p></div>
  <h3 class="sh">What you can do here</h3>
  <div class="qa">${mCards.map(c => `<a href="#${c[0]}">${ic(c[1])}<b>${c[2]}</b><small>${c[3]}</small></a>`).join("")}</div>
  <div class="panel"><h3>Latest from the panelists</h3>${posts.length ? posts.map(x => `<a class="mp" href="#m-feed"><b>${esc(x.title)}</b><small class="muted">${esc(x.byName)} · ${ago(x.at)}</small></a>`).join("") : '<p class="muted">No notices yet. When panelists post news, events or tasks, they will show up here and in the feed.</p>'}</div>
  <div class="panel"><h3>About the club</h3><p class="muted">SSACITC is the Information Technology Club of Safiuddin Sarker Academy and College. We learn by doing: workshops, coding sessions, robotics builds, talks and showcases where every member can try, make mistakes and grow. Whether you are a beginner or already building things, there is a place for you here.</p></div>
  <div class="panel"><h3>Member guidelines</h3><ol class="how"><li>Be kind and respectful to everyone.</li><li>Use technology responsibly and honestly.</li><li>Keep your password and ID private.</li><li>Join sessions and ask questions freely.</li><li>Share your work and help other members.</li></ol></div>`;
};
R["m-profile"] = pg => {
  const m = curM(), pr = m.prog || [], pct = Math.round(pr.length / CONFIG.steps.length * 100), save = fn => { const L = members(); fn(L.find(x => x.id === m.id)); db.set("members", L); R["m-profile"](pg); };
  pg.innerHTML = `<header class="ph"><h2>Profile</h2></header><div class="me"><label class="av big">${m.photo ? `<img src="${sImg(m.photo)}" alt="">` : ic("user")}<input type="file" accept="image/*" hidden id="phIn"><span class="cam">${ic("camera")}</span></label><h3>${esc(m.name)}</h3><p class="muted">ID ${esc(m.mid || "—")} · Class ${esc(m.cls)} · Roll ${esc(m.roll)}</p><p class="muted small">${esc(m.email)} · ${esc(m.phone)}</p>${m.at ? `<p class="muted small">Member since ${new Date(m.at).toLocaleDateString()}</p>` : ""}</div>
  <div class="panel"><h3>My details</h3><dl class="kv"><dt>Name</dt><dd>${esc(m.name)}</dd><dt>ID number</dt><dd>${esc(m.sid)}</dd><dt>Class</dt><dd>${esc(m.cls)}</dd><dt>Roll</dt><dd>${esc(m.roll)}</dd><dt>Mobile</dt><dd>${esc(m.phone)}</dd><dt>Email</dt><dd>${esc(m.email)}</dd><dt>Department</dt><dd>${esc(deptOf(m))}</dd><dt>Section</dt><dd>${esc(m.learn)}</dd></dl><p class="muted small"><b>Why I joined:</b> ${esc(m.why)}</p></div>
  <div class="panel"><h3>Badges</h3><p>${[["Registered", true], ["Photo added", !!m.photo], ["First step done", pr.length >= 1], ["Halfway there", pct >= 50], ["Path complete", pct === 100]].map(b => `<span class="chip ${b[1] ? "" : "off"}">${b[1] ? "✓ " : ""}${b[0]}</span>`).join(" ")}</p></div>
  <div class="panel"><h3>Progress: ${esc(m.learn)}</h3><div class="bar"><i style="width:${pct}%"></i></div><p class="muted small">${pct}% complete</p>${CONFIG.steps.map((s, i) => `<label class="chk"><input type="checkbox" data-i="${i}" ${pr.includes(i) ? "checked" : ""}> ${esc(s)}</label>`).join("")}</div>
  <button class="btn ghost" id="lo">${ic("logout")} Log out</button>`;
  $("#phIn").onchange = async e => { const f = e.target.files[0]; if (f) { const p = await img(f, 300); save(x => x.photo = p); } };
  $$("[data-i]", pg).forEach(c => c.onchange = () => save(x => { const i = +c.dataset.i, a = x.prog || []; x.prog = c.checked ? [...new Set([...a, i])] : a.filter(v => v !== i); }));
  $("#lo").onclick = logout;
};

// ---------- panelist area ----------
R["p-home"] = pg => {
  const p = curP(), N = db.get("notifs").filter(x => x.to === "p").reverse(), un = N.filter(x => !x.read).length, ms = members(), pend = ms.filter(m => m.status === "pending");
  const posts = db.get("notices").slice().reverse(), hr = new Date().getHours(), g = hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";
  pg.innerHTML = `<div class="phead"><div><small class="muted">${g}</small><h2>${esc(p.name)}</h2><span class="chip">${esc(p.post)}</span></div><button class="bell" id="bell" aria-label="Notifications">${ic("bell")}${un ? `<b>${un}</b>` : ""}</button></div>
  <div class="panel" id="nl" hidden><h3>Notifications</h3>${N.length ? N.slice(0, 30).map(x => `<p class="msg ${x.read ? "" : "new"}"><b>${{ apply: "New request", joined: "New member", comment: "New comment" }[x.type] || "Update"}</b><br>${esc(x.text)} <small class="muted">${ago(x.at)}</small></p>`).join("") : '<p class="muted">Nothing yet. New applications and comments will appear here.</p>'}</div>
  <div class="panel accent"><h3>Your role</h3><p>${ROLE[p.post] || "You help lead SSACITC and support its members."}</p>${dutyHtml(p)}</div>
  <div class="stats"><div><b>${pend.length}</b><span>Pending requests</span></div><div><b>${ms.filter(m => m.status === "approved").length}</b><span>Members</span></div><div><b>${posts.length}</b><span>Posts</span></div></div>
  <h3 class="sh">Quick actions</h3>
  <div class="qa">${qactHtml(pend.length)}</div>
  ${authState.admin ? `<div class="admin-home-controls"><div class="panel"><div class="row2"><div><span class="kick">SITE MANAGEMENT</span><h3>Registration control</h3><p class="muted small">${regOpen() ? "New student registrations are open." : "New student registrations are closed."}</p></div><span class="chip ${regOpen() ? "" : "off"}">${regOpen() ? "OPEN" : "CLOSED"}</span></div><button class="btn ${regOpen() ? "ghost" : "primary"} sm" id="regT">${regOpen() ? "Close registration" : "Open registration"}</button></div><div id="adminApplicationSettings"></div><a class="btn ghost sm" href="#p-events">Manage upcoming events</a></div>` : ""}
  <div class="panel"><h3>Waiting for review</h3>${pend.length ? pend.slice(0, 3).map(m => `<a class="mp" href="#p-requests"><b>${esc(m.name)}</b><small class="muted">Class ${esc(m.cls)} · wants to learn ${esc(m.learn)} · ${ago(m.at)}</small></a>`).join("") + (pend.length > 3 ? `<small class="muted">+${pend.length - 3} more</small>` : "") : '<p class="muted">No pending requests right now. New registrations will show up here.</p>'}</div>
  <div class="panel"><h3>Latest posts</h3>${posts.slice(0, 2).map(n => `<a class="mp" href="#p-feed"><b>${esc(n.title)}</b><small class="muted">${esc(n.byName)} · ${n.likes.length} likes · ${n.comments.length} comments · ${ago(n.at)}</small></a>`).join("") || '<p class="muted">No posts yet. Publish the first notice to start the club feed.</p>'}</div>
  <div class="panel"><h3>How the panelist panel works</h3><ol class="how"><li><b>Add members.</b> Enter the ID, name, roll, section and mobile of every student who bought the club form. When they register with the same ID, they can log in at once.</li><li><b>Review requests.</b> If an ID is not in the list, the request comes to you. Accept or reject it. Every decision is saved in History.</li><li><b>Publish notices and posts.</b> A notice uses the official club format and can be saved as a PDF. A post goes to the feed, where members can like, comment and share.</li><li><b>Keep the feed alive.</b> Reply to comments and post regularly so members stay interested.</li><li><b>Keep your profile ready.</b> Add a photo and a short bio so members know who you are.</li></ol></div>`;
  if (typeof renderAdminApplicationSettings === "function" && $("#adminApplicationSettings")) renderAdminApplicationSettings($("#adminApplicationSettings"));
  if ($("#regT")) $("#regT").onclick = async () => { const open = !regOpen(); const item={id:"reg",open,updatedAt:Date.now(),updatedBy:authState.user.email}; try { await setDoc(doc(fs,"settings","reg"), item, {merge:true}); cache.settings=[...db.get("settings").filter(x=>x.id!=="reg"),item]; toast(open ? "Registration opened" : "Registration closed"); R["p-home"](pg); } catch(e){ fail(e); } };
  $("#bell").onclick = () => { const l = $("#nl"); l.hidden = !l.hidden; if (!l.hidden) { const A = db.get("notifs"); A.forEach(x => { if (x.to === "p") x.read = true; }); db.set("notifs", A); const b = $("#bell b"); if (b) b.remove(); } };
};
// ---------- official notices ----------
const fdate = d => new Date(d).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });
let viewId = null, npTab = "notice";
const sheet = n => `<article class="sheet"><div class="sh-head"><img src="logo.jpg" alt=""><h2>Safiuddin Sarker Academy and College Information and Technology Club</h2><p>Tongi, Gazipur</p></div>
  <p class="sh-date">Date: ${fdate(n.date)}</p><h3 class="sh-title">${esc(n.title)}</h3><div class="sh-body">${esc(n.desc).replace(/\n/g, "<br>")}</div>${n.photo ? `<img class="sh-photo" src="${sImg(n.photo)}" alt="">` : ""}
  <div class="sh-foot"><p>Published by:<br><b>${esc(n.byName)}</b><br><small>${esc(n.post || "")}</small></p><p class="sh-auth">আদেশক্রমে,<br><b>কর্তৃপক্ষ</b></p></div></article>`;
const noticeList = () => { const L = db.get("formal").slice().reverse(); return L.length ? L.map(n => `<button class="nrow" data-n="${n.id}"><span><b>${esc(n.title)}</b><small class="muted">${fdate(n.date)} · ${esc(n.byName)}</small></span>${ic("arrow")}</button>`).join("") : '<p class="muted">No notices yet.</p>'; };
const bindList = (pg, role) => $$("[data-n]", pg).forEach(b => b.onclick = () => { viewId = b.dataset.n; go(role + "-notice"); });
R["m-notices"] = pg => { pg.innerHTML = `<header class="ph"><h2>Notices</h2><p class="lead">Official notices from the club. Tap a title to open it.</p></header><div class="nlist">${noticeList()}</div>`; bindList(pg, "m"); };
R.notices = pg => {
  const s = session();
  if (!s) { pg.innerHTML = `<header class="ph"><h2>Notices</h2><p class="lead">Official club notices are for registered members.</p></header><div class="panel"><p class="muted">Please log in to read the notices.</p><div class="btns row"><a class="btn primary" href="#login">Log in</a><a class="btn ghost" href="#register">Register</a></div></div>`; return; }
  pg.innerHTML = `<header class="ph"><h2>Notices</h2><p class="lead">Official notices from the club. Tap a title to open it.</p></header><div class="nlist">${noticeList()}</div>`; bindList(pg, s.role);
};
R["m-notice"] = R["p-notice"] = pg => {
  const s = session(), n = db.get("formal").find(x => x.id === viewId);
  if (!n) { pg.innerHTML = `<header class="ph"><h2>Notice</h2></header><p class="muted">Choose a notice from the list.</p><a class="btn primary" href="#${s.role === "p" ? "p-post" : "m-notices"}">Open notices</a>`; return; }
  pg.innerHTML = `${sheet(n)}<div class="btns row"><button class="btn primary" id="pdf">Download PDF</button>${s.role === "p" && n.by === s.id ? '<button class="btn ghost" id="ndel">Delete</button>' : ""}</div><p class="muted small">Tap Download PDF, then choose “Save as PDF” in the print window.</p>`;
  $("#pdf").onclick = () => window.print();
  if ($("#ndel")) $("#ndel").onclick = () => { if (!confirm("Delete this notice?")) return; db.set("formal", db.get("formal").filter(x => x.id !== n.id)); viewId = null; toast("Notice deleted"); go("p-post"); };
};
R["p-post"] = pg => {
  let photo = ""; const p = curP(), isN = npTab === "notice", today = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  pg.innerHTML = `<header class="ph"><h2>${isN ? "Notice panel" : "New post"}</h2><p class="lead">${isN ? "Write a title and description. It is published in the official club notice format and can be saved as a PDF." : "Share news with members in the feed. They can like, comment and share."}</p></header>
  <div class="tabs"><button class="${isN ? "on" : ""}" data-t="notice">Notice</button><button class="${isN ? "" : "on"}" data-t="post">Post</button></div>
  <form id="pF" class="form"><label>Title<input name="title" required></label>${isN ? `<label>Date<input name="date" type="date" value="${today}" required></label>` : ""}<label>Description<textarea name="desc" rows="${isN ? 6 : 5}" required></textarea></label><label class="file">${ic("camera")} Add photo (optional)<input type="file" accept="image/*" hidden id="pPh"></label><img id="pPv" class="prev" hidden alt=""><button class="btn primary">${isN ? "Publish notice" : "Publish post"}</button></form>` + (isN ? `<h3 class="sh">All notices</h3><div class="nlist">${noticeList()}</div>` : "");
  $$(".tabs button", pg).forEach(b => b.onclick = () => { npTab = b.dataset.t; R["p-post"](pg); });
  $("#pPh").onchange = async e => { const f = e.target.files[0]; if (!f) return; photo = await img(f); const v = $("#pPv"); v.src = photo; v.hidden = false; };
  $("#pF").onsubmit = e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(e.target));
    if (isN) { const L = db.get("formal"), n = { id: uid(), title: d.title.trim(), desc: d.desc.trim(), date: d.date, photo, by: p.id, byName: p.name, post: p.post, at: Date.now() }; L.push(n); if (db.set("formal", L)) { viewId = n.id; toast("Notice published"); go("p-notice"); } }
    else { const L = db.get("notices"); L.push({ id: uid(), title: d.title, desc: d.desc, photo, by: p.id, byName: p.name, at: Date.now(), likes: [], comments: [], shares: 0 }); if (db.set("notices", L)) { toast("Post published"); go("p-feed"); } }
  };
  bindList(pg, "p");
};
let reqTab = "pending", rq = "";
let cEdit = null, cPhoto = null, gPhoto = "";
R["p-gallery"] = pg => {
  const L = db.get("gallery").sort((a, b) => b.at - a.at); gPhoto = "";
  pg.innerHTML = `<header class="ph"><h2>Gallery</h2><p class="lead">Photos you add here appear on the public Gallery page.</p></header>
  <form id="gF" class="panel form"><label class="file">${ic("camera")} Choose photo<input type="file" accept="image/*" hidden id="gPh"></label><img id="gPv" class="prev" hidden alt=""><label>Caption (optional)<input name="cap" maxlength="80"></label><button class="btn primary">Add to gallery</button><p id="gMsg"></p></form>
  <div class="gal">${L.map(g => `<figure><img src="${sImg(g.photo)}" alt=""><figcaption><span>${esc(g.caption || "")}</span><button data-d="${g.id}" aria-label="Delete">${ic("trash")}</button></figcaption></figure>`).join("")}</div>`;
  $("#gPh").onchange = async e => { const f = e.target.files[0]; if (!f) return; gPhoto = await img(f, 900); const v = $("#gPv"); v.src = gPhoto; v.hidden = false; };
  $("#gF").onsubmit = e => { e.preventDefault(); if (!gPhoto) return msg("#gMsg", "Choose a photo first.", "err"); const G = db.get("gallery"); G.push({ id: "g" + Date.now().toString(36), photo: gPhoto, caption: new FormData(e.target).get("cap").trim(), at: Date.now(), by: curP().name }); db.set("gallery", G); toast("Added"); R["p-gallery"](pg); };
  pg.onclick = e => { const b = e.target.closest("[data-d]"); if (b && confirm("Delete this photo?")) { db.set("gallery", db.get("gallery").filter(x => x.id !== b.dataset.d)); R["p-gallery"](pg); } };
};
R["p-requests"] = pg => {
  const all = members(), L = all.filter(m => m.status === "pending"), H = all.filter(m => m.status !== "pending").sort((a, b) => (b.decidedAt || 0) - (a.decidedAt || 0));
  const card = m => `<div class="panel req" data-id="${m.id}"><h3>${esc(m.name)}</h3><p class="muted small">Class ${esc(m.cls)} · Roll ${esc(m.roll)} · ID ${esc(m.sid)}<br>${esc(m.phone)} · ${esc(m.email)}<br>${esc(deptOf(m))} › ${esc(m.learn)} · ${ago(m.at)}</p>${db.get("roster").some(r => r.id === m.sid) ? '<p class="msg">This ID is in the member list, but the mobile number and roll did not match.</p>' : ""}<p>${esc(m.why)}</p><div class="btns row"><button class="btn primary" data-a="ok">Accept</button><button class="btn ghost" data-a="no">Reject</button></div></div>`;
  const hrow = m => `<div class="panel hist"><b>${esc(m.name)}</b> <span class="chip ${m.status}">${m.status === "approved" ? "Accepted" : "Rejected"}</span><small class="muted">ID ${esc(m.sid)} · Class ${esc(m.cls)} · ${m.how === "list" ? "Auto: matched member list" : "By " + esc(m.decidedBy || "a panelist")} · ${m.decidedAt ? new Date(m.decidedAt).toLocaleString() : "earlier"}</small></div>`;
  pg.innerHTML = `<header class="ph"><h2>Requests</h2><p class="lead">When an ID number is not in the member list, the request comes here. Accept or reject it. Every decision is saved in History.</p></header>
  <div class="tabs"><button class="${reqTab === "pending" ? "on" : ""}" data-t="pending">Pending (${L.length})</button><button class="${reqTab === "history" ? "on" : ""}" data-t="history">History (${H.length})</button></div>` +
  (reqTab === "pending" ? (L.length ? L.map(card).join("") : '<p class="muted">No pending requests.</p>') : (H.length ? H.map(hrow).join("") : '<p class="muted">No history yet.</p>'));
  pg.onclick = e => {
    const t = e.target.closest("[data-t]"); if (t) { reqTab = t.dataset.t; return R["p-requests"](pg); }
    const b = e.target.closest("[data-a]"); if (!b) return; const A = members(), m = A.find(x => x.id === b.closest(".req").dataset.id), me = curP();
    if (b.dataset.a === "ok") { m.status = "approved"; m.mid = m.sid; notif(m.id, "approved", `Your request was accepted. Log in with your ID number ${m.sid}. Welcome to SSACITC!`); toast("Accepted"); }
    else { if (!confirm("Reject this request?")) return; m.status = "rejected"; toast("Rejected"); }
    m.how = "panelist"; m.decidedAt = Date.now(); m.decidedBy = me.name; db.set("members", A); R["p-requests"](pg);
  };
};
let mTab = "reg", mq = "", mDept = "all";
R["p-members"] = pg => {
  const all = members().slice().sort((a, b) => (b.at || 0) - (a.at || 0)), ros = db.get("roster"), regSids = new Set(all.map(m => String(m.sid).toLowerCase()));
  const notReg = ros.filter(r => !regSids.has(String(r.id).toLowerCase())), ST = { approved: "Approved", pending: "Pending", rejected: "Rejected" };
  pg.innerHTML = `<header class="ph"><h2>All members</h2><p class="lead">Check every member's ID, class, department and status. ${all.length} registered · ${notReg.length} in the member list but not registered yet.</p></header>
  <div class="tabs"><button class="${mTab === "reg" ? "on" : ""}" data-t="reg">Registered (${all.length})</button><button class="${mTab === "not" ? "on" : ""}" data-t="not">Not registered (${notReg.length})</button></div>
  <label class="srch">${ic("search")}<input id="mq" placeholder="Search ID, name, roll, mobile" value="${esc(mq)}"></label>
  ${mTab === "reg" ? `<div class="tabs sm">${["all", "Programming", "Designing"].map(d => `<button class="${mDept === d ? "on" : ""}" data-f="${d}">${d === "all" ? "All" : d}</button>`).join("")}</div>` : ""}<div id="mList"></div>`;
  const draw = () => {
    const q = mq.toLowerCase().trim(), hit = (...f) => !q || f.join(" ").toLowerCase().includes(q);
    $("#mList").innerHTML = mTab === "reg"
      ? (all.filter(m => (mDept === "all" || deptOf(m) === mDept) && hit(m.sid, m.name, m.roll, m.phone, m.email, "class " + m.cls)).map(m => `<div class="panel hist"><b>${esc(m.name)}</b> <span class="chip ${m.status}">${ST[m.status] || esc(m.status)}</span><small class="muted">ID ${esc(m.sid)} · Class ${esc(m.cls)} · Roll ${esc(m.roll)}<br>${esc(deptOf(m))} › ${esc(m.learn)}<br>${esc(m.phone)} · ${esc(m.email)}</small></div>`).join("") || '<p class="muted">No members found.</p>')
      : (notReg.filter(r => hit(r.id, r.name, r.roll, r.section, r.phone)).map(r => `<div class="panel hist"><b>${esc(r.name)}</b> <span class="chip off">Not registered</span><small class="muted">ID ${esc(r.id)} · Roll ${esc(r.roll)} · ${esc(r.section)} · ${esc(r.phone)}</small></div>`).join("") || '<p class="muted">Everyone in the list has registered.</p>');
  };
  draw();
  $("#mq").oninput = e => { mq = e.target.value; draw(); };
  pg.onclick = e => { const t = e.target.closest("[data-t]"), f = e.target.closest("[data-f]"); if (t) { mTab = t.dataset.t; R["p-members"](pg); } else if (f) { mDept = f.dataset.f; R["p-members"](pg); } };
};
R["p-roster"] = pg => {
  const L = db.get("roster"), q = rq.toLowerCase(), F = L.filter(r => !q || [r.id, r.name, r.roll, r.section, r.phone].join(" ").toLowerCase().includes(q)), reg = new Set(members().map(m => String(m.sid).toLowerCase()));
  pg.innerHTML = `<header class="ph"><h2>Add members</h2><p class="lead">Add the students who bought the club form. When one of them registers online with the same ID number, they can log in right away. ${L.length} in the list.</p></header>
  <form id="rF" class="panel form"><h3>Add one member</h3><div class="two"><label>ID number (10 digits)<input name="id" required inputmode="numeric" maxlength="10" pattern="[0-9]{10}" title="Exactly 10 digits"></label><label>Name<input name="name" required></label></div><div class="two"><label>Roll<input name="roll" required></label><label>Section<input name="section" placeholder="e.g. 9 - A" required></label></div><label>Mobile number<input name="phone" type="tel" required></label><button class="btn primary">Add to list</button><p id="rMsg"></p></form>
  <details class="rule-box"><summary>Add many at once</summary><form id="bF" class="form"><label>One member per line: ID, Name, Roll, Section, Mobile<textarea name="rows" rows="5" placeholder="1234567890, Rahim Uddin, 12, 9-A, 01712345678" required></textarea></label><button class="btn ghost">Add all</button><p id="bMsg"></p></form></details>
  <label class="srch">${ic("search")}<input id="rs" placeholder="Search the list" value="${esc(rq)}"></label>
  <div>${F.map(r => `<div class="row2"><span><b>${esc(r.name)}</b><br><small class="muted">ID ${esc(r.id)} · Roll ${esc(r.roll)} · ${esc(r.section)} · ${esc(r.phone)}</small></span><span>${reg.has(String(r.id).toLowerCase()) ? '<span class="chip">Registered</span> ' : ""}<button data-del="${esc(r.id)}">Remove</button></span></div>`).join("") || '<p class="muted">Nothing here yet.</p>'}</div>`;
  const has = (A, id) => A.some(x => String(x.id).trim().toLowerCase() === String(id).trim().toLowerCase());
  $("#rF").onsubmit = e => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)), A = db.get("roster"); if (!/^\d{10}$/.test(d.id.trim())) return msg("#rMsg", "ID number must be exactly 10 digits.", "err"); if (has(A, d.id)) return msg("#rMsg", "This ID number is already in the list.", "err"); A.push({ id: d.id.trim().toLowerCase(), name: d.name.trim(), roll: d.roll.trim(), section: d.section.trim(), phone: d.phone.trim(), phone10: dg(d.phone), at: Date.now(), by: curP().name }); db.set("roster", A); toast("Added"); R["p-roster"](pg); };
  $("#bF").onsubmit = e => { e.preventDefault(); const A = db.get("roster"); let add = 0, skip = 0; new FormData(e.target).get("rows").split("\n").forEach(line => { const c = line.split(/[,\t]/).map(x => x.trim()); if (c.length < 5 || !/^\d{10}$/.test(c[0]) || has(A, c[0])) { if (line.trim()) skip++; return; } A.push({ id: c[0].toLowerCase(), name: c[1], roll: c[2], section: c[3], phone: c[4], phone10: dg(c[4]), at: Date.now(), by: curP().name }); add++; }); db.set("roster", A); toast(`Added ${add}, skipped ${skip}`); R["p-roster"](pg); };
  $("#rs").oninput = e => { rq = e.target.value; R["p-roster"](pg); const i = $("#rs"); i.focus(); i.setSelectionRange(99, 99); };
  pg.onclick = e => { const b = e.target.closest("[data-del]"); if (!b || !confirm("Remove this member from the list?")) return; db.set("roster", db.get("roster").filter(r => String(r.id) !== b.dataset.del)); R["p-roster"](pg); };
};
let editP = false;
R["p-me"] = pg => {
  const p = curP(), mt = p, mine = db.get("notices").filter(n => n.by === p.id);
  const likes = mine.reduce((a, n) => a + n.likes.length, 0), cms = mine.reduce((a, n) => a + n.comments.length, 0), appr = members().filter(m => m.status === "approved" && m.decidedBy === p.name).length;
  const save = o => { Object.assign(authState.me, o); setDoc(authState.ref, o, { merge: true }).catch(fail); };
  const skills = (mt.skills || "").split(",").map(x => x.trim()).filter(Boolean);
  pg.innerHTML = `<div class="cover"><img src="logo.jpg" alt=""></div>
  <div class="pme"><label class="av big">${mt.photo ? `<img src="${sImg(mt.photo)}" alt="">` : `<span class="ini">${ini(p.name)}</span>`}<input type="file" accept="image/*" hidden id="phIn"><span class="cam">${ic("camera")}</span></label>
  <h2>${esc(p.name)}</h2><p><span class="chip">${esc(p.post)}</span> <span class="chip alt">ID ${esc(p.pid || p.cid || "")}</span></p>
  <p class="muted bio">${mt.bio ? esc(mt.bio) : "Add a short bio so members know you."}</p></div>
  <div class="stats four"><div><b>${mine.length}</b><span>Posts</span></div><div><b>${likes}</b><span>Likes</span></div><div><b>${cms}</b><span>Comments</span></div><div><b>${appr}</b><span>Approved</span></div></div>
  ${editP ? `<form id="eF" class="panel form"><h3>Edit profile</h3><label>Bio<textarea name="bio" rows="3" maxlength="300">${esc(mt.bio)}</textarea></label><label>What I do for SSACITC<textarea name="contribution" rows="4" maxlength="700">${esc(mt.contribution || "")}</textarea></label><div class="two"><label>Public email<input name="email" type="email" value="${esc(mt.email || authState.user.email || "")}" required></label><label>Phone / WhatsApp<input name="phone" value="${esc(mt.phone)}"></label></div>${socInputs(mt)}<label>Skills (comma separated)<input name="skills" value="${esc(mt.skills)}" placeholder="Web, Python, Design"></label><div class="btns row"><button class="btn primary">Save</button><button type="button" class="btn ghost" id="eC">Cancel</button></div></form>`
  : `<div class="panel"><div class="row3"><h3>Details</h3><button class="btn ghost sm" id="eB">Edit</button></div><dl class="kv"><dt>Role</dt><dd>${esc(p.post)}</dd><dt>Panelist ID</dt><dd>${esc(p.pid || p.cid || "")}</dd><dt>Public email</dt><dd>${esc(mt.email || authState.user.email || "—")}</dd><dt>Phone</dt><dd>${esc(mt.phone || "—")}</dd></dl>${mt.contribution ? `<p class="muted small"><b>Contribution:</b> ${esc(mt.contribution)}</p>` : ""}${socialsHtml(mt) ? `<div class="socs">${socialsHtml(mt)}</div>` : '<p class="muted small">Add your Facebook, Instagram, YouTube and X links with Edit.</p>'}${skills.length ? `<p>${skills.map(x => `<span class="chip">${esc(x)}</span>`).join(" ")}</p>` : ""}</div>`}
  <div class="panel"><h3>My work</h3><p class="muted">${ROLE[p.post] || "You help lead SSACITC."}</p>${dutyHtml(p)}</div>
  <div class="panel"><h3>My recent posts</h3>${mine.length ? mine.slice(-3).reverse().map(n => `<a class="mp" href="#p-feed"><b>${esc(n.title)}</b><small class="muted">${n.likes.length} likes · ${n.comments.length} comments · ${ago(n.at)}</small></a>`).join("") : '<p class="muted">You have not posted yet.</p>'}<div class="btns row"><a class="btn primary sm" href="#p-post">New notice</a></div></div>
  <div id="panelApplicationsArea"></div>
  <div class="panel"><h3>Change password</h3><form id="pwF" class="cf"><input name="pw" type="password" minlength="8" placeholder="New password (min 8)" required><button class="btn ghost sm">Update</button></form></div>
  <button class="btn ghost" id="lo">${ic("logout")} Log out</button>`;
  $("#phIn").onchange = async e => { const f = e.target.files[0]; if (f) { save({ photo: await imgPng(f, 400), pop: false }); R["p-me"](pg); } };
  if (typeof renderApplicationArea === "function") renderApplicationArea(pg.querySelector("#panelApplicationsArea"), "panelist");
  if (editP) {
    $("#eF").onsubmit = e => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)), fb = d.fb.trim(); save({ bio: d.bio.trim(), contribution: d.contribution.trim(), email: d.email.trim().toLowerCase(), phone: d.phone.trim(), fb: cleanUrl(d.fb), ig: cleanUrl(d.ig), yt: cleanUrl(d.yt), tw: cleanUrl(d.tw), skills: d.skills.trim() }); editP = false; toast("Profile saved"); R["p-me"](pg); };
    $("#eC").onclick = () => { editP = false; R["p-me"](pg); };
  } else $("#eB").onclick = () => { editP = true; R["p-me"](pg); };
  $("#pwF").onsubmit = async e => { e.preventDefault(); const f = e.target; if (!strongPw(f.pw.value)) return toast(PW_HINT); try { await updatePassword(auth.currentUser, f.pw.value); f.reset(); toast("Password updated"); } catch (er) { toast(er.code === "auth/requires-recent-login" ? "Please log out, log in again, then change it." : "Could not change it."); } };
  $("#lo").onclick = logout;
};

// ---------- records, departments, ranking ----------
const recsOf = id => db.get("records").filter(r => r.sid === id).sort((a, b) => b.at - a.at);
const perf = L => { const a = L.filter(r => r.kind === "attendance"), t = L.filter(r => r.kind === "test"), k = L.filter(r => r.kind === "task"), P = [];
  if (a.length) P.push(a.filter(r => r.ok).length / a.length * 100); if (t.length) P.push(t.reduce((x, r) => x + r.score / (r.max || 100) * 100, 0) / t.length); if (k.length) P.push(k.filter(r => r.done).length / k.length * 100);
  return P.length ? Math.round(P.reduce((x, y) => x + y) / P.length) : null; };
const syncRank = (m, force) => { const ex = db.get("rank").find(x => x.id === m.id); if (ex && ex.manual && !force) return; const sc = perf(recsOf(m.id)), L = db.get("rank").filter(x => x.id !== m.id); if (sc !== null) L.push({ id: m.id, name: m.name, dept: deptOf(m), learn: m.learn, cls: m.cls, score: sc }); db.set("rank", L); };
const recHtml = (L, fee, del) => {
  const p = perf(L), line = (r, a) => `<p class="msg"><b>${esc(r.title)}</b> ${a} <small class="muted">${ago(r.at)}</small>${del ? ` <button data-r="${r.id}" aria-label="Delete">${ic("trash")}</button>` : ""}</p>`;
  const sec = (t, k, f) => { const X = L.filter(r => r.kind === k); return `<div class="panel"><h3>${t}</h3>${X.length ? X.map(f).join("") : '<p class="muted small">Nothing yet.</p>'}</div>`; };
  return `<div class="stats"><div><b>${p === null ? "—" : p + "%"}</b><span>Performance</span></div><div><b>${L.filter(r => r.kind === "attendance" && r.ok).length}/${L.filter(r => r.kind === "attendance").length}</b><span>Attendance</span></div><div><b>${L.filter(r => r.kind === "task" && r.done).length}/${L.filter(r => r.kind === "task").length}</b><span>Tasks done</span></div></div>`
  + sec("Attendance", "attendance", r => line(r, r.ok ? "✓ Present" : "✗ Absent")) + sec("Tests", "test", r => line(r, `${r.score}/${r.max}`)) + sec("Tasks", "task", r => line(r, r.done ? "✓ Done" : "Pending")) + sec("Courses", "course", r => line(r, esc(r.status)))
  + (fee ? sec("Fee", "fee", r => line(r, `${esc(r.amount || "")} · ${r.paid ? "✓ Paid" : "Due"}`)) : ""); };
const postsFor = d => db.get("dposts").filter(x => x.dept === d || x.dept === "All").reverse();
const postRow = (x, del) => `<div class="panel"><h3>${esc(x.title)}</h3><p>${esc(x.desc)}</p><small class="muted">${esc(x.byName)} · ${x.dept === "All" ? "All departments" : esc(x.dept)} · ${ago(x.at)}</small>${del ? ` <button data-x="${x.id}" aria-label="Delete">${ic("trash")}</button>` : ""}</div>`;
const rankList = d => { const L = db.get("rank").filter(x => x.dept === d).sort((a, b) => b.score - a.score).slice(0, 20); return L.length ? L.map((x, i) => `<div class="row2"><span><b>${["🥇", "🥈", "🥉"][i] || i + 1 + "."} ${esc(x.name)}</b><br><small class="muted">Class ${esc(x.cls)} · ${esc(x.learn)}</small></span><span class="chip">${x.score}%</span></div>`).join("") : '<p class="muted">No ranking yet.</p>'; };
let rkTab = "Programming", dTab = "Programming", memId = null;
const deptTabs = (cur, a = "t") => `<div class="tabs">${Object.keys(CONFIG.depts).map(d => `<button class="${d === cur ? "on" : ""}" data-${a}="${d}">${d}</button>`).join("")}</div>`;
R.ranking = pg => {
  pg.innerHTML = `<header class="ph"><h2>Department ranking</h2><p class="lead">Top members of each department, based on attendance, tests and tasks.</p></header>${deptTabs(rkTab)}<div>${rankList(rkTab)}</div>`;
  pg.onclick = e => { const t = e.target.closest("[data-t]"); if (t) { rkTab = t.dataset.t; R.ranking(pg); } };
};
R["m-record"] = pg => { const m = curM(); pg.innerHTML = `<header class="ph"><h2>My record</h2><p class="lead">Your attendance, fee, courses, tests, tasks and performance.</p></header>` + recHtml(recsOf(m.id), true, false); };
R["p-record"] = pg => { const c = authState.me && authState.me.cid; pg.innerHTML = `<header class="ph"><h2>My record</h2><p class="lead">Your attendance, courses, tests, tasks and performance.</p></header>` + (c ? recHtml(recsOf(c).filter(r => r.kind !== "fee"), false, false) : '<p class="muted">The admin has no personal record.</p>'); };
R["m-dept"] = pg => {
  const m = curM(), d = deptOf(m);
  pg.innerHTML = `<header class="ph"><h2>${esc(d)} department</h2><p class="lead">Your section: ${esc(m.learn)}. Notices and updates for your department.</p></header><h3 class="sh">Updates</h3>${postsFor(d).map(x => postRow(x, false)).join("") || '<p class="muted">No updates yet.</p>'}<h3 class="sh">Department ranking</h3>${rankList(d)}`;
};
R["p-depts"] = pg => {
  const ms = members().filter(m => m.status === "approved" && deptOf(m) === dTab);
  pg.innerHTML = `<header class="ph"><h2>Departments</h2><p class="lead">Members by department. Open a member to see details and add records.</p></header>${deptTabs(dTab)}
  <form id="dF" class="panel form"><h3>Post an update</h3><label>Title<input name="title" required></label><label>Details<textarea name="desc" rows="3" required></textarea></label><label>Send to<select name="to"><option value="${dTab}">${dTab} only</option><option value="All">All departments</option></select></label><button class="btn primary">Post update</button></form>
  <h3 class="sh">Members (${ms.length})</h3>${ms.map(m => { const sc = perf(recsOf(m.id)); return `<button class="nrow" data-m="${m.id}"><span><b>${esc(m.name)}</b><small class="muted">ID ${esc(m.sid)} · Class ${esc(m.cls)} · ${esc(m.learn)} · ${sc === null ? "no record" : sc + "%"}</small></span>${ic("arrow")}</button>`; }).join("") || '<p class="muted">No members yet.</p>'}
  <h3 class="sh">Updates</h3>${postsFor(dTab).map(x => postRow(x, x.by === authState.user.uid)).join("") || '<p class="muted">No updates yet.</p>'}`;
  pg.onclick = e => { const t = e.target.closest("[data-t]"), b = e.target.closest("[data-m]"), x = e.target.closest("[data-x]");
    if (t) { dTab = t.dataset.t; R["p-depts"](pg); } else if (b) { memId = b.dataset.m; go("p-member"); } else if (x && confirm("Delete this update?")) { db.set("dposts", db.get("dposts").filter(v => v.id !== x.dataset.x)); R["p-depts"](pg); } };
  $("#dF").onsubmit = e => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)), L = db.get("dposts"), p = curP(); L.push({ id: uid(), dept: d.to, title: d.title.trim(), desc: d.desc.trim(), by: p.id, byName: p.name, at: Date.now() }); db.set("dposts", L); toast("Posted"); R["p-depts"](pg); };
};
R["p-member"] = pg => {
  const m = members().find(x => x.id === memId);
  if (!m) { pg.innerHTML = '<p class="muted">Choose a member from Departments.</p><a class="btn primary" href="#p-depts">Departments</a>'; return; }
  pg.innerHTML = `<header class="ph"><h2>${esc(m.name)}</h2><p class="lead">${esc(deptOf(m))} › ${esc(m.learn)}</p></header><div class="panel"><dl class="kv"><dt>ID</dt><dd>${esc(m.sid)}</dd><dt>Class / Roll</dt><dd>${esc(m.cls)} / ${esc(m.roll)}</dd><dt>Mobile</dt><dd>${esc(m.phone)}</dd><dt>Email</dt><dd>${esc(m.email)}</dd></dl><p class="muted small"><b>Why joined:</b> ${esc(m.why)}</p></div>
  <form id="rcF" class="panel form"><h3>Add record</h3><label>Type<select name="kind">${[["attendance", "Attendance", "attendance"], ["test", "Test", "progress"], ["task", "Task", "progress"], ["course", "Course", "progress"], ["fee", "Fee", "fee"]].filter(k => can(k[2])).map(k => `<option value="${k[0]}">${k[1]}</option>`).join("")}</select></label><label>Title<input name="title" required placeholder="Date, test, task, course or month"></label><div class="two"><label>Score / amount<input name="v"></label><label>Out of (tests)<input name="x" inputmode="numeric" placeholder="100"></label></div><label>Status<select name="st"><option value="1">Present / Done / Paid / Completed</option><option value="0">Absent / Pending / Due / Ongoing</option></select></label><button class="btn primary">Add</button></form>${recHtml(recsOf(m.id), true, true)}<a class="btn ghost" href="#p-depts">Back to departments</a>`;
  $("#rcF").onsubmit = e => { e.preventDefault(); if (!$("[name=kind]", e.target).value) return; const d = Object.fromEntries(new FormData(e.target)), ok = d.st === "1", r = { id: uid(), sid: m.id, kind: d.kind, title: d.title.trim(), at: Date.now(), by: curP().name };
    if (d.kind === "attendance") r.ok = ok; else if (d.kind === "test") { r.score = +d.v || 0; r.max = +d.x || 100; } else if (d.kind === "task") r.done = ok; else if (d.kind === "course") r.status = ok ? "Completed" : "Ongoing"; else { r.amount = d.v; r.paid = ok; }
    const L = db.get("records"); L.push(r); db.set("records", L); syncRank(m); toast("Added"); R["p-member"](pg); };
  pg.onclick = e => { const b = e.target.closest("[data-r]"); if (b && confirm("Delete this record?")) { db.set("records", db.get("records").filter(r => r.id !== b.dataset.r)); syncRank(m); R["p-member"](pg); } };
};

// ---------- About SSACITC ----------
const ABOUT = [["Web Development", ["HTML, CSS, JavaScript", "Frontend and Backend Development", "Responsive Website Design", "Database Management", "Full-Stack Development"]], ["Programming &amp; Software Development", ["Python, C, C++, Java", "Problem Solving and Algorithms", "Software and Application Development", "Open-Source Projects"]], ["Artificial Intelligence", ["Artificial Intelligence (AI)", "Machine Learning Fundamentals", "Generative AI", "AI-Powered Applications", "Automation and Smart Solutions"]], ["Cybersecurity &amp; Networking", ["Cybersecurity Awareness", "Ethical Hacking Fundamentals", "Internet and Network Technologies", "Online Privacy and Digital Safety"]], ["Robotics &amp; Electronics", ["Robotics Fundamentals", "Arduino and Microcontrollers", "Basic Electronics", "IoT (Internet of Things)", "Smart Device Projects"]], ["Graphic Design &amp; Digital Creativity", ["UI/UX Design", "Graphic Design", "Video Editing and Animation", "Digital Content Creation", "Creative Multimedia Projects"]], ["Technology &amp; Innovation", ["Computer Hardware and Software", "Cloud Computing", "Mobile App Development", "Game Development", "Emerging Technologies"]]];
const AIMS = ["Organize technology workshops and training sessions.", "Teach programming and web development from beginner to advanced levels.", "Build real-world websites, applications, and technology projects.", "Arrange coding competitions, quizzes, and tech events.", "Encourage teamwork, research, and creative problem-solving.", "Help students explore new technologies and develop practical skills.", "Share knowledge and support fellow learners."];
R.about = R["m-about"] = R["p-about"] = pg => {
  pg.innerHTML = `<header class="ph"><h2>About SSACITC</h2><p class="lead">Empowering Students Through Technology, Innovation &amp; Creativity</p></header>
  <p class="muted">Safiuddin Sarker Academy and College Information Technology Club (SSACITC) is a student-focused technology community dedicated to exploring the world of Information Technology, developing practical skills, encouraging innovation, and preparing students for the digital future.</p>
  <p class="muted">We believe that technology is not just about using computers — it’s about creating, solving problems, sharing knowledge, and building something meaningful.</p>
  <p class="muted">Our goal is to create an environment where students can learn, experiment, collaborate, and transform their ideas into real-world projects.</p>
  <div class="vids" data-vp="about"></div><h3 class="sh">What We Explore</h3><div class="acc">${ABOUT.map((a, i) => `<details ${i === 0 ? "open" : ""}><summary>${i + 1}. ${a[0]}</summary><ul class="plain">${a[1].map(x => `<li>${x}</li>`).join("")}</ul></details>`).join("")}</div>
  <div class="two2"><div class="panel"><h3>Our Mission</h3><p class="muted">To make technology education accessible, practical, and inspiring for students by encouraging creativity, critical thinking, teamwork, and continuous learning.</p></div><div class="panel"><h3>Our Vision</h3><p class="muted">To build a knowledgeable, creative, and innovative student community where future developers, programmers, designers, researchers, and technology enthusiasts can grow together.</p></div></div>
  <h3 class="sh">What We Aim to Do</h3><ul class="plain">${AIMS.map(x => `<li>${x}</li>`).join("")}</ul>
  <p class="tagline">Learn. Build. Innovate. Inspire.</p><p class="muted">SSACITC — Where Curiosity Meets Technology.</p>`;
};


// ====== v2 additions ======
const monthLabel = k => /^\d{4}-\d{2}$/.test(k) ? new Date(k + "-01T12:00:00").toLocaleDateString("en-GB", { month: "long", year: "numeric" }) : esc(k);
const amt = r => parseFloat(String(r.amount || "").replace(/[^\d.]/g, "")) || 0;
const taka = n => "৳" + Math.round(n).toLocaleString("en-US");
const todayStr = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const byName = (a, b) => String(a.name).localeCompare(String(b.name));
const grp = p => p.group || (p.post === "Moderator" ? "teacher" : /^(chief )?executive/i.test(p.post) ? "executive" : "organizer");
const GORD = { teacher: 0, executive: 1, organizer: 2 };
const GNAME = { teacher: "Teacher", executive: "Executive", organizer: "Organizer" };

// ---------- community: teachers, executives, organizers ----------
let panelProfileId = null;
const bigCard = (p, cls = "", size = 210) => `<div class="pcard${cls}" data-panel-id="${esc(p.id)}" role="button" tabindex="0" aria-label="Open profile of ${esc(p.name)}">${popPh(p, size, true)}<h3>${esc(p.name)}</h3><span class="role">${esc(p.post)}</span>${p.term ? `<small class="term">${esc(p.term)}</small>` : ""}<p class="muted small">Tap to view profile &amp; contributions</p></div>`;
const panelPage = (pg, title, lead, groups) => {
  const all = committeeList().slice().sort(byRank).filter(p => groups.includes(grp(p)));
  const rk = p => p.post === "President" ? 0 : p.post === "General Secretary" ? 1 : 2, cur = all.filter(p => !p.old).sort((a, b) => rk(a) - rk(b)), old = all.filter(p => p.old), grid = (L, c) => `<div class="pgrid${c ? " old" : ""}">${L.map(p => !c && p.post === "President" ? bigCard(p, " pres", 280) : !c && p.post === "General Secretary" ? bigCard(p, " gs", 240) : bigCard(p)).join("")}</div>`;
  pg.innerHTML = `<header class="ph"><h2>${title}</h2><p class="lead">${lead}</p></header>` + (all.length
    ? (cur.length ? grid(cur) : "") + (old.length ? `<h3 class="ptitle">Old panel</h3>${grid(old, 1)}` : "")
    : '<p class="muted">Members will be added here soon.</p>');
  const openProfile = e => { const c=e.target.closest("[data-panel-id]"); if(!c || e.target.closest("a,button")) return; panelProfileId=c.dataset.panelId; go("panel-profile"); };
  pg.onclick=openProfile; pg.onkeydown=e=>{if((e.key==="Enter"||e.key===" ")&&e.target.closest("[data-panel-id]")){e.preventDefault();openProfile(e);}};
};
R.teachers = pg => panelPage(pg, "Teachers’ Panel", "Our teachers and moderators.", ["teacher"]);
R.executive = pg => panelPage(pg, "Executive Panel", "Our executives and chief executive.", ["executive"]);
R.organizing = pg => panelPage(pg, "Organizing Panel", "The organizers who run SSACITC.", ["organizer"]);
R["p-committee"] = pg => {
  const C = db.get("committee").sort((a, b) => (GORD[grp(a)] - GORD[grp(b)]) || (!!a.old - !!b.old) || byRank(a, b)), S = db.get("staff"), sf = id => S.find(x => x.cid === id) || {};
  const form = p => { const g = p ? grp(p) : "organizer", pm = p ? (sf(p.id).perms || (g === "organizer" ? PERM_DEF[p.post] || [] : [])) : [];
    return `<form id="cF" class="panel form"><h3>${p ? "Edit person" : "Add person"}</h3><label>Name<input name="name" required maxlength="80" value="${esc(p && p.name)}"></label><label>Post<input name="post" list="posts" required maxlength="60" value="${esc(p && p.post)}"></label><datalist id="posts">${RANK.map(r => `<option value="${r}">`).join("")}</datalist>
    <label>Group<select name="group">${Object.keys(GNAME).map(k => `<option value="${k}" ${g === k ? "selected" : ""}>${GNAME[k]}${k === "teacher" ? " (moderator)" : k === "organizer" ? " (panelist, has sessions)" : ""}</option>`).join("")}</select></label>
    ${socInputs(p)}<label>Login email (only if this person must log in)<input name="email" type="email" value="${esc(sf(p && p.id).email)}" placeholder="name@gmail.com"></label>
    <label class="file">${ic("camera")} ${p && p.photo ? "Change photo" : "Add photo"}<input type="file" accept="image/*" hidden id="cPh"></label><img id="cPv" class="prev" hidden alt="">
    <div class="two"><label>Panel (organizers only)<select name="panel"><option value="cur" ${p && p.old ? "" : "selected"}>Current panel</option><option value="old" ${p && p.old ? "selected" : ""}>Old panel</option></select></label><label>Session / year (organizers only)<input name="term" maxlength="30" value="${esc(p && p.term)}" placeholder="e.g. 2023–2024"></label></div>
    <h3 class="sh">What this person can do on the site</h3><label class="chk"><input type="checkbox" name="perm" value="all" ${pm.includes("all") ? "checked" : ""}> Everything (President / General Secretary)</label>${ALLP.map(k => `<label class="chk"><input type="checkbox" name="perm" value="${k}" ${pm.includes(k) ? "checked" : ""}> ${PERM_LABEL[k]}</label>`).join("")}
    <div class="btns row"><button class="btn primary">Save</button><button type="button" class="btn ghost" id="cC">Cancel</button></div></form>`; };
  pg.innerHTML = `<header class="ph"><h2>Community</h2><p class="lead">Teachers, executives and organizers. Choose each person's group, session and what they are allowed to do.</p></header>` +
    (cEdit ? form(cEdit === "new" ? null : C.find(x => x.id === cEdit)) : `<div class="btns row"><button class="btn primary sm" id="cNew">Add person</button>${C.length ? "" : '<button class="btn ghost sm" id="cImp">Import default committee</button>'}${S.length ? '<button class="btn ghost sm" id="cPerm">Apply default access to all panelists</button>' : ""}</div>`) +
    `<div>${C.map(p => { const s = sf(p.id), pm = s.perms || []; return `<div class="row2 lrow"><span class="lp">${popPh(p, 52, true)}<span><b>${esc(p.name)}</b><br><small class="muted">${esc(p.post)} · ${GNAME[grp(p)]}${p.old ? " · Old panel" : ""}${p.term ? " · " + esc(p.term) : ""}<br>${s.email ? esc(s.email) + " · " + (pm.includes("all") ? "full access" : pm.length + " permissions") : "no login"}</small></span></span><span><button data-e="${esc(p.id)}">Edit</button><button data-d="${esc(p.id)}">Remove</button></span></div>`; }).join("") || '<p class="muted">Nobody here yet. Import the default list or add people.</p>'}</div>`;
  const redraw = () => R["p-committee"](pg);
  if ($("#cNew")) $("#cNew").onclick = () => { cEdit = "new"; cPhoto = null; redraw(); };
  if ($("#cImp")) $("#cImp").onclick = () => { db.set("committee", defaults().map((p, i) => ({ id: p.id.startsWith("SSAC") ? "p" + String(i + 1).padStart(2, "0") : p.id, pid: p.pid || p.id, name: p.name, post: p.post, group: grp(p), pop: true }))); toast("Imported"); redraw(); };
  if ($("#cPerm")) $("#cPerm").onclick = () => { if (!confirm("Give every panelist the default access for their post?")) return; db.set("staff", db.get("staff").map(s => { const c = C.find(x => x.id === s.cid); return { ...s, perms: c && grp(c) === "organizer" ? (PERM_DEF[c.post] || []) : (s.perms || []) }; })); toast("Access updated"); redraw(); };
  if ($("#cC")) $("#cC").onclick = () => { cEdit = null; redraw(); };
  if ($("#cPh")) $("#cPh").onchange = async e => { const f = e.target.files[0]; if (!f) return; cPhoto = await imgPng(f, 480); const v = $("#cPv"); v.src = cPhoto; v.hidden = false; };
  const pi = $("[name=post]", pg); if (pi) pi.onchange = () => { const d = PERM_DEF[pi.value.trim()]; if (d) $$("[name=perm]", pg).forEach(c => c.checked = d.includes("all") ? c.value === "all" : d.includes(c.value)); };
  if ($("#cF")) $("#cF").onsubmit = e => {
    e.preventDefault(); const fd = new FormData(e.target), d = Object.fromEntries(fd), perms = fd.getAll("perm").filter(k => k === "all" || ALLP.includes(k)), A = db.get("committee");
    const it = cEdit === "new" ? { id: "p" + Date.now().toString(36), pid: "SSAC-P" + String(A.length + 1).padStart(2, "0") } : A.find(x => x.id === cEdit);
    it.name = d.name.trim(); it.fb = cleanUrl(d.fb); it.ig = cleanUrl(d.ig); it.yt = cleanUrl(d.yt); it.tw = cleanUrl(d.tw); it.post = d.post.trim(); it.group = GNAME[d.group] ? d.group : "organizer"; it.old = it.group === "organizer" && d.panel === "old"; it.term = it.group === "organizer" ? (d.term || "").trim() : ""; if (cPhoto) it.photo = cPhoto; if (cEdit === "new") A.push(it); db.set("committee", A);
    const em = d.email.trim().toLowerCase(), M = db.get("staff").filter(x => x.cid !== it.id); it.email = em || it.email || ""; db.set("committee", A); if (em) M.push({ id: em, email: em, cid: it.id, perms: perms.includes("all") ? ["all"] : perms }); db.set("staff", M);
    cEdit = null; cPhoto = null; toast("Saved"); redraw();
  };
  pg.onclick = e => {
    const ed = e.target.closest("[data-e]"), dl = e.target.closest("[data-d]");
    if (ed) { cEdit = ed.dataset.e; cPhoto = null; redraw(); }
    if (dl && confirm("Remove this person?")) { db.set("committee", db.get("committee").filter(x => x.id !== dl.dataset.d)); db.set("staff", db.get("staff").filter(x => x.cid !== dl.dataset.d)); redraw(); }
  };
};

// ---------- videos (link or upload, thumbnail always shown, plays in place) ----------
const vArt = () => art({ c: ["#1d4e89", "#6b46c1"], icon: "globe" });
const thumbOf = v => v.kind === "yt" ? `https://i.ytimg.com/vi/${encodeURIComponent(v.yt)}/hqdefault.jpg` : (sImg(v.thumb) || vArt());
const vCard = v => `<figure class="vcard" data-v="${esc(v.id)}"><div class="vm" role="button" tabindex="0" aria-label="Play ${esc(v.title)}"><img src="${thumbOf(v)}" alt="${esc(v.title)}" loading="lazy"><span class="play">▶</span></div><figcaption><b>${esc(v.title)}</b>${v.desc ? `<small>${esc(v.desc)}</small>` : ""}</figcaption></figure>`;
const paintV = el => {
  const L = db.get("videos").filter(v => v.page === el.dataset.vp).sort((a, b) => b.at - a.at), sig = L.map(v => v.id + v.url).join("|");
  if (el.dataset.sig === sig) return; el.dataset.sig = sig;
  el.innerHTML = L.length ? `<h3 class="sh">Videos</h3><div class="vgrid">${L.map(vCard).join("")}</div>` : "";
};
const paintHome = () => {
  const stats = $("#homeStats"), work = $("#homeWorkCards"), upcoming = $("#homeUpcoming"), spotlight = $("#homeSpotlight"), empty = $("#homeVideoEmpty");
  if (!stats || !work || !upcoming || !spotlight) return;
  const approved = members().filter(m => m.status === "approved").length;
  const projects = db.get("projects").slice().sort((a,b) => (b.at || 0) - (a.at || 0));
  const events = db.get("events").slice().sort((a,b) => String(a.date||"").localeCompare(String(b.date||"")));
  const workshopCount = events.filter(e => e.kind === "Workshop").length;
  const publicStat = db.get("publicStats").find(x => x.id === "main") || {};
  const statsValue = { id:"main", members:approved, projects:projects.length, workshops:workshopCount, updatedAt:Date.now() };
  if (authState.admin && (publicStat.members !== approved || publicStat.projects !== projects.length || publicStat.workshops !== workshopCount)) {
    cache.publicStats = [statsValue]; setDoc(doc(fs,"publicStats","main"),statsValue,{merge:true}).catch(()=>{});
  }
  stats.innerHTML = `<div><b>${Number.isFinite(publicStat.members) ? publicStat.members : (authState.admin ? approved : "—")}</b><span>Active members</span></div><div><b>${Number.isFinite(publicStat.projects) ? publicStat.projects : projects.length}</b><span>Shared projects</span></div><div><b>${Number.isFinite(publicStat.workshops) ? publicStat.workshops : (authState.admin ? workshopCount : "—")}</b><span>Workshops</span></div>`;
  const projectCards = projects.slice(0,2).map(p => `<article class="home-work-card project-work">${p.photo ? `<img class="home-project-photo" src="${esc(sImg(p.photo))}" alt="${esc(p.title)}" loading="lazy">` : `<span class="home-work-icon">${ic("code")}</span>`}<small class="eyebrow">STUDENT PROJECT</small><h3>${esc(p.title)}</h3><p>${esc(p.summary || "A project shared by an SSACITC member.")}</p>${okUrl(p.link) ? `<a class="lnk" href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">View project →</a>` : ""}</article>`).join("");
  work.innerHTML = `<article class="home-work-card workshop-work"><span class="home-work-icon">${ic("brain")}</span><small class="eyebrow">LEARN BY DOING</small><h3>Workshops &amp; build sessions</h3><p>Practical sessions in coding, AI, robotics and digital creativity. Confirmed schedules are shared through club notices.</p><a class="lnk" href="#events">Explore activities →</a></article>${projectCards || `<article class="home-work-card"><span class="home-work-icon">${ic("code")}</span><small class="eyebrow">PROJECT SHOWCASE</small><h3>Student projects</h3><p>Member-built websites, apps, robots and designs will appear here as they are approved and published.</p><a class="lnk" href="#projects">Explore projects →</a></article>`}<article class="home-work-card video-work"><span class="home-work-icon">${ic("video")}</span><small class="eyebrow">WATCH &amp; LEARN</small><h3>Video learning</h3><p>Admin-selected tutorials, including beginner-friendly explainers such as “What is Web Development”.</p><a class="lnk" href="#events">Explore learning activities →</a></article>`;
  const today = new Date();
  const next = events.filter(e => e.date && new Date(e.date + "T23:59:59") >= today).sort((a,b) => String(a.date).localeCompare(String(b.date)))[0];
  upcoming.innerHTML = next ? `<span class="eyebrow">UP NEXT · ${esc(next.kind || "CLUB EVENT")}</span><h2>${esc(next.title)}</h2><p class="home-event-date">${new Date(next.date + "T12:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"})} · ${esc(next.time)}</p><p><b>Venue:</b> ${esc(next.venue)}</p><p>${esc(next.desc || "Join us for this SSACITC activity.")}</p><a class="btn primary sm" href="#events">Explore activities</a>` : `<span class="eyebrow">UP NEXT</span><h2>Something exciting is in the works.</h2><p class="muted">No upcoming event has been announced yet. The next confirmed date, time and venue will appear here after the Admin publishes an event.</p><a class="btn ghost sm" href="#events">Explore activities</a>`;
  const leaders = committeeList().filter(p => !p.old && p.post !== "Moderator").slice().sort(byRank).slice(0,3);
  spotlight.innerHTML = leaders.length ? leaders.map(p => `<a class="home-spot-person" href="#${p.group === "teacher" ? "teachers" : p.group === "executive" ? "executive" : "organizing"}">${p.photo ? `<img src="${esc(sImg(p.photo))}" alt="${esc(p.name)}" loading="lazy">` : `<span class="home-spot-initial">${esc(ini(p.name))}</span>`}<span><b>${esc(p.name)}</b><small>${esc(p.post)}</small><em>${esc((ROLE[p.post] || "Supports club learning and activities.").split(".")[0])}.</em></span></a>`).join("") : `<p class="muted">Committee profiles will appear here when published.</p>`;
  if (empty) empty.hidden = db.get("videos").some(v => v.page === "home");
};
const paintAll = () => { $$ ("[data-vp]").forEach(paintV); paintHome(); };
const playV = m => {
  const v = db.get("videos").find(x => x.id === m.closest(".vcard").dataset.v); if (!v || m.classList.contains("on")) return;
  m.innerHTML = v.kind === "yt" ? `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.yt)}?autoplay=1&rel=0" title="${esc(v.title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>` : `<video controls autoplay playsinline preload="metadata" src="${esc(v.url)}"></video>`;
  m.classList.add("on");
};
document.addEventListener("click", e => { const m = e.target.closest(".vcard .vm"); if (m) playV(m); });
document.addEventListener("keydown", e => { if (e.key === "Enter") { const m = e.target.closest && e.target.closest(".vcard .vm"); if (m) playV(m); } });
document.addEventListener("error", e => { const i = e.target; if (i.tagName === "IMG" && i.closest(".vm") && !i.dataset.fb) { i.dataset.fb = 1; i.src = vArt(); } }, true);
const frameOf = (src, cors) => new Promise((res, rej) => {
  const v = document.createElement("video"); v.muted = true; v.playsInline = true; v.preload = "metadata"; if (cors) v.crossOrigin = "anonymous";
  const t = setTimeout(() => rej(new Error("timeout")), 9000); v.onerror = () => { clearTimeout(t); rej(new Error("video")); };
  v.onloadedmetadata = () => { v.currentTime = Math.min(1, (v.duration || 2) / 2); };
  v.onseeked = () => { clearTimeout(t); try { const w = v.videoWidth || 640, h = v.videoHeight || 360, k = Math.min(1, 640 / w), c = document.createElement("canvas"); c.width = w * k; c.height = h * k; c.getContext("2d").drawImage(v, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", .72)); } catch (er) { rej(er); } };
  v.src = src;
});
async function uploadVideo(file, onp) {
  const S = await import(FB + "firebase-storage.js"), st = S.getStorage(fbApp), task = S.uploadBytesResumable(S.ref(st, "videos/" + uid() + "_" + file.name.replace(/[^A-Za-z0-9._-]/g, "_")), file, { contentType: file.type });
  await new Promise((ok, no) => task.on("state_changed", s => onp(Math.round(s.bytesTransferred / s.totalBytes * 100)), no, ok));
  return S.getDownloadURL(task.snapshot.ref);
}
async function uploadMemberPhoto(file, memberId) {
  const S = await import(FB + "firebase-storage.js"), st = S.getStorage(fbApp);
  const safeName = String(file.name || "photo").replace(/[^A-Za-z0-9._-]/g, "_").slice(-80);
  const target = S.ref(st, `member-photos/${memberId}/${Date.now()}_${safeName}`);
  const snap = await S.uploadBytes(target, file, { contentType: file.type });
  return S.getDownloadURL(snap.ref);
}
const VPG = [["home", "Home page"], ["about", "About page"], ["help", "Help (Contact page)"], ["contact", "Contact page"], ["events", "Activities page"], ["projects", "Projects page"], ["gallery", "Gallery page"]];
R["p-videos"] = pg => {
  const L = db.get("videos").sort((a, b) => b.at - a.at); let th = "";
  pg.innerHTML = `<header class="ph"><h2>Videos</h2><p class="lead">Add a video by link (YouTube or a direct video link). Choose Home page to feature a tutorial on the public homepage, or select another page. The thumbnail always shows, and the video plays on the same page.</p></header>
  <form id="vF" class="panel form"><label>Title<input name="title" required maxlength="100"></label><label>Description<textarea name="desc" rows="3" maxlength="400"></textarea></label><label>Show on<select name="page">${VPG.map(p => `<option value="${p[0]}">${p[1]}</option>`).join("")}</select></label>
  <label>Source<select name="src" id="vSrc"><option value="link">YouTube / video link</option>${authState.admin ? '<option value="file">Upload video from device</option>' : ""}</select></label>
  <label id="vUrlL">Video link<input name="url" placeholder="https://"></label>${authState.admin ? '<label id="vFileL" hidden>Video file (max 300 MB)<input type="file" accept="video/*" id="vFile"></label>' : ""}
  <label class="file">${ic("camera")} Thumbnail image (needed for direct links; optional for YouTube and uploads)<input type="file" accept="image/*" hidden id="vTh"></label><img id="vThv" class="prev" hidden alt="">
  <button class="btn primary">Add video</button><p id="vMsg"></p></form>
  <h3 class="sh">All videos (${L.length})</h3>${L.map(v => `<div class="row2 lrow"><span class="lp"><img class="vt" src="${thumbOf(v)}" alt=""><span><b>${esc(v.title)}</b><br><small class="muted">${esc((VPG.find(p => p[0] === v.page) || [0, v.page])[1])} · ${v.kind === "yt" ? "YouTube" : v.kind === "file" ? "Uploaded" : "Link"}</small></span></span><button data-d="${esc(v.id)}">Delete</button></div>`).join("") || '<p class="muted">No videos yet.</p>'}`;
  $("#vSrc").onchange = e => { $("#vUrlL").hidden = e.target.value !== "link"; if ($("#vFileL")) $("#vFileL").hidden = e.target.value !== "file"; };
  $("#vTh").onchange = async e => { const f = e.target.files[0]; if (!f) return; th = await img(f, 640); const v = $("#vThv"); v.src = th; v.hidden = false; };
  $("#vF").onsubmit = async e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)), btn = $("button.primary", e.target); btn.disabled = true; msg("#vMsg", "Please wait…");
    const v = { id: uid(), title: d.title.trim(), desc: (d.desc || "").trim(), page: VPG.some(p => p[0] === d.page) ? d.page : "about", at: Date.now(), by: curP().name };
    try {
      if (d.src === "file") {
        const f = $("#vFile").files[0]; if (!f || !/^video\//.test(f.type)) throw new Error("Choose a video file.");
        if (f.size > 300 * 1048576) throw new Error("The video must be under 300 MB.");
        v.kind = "file"; v.thumb = th; if (!v.thumb) { const u = URL.createObjectURL(f); try { v.thumb = await frameOf(u); } catch (er) { v.thumb = ""; } URL.revokeObjectURL(u); }
        if (!v.thumb) throw new Error("Could not make a thumbnail. Please choose a thumbnail image.");
        v.url = await uploadVideo(f, p => msg("#vMsg", "Uploading " + p + "%"));
      } else {
        const u = d.url.trim(); if (!okUrl(u)) throw new Error("The link must start with https://");
        const y = ytId(u); v.url = u; if (y) { v.kind = "yt"; v.yt = y; } else { v.kind = "link"; v.thumb = th; if (!v.thumb) { try { v.thumb = await frameOf(u, true); } catch (er) { v.thumb = ""; } } if (!v.thumb) throw new Error("Please choose a thumbnail image for this link."); }
      }
      const A = db.get("videos"); A.push(v); db.set("videos", A); toast("Video added"); R["p-videos"](pg);
    } catch (er) { btn.disabled = false; msg("#vMsg", er.code === "storage/unauthorized" ? "Upload is not allowed. Publish storage.rules in Firebase." : er.message || "Could not add the video.", "err"); }
  };
  pg.onclick = async e => {
    const b = e.target.closest("[data-d]"); if (!b || !confirm("Delete this video?")) return; const v = db.get("videos").find(x => x.id === b.dataset.d);
    if (v && v.kind === "file") { try { const S = await import(FB + "firebase-storage.js"); await S.deleteObject(S.ref(S.getStorage(fbApp), v.url)); } catch (er) { console.warn(er); } }
    db.set("videos", db.get("videos").filter(x => x.id !== b.dataset.d)); R["p-videos"](pg);
  };
};

// ---------- projects ----------
R["p-events"] = pg => {
  if (!authState.admin) { pg.innerHTML = '<p class="muted">Admin access required.</p>'; return; }
  const draw = () => {
    const L = db.get("events").slice().sort((a,b) => String(a.date||"").localeCompare(String(b.date||"")));
    pg.innerHTML = `<header class="ph"><h2>Upcoming events</h2><p class="lead">Add confirmed workshops, meetings and club events. Published details appear on the public homepage.</p></header><form id="eventForm" class="panel form"><label>Event title<input name="title" required maxlength="100" placeholder="e.g. Web Development Workshop"></label><div class="two"><label>Event type<select name="kind"><option>Workshop</option><option>Meeting</option><option>Competition</option><option>Orientation</option><option>Other</option></select></label><label>Date<input name="date" type="date" required></label></div><div class="two"><label>Time<input name="time" type="text" required maxlength="50" placeholder="e.g. 10:00 AM – 12:00 PM"></label><label>Venue<input name="venue" required maxlength="100" placeholder="e.g. School ICT Lab"></label></div><label>Details<textarea name="desc" rows="3" maxlength="500" placeholder="What will happen at this event?"></textarea></label><button class="btn primary">Publish event</button><p id="eventMsg" class="muted small"></p></form><h3 class="sh">Published events (${L.length})</h3>${L.map(e=>`<article class="application-card"><div class="row2"><b>${esc(e.title)}</b><span class="chip">${esc(e.kind)}</span></div><p class="muted small">${esc(e.date)} · ${esc(e.time)} · ${esc(e.venue)}</p><p>${esc(e.desc||"")}</p><button class="btn ghost sm" data-event-delete="${esc(e.id)}">Delete event</button></article>`).join("") || '<p class="muted">No events have been published yet.</p>'}`;
    pg.querySelector("#eventForm").onsubmit = e => { e.preventDefault(); const d=Object.fromEntries(new FormData(e.currentTarget)); const A=db.get("events"); A.push({id:"event_"+uid(),title:d.title.trim(),kind:d.kind,date:d.date,time:d.time.trim(),venue:d.venue.trim(),desc:d.desc.trim(),createdAt:Date.now(),createdBy:authState.user.email}); db.set("events",A); toast("Event published"); draw(); paintHome(); };
    pg.querySelectorAll("[data-event-delete]").forEach(b=>b.onclick=()=>{if(!confirm("Delete this event?"))return;db.set("events",db.get("events").filter(x=>x.id!==b.dataset.eventDelete));toast("Event deleted");draw();paintHome();});
  }; draw();
};

R.projects = () => {
  const L = db.get("projects").sort((a, b) => b.at - a.at);
  $("#prList").innerHTML = L.length ? L.map(p => `<article class="proj">${sImg(p.photo) ? `<img class="evimg" loading="lazy" src="${sImg(p.photo)}" alt="${esc(p.title)}">` : `<div class="pic">${ic("imgp")}</div>`}<h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p>${p.tech ? `<p class="tech">${esc(p.tech)}</p>` : ""}${okUrl(p.link) ? `<a class="lnk" href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">View project</a>` : ""}</article>`).join("") : '<p class="muted">Projects will be added here soon.</p>';
};
R["p-projects"] = pg => {
  const L = db.get("projects").sort((a, b) => b.at - a.at); let ph = "";
  pg.innerHTML = `<header class="ph"><h2>Projects</h2><p class="lead">Projects you add appear on the public Projects page.</p></header>
  <form id="jF" class="panel form"><label>Title<input name="title" required maxlength="100"></label><label>Summary<textarea name="summary" rows="3" required maxlength="500"></textarea></label><label>Technologies (optional)<input name="tech" maxlength="120"></label><label>Link (optional, https)<input name="link" placeholder="https://"></label><label class="file">${ic("camera")} Project image<input type="file" accept="image/*" hidden id="jPh"></label><img id="jPv" class="prev" hidden alt=""><button class="btn primary">Add project</button><p id="jMsg"></p></form>
  <h3 class="sh">All projects (${L.length})</h3>${L.map(p => `<div class="row2 lrow"><span><b>${esc(p.title)}</b><br><small class="muted">${esc(p.tech || "")}</small></span><button data-d="${esc(p.id)}">Delete</button></div>`).join("") || '<p class="muted">No projects yet.</p>'}`;
  $("#jPh").onchange = async e => { const f = e.target.files[0]; if (!f) return; ph = await img(f, 700); const v = $("#jPv"); v.src = ph; v.hidden = false; };
  $("#jF").onsubmit = e => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)), link = d.link.trim(); if (link && !okUrl(link)) return msg("#jMsg", "The link must start with https://", "err"); const A = db.get("projects"); A.push({ id: uid(), title: d.title.trim(), summary: d.summary.trim(), tech: d.tech.trim(), link, photo: ph, at: Date.now(), by: curP().name }); db.set("projects", A); toast("Project added"); R["p-projects"](pg); };
  pg.onclick = e => { const b = e.target.closest("[data-d]"); if (b && confirm("Delete this project?")) { db.set("projects", db.get("projects").filter(x => x.id !== b.dataset.d)); R["p-projects"](pg); } };
};

// ---------- contact: help button, video, ask a question ----------
R.contact = pg => {
  const box = $("#ctExtra");
  if (!box.dataset.b) {
    box.dataset.b = 1;
    box.innerHTML = `<button class="helpbtn" id="helpB" type="button" aria-expanded="false">${ic("help")} Help: how this website works</button>
    <div class="panel help" id="helpP" hidden><h3>About this website</h3><p class="muted">This is the official website of the Information Technology Club of Safiuddin Sarker Academy and College. Anyone can read about the club, see the community, projects, gallery and ranking. Students register with their 10-digit ID number and, once approved, log in to see notices, attendance, fees, tests and tasks. Panelists log in with their email and use only the tools given to their post. The admin manages everything.</p><div class="vids" data-vp="help"></div></div>
    <div class="panel"><h3>Ask a question</h3><p class="muted small">Your question is answered by the admin or a panelist. Answered questions appear below.</p><form id="qF" class="form"><label>Your name<input name="name" required maxlength="60"></label><label>Your question<textarea name="text" rows="3" required maxlength="500"></textarea></label><input name="website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true"><button class="btn primary">Send question</button><p id="qMsg"></p></form></div>
    <div class="panel"><h3>Questions &amp; answers</h3><div id="qaList"></div></div><div class="vids" data-vp="contact"></div>`;
    $("#helpB").onclick = () => { const p = $("#helpP"); p.hidden = !p.hidden; $("#helpB").setAttribute("aria-expanded", String(!p.hidden)); };
    $("#qF").onsubmit = async e => {
      e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f)), btn = $("button.primary", f);
      if (d.website) { f.reset(); return msg("#qMsg", "Thank you. Your question was sent.", "ok"); }
      let last = 0; try { last = +localStorage.getItem("qLast") || 0; } catch (er) {}
      if (Date.now() - last < 60000) return msg("#qMsg", "Please wait a minute before asking again.", "err");
      btn.disabled = true; msg("#qMsg", "Sending…");
      try { await addDoc(collection(fs, "questions"), { name: d.name.trim().slice(0, 60), text: d.text.trim().slice(0, 500), answered: false, at: Date.now() }); try { localStorage.setItem("qLast", String(Date.now())); } catch (er) {} f.reset(); msg("#qMsg", "Thank you. Your question was sent. It will appear here once it is answered.", "ok"); }
      catch (er) { msg("#qMsg", "Could not send. Check your internet and try again.", "err"); }
      btn.disabled = false;
    };
  }
  const Q = db.get("qa").sort((a, b) => (b.answeredAt || b.at) - (a.answeredAt || a.at));
  $("#qaList").innerHTML = Q.length ? Q.map(q => `<div class="qa1"><p><b>Q.</b> ${esc(q.text)} <small class="muted">· ${esc(q.name)}</small></p><p class="ans"><b>A.</b> ${esc(q.answer)} <small class="muted">· ${esc(q.answeredBy || "SSACITC")}</small></p></div>`).join("") : '<p class="muted">No answered questions yet.</p>';
};
R["p-qa"] = pg => {
  const Q = db.get("qall").sort((a, b) => b.at - a.at), U = Q.filter(q => !q.answered);
  pg.innerHTML = `<header class="ph"><h2>Questions</h2><p class="lead">Questions from the Contact page. ${U.length} waiting. An answered question is shown publicly.</p></header>` + (Q.map(q => `<div class="panel" data-id="${esc(q.id)}"><p><b>${esc(q.name)}</b> <small class="muted">${ago(q.at)}</small></p><p>${esc(q.text)}</p><form class="form af"><label>${q.answered ? "Edit answer" : "Your answer"}<textarea name="a" rows="3" maxlength="800" required>${esc(q.answer || "")}</textarea></label><div class="btns row"><button class="btn primary sm">${q.answered ? "Update" : "Answer"}</button><button type="button" class="btn ghost sm" data-del="1">Delete</button></div></form></div>`).join("") || '<p class="muted">No questions yet.</p>');
  pg.onsubmit = e => { e.preventDefault(); const id = e.target.closest("[data-id]").dataset.id, a = new FormData(e.target).get("a").trim(); if (!a) return; setDoc(doc(fs, "questions", id), { answer: a, answered: true, answeredBy: curP().name, answeredAt: Date.now() }, { merge: true }).then(() => toast("Answered")).catch(fail); };
  pg.onclick = e => { const b = e.target.closest("[data-del]"); if (b && confirm("Delete this question?")) deleteDoc(doc(fs, "questions", b.closest("[data-id]").dataset.id)).catch(fail); };
};

// ---------- member: attendance and fees pages ----------
const memStats = m => { const L = recsOf(m.id), a = L.filter(r => r.kind === "attendance"), f = L.filter(r => r.kind === "fee"), p = perf(L); return `<div class="stats"><div><b>${a.length ? Math.round(a.filter(r => r.ok).length / a.length * 100) + "%" : "—"}</b><span>Attendance</span></div><div><b>${taka(feeRows(m).reduce((s, r) => s + r.due, 0))}</b><span>Fee due</span></div><div><b>${p === null ? "—" : p + "%"}</b><span>Performance</span></div></div>`; };
const mCards = [["m-attend", "check", "Attendance", "Your presence, month by month"], ["m-attlist", "list", "Attendance list", "Who attended each day"], ["m-fees", "cash", "Fees", "What you paid and what is due"], ["m-record", "file", "My record", "Tests, tasks and courses"], ["m-dept", "globe", "Department", "Updates and ranking"], ["m-notices", "file", "Notices", "Official club notices"], ["m-feed", "feed", "Club feed", "News from the panelists"], ["ranking", "trophy", "Ranking", "Top members by department"], ["m-profile", "user", "My profile", "Photo, progress and badges"], ["m-about", "globe", "About SSACITC", "Mission, vision and focus"], ["contact", "help", "Help & contact", "Ask a question"]];
R["m-attend"] = pg => {
  const m = curM(), A = recsOf(m.id).filter(r => r.kind === "attendance"), pre = A.filter(r => r.ok).length, pct = A.length ? Math.round(pre / A.length * 100) : null, by = {};
  A.forEach(r => { const k = (r.date || new Date(r.at).toISOString().slice(0, 10)).slice(0, 7); (by[k] = by[k] || []).push(r); });
  pg.innerHTML = `<header class="ph"><h2>My attendance</h2><p class="lead">Marked by the panelists after every session. If something looks wrong, ask a panelist.</p></header>
  <div class="stats"><div><b>${pct === null ? "—" : pct + "%"}</b><span>Attendance</span></div><div><b>${pre}</b><span>Present</span></div><div><b>${A.length - pre}</b><span>Absent</span></div></div><div class="bar"><i style="width:${pct || 0}%"></i></div>
  ${Object.keys(by).sort().reverse().map(k => { const L = by[k].sort((a, b) => b.at - a.at); return `<div class="panel"><h3>${monthLabel(k)}</h3><p class="muted small">${L.filter(r => r.ok).length} of ${L.length} present</p>${L.map(r => `<p class="msg"><b>${esc(r.title)}</b> ${r.ok ? "✓ Present" : "✗ Absent"}</p>`).join("")}</div>`; }).join("") || '<p class="muted">No attendance has been added yet.</p>'}`;
};
R["m-fees"] = pg => {
  const m = curM(), F = recsOf(m.id).filter(r => r.kind === "fee").sort((a, b) => String(b.title).localeCompare(String(a.title))), paid = F.filter(r => r.paid).reduce((s, r) => s + amt(r), 0), due = F.filter(r => !r.paid).reduce((s, r) => s + amt(r), 0);
  pg.innerHTML = `<header class="ph"><h2>My fees</h2><p class="lead">Your club fees, set by the treasurer. Pay the due amount to a panelist and ask them to mark it paid.</p></header>
  <div class="stats"><div><b>${taka(paid)}</b><span>Paid</span></div><div><b>${taka(due)}</b><span>Due</span></div><div><b>${F.filter(r => !r.paid).length}</b><span>Months due</span></div></div>
  ${F.map(r => `<div class="panel hist"><b>${monthLabel(r.title)}</b> <span class="chip ${r.paid ? "approved" : "rejected"}">${r.paid ? "Paid" : "Due"}</span><small class="muted">Amount: ${esc(r.amount || "—")}${r.paid && r.paidAt ? " · paid " + new Date(r.paidAt).toLocaleDateString("en-GB") : ""}${r.by ? " · set by " + esc(r.by) : ""}</small></div>`).join("") || '<p class="muted">No fee has been set for you yet.</p>'}`;
};

// ---------- panelist: bulk attendance, fees, ranking ----------
let atDate = "", atDept = "all", feMonth = "", feDept = "all";
const deptSel = (cur, name) => `<select name="${name}"><option value="all" ${cur === "all" ? "selected" : ""}>All departments</option>${Object.keys(CONFIG.depts).map(d => `<option ${cur === d ? "selected" : ""}>${d}</option>`).join("")}</select>`;
R["p-attend"] = pg => {
  atDate = atDate || todayStr();
  const ms = members().filter(m => m.status === "approved" && (atDept === "all" || deptOf(m) === atDept)).sort(byName), recs = db.get("records").filter(r => r.kind === "attendance" && r.date === atDate), cur = id => recs.find(r => r.sid === id);
  pg.innerHTML = `<header class="ph"><h2>Attendance</h2><p class="lead">Pick a date, mark each member Present or Absent, then save once. Saving the same date again updates it.</p><div class="btns row"><a class="btn ghost sm" href="#p-scan">${ic("scan")} Scan QR cards</a><a class="btn ghost sm" href="#p-attlist">${ic("list")} Attendance list</a></div></header>
  <form id="aF" class="panel form"><div class="two"><label>Date<input type="date" name="date" value="${atDate}" required></label><label>Department${deptSel(atDept, "dept")}</label></div><label>Session title (optional)<input name="label" maxlength="60" placeholder="e.g. Coding session" value="${esc((recs[0] || {}).label || "")}"></label>
  <div class="btns row"><button type="button" class="btn ghost sm" id="allP">Mark all present</button></div>
  ${ms.map(m => { const c = cur(m.id); return `<div class="row2"><span><b>${esc(m.name)}</b><br><small class="muted">ID ${esc(m.sid)} · Class ${esc(m.cls)} · ${esc(m.learn)}</small></span><span class="seg"><label><input type="radio" name="a_${esc(m.id)}" value="1" ${c && c.ok ? "checked" : ""}> P</label><label><input type="radio" name="a_${esc(m.id)}" value="0" ${c && !c.ok ? "checked" : ""}> A</label></span></div>`; }).join("") || '<p class="muted">No members found.</p>'}
  <button class="btn primary">Save attendance</button></form>`;
  $("[name=date]", pg).onchange = e => { atDate = e.target.value || todayStr(); R["p-attend"](pg); };
  $("[name=dept]", pg).onchange = e => { atDept = e.target.value; R["p-attend"](pg); };
  $("#allP").onclick = () => $$("input[value='1']", $("#aF")).forEach(r => r.checked = true);
  $("#aF").onsubmit = e => {
    e.preventDefault(); const fd = new FormData(e.target), L = db.get("records"), me = curP(), lab = (fd.get("label") || "").trim(), when = new Date(atDate + "T12:00:00").getTime(); let n = 0;
    ms.forEach(m => { const v = fd.get("a_" + m.id); if (v === null) return; const ex = cur(m.id), r = { id: ex ? ex.id : `att_${atDate}_${m.id}`, sid: m.id, kind: "attendance", title: lab || fdate(atDate), label: lab, date: atDate, ok: v === "1", at: when, by: me.name }, i = L.findIndex(x => x.id === r.id); if (i < 0) L.push(r); else L[i] = r; n++; });
    const mk = {}; ms.forEach(m => { const v = fd.get("a_" + m.id); if (v !== null) mk[m.id] = { n: m.name, p: v === "1" ? 1 : 0 }; }); db.set("records", L); saveAttList(atDate, lab, mk); ms.forEach(m => syncRank(m)); toast(n + " saved"); R["p-attend"](pg);
  };
};
R["p-fees"] = pg => {
  feMonth = feMonth || todayStr().slice(0, 7);
  const ms = members().filter(m => m.status === "approved" && (feDept === "all" || deptOf(m) === feDept)).sort(byName), recs = db.get("records").filter(r => r.kind === "fee" && r.title === feMonth), cur = id => recs.find(r => r.sid === id);
  const sum = f => recs.filter(f).reduce((s, r) => s + amt(r), 0);
  pg.innerHTML = `<header class="ph"><h2>Fees</h2><p class="lead">Choose a month, set Due or Paid for each member and save. Leave “—” if no fee applies.</p></header>
  <div class="stats"><div><b>${taka(sum(r => r.paid))}</b><span>Collected</span></div><div><b>${taka(sum(r => !r.paid))}</b><span>Still due</span></div><div><b>${recs.filter(r => r.paid).length}/${recs.length}</b><span>Paid</span></div></div>
  <form id="feeF" class="panel form"><div class="two"><label>Month<input type="month" name="month" value="${feMonth}" required></label><label>Department${deptSel(feDept, "dept")}</label></div><label>Default amount (৳)<input name="amount" inputmode="numeric" maxlength="10" placeholder="e.g. 50"></label>
  ${ms.map(m => { const c = cur(m.id), st = c ? (c.paid ? "paid" : "due") : ""; return `<div class="row2"><span><b>${esc(m.name)}</b><br><small class="muted">ID ${esc(m.sid)} · Class ${esc(m.cls)}</small></span><span class="seg"><select name="f_${esc(m.id)}"><option value="">—</option><option value="due" ${st === "due" ? "selected" : ""}>Due</option><option value="paid" ${st === "paid" ? "selected" : ""}>Paid</option></select><input class="sc" name="a_${esc(m.id)}" maxlength="10" inputmode="numeric" value="${esc(c ? c.amount : "")}" placeholder="amount"></span></div>`; }).join("") || '<p class="muted">No members found.</p>'}
  <button class="btn primary">Save fees</button></form>`;
  $("[name=month]", pg).onchange = e => { feMonth = e.target.value || todayStr().slice(0, 7); R["p-fees"](pg); };
  $("[name=dept]", pg).onchange = e => { feDept = e.target.value; R["p-fees"](pg); };
  $("#feeF").onsubmit = e => {
    e.preventDefault(); const fd = new FormData(e.target), L = db.get("records"), me = curP();
    ms.forEach(m => {
      const st = fd.get("f_" + m.id), ex = cur(m.id), a = String(fd.get("a_" + m.id) || fd.get("amount") || "").trim(), i0 = ex ? L.findIndex(x => x.id === ex.id) : -1;
      if (!st) { if (i0 >= 0) L.splice(i0, 1); return; }
      const r = { id: ex ? ex.id : `fee_${feMonth}_${m.id}`, sid: m.id, kind: "fee", title: feMonth, amount: a, paid: st === "paid", at: ex ? ex.at : Date.now(), by: me.name }; if (r.paid) r.paidAt = ex && ex.paid && ex.paidAt ? ex.paidAt : Date.now();
      const i = L.findIndex(x => x.id === r.id); if (i < 0) L.push(r); else L[i] = r;
    });
    db.set("records", L); toast("Fees saved"); R["p-fees"](pg);
  };
};
R["p-rank"] = pg => {
  const ms = members().filter(m => m.status === "approved").sort(byName), rk = db.get("rank");
  pg.innerHTML = `<header class="ph"><h2>Ranking</h2><p class="lead">Scores come from attendance, tests and tasks. Type a score (0–100) to set it yourself, or press Auto to go back to the calculated score.</p></header>
  <form id="kF" class="panel form">${ms.map(m => { const x = rk.find(r => r.id === m.id), auto = perf(recsOf(m.id)); return `<div class="row2"><span><b>${esc(m.name)}</b><br><small class="muted">${esc(deptOf(m))} · Class ${esc(m.cls)} · auto ${auto === null ? "—" : auto + "%"}${x && x.manual ? " · set by hand" : ""}</small></span><span class="seg"><input class="sc" name="s_${esc(m.id)}" inputmode="numeric" maxlength="3" value="${x ? x.score : ""}" placeholder="0-100"><button type="button" data-r="${esc(m.id)}">Auto</button></span></div>`; }).join("") || '<p class="muted">No members yet.</p>'}<button class="btn primary">Save ranking</button></form>`;
  $("#kF").onsubmit = e => {
    e.preventDefault(); const fd = new FormData(e.target), L = db.get("rank");
    ms.forEach(m => { const raw = String(fd.get("s_" + m.id) || "").trim(), x = L.find(r => r.id === m.id); if (raw === "" || (x && String(x.score) === raw)) return; const v = Math.max(0, Math.min(100, Math.round(+raw))); if (isNaN(v)) return; const o = { id: m.id, name: m.name, dept: deptOf(m), learn: m.learn, cls: m.cls, score: v, manual: true }; if (x) Object.assign(x, o); else L.push(o); });
    db.set("rank", L); toast("Ranking saved"); R["p-rank"](pg);
  };
  pg.onclick = e => { const b = e.target.closest("[data-r]"); if (!b) return; syncRank(ms.find(m => m.id === b.dataset.r), true); toast("Back to auto"); R["p-rank"](pg); };
};

// ---------- panelist home cards ----------
const QACT = [["p-cards", "scan", "Member QR codes", "Download the QR of every member", ["members"]], ["p-scan", "scan", "Scan attendance", "Scan the QR of a member", ["attendance"]], ["p-attlist", "list", "Attendance list", "Who attended each day", []], ["p-post", "plus", "Notice & Post", "Publish a notice or a post", ["notice"]], ["p-attend", "check", "Attendance", "Mark who attended", ["attendance"]], ["p-fees", "cash", "Fees", "Set and track fees", ["fee"]], ["p-requests", "comment", "Requests", "", ["members"]], ["p-roster", "useradd", "Add members", "", ["members"]], ["p-depts", "globe", "Members & records", "Tests, tasks and courses", ["members", "progress", "attendance", "fee"]], ["p-rank", "trophy", "Ranking", "Set member scores", ["ranking"]], ["p-qa", "help", "Questions", "Answer Contact page questions", ["qa"]], ["p-videos", "video", "Videos", "Add or remove videos", ["videos"]], ["p-projects", "file", "Projects", "Add or remove projects", ["projects"]], ["p-gallery", "img", "Gallery", "Add or delete photos", ["gallery"]], ["p-members", "search", "All members", "Check every ID and status", ["members"]], ["p-committee", "user", "Community", "Teachers, executives, organizers and access", ["admin"]], ["p-feed", "feed", "Feed", "See likes and comments", []], ["p-me", "user", "My profile", "Photo, bio and my work", []]];
const qactHtml = pend => QACT.filter(a => !a[4].length || a[4].some(k => k === "admin" ? authState.admin : can(k))).map(a => `<a href="#${a[0]}">${ic(a[1])}<b>${a[2]}</b><small>${a[0] === "p-requests" ? pend + " waiting for review" : a[0] === "p-roster" ? db.get("roster").length + " in the member list" : a[3]}</small></a>`).join("");
// ======================= v3: QR codes, attendance list, fees & attendance upgrade, social links, birthdays =======================
CONFIG.siteUrl = "https://ssacitc.github.io/SSACITC/";
Object.assign(P, {
  yt: '<path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"/><path d="m9.75 15.02 5.75-3.27-5.75-3.27z"/>',
  tw: '<path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  id: '<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="12" r="2.5"/><path d="M14 10h5M14 14h4M5 17c.6-1.6 5.4-1.6 6 0"/>',
  scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16"/>'
});
const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], DAYN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dayLabel = d => new Date(d + "T12:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short", year: "numeric" });
const birthLabel = d => /^\d{4}-\d{2}-\d{2}$/.test(d || "") ? new Date(d + "T12:00:00").toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" }) : "—";
const okBirth = d => { if (!/^\d{4}-\d{2}-\d{2}$/.test(d || "")) return false; const y = +d.slice(0, 4), n = new Date().getFullYear(); return y >= n - 40 && y <= n - 5 && !isNaN(new Date(d)); };
const selYear = (id, cur, years) => `<select id="${id}">${years.map(y => `<option ${y === cur ? "selected" : ""}>${y}</option>`).join("")}</select>`;
const selMonth = (id, cur) => `<select id="${id}">${MON.map((n, i) => `<option value="${i}" ${i === cur ? "selected" : ""}>${n}</option>`).join("")}</select>`;
const yearsFrom = ys => [...new Set([new Date().getFullYear(), ...ys.filter(y => y > 2000)])].sort((a, b) => b - a);

// ---------- social links ----------
const SOC = [["fb", "Facebook"], ["ig", "Instagram"], ["yt", "YouTube"], ["tw", "X / Twitter"]];
const cleanUrl = v => { v = String(v || "").trim(); return okUrl(v) ? v.slice(0, 200) : ""; };
const handleOf = u => { try { const x = new URL(u), seg = x.pathname.split("/").filter(Boolean); let h = seg[seg.length - 1] || x.hostname; if (/^profile\.php$/i.test(h)) return x.searchParams.get("id") ? "id " + x.searchParams.get("id") : "Facebook"; return h.startsWith("@") ? h : "@" + h; } catch (e) { return ""; } };
const socialsHtml = p => SOC.filter(([k]) => okUrl(p[k])).map(([k, n]) => `<a class="soc" href="${esc(p[k])}" target="_blank" rel="noopener noreferrer" title="${n}">${ic(k)}<span>${esc(handleOf(p[k]))}</span></a>`).join("");
const socInputs = p => `<div class="two"><label>Facebook link<input name="fb" value="${esc(p && p.fb)}" placeholder="https://"></label><label>Instagram link<input name="ig" value="${esc(p && p.ig)}" placeholder="https://"></label></div><div class="two"><label>YouTube link<input name="yt" value="${esc(p && p.yt)}" placeholder="https://"></label><label>X / Twitter link<input name="tw" value="${esc(p && p.tw)}" placeholder="https://"></label></div>`;

// ---------- attendance records by date ----------
const attRecs = id => recsOf(id).filter(r => r.kind === "attendance").map(r => ({ ...r, d: r.date || new Date(r.at).toISOString().slice(0, 10) }));
const saveAttList = (date, label, marks) => { const L = db.get("attlist"); let x = L.find(v => v.id === date); if (!x) { x = { id: date, date, marks: {} }; L.push(x); } x.label = label || x.label || ""; x.marks = { ...x.marks, ...marks }; x.by = curP().name; x.at = Date.now(); db.set("attlist", L); };
let maY = null, maM = null;
R["m-attend"] = pg => {
  const m = curM(), A = attRecs(m.id), now = new Date(); maY = maY || now.getFullYear(); maM = maM === null ? now.getMonth() : maM;
  const inM = A.filter(r => +r.d.slice(0, 4) === maY && +r.d.slice(5, 7) - 1 === maM).sort((a, b) => b.d.localeCompare(a.d)), pre = A.filter(r => r.ok).length, pct = A.length ? Math.round(pre / A.length * 100) : null, mp = inM.filter(r => r.ok).length;
  const first = new Date(maY, maM, 1).getDay(), days = new Date(maY, maM + 1, 0).getDate(), byDay = {}; inM.forEach(r => byDay[+r.d.slice(8, 10)] = r);
  let cells = DAYN.map(d => `<i class="dh">${d[0]}</i>`).join(""); for (let i = 0; i < first; i++) cells += "<i></i>"; for (let d = 1; d <= days; d++) { const r = byDay[d]; cells += `<i class="${r ? (r.ok ? "p" : "a") : ""}" title="${r ? (r.ok ? "Present" : "Absent") : ""}">${d}</i>`; }
  pg.innerHTML = `<header class="ph"><h2>My attendance</h2><p class="lead">Marked by the panelists after every session. If something looks wrong, ask a panelist.</p></header>
  <div class="stats"><div><b>${pct === null ? "—" : pct + "%"}</b><span>All time</span></div><div><b>${pre}</b><span>Present</span></div><div><b>${A.length - pre}</b><span>Absent</span></div></div><div class="bar"><i style="width:${pct || 0}%"></i></div>
  <div class="panel"><div class="two"><label>Year${selYear("maY", maY, yearsFrom(A.map(r => +r.d.slice(0, 4))))}</label><label>Month${selMonth("maMo", maM)}</label></div>
  <div class="stats"><div><b>${inM.length ? Math.round(mp / inM.length * 100) + "%" : "—"}</b><span>This month</span></div><div><b>${mp}</b><span>Present</span></div><div><b>${inM.length - mp}</b><span>Absent</span></div></div>
  <div class="cal">${cells}</div><p class="muted small"><span class="dotp"></span> Present &nbsp; <span class="dota"></span> Absent</p></div>
  <div class="panel"><h3>${MON[maM]} ${maY}</h3>${inM.map(r => `<p class="msg"><b>${dayLabel(r.d)}</b>${r.label ? " · " + esc(r.label) : ""} <span class="chip ${r.ok ? "approved" : "rejected"}">${r.ok ? "Present" : "Absent"}</span>${r.via === "qr" ? ' <small class="muted">(QR scan)</small>' : ""}</p>`).join("") || '<p class="muted">No class was marked in this month.</p>'}</div>
  <a class="btn ghost" href="#m-attlist">${ic("list")} See the attendance list of the club</a>`;
  $("#maY").onchange = e => { maY = +e.target.value; R["m-attend"](pg); }; $("#maMo").onchange = e => { maM = +e.target.value; R["m-attend"](pg); };
};
let alY = null, alM = null;
const attListPage = pg => {
  const now = new Date(); alY = alY || now.getFullYear(); alM = alM === null ? now.getMonth() : alM;
  const all = db.get("attlist"), L = all.filter(x => +x.date.slice(0, 4) === alY && +x.date.slice(5, 7) - 1 === alM).sort((a, b) => b.date.localeCompare(a.date));
  pg.innerHTML = `<header class="ph"><h2>Attendance list</h2><p class="lead">Who was present or absent on every day. Open a day to see the names.</p></header><div class="two"><label>Year${selYear("alY", alY, yearsFrom(all.map(x => +x.date.slice(0, 4))))}</label><label>Month${selMonth("alMo", alM)}</label></div>
  ${L.map(x => { const ids = Object.keys(x.marks || {}), Pr = ids.filter(i => x.marks[i].p), Ab = ids.filter(i => !x.marks[i].p), nm = i => `<p>${esc(x.marks[i].n)}</p>`; return `<details class="panel att"><summary><b>${dayLabel(x.date)}</b>${x.label ? " · " + esc(x.label) : ""}<span class="chip approved">${Pr.length} present</span><span class="chip rejected">${Ab.length} absent</span></summary><div class="two2"><div><h4>Present</h4>${Pr.map(nm).join("") || '<p class="muted">—</p>'}</div><div><h4>Absent</h4>${Ab.map(nm).join("") || '<p class="muted">—</p>'}</div></div><small class="muted">Marked by ${esc(x.by || "a panelist")}</small></details>`; }).join("") || '<p class="muted">No attendance was saved in this month.</p>'}`;
  $("#alY").onchange = e => { alY = +e.target.value; attListPage(pg); }; $("#alMo").onchange = e => { alM = +e.target.value; attListPage(pg); };
};
R["m-attlist"] = R["p-attlist"] = attListPage;

// ---------- fees: one plan for the whole club, dues from the 1st of each month, money receipts ----------
const isMonthKey = k => /^\d{4}-\d{2}$/.test(String(k));
const tk = n => "Tk " + (Math.round((+n || 0) * 100) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ymOf = (y, mo) => `${y}-${String(mo + 1).padStart(2, "0")}`;
const nowYm = () => { const d = new Date(); return ymOf(d.getFullYear(), d.getMonth()); };
const ymList = (a, b) => { const out = []; if (!a || a > b) return out; let [y, m] = a.split("-").map(Number); const [y2, m2] = b.split("-").map(Number); while (y < y2 || (y === y2 && m <= m2)) { out.push(ymOf(y, m - 1)); m++; if (m > 12) { m = 1; y++; } } return out; };
const ymLabel = ym => `${MON[+ym.slice(5) - 1]} ${ym.slice(0, 4)}`;
const planDoc = () => db.get("feeitems").find(x => x.id === "plan") || { id: "plan", kind: "plan", plan: [] };
const monthFee = ym => { let a = null; (planDoc().plan || []).slice().sort((x, y) => x.from.localeCompare(y.from)).forEach(p => { if (p.from <= ym) a = +p.amount; }); return a; };
const extraFees = () => db.get("feeitems").filter(x => x.kind === "other");
const joinYm = m => { const d = new Date(m.at || Date.now()); return ymOf(d.getFullYear(), d.getMonth()); };
const refOf = r => (r.rec && (r.rec.ref || String(r.rec.paidAt || r.rec.at || "").slice(-7))) || "";
// every fee line of one member: monthly fees (due from the 1st), fees added for everyone, and old records
function feeRows(m) {
  const recs = recsOf(m.id).filter(r => r.kind === "fee"), byKey = {}; recs.forEach(r => { byKey[r.title] = r; });
  const plan = planDoc().plan || [], first = plan.length ? plan.map(p => p.from).sort()[0] : null, start = joinYm(m), from = first ? (first > start ? first : start) : null;
  const keys = new Set(from ? ymList(from, nowYm()) : []); recs.forEach(r => { if (isMonthKey(r.title)) keys.add(r.title); });
  const rows = [...keys].sort().map(ym => { const r = byKey[ym], pf = monthFee(ym), isPaid = !!(r && r.paid), fee = isPaid && r.fee != null ? +r.fee : (pf != null ? pf : (r ? amt(r) : 0)), paid = isPaid ? (r.pay != null ? +r.pay : fee) : 0;
    return { key: ym, kind: "month", ym, year: +ym.slice(0, 4), label: `Monthly fee · ${ymLabel(ym)}`, fee, waiver: 0, paid, due: isPaid ? 0 : fee, status: isPaid ? "paid" : "due", rec: r, date: ym + "-01" }; });
  extraFees().forEach(x => { if ((m.at || 0) > new Date(x.at || 0).getTime() + 864e5) return; const r = byKey["x_" + x.id], isPaid = !!(r && r.paid), fee = isPaid && r.fee != null ? +r.fee : +x.amount;
    rows.push({ key: "x_" + x.id, kind: "extra", year: +String(x.date || "").slice(0, 4) || new Date(x.at || Date.now()).getFullYear(), label: x.title, fee, waiver: 0, paid: isPaid ? (r.pay != null ? +r.pay : fee) : 0, due: isPaid ? 0 : fee, status: isPaid ? "paid" : "due", rec: r, date: x.date || "" }); });
  recs.forEach(r => { if (isMonthKey(r.title) || /^x_/.test(r.title)) return; const fee = amt(r); rows.push({ key: r.title, kind: "old", year: new Date(r.at || Date.now()).getFullYear(), label: r.title, fee, waiver: 0, paid: r.paid ? fee : 0, due: r.paid ? 0 : fee, status: r.paid ? "paid" : "due", rec: r, date: "" }); });
  return rows;
}
function markFeePaid(m, row, ref) {
  const L = db.get("records"), i = L.findIndex(r => r.sid === m.id && r.kind === "fee" && r.title === row.key), base = i >= 0 ? L[i] : { id: `fee_${row.key}_${m.id}`, sid: m.id, kind: "fee", title: row.key, at: Date.now() };
  const r = { ...base, label: row.label, fee: row.fee, pay: row.fee, amount: String(row.fee), paid: true, paidAt: Date.now(), by: curP().name, ref: ref || String(Math.floor(1e6 + Math.random() * 9e6)), date: row.date || "" };
  if (i >= 0) L[i] = r; else L.push(r); db.set("records", L); return r;
}
function unmarkFee(m, row) { const L = db.get("records"); if (row.kind === "old") { const i = L.findIndex(r => r.sid === m.id && r.kind === "fee" && r.title === row.key); if (i >= 0) { L[i] = { ...L[i], paid: false }; db.set("records", L); } } else db.set("records", L.filter(r => !(r.sid === m.id && r.kind === "fee" && r.title === row.key))); }
const numWords = n => { n = Math.round(n); if (!n) return "zero"; const a = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"], b = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"]; const f = x => x < 20 ? a[x] : x < 100 ? b[Math.floor(x / 10)] + (x % 10 ? "-" + a[x % 10] : "") : a[Math.floor(x / 100)] + " hundred" + (x % 100 ? " and " + f(x % 100) : ""); const p = [], cr = Math.floor(n / 1e7), lk = Math.floor(n % 1e7 / 1e5), th = Math.floor(n % 1e5 / 1e3), rest = n % 1e3; if (cr) p.push(f(cr) + " crore"); if (lk) p.push(f(lk) + " lakh"); if (th) p.push(f(th) + " thousand"); if (rest) p.push(f(rest)); return p.join(", "); };
function closeReceipt() { const r = $("#rcpt"); if (r) r.remove(); }
function showReceipt(m, ref) {
  const all = feeRows(m), L = all.filter(r => r.status === "paid" && r.rec && refOf(r) === ref); if (!L.length) return toast("Receipt not found");
  const at = new Date(L[0].rec.paidAt || L[0].rec.at || Date.now()), tot = L.reduce((s, r) => s + r.paid, 0), due = all.reduce((s, r) => s + r.due, 0), D = d => d.toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });
  closeReceipt(); const o = document.createElement("div"); o.id = "rcpt";
  o.innerHTML = `<div class="rbox"><button class="rx" aria-label="Close">×</button><div class="rpaper"><div class="rtop"><span class="rbadge">MONEY RECEIPT</span><span>Member Copy</span></div>
  <div class="rhead"><img src="logo.jpg" alt=""><div><h2>SSAC Information and Technology Club</h2><div class="rs">Safiuddin Sarker Academy &amp; College</div><small>Auchpara, Nishat Nagar, Tongi, Gazipur-1711</small></div></div>
  <table class="rinfo"><tr><td>Date</td><td>: ${D(at)}</td><td>Ref. No</td><td>: ${esc(ref)}</td></tr><tr><td>Name</td><td>: <b>${esc(m.name)}</b></td><td>Member ID</td><td>: <b>${esc(m.sid)}</b></td></tr><tr><td>Class</td><td>: ${esc(m.cls)}</td><td>Department</td><td>: ${esc(deptOf(m))}</td></tr><tr><td>Roll Number</td><td>: ${esc(m.roll)}</td><td>Section</td><td>: ${esc(m.learn || "")}</td></tr></table>
  <table class="rtab"><thead><tr><th>SI</th><th>Particular</th><th>Fee</th><th>Waiver</th><th>Paid</th></tr></thead><tbody>${L.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.label)}</td><td>${r.fee}</td><td>${r.waiver}</td><td>${r.paid}</td></tr>`).join("")}<tr class="rt"><td colspan="4">Total</td><td>${tot}</td></tr></tbody></table>
  <p class="rw">In words: ${numWords(tot)} Tk</p><p><b>Total Due:</b> ${due} Tk</p><p>Collected by: ${esc(L[0].rec.by || "a panelist")}</p><p>Print Date: ${at.toLocaleString("en-GB")} (printed ${new Date().toLocaleString("en-GB")})</p><p class="rnb">N.B: Fees are non-refundable.</p></div>
  <div class="btns row"><button class="btn primary sm" id="rpPrint">Print / Save as PDF</button></div></div>`;
  document.body.appendChild(o); o.onclick = e => { if (e.target === o || e.target.closest(".rx")) closeReceipt(); };
  $("#rpPrint").onclick = () => { document.body.classList.add("rp"); window.print(); setTimeout(() => document.body.classList.remove("rp"), 800); };
}
// ----- member: General view and Classic view -----
let feeView = "general"; try { feeView = localStorage.getItem("feeView") === "classic" ? "classic" : "general"; } catch (e) {}
let mfY = null, mfTab = "due", mfCT = "m";
R["m-fees"] = pg => {
  const m = curM(), now = new Date(); mfY = mfY || now.getFullYear();
  const all = feeRows(m), yrs = yearsFrom(all.map(r => r.year)), rows = all.filter(r => r.year === mfY), sum = k => rows.reduce((s, r) => s + r[k], 0);
  const tFee = sum("fee"), tW = sum("waiver"), tPaid = sum("paid"), tDue = sum("due"), pct = tFee ? Math.round(tPaid / tFee * 100) : 0, dueRows = rows.filter(r => r.status === "due"), paidRows = rows.filter(r => r.status === "paid" && r.rec), extraRows = rows.filter(r => r.kind !== "month"), otherYearDue = all.filter(r => r.year !== mfY).reduce((s, r) => s + r.due, 0), yr = selYear("mfY", mfY, yrs);
  const hist = []; const seen = {}; paidRows.forEach(r => { const k = refOf(r); if (!seen[k]) { seen[k] = { ref: k, at: r.rec.paidAt || r.rec.at, items: [] }; hist.push(seen[k]); } seen[k].items.push(r); }); hist.sort((a, b) => (b.at || 0) - (a.at || 0));
  const D = t => t ? new Date(t).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—";
  if (feeView === "classic") {
    const head = mfCT === "m"
      ? `<h4 class="clx">PAYMENTS (MONTH WISE):</h4><div class="fscroll"><table class="clTab"><thead><tr><th>SI</th><th>Month Name [Payment]</th><th>Payable Amt.</th><th>Paid Amt.</th><th>Due Amt.</th><th>Receipt</th></tr></thead><tbody>${rows.map((r, i) => `<tr><td>${i + 1}</td><td><b>${esc(r.kind === "month" ? ymLabel(r.ym).replace(" ", ", ") : r.label)}</b></td><td>${r.fee}</td><td>${r.paid}</td><td class="${r.due ? "bad" : "ok"}">Tk. <b>${r.due}</b></td><td>${r.status === "paid" && r.rec ? `<a data-rc="${esc(refOf(r))}">Receipt</a>` : ""}</td></tr>`).join("") || '<tr><td colspan="6">No fees yet.</td></tr>'}<tr class="tot"><td></td><td></td><td>Total Payable:<br><b class="bl">${tFee}</b></td><td>Total Paid:<br><b class="gr">${tPaid}</b></td><td>Total Due:<br><b class="bad">${tDue}</b></td><td></td></tr></tbody></table></div><small>Showing 1 to ${rows.length} of ${rows.length} entries</small>`
      : `<h4 class="clx">PAYMENT HISTORY:</h4><div class="fscroll"><table class="clTab"><thead><tr><th>SI</th><th>Date</th><th>Ref. No</th><th>Particulars</th><th>Amount</th><th>Receipt</th></tr></thead><tbody>${hist.map((h, i) => `<tr><td>${i + 1}</td><td>${D(h.at)}</td><td>${esc(h.ref)}</td><td>${h.items.map(r => esc(r.label)).join("<br>")}</td><td><b>${h.items.reduce((s, r) => s + r.paid, 0)}</b></td><td><a data-rc="${esc(h.ref)}">Receipt</a></td></tr>`).join("") || '<tr><td colspan="6">No payments yet.</td></tr>'}</tbody></table></div>`;
    pg.innerHTML = `<div class="cls"><div class="clh"><b>MY PAYMENTS</b><button class="clb" id="fvG">◀ Back</button></div><div class="clt"><button class="${mfCT === "m" ? "on" : ""}" data-ct="m">Monthly Payments</button><button class="${mfCT === "h" ? "on" : ""}" data-ct="h">Payment History</button><span class="cly">${yr}</span></div>${head}</div>`;
  } else {
    const chips = MON.map((n, i) => { const r = rows.find(x => x.kind === "month" && x.ym === ymOf(mfY, i)); return `<div class="fchip ${r ? r.status : "none"}"><b>${n.slice(0, 3)}</b><span>${r ? (r.status === "paid" ? "✓" : "!") : ""}</span><small>${r ? tk(r.status === "paid" ? r.paid : r.fee).replace(".00", "") + (r.status === "paid" ? " paid" : " due") : "No fee"}</small></div>`; }).join("");
    const tabBtn = (k, t, n) => `<button class="${mfTab === k ? "on" : ""}" data-ft="${k}">${t} <i>${n}</i></button>`;
    const panel = mfTab === "due"
      ? `<div class="fpanel"><h3>Fees to pay</h3>${dueRows.length ? dueRows.map(r => `<div class="frow2"><span><b>${esc(r.label)}</b><small>Due on ${r.date ? D(r.date) : "—"}</small></span><b class="bad">${tk(r.due)}</b></div>`).join("") + `<p class="muted small">Pay the amount in cash to the treasurer or any panelist. They will mark it Paid and your receipt appears here.</p>` : '<p class="muted">You have no due. Thank you!</p>'}</div>`
      : mfTab === "history"
      ? `<div class="fpanel"><h3>Payment history</h3>${hist.map(h => `<div class="frow2"><span><b>${h.items.map(r => esc(r.label)).join(", ")}</b><small>${D(h.at)} · Ref ${esc(h.ref)}</small></span><span class="fr"><b>${tk(h.items.reduce((s, r) => s + r.paid, 0))}</b><a class="rcl" data-rc="${esc(h.ref)}">Receipt</a></span></div>`).join("") || '<p class="muted">No payments yet.</p>'}</div>`
      : `<div class="fpanel"><h3>Other fees</h3>${extraRows.map(r => `<div class="frow2"><span><b>${esc(r.label)}</b><small>${r.date ? D(r.date) : ""}</small></span><span class="fr"><b>${tk(r.fee)}</b><em class="st ${r.status}">${r.status === "paid" ? "Paid" : "Due"}</em></span></div>`).join("") || '<p class="muted">No other fees.</p>'}</div>`;
    pg.innerHTML = `<header class="ph"><div class="crumb">Finance / Club fees</div><div class="fhead"><h2>Fees &amp; payments</h2><div class="fctl"><span class="chip">Session: January–December ${mfY}</span><button class="btn ghost sm" id="fvC">${ic("list")} Classic view</button></div></div></header>
    <div class="fx-hero"><div class="fx-top"><span>Outstanding balance</span><span class="fbadge ${tDue ? "bad" : "ok"}">${tDue ? dueRows.length + " due" : "✓ No dues"}</span></div><div class="fx-big">${tk(tDue)}</div><p>${tDue ? "Please pay your due fees to a panelist. They will mark it paid." : "Nothing to pay now. Your account is up to date."}${otherYearDue ? ` You also have ${tk(otherYearDue)} due in another year.` : ""}</p><div class="fx-sp"><span>Session paid</span><b>${pct}% · ${tk(tPaid)} of ${tk(tFee)} net</b></div><div class="fx-bar"><i style="width:${pct}%"></i></div></div>
    <div class="fcards"><div><span>Total fees<small>January–December ${mfY}</small></span><b>${tk(tFee)}</b></div><div><span>Discount / waiver<small>${tW ? "Applied" : "None"}</small></span><b class="gr">${tk(tW)}</b></div><div><span>Total paid<small>${rows.filter(r => r.status === "paid").length} fee(s) settled</small></span><b>${tk(tPaid)}</b></div></div>
    <div class="fx-year"><label>Session year ${yr}</label></div><div class="fchips">${chips}</div>
    <div class="ftabs">${tabBtn("due", "Due &amp; pay", dueRows.length)}${tabBtn("history", "Payment history", hist.length)}${tabBtn("other", "Other fees", extraRows.length)}</div>${panel}
    <div class="fpanel"><h3>Fee statement</h3><small class="muted">January–December ${mfY}</small><div class="fscroll"><table class="fxTab"><thead><tr><th>Month</th><th>Fees</th><th>Waiver</th><th>Paid</th><th>Due</th><th>Status</th><th></th></tr></thead><tbody>${rows.map(r => `<tr><td><b>${esc(r.kind === "month" ? MON[+r.ym.slice(5) - 1] : r.label)}</b></td><td>${r.fee.toFixed(2)}</td><td>${r.waiver.toFixed(2)}</td><td>${r.paid.toFixed(2)}</td><td>${r.due.toFixed(2)}</td><td><em class="st ${r.status}">${r.status === "paid" ? "Paid" : "Due"}</em></td><td>${r.status === "paid" && r.rec ? `<a class="rcl" data-rc="${esc(refOf(r))}">Receipt</a>` : ""}</td></tr>`).join("") || '<tr><td colspan="7">No fees yet.</td></tr>'}<tr class="tot"><td>Total</td><td>${tFee.toFixed(2)}</td><td>${tW.toFixed(2)}</td><td>${tPaid.toFixed(2)}</td><td>${tDue.toFixed(2)}</td><td></td><td></td></tr></tbody></table></div></div>
    <div class="fpanel"><h3>Payment summary</h3>${tDue ? `<div class="fsum bad"><b>${tk(tDue)} is due.</b><br><small>Pay a panelist, then see the receipt in Payment history.</small></div>` : `<div class="fsum ok"><b>✓ All fees are paid.</b><br><small>Your receipts are in Payment history.</small></div>`}</div>`;
  }
  pg.onclick = e => { const rc = e.target.closest("[data-rc]"), ft = e.target.closest("[data-ft]"), ct = e.target.closest("[data-ct]"), v = e.target.closest("#fvC, #fvG");
    if (rc) showReceipt(m, rc.dataset.rc); else if (ft) { mfTab = ft.dataset.ft; R["m-fees"](pg); } else if (ct) { mfCT = ct.dataset.ct; R["m-fees"](pg); } else if (v) { feeView = v.id === "fvC" ? "classic" : "general"; try { localStorage.setItem("feeView", feeView); } catch (er) {} R["m-fees"](pg); } };
  const ys = $("#mfY"); if (ys) ys.onchange = e => { mfY = +e.target.value; R["m-fees"](pg); };
};
// ----- panelist / admin: set fees once for everyone, then mark each member Paid -----
let pfY = null, pfM = null, pfItem = "month", pfQ = "", pfD = "all";
R["p-fees"] = pg => {
  const now = new Date(); pfY = pfY || now.getFullYear(); pfM = pfM === null ? now.getMonth() : pfM;
  const ym = ymOf(pfY, pfM), plan = (planDoc().plan || []).slice().sort((a, b) => a.from.localeCompare(b.from)), ex = extraFees().sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  if (pfItem !== "month" && !ex.some(x => "x_" + x.id === pfItem)) pfItem = "month";
  const key = pfItem === "month" ? ym : pfItem, q = pfQ.toLowerCase();
  const ms = members().filter(m => m.status === "approved" && (pfD === "all" || deptOf(m) === pfD) && (!q || `${m.name} ${m.sid} ${m.roll}`.toLowerCase().includes(q))).sort(byName);
  const list = ms.map(m => ({ m, row: feeRows(m).find(r => r.key === key) })), liable = list.filter(x => x.row), paidN = liable.filter(x => x.row.status === "paid").length, got = liable.reduce((s, x) => s + x.row.paid, 0), owe = liable.reduce((s, x) => s + x.row.due, 0);
  const curFee = monthFee(ym), future = pfItem === "month" && ym > nowYm();
  pg.innerHTML = `<header class="ph"><h2>Fees</h2><p class="lead">Set the monthly fee once and it is due for every member on the 1st of each month. Add other fees once for everyone. Then tap Due to mark a member Paid.</p></header>
  <div class="panel form"><div class="two"><label>Year${selYear("pfY", pfY, yearsFrom([now.getFullYear() - 1, now.getFullYear() + 1, pfY]))}</label><label>Month${selMonth("pfMo", pfM)}</label></div></div>
  <form id="mfF" class="panel form"><h3>Monthly fee</h3><p class="muted small">${curFee === null ? "No monthly fee is set for " + ymLabel(ym) + "." : "Now: " + tk(curFee) + " for " + ymLabel(ym) + "."} It becomes due for every member on the 1st of each month, starting from the month you choose above.</p><label>Monthly fee (Tk) from ${ymLabel(ym)}<input name="amt" type="number" min="1" max="100000" required value="${curFee === null ? "" : curFee}"></label><button class="btn primary">Set monthly fee</button>${plan.length ? `<div class="plist">${plan.map(p => `<p class="msg">From <b>${ymLabel(p.from)}</b> · ${tk(p.amount)} <button data-pr="${p.from}" aria-label="Remove">${ic("trash")}</button></p>`).join("")}</div>` : ""}</form>
  <form id="xfF" class="panel form"><h3>Add a fee for everyone</h3><label>Fee name<input name="title" required maxlength="60" placeholder="e.g. T-shirt, Trip, Registration"></label><div class="two"><label>Amount (Tk)<input name="amt" type="number" min="1" max="100000" required></label><label>Due date<input name="date" type="date" value="${todayStr()}" required></label></div><button class="btn primary">Add fee</button>${ex.length ? `<div class="plist">${ex.map(x => `<p class="msg"><b>${esc(x.title)}</b> · ${tk(x.amount)} <small class="muted">${esc(x.date || "")}</small> <button data-xr="${x.id}" aria-label="Delete">${ic("trash")}</button></p>`).join("")}</div>` : ""}</form>
  <div class="panel form"><h3>Collect</h3><label>Which fee?<select id="pfI"><option value="month" ${pfItem === "month" ? "selected" : ""}>Monthly fee · ${ymLabel(ym)}${curFee === null ? " (not set)" : " (" + tk(curFee) + ")"}</option>${ex.map(x => `<option value="x_${x.id}" ${pfItem === "x_" + x.id ? "selected" : ""}>${esc(x.title)} (${tk(x.amount)})</option>`).join("")}</select></label>
  <label>Department<select id="pfD"><option value="all">All</option>${Object.keys(CONFIG.depts).map(d => `<option ${pfD === d ? "selected" : ""}>${d}</option>`).join("")}</select></label><label class="srch fsrch">${ic("search")}<input id="pfQ" placeholder="Search name, ID or roll" value="${esc(pfQ)}"></label>
  <div class="stats"><div><b>${paidN}/${liable.length}</b><span>Paid</span></div><div><b>${tk(got).replace(".00", "")}</b><span>Collected</span></div><div><b>${tk(owe).replace(".00", "")}</b><span>Still due</span></div></div></div>
  ${future ? '<p class="muted">This month has not started yet. Dues begin on the 1st.</p>' : ""}
  ${list.map(({ m, row }) => `<div class="frow"><span class="av sm">${picOf(m)}</span><span class="fn"><b>${esc(m.name)}</b><small class="muted">Roll ${esc(m.roll)} · ID ${esc(m.sid)} · Class ${esc(m.cls)}</small></span>${row && !future ? `<span class="fa">${tk(row.fee).replace(".00", "")}</span><button class="pst ${row.status}" data-k="${esc(m.id)}">${row.status === "paid" ? "Paid ✓" : "Due"}</button>${row.status === "paid" ? `<a class="rcl" data-rc="${esc(m.id)}|${esc(refOf(row))}">Receipt</a>` : ""}` : `<span class="muted small">${future ? "Not yet" : "No fee"}</span>`}</div>`).join("") || '<p class="muted">No members found.</p>'}`;
  const redraw = () => R["p-fees"](pg);
  $("#pfY").onchange = e => { pfY = +e.target.value; redraw(); }; $("#pfMo").onchange = e => { pfM = +e.target.value; redraw(); }; $("#pfI").onchange = e => { pfItem = e.target.value; redraw(); }; $("#pfD").onchange = e => { pfD = e.target.value; redraw(); };
  $("#pfQ").oninput = e => { pfQ = e.target.value; redraw(); const i = $("#pfQ"); i.focus(); i.setSelectionRange(99, 99); };
  $("#mfF").onsubmit = e => { e.preventDefault(); const a = Math.round(+new FormData(e.target).get("amt")); if (!(a > 0)) return toast("Enter the amount"); const P = (planDoc().plan || []).filter(p => p.from !== ym); P.push({ from: ym, amount: a }); P.sort((x, y) => x.from.localeCompare(y.from)); db.set("feeitems", [...db.get("feeitems").filter(x => x.id !== "plan"), { id: "plan", kind: "plan", plan: P, at: Date.now(), by: curP().name }]); toast("Monthly fee set"); redraw(); };
  $("#xfF").onsubmit = e => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)), a = Math.round(+d.amt); if (!(a > 0) || !d.title.trim()) return toast("Fill the fee name and amount"); db.set("feeitems", [...db.get("feeitems"), { id: uid(), kind: "other", title: d.title.trim().slice(0, 60), amount: a, date: d.date, at: Date.now(), by: curP().name }]); toast("Fee added for everyone"); redraw(); };
  pg.onclick = e => { const pr = e.target.closest("[data-pr]"), xr = e.target.closest("[data-xr]"), k = e.target.closest("[data-k]"), rc = e.target.closest("[data-rc]");
    if (pr) { if (confirm("Remove this monthly fee step?")) { const P = (planDoc().plan || []).filter(p => p.from !== pr.dataset.pr); db.set("feeitems", [...db.get("feeitems").filter(x => x.id !== "plan"), { id: "plan", kind: "plan", plan: P, at: Date.now(), by: curP().name }]); redraw(); } }
    else if (xr) { if (confirm("Delete this fee? Payments already marked for it will be removed too.")) { const id = xr.dataset.xr; db.set("records", db.get("records").filter(r => !(r.kind === "fee" && r.title === "x_" + id))); db.set("feeitems", db.get("feeitems").filter(x => x.id !== id)); if (pfItem === "x_" + id) pfItem = "month"; redraw(); } }
    else if (k) { const x = list.find(v => v.m.id === k.dataset.k); if (!x || !x.row) return; if (x.row.status === "due") { markFeePaid(x.m, x.row); toast(`${x.m.name}: paid`); } else if (confirm(`Mark ${x.m.name} as Due again?`)) unmarkFee(x.m, x.row); redraw(); }
    else if (rc) { const [mid, ref] = rc.dataset.rc.split("|"), mm = members().find(v => v.id === mid); if (mm) showReceipt(mm, ref); } };
};

// ---------- member QR codes: download only (the club makes its own ID cards) ----------
const qrMod = () => (qrMod.p = qrMod.p || import("./qr.js?v=4"));
const rnd = n => { const a = new Uint8Array(n), al = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789"; crypto.getRandomValues(a); return [...a].map(x => al[x % al.length]).join(""); };
const qrUrl = m => `${CONFIG.siteUrl}#v=${m.sid}~${m.qr}`;
const blobOf = (cv, type = "image/png", q) => new Promise(r => cv.toBlob(r, type, q));
const dl = (blob, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); };
const safeName = s => String(s || "").normalize("NFC").replace(/[^\p{L}\p{M}\p{N}]+/gu, "_").replace(/^_+|_+$/g, "").slice(0, 40) || "member";
const qrFile = m => `${safeName(m.roll)}_${safeName(m.name)}_${m.sid}.png`;
async function qrCanvas(m, px = 900) { const { qrDraw } = await qrMod(); const cv = document.createElement("canvas"); cv.width = cv.height = px; qrDraw(cv.getContext("2d"), qrUrl(m), 0, 0, px, "#000", "#fff", 4, "M"); return cv; }
const issueQr = (ms, force) => { const L = members(); let n = 0; ms.forEach(m => { const x = L.find(v => v.id === m.id); if (x && (force || !x.qr)) { x.qr = rnd(14); x.qrAt = Date.now(); m.qr = x.qr; n++; } else if (x) m.qr = x.qr; }); if (n) db.set("members", L); return n; };
const crcT = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = u8 => { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = crcT[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const makeZip = files => {
  const enc = new TextEncoder(), parts = [], cd = []; let off = 0; const u16 = n => [n & 255, (n >> 8) & 255], u32 = n => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255];
  files.forEach(f => { const nm = enc.encode(f.name), crc = crc32(f.data), sz = f.data.length;
    const lh = new Uint8Array([0x50, 0x4b, 3, 4, 20, 0, 0, 8, 0, 0, 0, 0, 0x21, 0, ...u32(crc), ...u32(sz), ...u32(sz), ...u16(nm.length), 0, 0]);
    parts.push(lh, nm, f.data);
    cd.push(new Uint8Array([0x50, 0x4b, 1, 2, 20, 0, 20, 0, 0, 8, 0, 0, 0, 0, 0x21, 0, ...u32(crc), ...u32(sz), ...u32(sz), ...u16(nm.length), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...u32(off)]), nm);
    off += lh.length + nm.length + sz; });
  const cdSize = cd.reduce((s, b) => s + b.length, 0);
  return new Blob([...parts, ...cd, new Uint8Array([0x50, 0x4b, 5, 6, 0, 0, 0, 0, ...u16(files.length), ...u16(files.length), ...u32(cdSize), ...u32(off), 0, 0])], { type: "application/zip" });
};
const SORTS = { name: byName, roll: (a, b) => (parseInt(a.roll, 10) || 0) - (parseInt(b.roll, 10) || 0) || byName(a, b), id: (a, b) => String(a.sid).localeCompare(String(b.sid)), cls: (a, b) => (parseInt(a.cls, 10) || 0) - (parseInt(b.cls, 10) || 0) || (parseInt(a.roll, 10) || 0) - (parseInt(b.roll, 10) || 0) };
let cSel = new Set(), cQ = "", cD = "all", cSort = "name";
R["p-cards"] = pg => {
  const all = members().filter(m => m.status === "approved"), q = cQ.toLowerCase(), shown = all.filter(m => (cD === "all" || deptOf(m) === cD) && (!q || `${m.name} ${m.sid} ${m.roll}`.toLowerCase().includes(q))).sort(SORTS[cSort]);
  pg.innerHTML = `<header class="ph"><h2>Member QR codes</h2><p class="lead">Download the QR code of every member. Each file is named by roll, name and ID, so you can put it on your own ID card design. Scanning a QR marks the member's attendance.</p></header>
  <div class="panel form"><label class="srch">${ic("search")}<input id="cQ" placeholder="Search name, ID or roll" value="${esc(cQ)}"></label><div class="two"><label>Department<select id="cD"><option value="all">All</option>${Object.keys(CONFIG.depts).map(d => `<option ${cD === d ? "selected" : ""}>${d}</option>`).join("")}</select></label><label>Order by<select id="cS">${[["name", "Name"], ["roll", "Roll"], ["id", "ID number"], ["cls", "Class, then roll"]].map(([v, t]) => `<option value="${v}" ${cSort === v ? "selected" : ""}>${t}</option>`).join("")}</select></label></div>
  <div class="btns row"><button class="btn ghost sm" id="cAll">Select all shown (${shown.length})</button><button class="btn ghost sm" id="cNone">Clear</button></div></div>
  <div class="btns row"><button class="btn primary" id="cZip">${ic("scan")} Download selected (ZIP, ${cSel.size})</button></div><p id="cMsg" class="muted small"></p><div id="cPrev"></div>
  <h3 class="sh">Members (${shown.length})</h3>${shown.map(m => `<div class="row2"><label class="chk"><input type="checkbox" data-s="${esc(m.id)}" ${cSel.has(m.id) ? "checked" : ""}> <span><b>${esc(m.name)}</b><br><small class="muted">Roll ${esc(m.roll)} · ID ${esc(m.sid)} · Class ${esc(m.cls)} · ${m.qr ? "QR ready" : "QR not made yet"}</small></span></label><button data-p="${esc(m.id)}">View</button></div>`).join("") || '<p class="muted">No members found.</p>'}`;
  const msg2 = t => { $("#cMsg").textContent = t; };
  $("#cQ").oninput = e => { cQ = e.target.value; R["p-cards"](pg); const i = $("#cQ"); i.focus(); i.setSelectionRange(99, 99); }; $("#cD").onchange = e => { cD = e.target.value; R["p-cards"](pg); }; $("#cS").onchange = e => { cSort = e.target.value; R["p-cards"](pg); };
  $("#cAll").onclick = () => { shown.forEach(m => cSel.add(m.id)); R["p-cards"](pg); }; $("#cNone").onclick = () => { cSel.clear(); R["p-cards"](pg); };
  pg.onchange = e => { const s = e.target.closest("[data-s]"); if (s) { s.checked ? cSel.add(s.dataset.s) : cSel.delete(s.dataset.s); $("#cZip").lastChild.textContent = ` Download selected (ZIP, ${cSel.size})`; } };
  const preview = async m => { issueQr([m]); $("#cPrev").innerHTML = `<div class="panel"><h3>${esc(m.name)}</h3><p class="muted small">Roll ${esc(m.roll)} · ID ${esc(m.sid)}</p><div class="cpv"></div><div class="btns row"><button class="btn primary sm" id="pvD">Download PNG</button><button class="btn ghost sm" id="pvR">Make a new QR (the old one stops working)</button></div><p class="muted small">File name: ${esc(qrFile(m))}</p></div>`;
    const cv = await qrCanvas(m, 420); cv.className = "qrpv"; $(".cpv").appendChild(cv); $("#pvD").onclick = async () => dl(await blobOf(await qrCanvas(m)), qrFile(m));
    $("#pvR").onclick = () => { if (confirm("Make a new QR for this member? Anything already printed with the old QR will stop working.")) { issueQr([m], true); toast("New QR made"); preview(m); } }; $("#cPrev").scrollIntoView({ behavior: "smooth", block: "nearest" }); };
  pg.onclick = e => { const p = e.target.closest("[data-p]"); if (p) preview(all.find(m => m.id === p.dataset.p)); };
  $("#cZip").onclick = async () => { const L = all.filter(m => cSel.has(m.id)).sort(SORTS[cSort]); if (!L.length) return toast("Select at least one member"); issueQr(L); $("#cZip").disabled = true;
    try { const files = [], enc = new TextEncoder(); for (let i = 0; i < L.length; i++) { files.push({ name: qrFile(L[i]), data: new Uint8Array(await (await blobOf(await qrCanvas(L[i]))).arrayBuffer()) }); msg2(`Making QR codes ${i + 1}/${L.length}…`); }
      const q2 = v => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`; files.push({ name: "qr-list.csv", data: enc.encode("\ufeff" + ["Roll,Name,ID,Class,Department,Section,File", ...L.map(m => [m.roll, m.name, m.sid, m.cls, deptOf(m), m.learn, qrFile(m)].map(q2).join(","))].join("\r\n")) });
      dl(makeZip(files), `ssacitc-qr-codes-${todayStr()}.zip`); msg2(`Done. ${L.length} QR code(s) and qr-list.csv are in the ZIP.`); } catch (er) { console.error(er); msg2("Could not make the ZIP."); } $("#cZip").disabled = false; };
};

// ---------- scan a card: mark attendance ----------
const findByCode = (sid, code) => members().find(m => String(m.sid).toLowerCase() === String(sid).toLowerCase() && m.qr && m.qr === code);
function markPresent(m, via) {
  const d = todayStr(), id = `att_${d}_${m.id}`, L = db.get("records"), i = L.findIndex(x => x.id === id), ex = L[i];
  if (ex && ex.ok) return { dup: true, rec: ex };
  const r = { id, sid: m.id, kind: "attendance", title: fdate(d), label: ex ? ex.label || "" : "", date: d, ok: true, at: Date.now(), by: curP().name, via };
  if (i < 0) L.push(r); else L[i] = r; db.set("records", L); saveAttList(d, r.label, { [m.id]: { n: m.name, p: 1 } }); syncRank(m); return { dup: false, rec: r };
}
const scanCard = (m, res, bad) => { const ok = !bad && m;
  if (!ok) return `<div class="vres bad"><h3>✗ Not a valid card</h3><p class="muted">This QR code does not match any member. It may be old, copied or made up.</p></div>`;
  const act = m.status === "approved";
  return `<div class="vres ${res && !res.dup ? "good" : act ? "warn" : "bad"}"><div class="vph">${picOf(m)}</div><div><h3>${esc(m.name)}</h3><p class="muted">ID ${esc(m.sid)} · Class ${esc(m.cls)} · Roll ${esc(m.roll)}</p><p class="muted">${esc(deptOf(m))} › ${esc(m.learn || "")}</p><p><b>${!act ? "✗ Not an active member" : res && res.dup ? "⚠ Already marked present today" : "✓ Present: attendance marked for " + fdate(todayStr())}</b></p><small class="muted">Check that the photo matches the person.</small></div></div>`; };
const beep = ok => { try { const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.frequency.value = ok ? 880 : 220; o.connect(g); g.connect(a.destination); g.gain.setValueAtTime(.2, a.currentTime); o.start(); o.stop(a.currentTime + (ok ? .15 : .35)); } catch (e) {} };
let vParam = "", vTries = 0;
R.verify = pg => {
  const mm = /^([0-9A-Za-z_-]{6,20})~([A-Za-z0-9]{8,32})$/.exec(vParam);
  if (!authState.role || authState.role !== "p") { pg.innerHTML = `<header class="ph"><h2>Member card check</h2><p class="lead">Only panelists can check a member card. Please log in with your panelist account, then scan the card again.</p></header><a class="btn primary" href="#login">Log in</a>`; return; }
  if (!can("attendance")) { pg.innerHTML = `<header class="ph"><h2>Member card check</h2><p class="lead">You need the Attendance permission to check cards.</p></header>`; return; }
  if (!members().length && vTries < 12) { vTries++; pg.innerHTML = `<header class="ph"><h2>Member card check</h2><p class="lead">Checking the card…</p></header>`; setTimeout(() => { if (pg.classList.contains("active")) R.verify(pg); }, 700); return; } vTries = 0;
  const m = mm ? findByCode(mm[1], mm[2]) : null; const res = m && m.status === "approved" ? markPresent(m, "qr") : null; beep(!!res && !res.dup);
  pg.innerHTML = `<header class="ph"><h2>Member card check</h2></header>${scanCard(m, res, !m)}<div class="btns row"><a class="btn primary" href="#p-scan">Scan another card</a><a class="btn ghost" href="#p-attlist">Attendance list</a></div>`;
};
let scanStream = null, scanTimer = null;
const stopScan = () => { clearInterval(scanTimer); scanTimer = null; if (scanStream) { scanStream.getTracks().forEach(t => t.stop()); scanStream = null; } };
R["p-scan"] = pg => {
  const log = []; let last = "", lastAt = 0; const hasBD = "BarcodeDetector" in window;
  pg.innerHTML = `<header class="ph"><h2>Scan attendance</h2><p class="lead">Point the camera at the QR on a member's ID card. Attendance is marked for today and the member's photo is shown so you can check the face.</p></header>
  <div class="panel"><video id="sv" playsinline muted></video><div class="btns row"><button class="btn primary" id="sGo">Start camera</button><button class="btn ghost" id="sStop" hidden>Stop</button></div><p class="muted small" id="sNote">${hasBD ? "Camera access needs your permission." : "This browser cannot scan inside the site. Open your phone's Camera app and scan the card. It opens the check page."}</p></div>
  <div id="sRes"></div><div class="panel"><h3>Scanned in this session</h3><div id="sLog"><p class="muted small">Nothing yet.</p></div></div><a class="btn ghost" href="#p-attlist">${ic("list")} Attendance list</a>`;
  const handle = txt => { const x = /#v=([0-9A-Za-z_-]{6,20})~([A-Za-z0-9]{8,32})/.exec(txt || ""); if (!x || (txt === last && Date.now() - lastAt < 3000)) return; last = txt; lastAt = Date.now();
    const m = findByCode(x[1], x[2]), res = m && m.status === "approved" ? markPresent(m, "qr") : null; beep(!!res && !res.dup); $("#sRes").innerHTML = scanCard(m, res, !m);
    if (m && res) { log.unshift(`<p class="msg"><b>${esc(m.name)}</b> <span class="chip ${res.dup ? "" : "approved"}">${res.dup ? "already marked" : "present"}</span> <small class="muted">${new Date().toLocaleTimeString()}</small></p>`); $("#sLog").innerHTML = log.join(""); } };
  $("#sGo").onclick = async () => { if (!hasBD) return; try { scanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }); const v = $("#sv"); v.srcObject = scanStream; await v.play(); $("#sGo").hidden = true; $("#sStop").hidden = false; $("#sNote").textContent = "Scanning…";
    const det = new BarcodeDetector({ formats: ["qr_code"] }); scanTimer = setInterval(async () => { try { const c = await det.detect(v); if (c.length) handle(c[0].rawValue); } catch (e) {} }, 300); } catch (er) { $("#sNote").textContent = "Could not open the camera. Allow camera access and try again."; } };
  $("#sStop").onclick = () => { stopScan(); $("#sGo").hidden = false; $("#sStop").hidden = true; $("#sNote").textContent = "Stopped."; };
};

// ---------- profiles: edit, birth date, ID card ----------
let editM = false;
const _mProfile = R["m-profile"];
R["m-profile"] = pg => {
  _mProfile(pg); const m = curM(), me = pg.querySelector(".me");
  const dt = pg.querySelector("dl.kv"); if (dt) dt.insertAdjacentHTML("beforeend", `<dt>Birth date</dt><dd>${birthLabel(m.birth)}</dd>`);
  const soc = socialsHtml(m);
  const form = `<form id="meF" class="panel form"><h3>Edit my profile</h3><div class="two"><label>Mobile (WhatsApp)<input name="phone" type="tel" required value="${esc(m.phone)}"></label><label>Email<input name="email" type="email" required value="${esc(m.email)}"></label></div><label>Birth date<input name="birth" type="date" required value="${esc(m.birth || "")}" max="${todayStr()}"></label><label>Short bio<textarea name="bio" rows="3" maxlength="160">${esc(m.bio)}</textarea></label>${socInputs(m)}<div class="btns row"><button class="btn primary">Save</button><button type="button" class="btn ghost" id="meC">Cancel</button></div></form>`;
  const card = `<div class="panel"><h3>My QR code</h3>${m.qr ? '<div class="cpv"></div><div class="btns row"><button class="btn ghost sm" id="mqD">Download my QR (PNG)</button></div><p class="muted small">This QR marks your attendance. Do not share a picture of it with others.</p>' : '<p class="muted">Your QR code has not been made yet. Ask a panelist.</p>'}</div>`;
  me.insertAdjacentHTML("afterend", (m.birth ? "" : `<div class="panel warnp"><b>Add your birth date.</b> The club posts a birthday wish for you on your special day. <button class="btn primary sm" id="meB">Add it now</button></div>`) + (soc ? `<div class="socs center">${soc}</div>` : "") + (editM ? form : `<div class="btns row"><button class="btn ghost sm" id="meE">Edit my profile</button></div>`) + card + `<div id="memberApplicationsArea"></div>`);
  if (typeof renderApplicationArea === "function") renderApplicationArea(pg.querySelector("#memberApplicationsArea"), "member");
  const open = () => { editM = true; R["m-profile"](pg); }; if ($("#meE")) $("#meE").onclick = open; if ($("#meB")) $("#meB").onclick = open;
  if (editM) { $("#meC").onclick = () => { editM = false; R["m-profile"](pg); };
    $("#meF").onsubmit = e => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); if (!okBirth(d.birth)) return toast("Please enter a real birth date."); const L = members(), x = L.find(v => v.id === m.id);
      Object.assign(x, { phone: d.phone.trim().slice(0, 20), phone10: dg(d.phone), email: d.email.trim().toLowerCase().slice(0, 120), birth: d.birth, bio: (d.bio || "").trim().slice(0, 160), fb: cleanUrl(d.fb), ig: cleanUrl(d.ig), yt: cleanUrl(d.yt), tw: cleanUrl(d.tw) }); db.set("members", L); editM = false; toast("Profile saved"); R["m-profile"](pg); }; }
  if (m.qr && $(".cpv")) (async () => { const cv = await qrCanvas(m, 360); cv.className = "qrpv"; $(".cpv").appendChild(cv); $("#mqD").onclick = async () => dl(await blobOf(await qrCanvas(m)), qrFile(m)); })();
};
const _mHome = R["m-home"];
R["m-home"] = pg => { _mHome(pg); const m = curM(); if (!m) return; const bits = (m.birth && String(m.birth).slice(5) === todayStr().slice(5) ? `<div class="panel bday"><b>🎂 Happy Birthday, ${esc(m.name.split(" ")[0])}!</b><br>The whole SSACITC family wishes you a wonderful year ahead.</div>` : "") + (!m.birth ? `<div class="panel warnp"><b>Add your birth date.</b> The club posts a birthday wish on your special day. <a class="btn primary sm" href="#m-profile">Open my profile</a></div>` : ""); if (bits) pg.insertAdjacentHTML("afterbegin", bits); };

// ---------- admin: members & records, member profile ----------
dTab = "All";
const memTabs = cur => `<div class="tabs">${["All", ...Object.keys(CONFIG.depts)].map(d => `<button class="${d === cur ? "on" : ""}" data-t="${d}">${d}</button>`).join("")}</div>`;
let memQ = "";
const picOf = m => sImg(m.photo) ? `<img class="avatar-photo" loading="lazy" src="${esc(sImg(m.photo))}" alt="${esc(m.name)}">` : `<span class="ini">${esc(ini(m.name))}</span>`;
const avatar = m => `<span class="av sm">${picOf(m)}</span>`;
R["p-depts"] = pg => {
  const q = memQ.toLowerCase(), ms = members().filter(m => m.status === "approved" && (dTab === "All" || deptOf(m) === dTab) && (!q || `${m.name} ${m.sid} ${m.roll}`.toLowerCase().includes(q))).sort(byName);
  pg.innerHTML = `<header class="ph"><h2>Members &amp; records</h2><p class="lead">Every member with name, roll and ID. Open a member to see the full profile, performance and records.</p></header>${memTabs(dTab)}<label class="srch">${ic("search")}<input id="mQ" placeholder="Search name, ID or roll" value="${esc(memQ)}"></label>
  <h3 class="sh">Members (${ms.length})</h3>${ms.map(m => { const sc = perf(recsOf(m.id)); return `<button class="nrow" data-m="${m.id}">${avatar(m)}<span><b>${esc(m.name)}</b><small class="muted">Roll ${esc(m.roll)} · ID ${esc(m.sid)} · Class ${esc(m.cls)} · ${esc(deptOf(m))} · ${sc === null ? "no record" : sc + "%"}</small></span>${ic("arrow")}</button>`; }).join("") || '<p class="muted">No members found.</p>'}
  <form id="dF" class="panel form"><h3>Post a department update</h3><label>Title<input name="title" required maxlength="100"></label><label>Details<textarea name="desc" rows="3" required maxlength="800"></textarea></label><label>Send to<select name="to"><option value="All">All departments</option>${Object.keys(CONFIG.depts).map(d => `<option>${d}</option>`).join("")}</select></label><button class="btn primary">Post update</button></form>
  <h3 class="sh">Recent updates</h3>${db.get("dposts").reverse().slice(0, 10).map(x => postRow(x, x.by === authState.user.uid)).join("") || '<p class="muted">No updates yet.</p>'}`;
  $("#mQ").oninput = e => { memQ = e.target.value; R["p-depts"](pg); const i = $("#mQ"); i.focus(); i.setSelectionRange(99, 99); };
  pg.onclick = e => { const t = e.target.closest("[data-t]"), b = e.target.closest("[data-m]"), x = e.target.closest("[data-x]");
    if (t) { dTab = t.dataset.t; R["p-depts"](pg); } else if (b) { memId = b.dataset.m; go("p-member"); } else if (x && confirm("Delete this update?")) { db.set("dposts", db.get("dposts").filter(v => v.id !== x.dataset.x)); R["p-depts"](pg); } };
  $("#dF").onsubmit = e => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)), L = db.get("dposts"), p = curP(); L.push({ id: uid(), dept: d.to, title: d.title.trim(), desc: d.desc.trim(), by: p.id, byName: p.name, at: Date.now() }); db.set("dposts", L); toast("Posted"); R["p-depts"](pg); };
};
const _pMember = R["p-member"];
R["p-member"] = pg => {
  _pMember(pg); const m = members().find(x => x.id === memId); if (!m) return;
  const h = pg.querySelector("header.ph"), L = recsOf(m.id), age = m.birth ? Math.floor((Date.now() - new Date(m.birth + "T12:00:00")) / 31557600000) : null;
  const dsec = m.learn && m.learn !== deptOf(m) ? ` › ${esc(m.learn)}` : "";
  if (h) h.outerHTML = `<div class="me"><label class="av big">${sImg(m.photo) ? `<img src="${sImg(m.photo)}" alt="">` : ic("user")}</label><h3>${esc(m.name)}</h3><p><span class="chip">${esc(deptOf(m))}</span>${m.learn && m.learn !== deptOf(m) ? ` <span class="chip alt">${esc(m.learn)}</span>` : ""}</p>${socialsHtml(m) ? `<div class="socs center">${socialsHtml(m)}</div>` : ""}</div>`;
  const kv = pg.querySelector("dl.kv"); if (kv) kv.innerHTML = `<dt>Name</dt><dd>${esc(m.name)}</dd><dt>ID number</dt><dd>${esc(m.sid)}</dd><dt>Class / Roll</dt><dd>${esc(m.cls)} / ${esc(m.roll)}</dd><dt>Department</dt><dd>${esc(deptOf(m))}${dsec}</dd><dt>Mobile</dt><dd>${esc(m.phone)}</dd><dt>Email</dt><dd>${esc(m.email)}</dd><dt>Birth date</dt><dd>${birthLabel(m.birth)}${age !== null && age > 0 ? " (" + age + " years)" : ""}</dd><dt>Member since</dt><dd>${m.at ? new Date(m.at).toLocaleDateString("en-GB") : "—"}</dd>${m.bio ? `<dt>Bio</dt><dd>${esc(m.bio)}</dd>` : ""}`;
  const pm = perf(L), bar = `<div class="panel"><h3>Performance</h3><div class="bar"><i style="width:${pm || 0}%"></i></div><p class="muted small">${pm === null ? "No record yet." : pm + "% (from attendance, tests and tasks). Only panelists can change it."}</p></div>`;
  const rc = pg.querySelector("form#rcF"); if (rc) rc.insertAdjacentHTML("beforebegin", bar);
  if (can("members")) pg.insertAdjacentHTML("beforeend", `<div class="btns row"><button class="btn ghost sm" id="mvCard">${ic("scan")} QR code</button></div>`), $("#mvCard").onclick = () => { cSel = new Set([m.id]); go("p-cards"); };
};

// ---------- birthday posts ----------
let bdT; const bdSoon = () => { clearTimeout(bdT); bdT = setTimeout(birthdayCheck, 1800); };
function birthdayCheck() {
  if (!authState.user || !authState.role) return; const d = new Date(), md = String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"), yr = d.getFullYear();
  const list = authState.role === "p" ? (can("notice") ? members() : []) : members().filter(m => m.id === authState.user.uid), N = db.get("notices"), add = [];
  list.filter(m => m.status === "approved" && m.birth && String(m.birth).slice(5) === md).forEach(m => { const id = `bday_${yr}_${m.id}`; if (!N.some(n => n.id === id)) add.push({ id, title: `Happy Birthday, ${m.name}!`, desc: `Today is ${m.name.split(" ")[0]}'s birthday. From all of us at SSACITC: have a wonderful day and a great year ahead!`, by: "club", byName: "SSACITC", at: Date.now(), likes: [], comments: [], shares: 0, kind: "birthday", about: m.id }); });
  add.forEach(n => { cache.notices.push(n); setDoc(doc(fs, "notices", n.id), n).catch(() => {}); }); if (add.length) refresh();
}

// ---------- public panelist profiles + member/panelist applications ----------
const APP_TYPES = { panelist: "Apply for Panelist", higher_position: "Apply for Higher Position", leave: "Apply for Leave" };
const PANEL_POSTS = ["President","General Secretary","Vice President","Joint Secretary","Assistant Joint Secretary","Membership Secretary","Treasurer","Publication Secretary","Public Relation Secretary","Event Management Secretary","Sergeant at arms","Facilitator","Executive"];
const appSettingOpen = id => { const x=db.get("settings").find(v=>v.id===id); return !x || x.open !== false; };
const applicationStatus = st => st === "approved" ? "Approved" : st === "rejected" ? "Not approved" : "Pending review";
const currentApplications = () => db.get("applications").slice().sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
const panelById = id => committeeList().find(x=>x.id===id) || null;
const decisionPdf = app => {
  const w=window.open("","_blank"); if(!w) return toast("Allow pop-ups to open the decision PDF.");
  const decision=app.status === "approved" ? "APPROVED" : "NOT APPROVED";
  const request=app.type === "leave" ? `Leave from ${esc(app.leaveFrom||"—")} to ${esc(app.leaveTo||"—")}` : `Requested position: ${esc(app.requestedPost||"—")}`;
  const sig=app.adminSignatureData ? `<img class="sigimg" src="${app.adminSignatureData}" alt="Admin signature">` : `<div class="sigtext">${esc(app.reviewerName||"SSACITC Admin")}</div>`;
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SSACITC Application Decision</title><style>*{box-sizing:border-box}body{font:14px/1.65 Arial,sans-serif;color:#172033;margin:0;background:#eef2f8}.sheet{width:210mm;min-height:297mm;margin:20px auto;background:white;padding:18mm 19mm;box-shadow:0 8px 30px #0002}.head{text-align:center;border-bottom:2px solid #243d75;padding-bottom:14px}.head h1{font-size:20px;line-height:1.4;color:#152650;margin:0}.head p{font-size:12px;color:#52617d;margin:4px}.title{text-align:center;font-weight:800;font-size:19px;color:#172b59;margin:22px 0 10px}.status{text-align:center;padding:10px;border:2px solid ${app.status==="approved"?"#16834c":"#bd5664"};color:${app.status==="approved"?"#16834c":"#a43a4a"};font-weight:800;letter-spacing:2px}.intro{margin:22px 0}table{width:100%;border-collapse:collapse;margin:14px 0}th,td{border:1px solid #cbd3e2;padding:9px;text-align:left;vertical-align:top}th{width:34%;background:#f3f6fc}.sign{margin:70px 0 0 auto;width:250px;text-align:center}.sigimg{display:block;object-fit:contain;max-width:220px;max-height:75px;margin:0 auto 5px}.sigtext{font-family:Georgia,serif;font-style:italic;font-size:25px;color:#18366a;margin:0 auto 8px}.line{border-top:1px solid #28344d;padding-top:7px}.foot{text-align:center;color:#68758b;border-top:1px solid #d5dbe7;margin-top:45px;padding-top:14px;font-size:11px}@page{size:A4;margin:0}.toolbar{max-width:800px;margin:16px auto;display:flex;justify-content:flex-end}.toolbar button{padding:10px 16px;background:#172d5b;color:white;border:0;border-radius:8px;font-weight:700;cursor:pointer}@media print{body{background:white}.toolbar{display:none}.sheet{margin:0;box-shadow:none;width:210mm;min-height:297mm}}@media screen and (max-width:800px){.sheet{width:100%;min-height:0;padding:25px 18px;margin:0}}</style></head><body><div class="toolbar"><button id="printDecision">Print / Save as PDF</button></div><main class="sheet"><header class="head"><h1>Safiuddin Sarker Academy and College<br>Information and Technology Club</h1><p>SSACITC · Official Application Decision</p></header><div class="title">APPLICATION DECISION LETTER</div><div class="status">${decision}</div><p class="intro">This is to confirm the decision on the application submitted to the Safiuddin Sarker Academy and College Information and Technology Club.</p><table><tr><th>Application type</th><td>${esc(APP_TYPES[app.type]||app.type)}</td></tr><tr><th>Applicant</th><td>${esc(app.applicantName||"—")}</td></tr><tr><th>Applicant email</th><td>${esc(app.applicantEmail||"—")}</td></tr><tr><th>Current position</th><td>${esc(app.currentPost||"Member")}</td></tr><tr><th>Request</th><td>${request}</td></tr><tr><th>Reason</th><td>${esc(app.reason||"—")}</td></tr><tr><th>Decision note</th><td>${esc(app.decisionNote||"—")}</td></tr><tr><th>Submitted</th><td>${new Date(app.createdAt||Date.now()).toLocaleString("en-GB")}</td></tr><tr><th>Decision date</th><td>${app.reviewedAt?new Date(app.reviewedAt).toLocaleString("en-GB"):"—"}</td></tr><tr><th>Application ID</th><td>${esc(app.id)}</td></tr></table><p>${app.status==="approved"?"The application has been approved by the club administration. Please follow any instructions shared by the committee.":"The application was reviewed by the club administration. Please contact the committee if you need clarification."}</p><div class="sign">${sig}<div class="line"><b>${esc(app.reviewerName||"SSACITC Admin")}</b><br>Admin / Authorised Representative<br>SSACITC</div></div><div class="foot">Safiuddin Sarker Academy and College Information and Technology Club · Official digital decision record</div></main></body></html>`);
  w.document.close(); w.document.getElementById("printDecision").addEventListener("click",()=>w.print());
};

const renderApplicationArea = (container, role) => {
  if(!container) return;
  const cfg = role === "member" ? appSettingOpen("panelistApplications") : true;
  const higher = role === "panelist" && !authState.admin && appSettingOpen("higherPositionApplications");
  const leave = role === "panelist" && !authState.admin;
  const mine=currentApplications().filter(a=>a.applicantUid===authState.user.uid);
  container.innerHTML = `<div class="panel"><h3>Applications &amp; requests</h3><p class="muted small">Submit requests digitally and follow the Admin's decision here. Approved decisions can be printed or saved as PDF.</p>
    <div class="app-actions">${role==="member" ? (cfg ? '<button class="btn primary" id="applyPanelist">Apply for Panelist</button>' : '<span class="chip off">Panelist applications are closed</span>') : ''}${higher ? '<button class="btn primary" id="applyHigher">Apply for Higher Positions</button>' : ''}${leave ? '<button class="btn ghost" id="applyLeave">Apply for Leave SSACITC</button>' : ''}</div>
    <div id="applicationComposer"></div>
    <div class="line"></div><h3>My submitted applications (${mine.length})</h3>
    ${mine.length ? mine.map(a=>`<article class="application-card"><div class="row2"><b>${esc(APP_TYPES[a.type]||a.type)}</b><span class="status ${esc(a.status)}">${applicationStatus(a.status)}</span></div><p class="muted small">${new Date(a.createdAt||Date.now()).toLocaleString("en-GB")} · ${a.requestedPost?`Requested: ${esc(a.requestedPost)}`:a.type==="leave"?`${esc(a.leaveFrom||"")} – ${esc(a.leaveTo||"")}`:""}</p>${a.status!=="pending"?`<button class="btn ghost sm" data-decision-pdf="${esc(a.id)}">Download signed decision PDF</button>`:'<span class="muted small">Waiting for Admin review.</span>'}</article>`).join("") : '<p class="muted small">You have not submitted an application yet.</p>'}
  </div>`;
  const open=(type)=>drawApplicationForm(container.querySelector("#applicationComposer"),type,role);
  if(container.querySelector("#applyPanelist")) container.querySelector("#applyPanelist").onclick=()=>open("panelist");
  if(container.querySelector("#applyHigher")) container.querySelector("#applyHigher").onclick=()=>open("higher_position");
  if(container.querySelector("#applyLeave")) container.querySelector("#applyLeave").onclick=()=>open("leave");
  container.querySelectorAll("[data-decision-pdf]").forEach(b=>b.onclick=()=>{const a=mine.find(x=>x.id===b.dataset.decisionPdf);if(a)decisionPdf(a);});
};

const drawApplicationForm = (target,type,role) => {
  if(!target) return;
  const p=role==="panelist"?curP():curM();
  const requestType=type==="leave"?"Leave from SSACITC":type==="higher_position"?"Higher position request":"Panelist application";
  target.innerHTML=`<form id="applicationForm" class="application-card form"><h3>${requestType}</h3>
    ${type!=="leave"?`<label>${type==="panelist"?"Position you want to apply for":"Position you want to move to"}<select name="requestedPost" required><option value="">Select a position</option>${PANEL_POSTS.map(x=>`<option>${esc(x)}</option>`).join("")}</select></label><label>Skills<textarea name="skills" rows="3" maxlength="600" required placeholder="Mention your relevant skills"></textarea></label><label>Your work and contribution plan<textarea name="contribution" rows="3" maxlength="700" required placeholder="What have you done, and what will you contribute?"></textarea></label><label>Supporting document / work sample (image)<input name="evidence" type="file" accept="image/*" required></label><small class="muted">Upload one clear image of your work, certificate or other supporting evidence. Keep it under 700 KB after compression.</small>`:`<div class="two"><label>Leave from<input name="leaveFrom" type="date" required></label><label>Leave until<input name="leaveTo" type="date" required></label></div>`}
    <label>Reason for application<textarea name="reason" rows="4" maxlength="1200" required placeholder="Write your reason clearly"></textarea></label>
    <div class="app-actions"><button class="btn primary">Submit application</button><button class="btn ghost" type="button" id="cancelApplication">Cancel</button></div><p id="appMsg" class="muted small"></p></form>`;
  const form=target.querySelector("#applicationForm");
  form.querySelector("#cancelApplication").onclick=()=>{target.innerHTML="";};
  form.onsubmit=async e=>{
    e.preventDefault(); const f=e.currentTarget, d=Object.fromEntries(new FormData(f));
    if(!authState.user||!authState.role) return toast("Please log in again.");
    if(type!=="leave"&&!PANEL_POSTS.includes(d.requestedPost)) return toast("Choose a valid position.");
    if(type==="leave" && d.leaveFrom>d.leaveTo) return toast("Leave end date must not be before start date.");
    const email=(role==="panelist"?(p.email||authState.user.email):(p.email||authState.user.email)||"").trim().toLowerCase();
    if(!email || !email.includes("@")) return toast("Add a valid email address to your profile first.");
    let evidenceData="", evidenceName="";
    const file=f.querySelector('[name="evidence"]')?.files?.[0];
    if(file){if(!file.type.startsWith("image/"))return toast("Only image files are accepted.");try{evidenceData=await imgPng(file,720);evidenceName=file.name.slice(0,100);if(evidenceData.length>420000)return toast("Image is still too large. Choose a smaller image.");}catch(err){return toast("Could not read this image.");}}
    const appId="app_"+uid();
    const data={id:appId,type,applicantUid:authState.user.uid,applicantRole:role,applicantName:p.name,applicantEmail:email,authEmail:(authState.user.email||"").toLowerCase(),currentPost:role==="panelist"?p.post:"Member",committeeId:role==="panelist"?authState.me.cid||"":"",requestedPost:type==="leave"?"":String(d.requestedPost||""),skills:String(d.skills||"").trim(),contribution:String(d.contribution||"").trim(),reason:String(d.reason||"").trim(),leaveFrom:String(d.leaveFrom||""),leaveTo:String(d.leaveTo||""),evidenceData,evidenceName,status:"pending",createdAt:Date.now()};
    const submit=f.querySelector('button[type="submit"],button:not([type])'); if(submit)submit.disabled=true;
    try{await setDoc(doc(fs,"applications",appId),data);cache.applications=[data,...db.get("applications").filter(x=>x.id!==appId)];if(role==="member"||role==="panelist")await addDoc(collection(fs,"notifs"),{to:"p",type:"application",text:`${p.name} submitted a ${APP_TYPES[type]} request.`,at:Date.now(),read:false}).catch(()=>{});toast("Application submitted to Admin.");renderApplicationArea(target.parentElement.parentElement,role);}
    catch(err){console.error(err);if(submit)submit.disabled=false;const m=target.querySelector("#appMsg");if(m)m.textContent=err.code==="permission-denied"?"The database rules do not allow this application yet. Ask the Admin to publish the updated firestore.rules file.":"Could not submit. Check your internet connection and try again.";}
  };
};

const renderAdminApplicationSettings = container => {
  const draw=()=>{container.innerHTML=`<div class="panel"><div class="row2"><h3>Application controls</h3><a class="btn ghost sm" href="#p-applications">Open Admin application inbox</a></div><div class="row2"><span><b>Apply for Panelist</b><small class="muted">Allow members to apply for a panel position.</small></span><button class="btn ${appSettingOpen("panelistApplications")?"primary":"ghost"} sm" id="togglePanelistApply">${appSettingOpen("panelistApplications")?"OPEN":"CLOSED"}</button></div><div class="row2"><span><b>Apply for Higher Positions</b><small class="muted">Allow current panelists to request a position upgrade.</small></span><button class="btn ${appSettingOpen("higherPositionApplications")?"primary":"ghost"} sm" id="toggleHigherApply">${appSettingOpen("higherPositionApplications")?"OPEN":"CLOSED"}</button></div></div>`;
    for(const [id,key] of [["togglePanelistApply","panelistApplications"],["toggleHigherApply","higherPositionApplications"]]){const b=container.querySelector("#"+id);b.onclick=async()=>{const open=!appSettingOpen(key),item={id:key,open,updatedAt:Date.now(),updatedBy:authState.user.email};try{await setDoc(doc(fs,"settings",key),item,{merge:true});cache.settings=[...db.get("settings").filter(x=>x.id!==key),item];draw();toast(`${key===`panelistApplications`?"Panelist":"Higher position"} applications ${open?"opened":"closed"}.`);}catch(e){fail(e);}};}
  };draw();
};

let applicationTab="all";
R["p-applications"] = pg => {
  if(!authState.admin){pg.innerHTML='<p class="muted">Admin access required.</p>';return;}
  const all=currentApplications(), shown=applicationTab==="all"?all:all.filter(a=>a.type===applicationTab),sig=db.get("privateSettings").find(x=>x.id==="approvalSignature");
  pg.innerHTML=`<header class="ph"><h2>Applications inbox</h2><p class="lead">Review panelist applications, higher-position requests and leave applications. Only Admin can approve, reject or update a role.</p></header>
    <div class="panel"><h3>Decision signature</h3><p class="muted small">Upload the Admin's signature image once. It will be included in approved/rejected decision PDFs sent to applicants.</p>${sig?.data?`<img class="application-evidence" src="${sig.data}" alt="Saved Admin signature">`:"<p class='muted small'>No signature image saved. Decision PDFs will show the Admin's typed name.</p>"}<label class="file">Choose signature image<input id="adminSigFile" type="file" accept="image/*" hidden></label><div class="btns row"><button class="btn ghost sm" id="saveAdminSig">Save signature</button><button class="btn ghost sm" id="removeAdminSig">Remove signature</button></div><p id="sigMsg" class="muted small"></p></div>
    <div class="tabs application-tabs"><button data-app-tab="all" class="${applicationTab==="all"?"on":""}">All (${all.length})</button><button data-app-tab="panelist" class="${applicationTab==="panelist"?"on":""}">Panelist (${all.filter(a=>a.type==="panelist").length})</button><button data-app-tab="higher_position" class="${applicationTab==="higher_position"?"on":""}">Higher positions (${all.filter(a=>a.type==="higher_position").length})</button><button data-app-tab="leave" class="${applicationTab==="leave"?"on":""}">Leave (${all.filter(a=>a.type==="leave").length})</button></div>
    ${shown.length?shown.map(a=>`<article class="application-card" data-app-id="${esc(a.id)}"><div class="row2"><b>${esc(a.applicantName)}</b><span class="status ${esc(a.status)}">${applicationStatus(a.status)}</span></div><p class="muted small">${esc(APP_TYPES[a.type]||a.type)} · ${esc(a.applicantRole)} · ${new Date(a.createdAt||Date.now()).toLocaleString("en-GB")}</p><p class="small"><b>Current:</b> ${esc(a.currentPost||"Member")} ${a.requestedPost?` · <b>Requested:</b> ${esc(a.requestedPost)}`:""}</p>${a.type==="leave"?`<p class="small"><b>Leave:</b> ${esc(a.leaveFrom||"—")} to ${esc(a.leaveTo||"—")}</p>`:""}<p class="small"><b>Reason:</b> ${esc(a.reason||"—")}</p>${a.skills?`<p class="small"><b>Skills:</b> ${esc(a.skills)}</p>`:""}${a.contribution?`<p class="small"><b>Work / contribution:</b> ${esc(a.contribution)}</p>`:""}${a.evidenceData?`<a href="${a.evidenceData}" target="_blank" rel="noopener"><img class="application-evidence" src="${a.evidenceData}" alt="Application evidence"></a>`:""}<p class="muted small">${esc(a.applicantEmail||"")} · Application ID: ${esc(a.id)}</p>${a.status==="pending"?`<label>Decision note<textarea data-decision-note rows="2" maxlength="500" placeholder="Optional message to the applicant"></textarea></label><div class="app-actions"><button class="btn primary" data-review="approve">Approve</button><button class="btn ghost" data-review="reject">Reject</button></div>`:`<p class="muted small">Reviewed by ${esc(a.reviewerName||"Admin")} · ${a.reviewedAt?new Date(a.reviewedAt).toLocaleString("en-GB"):"—"}</p><button class="btn ghost sm" data-admin-pdf>Open decision PDF</button>`}</article>`).join(""):'<div class="panel"><p class="muted">No applications in this section.</p></div>'}`;
  pg.querySelectorAll("[data-app-tab]").forEach(b=>b.onclick=()=>{applicationTab=b.dataset.appTab;R["p-applications"](pg);});
  const sigInput=pg.querySelector("#adminSigFile");let sigData="";
  sigInput.onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{sigData=await imgPng(f,420);pg.querySelector("#sigMsg").textContent="Signature image ready. Click Save signature.";}catch(err){toast("Could not load signature image.");}};
  pg.querySelector("#saveAdminSig").onclick=async()=>{if(!sigData)return toast("Choose a signature image first.");try{const item={id:"approvalSignature",data:sigData,updatedAt:Date.now()};if(sigData.length>200000)return toast("Signature image is too large. Choose a smaller image.");await setDoc(doc(fs,"privateSettings","approvalSignature"),item,{merge:true});cache.privateSettings=[...db.get("privateSettings").filter(x=>x.id!==item.id),item];toast("Admin signature saved.");R["p-applications"](pg);}catch(e){fail(e);}};
  pg.querySelector("#removeAdminSig").onclick=async()=>{try{await deleteDoc(doc(fs,"privateSettings","approvalSignature"));cache.privateSettings=db.get("privateSettings").filter(x=>x.id!=="approvalSignature");toast("Signature removed.");R["p-applications"](pg);}catch(e){fail(e);}};
  pg.querySelectorAll("[data-review]").forEach(b=>b.onclick=async()=>{
    const card=b.closest("[data-app-id]"),app=all.find(x=>x.id===card.dataset.appId);if(!app||app.status!=="pending")return;
    const approved=b.dataset.review==="approve";if(!confirm(`${approved?"Approve":"Reject"} this application?`))return;
    const note=card.querySelector("[data-decision-note]")?.value.trim()||"",signature=db.get("privateSettings").find(x=>x.id==="approvalSignature")?.data||"";
    const appRef=doc(fs,"applications",app.id), batch=writeBatch(fs), now=Date.now();
    const update={status:approved?"approved":"rejected",reviewedAt:now,reviewedBy:authState.user.uid,reviewerName:authState.me?.name||"SSACITC Admin",reviewerEmail:authState.user.email||"",decisionNote:note,adminSignatureData:signature};
    let committeeUpdate=null,staffUpdate=null;
    try{
      if(approved&&app.type==="panelist"){
        if(!app.applicantEmail||!app.applicantEmail.includes("@"))throw new Error("Applicant needs a valid email address before approval.");
        const C=committeeList(),cid="p_"+app.id,pid="SSAC-P"+String(C.length+1).padStart(2,"0"), member=members().find(m=>m.id===app.applicantUid)||{};
        committeeUpdate={id:cid,pid,name:app.applicantName,post:app.requestedPost,group:"organizer",old:false,pop:false,email:app.applicantEmail,phone:member.phone||"",photo:member.photo||"",fb:member.fb||"",ig:member.ig||"",yt:member.yt||"",tw:member.tw||"",bio:app.contribution||"",contribution:app.contribution||"",skills:app.skills||"",approvedAt:now};
        const loginEmail=(app.authEmail||app.applicantEmail).toLowerCase();
        staffUpdate={id:loginEmail,email:loginEmail,uid:app.applicantUid,cid,perms:PERM_DEF[app.requestedPost]||[]};
        batch.set(doc(fs,"committee",cid),committeeUpdate);batch.set(doc(fs,"staff",staffUpdate.id),staffUpdate);update.committeeId=cid;update.assignedPost=app.requestedPost;
      }
      if(approved&&app.type==="higher_position"){
        const c=panelById(app.committeeId);if(!c)throw new Error("Panelist profile no longer exists. Check the Community page.");
        committeeUpdate={...c,post:app.requestedPost,contribution:app.contribution||c.contribution||"",skills:app.skills||c.skills||"",bio:app.contribution||c.bio||""};
        const loginEmail=(app.authEmail||app.applicantEmail).toLowerCase();
        staffUpdate={id:loginEmail,email:loginEmail,uid:app.applicantUid,cid:c.id,perms:PERM_DEF[app.requestedPost]||[]};
        batch.set(doc(fs,"committee",c.id),committeeUpdate,{merge:true});batch.set(doc(fs,"staff",staffUpdate.id),staffUpdate,{merge:true});update.assignedPost=app.requestedPost;update.committeeId=c.id;
      }
      if(approved&&app.type==="leave"){
        const c=panelById(app.committeeId);if(!c)throw new Error("Panelist profile no longer exists.");
        batch.set(doc(fs,"committee",c.id),{onLeave:true,leaveFrom:app.leaveFrom,leaveTo:app.leaveTo,leaveApplicationId:app.id},{merge:true});
        update.committeeId=c.id;
      }
      batch.set(appRef,update,{merge:true});await batch.commit();
      const changed={...app,...update};cache.applications=cache.applications.map(x=>x.id===app.id?changed:x);await addDoc(collection(fs,"notifs"),{to:app.applicantUid,type:"application_decision",text:`Your ${APP_TYPES[app.type]} request was ${approved?"approved":"not approved"}. Sign in to download the decision PDF.`,at:now,read:false}).catch(()=>{});
      toast(approved?"Application approved. Decision recorded.":"Application rejected. Decision recorded.");R["p-applications"](pg);
    }catch(err){console.error(err);toast(err.message||"Could not save the decision. Check the Firestore rules and try again.");}
  });
  pg.querySelectorAll("[data-admin-pdf]").forEach(b=>b.onclick=()=>{const app=all.find(x=>x.id===b.closest("[data-app-id]").dataset.appId);if(app)decisionPdf(app);});
};

R["panel-profile"] = pg => {
  const person=panelById(panelProfileId);
  if(!person){pg.innerHTML=`<header class="ph"><h2>Panelist profile</h2></header><p class="muted">Choose a person from a panel page.</p><a class="btn ghost" href="#organizing">Back to panels</a>`;return;}
  const duty=ROLE[person.post]||"This panelist supports SSACITC activities and helps the club community grow.";
  pg.innerHTML=`<header class="ph"><a class="lnk" href="#${grp(person)==="teacher"?"teachers":grp(person)==="executive"?"executive":"organizing"}">← Back to ${GNAME[grp(person)]} panel</a></header><div class="panel-profile-hero">${person.photo?`<img class="panel-person-photo" src="${esc(sImg(person.photo))}" alt="${esc(person.name)}">`:`<div class="panel-person-photo flex items-center justify-center text-5xl" style="background:#17264b;color:#7bdcec">${esc(ini(person.name))}</div>`}<h2>${esc(person.name)}</h2><span class="chip">${esc(person.post)}</span>${person.term?`<p class="muted small">${esc(person.term)}</p>`:""}<p class="muted small">${esc(GNAME[grp(person)])}${person.old?" · Previous panel":" · SSACITC"}</p></div>
    <div class="panel"><h3>Role &amp; responsibilities</h3><p class="muted">${esc(duty)}</p>${dutyHtml(person)}</div>
    <div class="panel"><h3>Work &amp; contribution to SSACITC</h3><p class="muted">${esc(person.contribution||person.bio||"This profile has not added a contribution statement yet.")}</p>${person.skills?`<h3 class="mt-4">Skills</h3><p class="muted">${esc(person.skills)}</p>`:""}</div>
    <div class="panel"><h3>Contact</h3><dl class="kv"><dt>Email</dt><dd>${person.email?`<a class="lnk" href="mailto:${esc(person.email)}">${esc(person.email)}</a>`:"Not provided"}</dd><dt>Mobile</dt><dd>${person.phone?`<a class="lnk" href="tel:${esc(person.phone.replace(/[^+0-9]/g,""))}">${esc(person.phone)}</a>`:"Not provided"}</dd></dl>${socialsHtml(person)?`<div class="socs">${socialsHtml(person)}</div>`:'<p class="muted small">Social media usernames have not been added to this profile.</p>'}</div>`;
};

const PGP = { "p-applications": ["all"], "p-post": ["notice"], "p-requests": ["members"], "p-roster": ["members"], "p-members": ["members"], "p-attend": ["attendance"], "p-fees": ["fee"], "p-rank": ["ranking"], "p-qa": ["qa"], "p-videos": ["videos"], "p-projects": ["projects"], "p-gallery": ["gallery"], "p-cards": ["members"], "p-scan": ["attendance"], "p-depts": ["members", "progress", "attendance", "fee"], "p-member": ["members", "progress", "attendance", "fee"] };
const PTABS = [["p-home", "Home"], ["p-applications", "Applications", "admin"], ["p-events", "Upcoming events", "admin"], ["p-post", "Notice & Post", ["notice"]], ["p-feed", "Feed"], ["p-requests", "Requests", ["members"]], ["p-attend", "Attendance", ["attendance"]], ["p-scan", "Scan attendance", ["attendance"]], ["p-attlist", "Attendance list"], ["p-fees", "Fees", ["fee"]], ["p-depts", "Members & records", PGP["p-depts"]], ["p-rank", "Ranking", ["ranking"]], ["p-qa", "Questions", ["qa"]], ["p-videos", "Videos", ["videos"]], ["p-projects", "Projects", ["projects"]], ["p-gallery", "Gallery", ["gallery"]], ["p-roster", "Add members", ["members"]], ["p-members", "All members", ["members"]], ["p-cards", "Member QR codes", ["members"]], ["p-committee", "Community", "admin"], ["p-record", "My record"], ["p-me", "My profile"], ["p-about", "About SSACITC"]];

// ---------- menu, router, back button ----------
$("#menuBtn").onclick = () => { const o = $("#nav").classList.toggle("open"); $("#navScrim").classList.toggle("on",o); document.body.classList.toggle("nav-open",o); $("#menuBtn").setAttribute("aria-expanded", o); };
const pages = $$("main>section"), stack = [];
const tabs = { m: [["m-home", "Home"], ["m-attend", "Attendance"], ["m-attlist", "Attendance list"], ["m-fees", "Fees"], ["m-dept", "Department"], ["m-record", "My record"], ["m-feed", "Feed"], ["m-notices", "Notices"], ["m-profile", "Profile"], ["m-about", "About SSACITC"]] };
const menuFor = r => r === "m" ? tabs.m : PTABS.filter(t => !t[2] || (t[2] === "admin" ? authState.admin : t[2].some(can)));
const bn = [["m-home", "home", "Home"], ["m-attend", "check", "Attend"], ["m-fees", "cash", "Fees"], ["m-feed", "feed", "Feed"], ["m-profile", "user", "Profile"]];
function route() {
  let id = decodeURIComponent(location.hash.slice(1)) || "home"; const s = session(); if (id === "committee") id = "organizing"; if (/^v=/.test(id)) { vParam = id.slice(2); id = "verify"; } stopScan();
  if (/^[mp]-/.test(id) && (!s || s.role !== id[0])) return go(s ? s.role + "-home" : "login");
  if ((id === "p-committee" || id === "p-applications" || id === "p-events") && !authState.admin) return go(s ? "p-home" : "login");
  if (PGP[id] && !PGP[id].some(can)) return go("p-home");
  const pg = pages.find(p => p.id === id) || pages[0]; id = pg.id;
  if (stack[stack.length - 1] !== id) stack.push(id);
  const app = /^[mp]-/.test(id); document.body.classList.toggle("app", app);
  pages.forEach(p => p.classList.toggle("active", p === pg));
  if (R[id]) R[id](pg);
  paintAll();
  $$(".trace>*,.people>*,.projs>*,.mosaic>*,.steps>*,.post,.panel", pg).forEach((el, i) => el.style.setProperty("--i", i));
  $("#backBtn").hidden = ["home", "m-home", "p-home"].includes(id);
  $("#bnav").innerHTML = app && s.role === "m" ? bn.map(b => `<a href="#${b[0]}" class="${b[0] === id ? "on" : ""}">${ic(b[1])}<span>${b[2]}</span></a>`).join("") : "";
  const pend = members().filter(m => m.status === "pending").length;
  $("#kebab").hidden = !app; $("#kmenu").hidden = true;
  if (app) $("#kmenu").innerHTML = menuFor(s.role).map(b => `<a href="#${b[0]}" class="${b[0] === id ? "on" : ""}">${b[1]}${b[0] === "p-requests" && pend ? `<b>${pend}</b>` : ""}</a>`).join("") + `<button id="kout">Log out</button>`;
  $("#acts").innerHTML = s ? `<a href="#${s.role}-home">My account</a>` : (regOpen() ? `<a href="#joinus">Join SSACITC</a>` : "") + `<a href="#login">Log in</a>`;
  const topLogin = $("#topLogin"); if (topLogin) { topLogin.href = s ? `#${s.role}-home` : "#login"; topLogin.textContent = s ? "My account" : "Log in"; }
  $$("#nav a").forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + id));
  $("#dd").classList.remove("open"); $("#ddb").setAttribute("aria-expanded", "false");
  $("#ddb").classList.toggle("on", ["teachers", "executive", "organizing"].includes(id));
  $("#nav").classList.remove("open"); $("#navScrim").classList.remove("on"); document.body.classList.remove("nav-open"); $("#menuBtn").setAttribute("aria-expanded","false"); window.scrollTo(0, 0);
}
$("#backBtn").onclick = () => { stack.pop(); const s = session(); go(stack.pop() || (s ? s.role + "-home" : "home")); };
$("#ddb").onclick = e => { e.stopPropagation(); const o = $("#dd").classList.toggle("open"); $("#ddb").setAttribute("aria-expanded", o); };
$("#kebab").onclick = e => { e.stopPropagation(); const k = $("#kmenu"); k.hidden = !k.hidden; };
$("#kmenu").onclick = e => { if (e.target.id === "kout") logout(); };
document.addEventListener("click", e => { $("#kmenu").hidden = true; if (!e.target.closest("#dd")) { $("#dd").classList.remove("open"); $("#ddb").setAttribute("aria-expanded", "false"); } });
addEventListener("hashchange", () => { if (authState.ready) route(); });

// ---------- live data + sign-in state ----------
let unsubs = [];
const sub = (k, q) => unsubs.push(onSnapshot(q, snap => { cache[k] = snap.docs.map(d => ({ ...d.data(), id: d.id })); if (k === "members" || k === "notices") bdSoon(); refresh(); }, e => console.warn(k, e.code)));
const subStaff = () => { sub("members", collection(fs, "members")); if (can("members")) sub("roster", collection(fs, "roster")); sub("notices", collection(fs, "notices")); sub("formal", collection(fs, "formal")); sub("notifs", query(collection(fs, "notifs"), where("to", "==", "p"))); sub("records", collection(fs, "records")); sub("dposts", collection(fs, "dposts")); sub("attlist", collection(fs, "attlist")); sub("feeitems", collection(fs, "feeitems")); if (authState.admin) { sub("applications", collection(fs, "applications")); sub("privateSettings", collection(fs, "privateSettings")); } if (can("qa")) sub("qall", collection(fs, "questions")); };
PUB.forEach(k => onSnapshot(k === "qa" ? query(collection(fs, "questions"), where("answered", "==", true)) : collection(fs, k), snap => { cache[k] = snap.docs.map(d => ({ ...d.data(), id: d.id })); if (k === "settings") { const a = $("main>section.active"); if (a && a.id === "register") R.register(a); } refresh(); }, e => console.warn(k, e.code)));
const LIVE = ["home", "teachers", "executive", "organizing", "panel-profile", "gallery", "p-home", "m-home", "m-profile", "m-feed", "p-feed", "m-notices", "notices", "p-requests", "p-roster", "p-members", "p-me", "ranking", "m-dept", "m-record", "p-depts", "p-member", "p-record", "contact", "projects", "p-qa", "m-attend", "m-fees", "m-attlist", "p-attlist", "p-videos", "p-projects", "p-applications", "joinus"];
function refresh(full) {
  if (!authState.ready || authBusy) return;
  paintAll();
  const pg = pages.find(p => p.classList.contains("active")); if (!pg || pg.id === "register") return;
  const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && pg.contains(a)) return;
  if (full) return route();
  if (LIVE.includes(pg.id) && R[pg.id]) R[pg.id](pg);
}
onAuthStateChanged(auth, async user => {
  unsubs.forEach(u => u()); unsubs = []; PRIV.forEach(k => cache[k] = []);
  Object.assign(authState, { ready: true, user, role: null, me: null, ref: null, admin: false, pending: null, unmapped: false, settled: false, perms: [] });
  document.body.classList.add("ready");
  pages.forEach(p => { if (/^[mp]-/.test(p.id)) { p.innerHTML = ""; p.onclick = p.onsubmit = null; } });
  if (user) {
    const em = (user.email || "").toLowerCase();
    try {
      const st = em && em !== CONFIG.adminEmail ? await getDoc(doc(fs, "staff", em)).catch(() => null) : null;
      const uidBoundStaff = !!(st && st.exists() && st.data().uid === user.uid);
      if ((em === CONFIG.adminEmail || (st && st.exists() && !uidBoundStaff)) && !user.emailVerified) { sendEmailVerification(user).catch(() => {}); authState.pending = "verify"; authState.settled = true; }
      else if (em === CONFIG.adminEmail) {
        Object.assign(authState, { role: "p", admin: true, ref: doc(fs, "staff", em), me: { name: "Admin", post: "Admin", pid: "ADMIN" } });
        unsubs.push(onSnapshot(authState.ref, s => { authState.me = { name: "Admin", post: "Admin", pid: "ADMIN", ...(s.exists() ? s.data() : {}) }; refresh(); }));
        subStaff(); sub("staff", collection(fs, "staff")); authState.settled = true;
      } else if (st && st.exists()) {
        const cid = st.data().cid; authState.role = "p"; authState.perms = st.data().perms || []; authState.ref = doc(fs, "committee", cid);
        unsubs.push(onSnapshot(st.ref, x => { const pm = (x.data() || {}).perms || []; if (JSON.stringify(pm) !== JSON.stringify(authState.perms)) { authState.perms = pm; refresh(true); } }));
        const c = await getDoc(authState.ref); authState.me = { ...(c.exists() ? c.data() : { name: em, post: "Panelist" }), cid };
        unsubs.push(onSnapshot(authState.ref, s => { if (s.exists()) { authState.me = { ...s.data(), cid }; refresh(); } }));
        subStaff(); sub("applications", query(collection(fs, "applications"), where("applicantUid", "==", user.uid))); authState.settled = true;
      } else {
        let upgradeWatcherStarted = false;
        unsubs.push(onSnapshot(doc(fs, "members", user.uid), s => {
          const m = s.exists() ? { ...s.data(), id: s.id } : null, was = authState.role;
          cache.members = m ? [m] : [];
          // Once Admin promotes this same UID to panelist, keep the panelist role
          // even while the member document listener continues receiving updates.
          const alreadyPanelist = authState.role === "p" && !!authState.me?.cid;
          authState.unmapped = !m; authState.pending = alreadyPanelist ? null : (m && m.status !== "approved" ? m.status : null);
          if (!alreadyPanelist) { authState.role = m && m.status === "approved" ? "m" : null; authState.me = m; }
          authState.settled = true;
          if (authState.role === "m" && was !== "m") { sub("applications", query(collection(fs, "applications"), where("applicantUid", "==", user.uid))); sub("notices", collection(fs, "notices")); sub("formal", collection(fs, "formal")); sub("notifs", query(collection(fs, "notifs"), where("to", "==", user.uid))); sub("dposts", collection(fs, "dposts")); sub("attlist", collection(fs, "attlist")); sub("feeitems", collection(fs, "feeitems")); sub("records", query(collection(fs, "records"), where("sid", "==", user.uid))); }
          if (authState.role === "m" && !upgradeWatcherStarted && em) {
            upgradeWatcherStarted = true;
            const staffRef = doc(fs, "staff", em);
            unsubs.push(onSnapshot(staffRef, async staffSnap => {
              if (!staffSnap.exists() || staffSnap.data().uid !== user.uid || authState.user?.uid !== user.uid) return;
              const stData=staffSnap.data(), cRef=doc(fs,"committee",stData.cid), cSnap=await getDoc(cRef);
              if (!cSnap.exists()) return;
              authState.role="p"; authState.pending=null; authState.admin=false; authState.perms=stData.perms||[]; authState.ref=cRef; authState.me={...cSnap.data(),cid:stData.cid};
              subStaff(); toast("Your panelist application was approved. Your panelist access is now active."); refresh(true);
            }, err=>console.warn("staff upgrade watcher",err.code)));
          }
          refresh(was !== authState.role);
        }, e => { authState.settled = true; console.warn(e.code); }));
      }
    } catch (e) { console.error(e); authState.settled = true; }
    await waitFor(() => authState.settled, 6000);
  }
  if (!authBusy) route();
});
setTimeout(() => { if (!authState.ready) { authState.ready = true; document.body.classList.add("ready"); route(); } }, 3500);
if (!fbOk) setTimeout(() => toast("Could not reach the server. Login and live data are unavailable. Check your internet and refresh."), 1200);

// ---------- background network (floating nodes, like the logo circuit) ----------
(() => {
  const cv = $("#net"); if (!cv || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const x = cv.getContext("2d"), small = innerWidth < 600, N = small ? 26 : 48, D = small ? 110 : 150; let W, H, raf, pts = [];
  const size = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; };
  size(); pts = Array.from({ length: N }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35 }));
  const draw = () => {
    x.clearRect(0, 0, W, H);
    for (const p of pts) { p.x += p.vx; p.y += p.vy; if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1; }
    for (let i = 0; i < N; i++) {
      const a = pts[i]; x.fillStyle = "rgba(111,216,234,.5)"; x.beginPath(); x.arc(a.x, a.y, 1.8, 0, 6.3); x.fill();
      for (let j = i + 1; j < N; j++) { const b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y); if (d < D) { x.strokeStyle = `rgba(169,142,224,${(1 - d / D) * .32})`; x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke(); } }
    }
    raf = requestAnimationFrame(draw);
  };
  draw(); addEventListener("resize", size);
  document.addEventListener("visibilitychange", () => { cancelAnimationFrame(raf); if (!document.hidden) draw(); });
})();
// ======================= English / Bangla =======================
const BN = {
"Panel":"প্যানেল","Teachers’ Panel":"শিক্ষক প্যানেল","Our teachers and moderators.":"আমাদের শিক্ষক ও মডারেটরগণ।","Our executives and chief executive.":"আমাদের এক্সিকিউটিভগণ।","The organizers who run SSACITC.":"যাঁরা SSACITC পরিচালনা করেন।","Members will be added here soon.":"সদস্যদের নাম শিগগিরই এখানে যোগ হবে।","Assistant Joint Secretary":"সহকারী যুগ্ম সম্পাদক","Membership Secretary":"সদস্য বিষয়ক সম্পাদক","Publication Secretary":"প্রকাশনা সম্পাদক","Public Relation Secretary":"জনসংযোগ সম্পাদক","Event Management Secretary":"ইভেন্ট ব্যবস্থাপনা সম্পাদক","Sergeant at arms":"সার্জেন্ট অ্যাট আর্মস","Facilitator":"ফ্যাসিলিটেটর","Organizer":"আয়োজক","Teacher":"শিক্ষক","Chief Executive":"প্রধান এক্সিকিউটিভ","Panelist":"প্যানেলিস্ট","Panelists":"প্যানেলিস্টগণ","Admin":"অ্যাডমিন","Open profile":"প্রোফাইল দেখো","Why joined:":"যোগ দেওয়ার কারণ:","ID number":"আইডি নম্বর","Class / Roll":"শ্রেণি / রোল","Add record":"রেকর্ড যোগ করো","Search name, ID or roll":"নাম, আইডি বা রোল খোঁজো","Make ID card":"আইডি কার্ড বানাও","Only panelists can change it.":"শুধু প্যানেলিস্টরা এটি বদলাতে পারেন।",
"Teachers’ Panel":"শিক্ষক প্যানেল","Executive Panel":"এক্সিকিউটিভ প্যানেল","Organizing Panel":"আয়োজক প্যানেল","Member panel":"সদস্য প্যানেল","Contact the club":"ক্লাবের সাথে যোগাযোগ","Photo gallery":"ছবির গ্যালারি","Project showcase":"প্রজেক্ট প্রদর্শনী","Make something new with us.":"আমাদের সাথে নতুন কিছু বানাও।","Register online":"অনলাইনে নিবন্ধন","Fill in the short registration form.":"ছোট নিবন্ধন ফর্মটি পূরণ করো।","ID check":"আইডি যাচাই","Log in as a member":"সদস্য হিসেবে লগইন","Open registration form":"নিবন্ধন ফর্ম খোলো","Join SSACITC":"SSACITC-তে যোগ দাও","Student projects built at SSACITC.":"SSACITC-তে শিক্ষার্থীদের বানানো প্রজেক্ট।","Approved moments from the club can be added here.":"ক্লাবের অনুমোদিত মুহূর্তগুলো এখানে যোগ করা যাবে।","Follow the club’s social channels for updates.":"আপডেটের জন্য ক্লাবের সোশ্যাল পেজ অনুসরণ করো।","Once approved, open the Member panel to read club notices.":"অনুমোদন পেলে সদস্য প্যানেলে ক্লাবের নোটিশ পড়তে পারবে।",
"Home":"হোম","About":"পরিচিতি","About SSACITC":"SSACITC পরিচিতি","Focus areas":"আমাদের বিষয়","Community":"কমিউনিটি","Ranking":"র‍্যাঙ্কিং","Activities":"কার্যক্রম","Events & activities":"ইভেন্ট ও কার্যক্রম","Projects":"প্রজেক্ট","Gallery":"গ্যালারি","Notices":"নোটিশ","Membership":"সদস্যপদ","Contact":"যোগাযোগ","Registration":"নিবন্ধন","Log in":"লগইন","Log out":"লগআউট","Register":"নিবন্ধন করুন","Help":"সাহায্য","Facebook":"ফেসবুক","Instagram":"ইনস্টাগ্রাম","YouTube":"ইউটিউব","X / Twitter":"এক্স / টুইটার",
"SSAC Information and Technology Club":"এসএসএসি ইনফরমেশন অ্যান্ড টেকনোলজি ক্লাব","Build the future with technology.":"প্রযুক্তি দিয়ে ভবিষ্যৎ গড়ো।","Explore the club":"ক্লাব দেখো","Explore focus areas":"আমাদের বিষয় দেখো","Member portal":"সদস্য পোর্টাল","Who we are":"আমরা কারা","What we do":"আমরা কী করি","Join us":"আমাদের সাথে যোগ দাও","Learn":"শেখো","Build":"বানাও","Create":"সৃষ্টি করো",
"Executive committee":"নির্বাহী কমিটি","Our community":"আমাদের কমিউনিটি","Teachers":"শিক্ষক","Executives":"এক্সিকিউটিভ","Organizing panel":"আয়োজক প্যানেল","Current panel":"বর্তমান প্যানেল","Old panel":"পুরোনো প্যানেল","President":"সভাপতি","General Secretary":"সাধারণ সম্পাদক","Vice President":"সহ-সভাপতি","Joint Secretary":"যুগ্ম সম্পাদক","Treasurer":"কোষাধ্যক্ষ","Moderator":"মডারেটর","Executive":"এক্সিকিউটিভ","Session":"সেশন",
"Department":"বিভাগ","Section":"শাখা","Programming":"প্রোগ্রামিং","Designing":"ডিজাইনিং","Web Development":"ওয়েব ডেভেলপমেন্ট","Graphic Design":"গ্রাফিক ডিজাইন","UI/UX Design":"ইউআই/ইউএক্স ডিজাইন","Video Editing":"ভিডিও এডিটিং","Cybersecurity":"সাইবার সিকিউরিটি","Robotics":"রোবটিক্স","AI":"এআই","Creative Design":"ক্রিয়েটিভ ডিজাইন","Class":"শ্রেণি","Roll":"রোল","ID number":"আইডি নম্বর","Name":"নাম","Mobile (WhatsApp)":"মোবাইল (হোয়াটসঅ্যাপ)","Email":"ইমেইল","Password":"পাসওয়ার্ড","Confirm password":"পাসওয়ার্ড নিশ্চিত করো","Birth date":"জন্ম তারিখ","Date of birth":"জন্ম তারিখ","Why do you want to join?":"কেন যোগ দিতে চাও?","ID number or email":"আইডি নম্বর বা ইমেইল","Forgot password?":"পাসওয়ার্ড ভুলে গেছ?","Send reset link":"রিসেট লিংক পাঠাও","Submit registration":"নিবন্ধন জমা দাও","Continue with Google (panelists & admin)":"গুগল দিয়ে চালিয়ে যাও (প্যানেলিস্ট ও অ্যাডমিন)","Registration is closed":"নিবন্ধন এখন বন্ধ","New member?":"নতুন সদস্য?","Read the registration rules":"নিবন্ধনের নিয়ম পড়ো",
"My account":"আমার অ্যাকাউন্ট","Profile":"প্রোফাইল","My profile":"আমার প্রোফাইল","Edit":"এডিট","Edit my profile":"আমার প্রোফাইল এডিট করো","Save":"সংরক্ষণ","Cancel":"বাতিল","Delete":"মুছে ফেলো","Remove":"সরাও","Add":"যোগ করো","Post":"পোস্ট","Accept":"গ্রহণ","Reject":"বাতিল করো","Back":"পেছনে","Search":"খোঁজো","Select":"বেছে নাও","All":"সব","Yes":"হ্যাঁ","No":"না","Loading…":"লোড হচ্ছে…",
"Attendance":"উপস্থিতি","My attendance":"আমার উপস্থিতি","Attendance list":"উপস্থিতির তালিকা","Present":"উপস্থিত","Absent":"অনুপস্থিত","All time":"সর্বমোট","This month":"এই মাস","Year":"বছর","Month":"মাস","Fees":"ফি","My fees":"আমার ফি","Paid":"পরিশোধিত","Due":"বাকি","No fee":"ফি নেই","Total paid":"মোট পরিশোধ","Total due":"মোট বাকি","Months due":"বাকি মাস","Months paid":"পরিশোধিত মাস","All clear":"সব পরিশোধিত","Months you still owe":"যে মাসগুলোর ফি বাকি","Other fees":"অন্যান্য ফি","All time":"সর্বমোট",
"My record":"আমার রেকর্ড","Performance":"পারফরম্যান্স","Tests":"পরীক্ষা","Tasks":"টাস্ক","Courses":"কোর্স","Tasks done":"সম্পন্ন টাস্ক","Feed":"ফিড","Department page":"বিভাগের পাতা","Updates":"আপডেট","Notice":"নোটিশ","Notices & posts":"নোটিশ ও পোস্ট","Official notices":"অফিসিয়াল নোটিশ",
"Welcome":"স্বাগতম","Quick actions":"দ্রুত কাজ","What you can do here":"এখানে তুমি যা করতে পারো","Your learning path":"তোমার শেখার পথ","Member card":"সদস্য কার্ড","Active member":"সক্রিয় সদস্য","Birthday":"জন্মদিন","Add your birth date.":"তোমার জন্ম তারিখ যোগ করো।","Add it now":"এখনই যোগ করো",
"Panelist home":"প্যানেলিস্ট হোম","Requests":"আবেদন","Join requests":"যোগদানের আবেদন","History":"ইতিহাস","Pending":"অপেক্ষমাণ","Approved":"অনুমোদিত","Rejected":"বাতিল","Add members":"সদস্য যোগ করো","All members":"সব সদস্য","Members & records":"সদস্য ও রেকর্ড","Members":"সদস্য","Print ID cards":"আইডি কার্ড প্রিন্ট","Scan attendance":"উপস্থিতি স্ক্যান","Departments":"বিভাগসমূহ","Videos":"ভিডিও","Questions":"প্রশ্ন","Help questions":"সাহায্যের প্রশ্ন","Site settings":"সাইট সেটিংস","Notice panel":"নোটিশ প্যানেল","Download PDF":"পিডিএফ ডাউনলোড","Start camera":"ক্যামেরা চালু করো","Stop":"বন্ধ করো","Preview":"প্রিভিউ","Make ID card":"আইডি কার্ড বানাও","My ID card":"আমার আইডি কার্ড","Scan to verify":"যাচাই করতে স্ক্যান করো","Member card check":"সদস্য কার্ড যাচাই","Not a valid card":"কার্ডটি সঠিক নয়","Already marked present today":"আজ আগেই উপস্থিত দেওয়া হয়েছে","Select all shown":"দেখানো সব বেছে নাও","Clear":"পরিষ্কার","Include the back side":"কার্ডের পেছনের দিকও রাখো",
"Language":"ভাষা","Contact us":"যোগাযোগ করো","Ask a question":"প্রশ্ন করো","Send":"পাঠাও","Official email":"অফিসিয়াল ইমেইল","Phone":"ফোন","Social links":"সোশ্যাল লিংক","Meeting location":"মিটিংয়ের স্থান","Find SSACITC online":"অনলাইনে SSACITC","Reset password":"পাসওয়ার্ড রিসেট","Log in":"লগইন","Registration is closed":"নিবন্ধন এখন বন্ধ",
"Facebook link":"ফেসবুক লিংক","Instagram link":"ইনস্টাগ্রাম লিংক","YouTube link":"ইউটিউব লিংক","X / Twitter link":"এক্স / টুইটার লিংক","Short bio":"সংক্ষিপ্ত পরিচিতি","Mobile":"মোবাইল","Joined":"যোগদান","Member since":"সদস্য হয়েছে","Hello":"হ্যালো","Good morning":"শুভ সকাল","Good afternoon":"শুভ অপরাহ্ন","Good evening":"শুভ সন্ধ্যা","just now":"এইমাত্র","Logged out":"লগআউট হয়েছে","Saved":"সংরক্ষিত","Posted":"পোস্ট হয়েছে","Profile saved":"প্রোফাইল সংরক্ষিত",
"Marked by the panelists after every session. If something looks wrong, ask a panelist.":"প্রতিটি ক্লাসের পর প্যানেলিস্টরা উপস্থিতি দেন। কিছু ভুল মনে হলে প্যানেলিস্টকে বলো।",
"Who was present or absent on every day. Open a day to see the names.":"প্রতিদিন কে উপস্থিত ও কে অনুপস্থিত ছিল। নাম দেখতে দিনটি খোলো।",
"Your club fee for every month. The treasurer sets it and marks it paid. Pay the due amount to a panelist.":"প্রতি মাসের ক্লাব ফি। কোষাধ্যক্ষ ফি ঠিক করেন এবং পরিশোধ হলে চিহ্নিত করেন। বাকি টাকা প্যানেলিস্টকে দাও।",
"Your attendance, fee, courses, tests, tasks and performance.":"তোমার উপস্থিতি, ফি, কোর্স, পরীক্ষা, টাস্ক ও পারফরম্যান্স।",
"Every member with name, roll and ID. Open a member to see the full profile, performance and records.":"নাম, রোল ও আইডিসহ সব সদস্য। পূর্ণ প্রোফাইল, পারফরম্যান্স ও রেকর্ড দেখতে সদস্যকে খোলো।",
"Keep your card safe. Panelists scan the QR to mark your attendance.":"কার্ডটি সাবধানে রাখো। প্যানেলিস্টরা QR স্ক্যান করে তোমার উপস্থিতি দেন।",
"Your ID card has not been made yet. Ask a panelist to make it.":"তোমার আইডি কার্ড এখনো বানানো হয়নি। প্যানেলিস্টকে বলো।"
,"ABOUT THE CLUB":"ক্লাব সম্পর্কে","More than a club. A place to learn by building.":"শুধু একটি ক্লাব নয়—কাজ করতে করতে শেখার জায়গা।","Safiuddin Sarker Academy and College Information and Technology Club (SSACITC) brings students together to explore technology, exchange ideas and turn curiosity into practical skills.":"সাফিউদ্দিন সরকার একাডেমি অ্যান্ড কলেজ ইনফরমেশন অ্যান্ড টেকনোলজি ক্লাব (SSACITC) শিক্ষার্থীদের প্রযুক্তি অন্বেষণ, ধারণা বিনিময় এবং কৌতূহলকে বাস্তব দক্ষতায় রূপ দিতে একত্র করে।","Our mission":"আমাদের লক্ষ্য","Make technology learning practical and welcoming through guided sessions, teamwork, experimentation and student-led projects.":"নির্দেশিত সেশন, দলগত কাজ, পরীক্ষা-নিরীক্ষা ও শিক্ষার্থী পরিচালিত প্রজেক্টের মাধ্যমে প্রযুক্তি শেখাকে সহজ ও ব্যবহারিক করা।","Our vision":"আমাদের ভবিষ্যৎ ভাবনা","Grow a creative student community that can confidently explore, build and share responsible technology solutions.":"এমন সৃজনশীল শিক্ষার্থী কমিউনিটি গড়ে তোলা, যারা আত্মবিশ্বাসের সঙ্গে প্রযুক্তি অন্বেষণ, নির্মাণ ও দায়িত্বশীল সমাধান ভাগ করে নিতে পারে।","WHAT YOU CAN DO HERE":"এখানে যা করতে পারবে","One website for the SSACITC community.":"SSACITC কমিউনিটির জন্য একটি ওয়েবসাইট।","Learning paths":"শেখার বিষয়সমূহ","Explore programming, web development, AI, robotics, cybersecurity and digital design.":"প্রোগ্রামিং, ওয়েব ডেভেলপমেন্ট, AI, রোবটিক্স, সাইবার নিরাপত্তা ও ডিজিটাল ডিজাইন শেখো।","Workshops & activities":"ওয়ার্কশপ ও কার্যক্রম","Find club activities, announcements, learning sessions and event updates.":"ক্লাবের কার্যক্রম, ঘোষণা, শেখার সেশন ও ইভেন্টের আপডেট দেখো।","Project showcase":"প্রজেক্ট প্রদর্শনী","Discover student projects and share work created through club learning.":"শিক্ষার্থীদের প্রজেক্ট দেখো এবং ক্লাবে শেখার মাধ্যমে তৈরি কাজ শেয়ার করো।","Member portal":"সদস্য পোর্টাল","Approved members can access their profile, notices, learning progress and member information.":"অনুমোদিত সদস্যরা প্রোফাইল, নোটিশ, শেখার অগ্রগতি ও সদস্য-সংক্রান্ত তথ্য দেখতে পারবে।","QR member cards":"QR সদস্য কার্ড","Member QR codes support card verification and attendance recording by authorised panelists.":"সদস্যদের QR কোড দিয়ে অনুমোদিত প্যানেলিস্টরা কার্ড যাচাই ও উপস্থিতি নথিভুক্ত করতে পারবেন।","Attendance & fees":"উপস্থিতি ও ফি","Members can review their records, fee status and payment receipts where available.":"সদস্যরা নিজেদের রেকর্ড, ফি-এর অবস্থা ও পেমেন্ট রসিদ দেখতে পারবে।","Committee workspace":"কমিটি ব্যবস্থাপনা","Authorised panelists can manage requests, members, notices, activities and club records.":"অনুমোদিত প্যানেলিস্টরা আবেদন, সদস্য, নোটিশ, কার্যক্রম ও ক্লাবের রেকর্ড পরিচালনা করতে পারবেন।","Community support":"কমিউনিটি সহায়তা","Ask questions, learn with others and help fellow members progress.":"প্রশ্ন করো, অন্যদের সঙ্গে শেখো এবং সহ-সদস্যদের এগিয়ে যেতে সাহায্য করো।","HOW MEMBERSHIP WORKS":"সদস্যপদ যেভাবে কাজ করে","Start with an idea. Grow through practice.":"একটি ধারণা দিয়ে শুরু করো। অনুশীলনের মাধ্যমে এগিয়ে যাও।","Register":"নিবন্ধন","Submit your student details and choose a learning area.":"শিক্ষার্থীর তথ্য জমা দাও এবং শেখার বিষয় বেছে নাও।","Verification":"যাচাই","Existing member-list matches can proceed; other applications wait for committee review.":"সদস্য তালিকার সঙ্গে তথ্য মিলে গেলে এগোনো যাবে; অন্য আবেদনগুলো কমিটির পর্যালোচনার জন্য অপেক্ষা করবে।","Explore":"অন্বেষণ","Read club notices, take part in activities and follow your learning path.":"ক্লাবের নোটিশ পড়ো, কার্যক্রমে অংশ নাও এবং শেখার পথ অনুসরণ করো।","Create":"তৈরি করো","Work on a small project, share it and support other learners.":"ছোট প্রজেক্ট তৈরি করো, শেয়ার করো এবং অন্য শিক্ষার্থীদের সহায়তা করো।","Ready to explore technology with us?":"আমাদের সঙ্গে প্রযুক্তি অন্বেষণে প্রস্তুত?","Read about the club or open the membership page to learn how to apply.":"ক্লাব সম্পর্কে পড়ো অথবা কীভাবে আবেদন করতে হয় জানতে সদস্যপদ পেজ দেখো।","Read About SSACITC":"SSACITC সম্পর্কে পড়ো","Membership information":"সদস্যপদের তথ্য","Registration No.:":"নিবন্ধন নম্বর:","Download Registration Form (PDF)":"নিবন্ধন ফর্ম ডাউনলোড (PDF)","Download and keep your official SSACITC registration form. You can save it as a PDF.":"SSACITC-এর অফিসিয়াল নিবন্ধন ফর্ম ডাউনলোড করে সংরক্ষণ করো। এটি PDF হিসেবে সেভ করতে পারবে।"
};
const TOK = [["January","জানুয়ারি"],["February","ফেব্রুয়ারি"],["March","মার্চ"],["April","এপ্রিল"],["May","মে"],["June","জুন"],["July","জুলাই"],["August","আগস্ট"],["September","সেপ্টেম্বর"],["October","অক্টোবর"],["November","নভেম্বর"],["December","ডিসেম্বর"],["Class","শ্রেণি"],["Roll","রোল"],["ID","আইডি"],["Present","উপস্থিত"],["Absent","অনুপস্থিত"],["present","উপস্থিত"],["absent","অনুপস্থিত"],["Paid","পরিশোধিত"],["Due","বাকি"],["Department","বিভাগ"],["Marked by","দিয়েছেন"],["no record","রেকর্ড নেই"],["QR ready","QR তৈরি"],["Members","সদস্য"],["month(s) due","মাস বাকি"],["ago","আগে"]].map(([a, b]) => [new RegExp("\\b" + a + "\\b", "g"), b]);
let LANG = "en"; try { LANG = localStorage.getItem("lang") === "bn" ? "bn" : "en"; } catch (e) {}
const trStr = s => BN[s] || TOK.reduce((o, [re, b]) => o.replace(re, b), s);
const lmemo = new WeakMap(), SKIPT = new Set(["SCRIPT", "STYLE", "TEXTAREA", "CODE", "PRE", "CANVAS", "SVG", "INPUT", "SELECT"]);
function tText(n) { const cur = n.nodeValue, t = cur.trim(); if (!t) return; const m = lmemo.get(n), src = m && m.out === t ? m.src : t, out = LANG === "bn" ? trStr(src) : src; lmemo.set(n, { src, out }); if (out !== t) n.nodeValue = cur.replace(t, out); }
function tAttr(el) { for (const a of ["placeholder", "title", "aria-label"]) { const v = el.getAttribute(a); if (!v) continue; const m = (el._tr = el._tr || {})[a], src = m && m.out === v ? m.src : v, out = LANG === "bn" ? trStr(src) : src; el._tr[a] = { src, out }; if (out !== v) el.setAttribute(a, out); } }
function twalk(n) { if (n.nodeType === 3) return tText(n); if (n.nodeType !== 1 || SKIPT.has(n.tagName.toUpperCase()) || n.hasAttribute("data-notr")) return; tAttr(n); n.childNodes.forEach(twalk); }
const lobs = new MutationObserver(ms => { if (LANG === "en") return; ms.forEach(m => { if (m.type === "childList") m.addedNodes.forEach(twalk); else if (m.type === "characterData") tText(m.target); else if (m.type === "attributes") tAttr(m.target); }); lobs.takeRecords(); });
function setLang(l) { LANG = l; try { localStorage.setItem("lang", l); } catch (e) {} document.documentElement.lang = l; document.body.classList.toggle("bn", l === "bn"); const b = $("#langBtn"); if (b) { b.textContent = l === "bn" ? "EN" : "বাংলা"; b.setAttribute("aria-label", l === "bn" ? "Switch to English" : "বাংলায় দেখো"); } twalk(document.body); lobs.takeRecords(); }
lobs.observe(document.body, { childList: true, subtree: true, characterData: true });
if ($("#langBtn")) $("#langBtn").onclick = () => setLang(LANG === "en" ? "bn" : "en");
setLang(LANG);

