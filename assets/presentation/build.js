const pptxgen = require("pptxgenjs");
const React = require("react");
const RDS = require("react-dom/server");
const sharp = require("sharp");
const lu = require("react-icons/lu");
const fs = require("fs");
const path = require("path");
const { applyTheme } = require(process.env.SKILL + "/scripts/apply_theme.js");

const IMG = path.join(__dirname, "img");
const BRAND = "/mnt/project-files/brand/facebook";
const OUT = process.argv[2] || "SettleMate-Client-Presentation.pptx";

const HEX = {
  dk1: "0B1B33", lt1: "FFFFFF", dk2: "0F2A4F", lt2: "F1F5FA",
  accent1: "16A05A", accent2: "1C3B66", accent3: "5B6B82",
  accent4: "E3EAF4", accent5: "E3F4EA", accent6: "D98A1C",
};
const THEME = {
  name: "SettleMate",
  headFontFace: "Arial",
  bodyFontFace: "Arial",
  colors: { ...HEX, hlink: "16A05A", folHlink: "0F2A4F" },
};

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
pres.theme = { headFontFace: "Arial", bodyFontFace: "Arial" };
pres.title = "SettleMate — Client presentation";
pres.author = "SettleMate";
pres.company = "SettleMate";
const C = pres.SchemeColor;
const NAVY = C.text2, GREEN = C.accent1, INK = C.text1, MUTED = C.accent3,
  WHITE = C.background1, LIGHT = C.background2, CARD_DARK = C.accent2,
  TINT = C.accent4, TINT_G = C.accent5, AMBER = C.accent6;

const W = 13.333, M = 0.6;

// ---------- icons ----------
async function icon(name, hex, size = 256) {
  const svg = RDS.renderToStaticMarkup(
    React.createElement(lu[name], { color: "#" + hex, size: String(size), strokeWidth: 2 })
  );
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return "image/png;base64," + buf.toString("base64");
}

const sh = () => ({ type: "outer", color: "0F2A4F", opacity: 0.13, blur: 14, offset: 3, angle: 90 });

// ---------- layouts ----------
const logoDark = path.join(BRAND, "settlemate-logo-horizontal-dark-transparent.png");
const logoWhite = path.join(BRAND, "settlemate-logo-horizontal-white-transparent.png");
const LOGO_R = 1800 / 520;

pres.defineSlideMaster({
  title: "SM Light",
  background: { color: LIGHT },
  objects: [
    { image: { path: logoDark, x: M, y: 6.92, h: 0.32, w: 0.32 * LOGO_R } },
    { text: { text: "settlemate.pl", options: { x: 9.7, y: 6.95, w: 2.5, h: 0.32, fontSize: 10, color: MUTED, align: "right", margin: 0, valign: "top" } } },
    { placeholder: { options: { name: "title", type: "title", x: M, y: 0.45, w: W - 2 * M, h: 0.85, fontSize: 32, bold: true, color: NAVY, valign: "middle", align: "left", margin: 0 }, text: "" } },
  ],
  slideNumber: { x: 12.33, y: 6.95, w: 0.4, h: 0.32, fontSize: 10, color: MUTED, align: "right", margin: 0 },
});
pres.defineSlideMaster({
  title: "SM Dark",
  background: { color: NAVY },
  objects: [
    { image: { path: logoWhite, x: M, y: 6.92, h: 0.32, w: 0.32 * LOGO_R } },
    { text: { text: "settlemate.pl", options: { x: 9.7, y: 6.95, w: 2.5, h: 0.32, fontSize: 10, color: TINT, align: "right", margin: 0, valign: "top" } } },
    { placeholder: { options: { name: "title", type: "title", x: M, y: 0.45, w: W - 2 * M, h: 0.85, fontSize: 32, bold: true, color: WHITE, valign: "middle", align: "left", margin: 0 }, text: "" } },
  ],
  slideNumber: { x: 12.33, y: 6.95, w: 0.4, h: 0.32, fontSize: 10, color: TINT, align: "right", margin: 0 },
});
pres.defineSlideMaster({ title: "SM Cover", background: { color: NAVY }, objects: [] });

// ---------- helpers ----------
function card(s, x, y, w, h, fill = WHITE, name, shadow = true) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    x, y, w, h, rectRadius: 0.14, fill: { color: fill }, line: { type: "none" },
    shadow: shadow ? sh() : undefined, objectName: name,
  });
}
async function iconBubble(s, x, y, d, name, bg, fg) {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: bg }, line: { type: "none" } });
  const p = d * 0.26;
  s.addImage({ data: await icon(name, fg), x: x + p, y: y + p, w: d - 2 * p, h: d - 2 * p });
}
function shot(s, file, x, y, w, pxW, pxH, name) {
  const h = (w * pxH) / pxW;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    x, y, w, h, rectRadius: 0.08, fill: { color: WHITE }, line: { color: "D5DEEA", width: 0.75 }, shadow: sh(),
  });
  s.addImage({ path: path.join(IMG, file), x, y, w, h, altText: name, objectName: name });
  return h;
}
function txt(s, text, o) { s.addText(text, { isTextBox: true, margin: 0, ...o }); }
function pill(s, text, x, y, w, fill, color) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 0.36, rectRadius: 0.18, fill: { color: fill }, line: { type: "none" } });
  txt(s, text, { x, y, w, h: 0.36, fontSize: 11, bold: true, color, align: "center", valign: "middle" });
}
// Bullet list with green check icons
async function checks(s, items, x, y, w, opts = {}) {
  const gap = opts.gap || 0.62, color = opts.color || INK, sub = opts.sub || MUTED;
  const ic = await icon("LuCircleCheck", opts.iconHex || HEX.accent1);
  for (let i = 0; i < items.length; i++) {
    const [head, body] = items[i];
    const yy = y + i * gap;
    s.addImage({ data: ic, x, y: yy + 0.02, w: 0.28, h: 0.28 });
    const runs = [{ text: head, options: { bold: true, color, fontSize: 15, breakLine: !!body } }];
    if (body) runs.push({ text: body, options: { color: sub, fontSize: 13 } });
    txt(s, runs, { x: x + 0.42, y: yy - 0.02, w: w - 0.42, h: gap - 0.06, valign: "top", paraSpaceAfter: 2 });
  }
}

(async () => {
  // ================= 1. COVER =================
  pres.addSection({ title: "Introduction" });
  let s = pres.addSlide({ masterName: "SM Cover", sectionTitle: "Introduction" });
  s.addImage({ path: logoWhite, x: M, y: 0.55, h: 0.55, w: 0.55 * LOGO_R });
  pill(s, "Built for foreigners in Poland  ·  Warsaw first", M, 1.95, 4.3, CARD_DARK, "7FD3A4");
  txt(s, [
    { text: "Your life in Poland,", options: { breakLine: true } },
    { text: "made easier.", options: { color: "4CC487" } },
  ], { x: M, y: 2.5, w: 6.2, h: 1.9, fontSize: 46, bold: true, color: WHITE, valign: "top" });
  txt(s, "An AI-powered settlement platform that guides foreigners through immigration, work, housing and everyday life in Poland, in their own language.",
    { x: M, y: 4.45, w: 5.6, h: 1.1, fontSize: 17, color: TINT, valign: "top" });
  txt(s, "settlemate.pl", { x: M, y: 5.9, w: 3, h: 0.4, fontSize: 16, bold: true, color: "4CC487" });
  shot(s, "hero.png", 6.85, 2.3, 5.9, 1440, 820, "SettleMate landing page");
  s.addNotes("Introduce SettleMate: a digital companion for foreigners moving to and living in Poland. We start in Warsaw and are built for the whole country.");

  // ================= 2. PROBLEM =================
  s = pres.addSlide({ masterName: "SM Light", sectionTitle: "Introduction" });
  s.addText("Settling in Poland means a maze of paperwork", { placeholder: "title" });
  const pains = [
    ["LuLanguages", "Rules in a foreign language", "Procedures, forms and office letters are mostly in Polish."],
    ["LuSearch", "Information is scattered", "gov.pl, UdSC, ZUS, NFZ, forums and friends' advice rarely agree."],
    ["LuCalendarClock", "Deadlines are easy to miss", "Fingerprint appointments, permit expiry dates and follow-ups live in your head."],
    ["LuFiles", "Documents everywhere", "Passports, contracts and decisions end up in emails, phone photos and folders."],
  ];
  for (let i = 0; i < 4; i++) {
    const cx = M + (i % 2) * 3.75, cy = 1.65 + Math.floor(i / 2) * 2.55;
    card(s, cx, cy, 3.55, 2.3, WHITE, "pain" + i);
    await iconBubble(s, cx + 0.3, cy + 0.3, 0.62, pains[i][0], TINT, HEX.dk2);
    txt(s, pains[i][1], { x: cx + 0.3, y: cy + 1.05, w: 3.0, h: 0.4, fontSize: 16, bold: true, color: INK });
    txt(s, pains[i][2], { x: cx + 0.3, y: cy + 1.45, w: 3.0, h: 0.75, fontSize: 13, color: MUTED, valign: "top" });
  }
  card(s, 8.25, 1.65, 4.48, 4.85, NAVY, "terms");
  txt(s, "Words every newcomer meets in the first months", { x: 8.6, y: 1.95, w: 3.8, h: 0.8, fontSize: 17, bold: true, color: WHITE, valign: "top" });
  const terms = [["Karta Pobytu", 1.55], ["PESEL", 0.95], ["ZUS", 0.75], ["NFZ", 0.75], ["UdSC", 0.85], ["Meldunek", 1.25], ["Umowa najmu", 1.6], ["PIT", 0.7], ["Voivodeship office", 2.15], ["NIP", 0.7]];
  let tx = 8.6, ty = 2.95;
  for (const [t, tw] of terms) {
    if (tx + tw > 12.45) { tx = 8.6; ty += 0.55; }
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: tx, y: ty, w: tw, h: 0.4, rectRadius: 0.2, fill: { color: CARD_DARK }, line: { color: "2F5487", width: 0.75 } });
    txt(s, t, { x: tx, y: ty, w: tw, h: 0.4, fontSize: 12, color: WHITE, align: "center", valign: "middle" });
    tx += tw + 0.15;
  }
  txt(s, "Without help, each one costs hours of searching, and mistakes cost weeks.", { x: 8.6, y: 5.35, w: 3.8, h: 0.85, fontSize: 13, italic: true, color: "7FD3A4", valign: "top" });
  s.addNotes("The problem: newcomers face unfamiliar procedures in Polish, scattered and conflicting information, deadlines that are easy to miss, and important documents spread across many places.");

  // ================= 3. SOLUTION =================
  s = pres.addSlide({ masterName: "SM Dark", sectionTitle: "Introduction" });
  s.addText("Meet SettleMate", { placeholder: "title" });
  txt(s, "One place that explains Polish administration in plain language, tracks your applications and keeps your documents safe.",
    { x: M, y: 1.45, w: 5.2, h: 1.1, fontSize: 17, color: TINT, valign: "top" });
  const pillars = [
    ["LuBookOpen", "Guide", "Practical, step-by-step guidance with links to official sources."],
    ["LuListChecks", "Organise", "Applications, checklists, reminders and documents in one dashboard."],
    ["LuSparkles", "Assist", "An AI assistant that answers in your language (coming next)."],
  ];
  for (let i = 0; i < 3; i++) {
    const py = 2.85 + i * 1.25;
    await iconBubble(s, M, py, 0.7, pillars[i][0], HEX.accent1, "FFFFFF");
    txt(s, [
      { text: pillars[i][1], options: { bold: true, fontSize: 17, color: WHITE, breakLine: true } },
      { text: pillars[i][2], options: { fontSize: 13, color: TINT } },
    ], { x: M + 0.95, y: py - 0.05, w: 4.3, h: 1.0, valign: "top" });
  }
  shot(s, "dashboard.png", 6.35, 1.5, 6.4, 1440, 900, "SettleMate dashboard");
  s.addNotes("SettleMate brings everything into one personal dashboard: guidance, immigration tracking, checklists, deadlines and documents.");

  // ================= 4. SERVICES =================
  pres.addSection({ title: "Product" });
  s = pres.addSlide({ masterName: "SM Light", sectionTitle: "Product" });
  s.addText("Everything you need to settle, in one place", { placeholder: "title" });
  const svc = [
    ["LuFileText", "Immigration & Residence", "TRC (Karta Pobytu), permanent residence and visas, plus your own application tracker."],
    ["LuSparkles", "AI Settlement Assistant", "Ask in your language, get step-by-step answers with official links."],
    ["LuBriefcase", "Jobs & Employment", "Work permits, contract types and your rights as an employee."],
    ["LuHouse", "Housing & Renting", "How renting works and what to check in a rental agreement."],
    ["LuLandmark", "Government & ZUS", "PESEL, ZUS, tax offices and other administration, demystified."],
    ["LuHeartPulse", "Healthcare & NFZ", "How public health insurance works and how to find a doctor."],
    ["LuWallet", "Banking & Finance", "Opening a bank account, everyday payments and taxes."],
    ["LuLanguages", "Polish Language", "Useful phrases for offices and daily life, plus ways to keep learning."],
    ["LuRocket", "Business", "Starting and running a business in Poland as a foreigner."],
  ];
  const gw = (W - 2 * M - 0.5) / 3, gh = 1.6;
  for (let i = 0; i < 9; i++) {
    const cx = M + (i % 3) * (gw + 0.25), cy = 1.55 + Math.floor(i / 3) * (gh + 0.22);
    card(s, cx, cy, gw, gh, WHITE, "svc" + i);
    const dark = i < 2;
    await iconBubble(s, cx + 0.25, cy + 0.27, 0.58, svc[i][0], dark ? NAVY : TINT, dark ? "FFFFFF" : HEX.dk2);
    txt(s, svc[i][1], { x: cx + 1.0, y: cy + 0.25, w: gw - 1.2, h: 0.4, fontSize: 15, bold: true, color: INK, valign: "middle" });
    txt(s, svc[i][2], { x: cx + 1.0, y: cy + 0.68, w: gw - 1.2, h: 0.8, fontSize: 12, color: MUTED, valign: "top" });
  }
  s.addNotes("Nine areas cover the questions foreigners ask most, from residence permits to opening a bank account and starting a business.");

  // ================= 5. HOW IT WORKS =================
  s = pres.addSlide({ masterName: "SM Light", sectionTitle: "Product" });
  s.addText("How it works", { placeholder: "title" });
  const steps = [
    ["Create your free account", "Sign up with email in under a minute."],
    ["Tell us about your situation", "City, status and what you need help with. Five short steps."],
    ["Get personalised guidance", "Guides, checklists and a plan tailored to you and your language."],
    ["Track your settlement", "Application stages, documents and reminders, organised in one place."],
  ];
  s.addShape(pres.shapes.LINE, { x: M + 0.3, y: 1.95, w: 0, h: 3.9, line: { color: "B9C7DA", width: 1.5, dashType: "dash" } });
  for (let i = 0; i < 4; i++) {
    const sy = 1.65 + i * 1.3;
    s.addShape(pres.shapes.OVAL, { x: M, y: sy, w: 0.6, h: 0.6, fill: { color: GREEN }, line: { color: LIGHT, width: 3 } });
    txt(s, String(i + 1), { x: M, y: sy, w: 0.6, h: 0.6, fontSize: 18, bold: true, color: WHITE, align: "center", valign: "middle" });
    txt(s, [
      { text: steps[i][0], options: { bold: true, fontSize: 17, color: INK, breakLine: true } },
      { text: steps[i][1], options: { fontSize: 13, color: MUTED } },
    ], { x: M + 0.85, y: sy - 0.02, w: 4.4, h: 1.05, valign: "top" });
  }
  shot(s, "onboarding.png", 6.3, 1.55, 6.43, 1440, 900, "Onboarding step");
  txt(s, "Onboarding asks only what is useful: here, the user picks their situation.", { x: 6.3, y: 5.7, w: 6.43, h: 0.4, fontSize: 11, italic: true, color: MUTED });
  s.addNotes("Four simple steps from arrival to feeling at home. Onboarding takes a couple of minutes and can be skipped and changed later.");

  // ================= 6. IMMIGRATION TRACKER =================
  s = pres.addSlide({ masterName: "SM Light", sectionTitle: "Product" });
  s.addText("Track every residence permit application", { placeholder: "title" });
  shot(s, "case.png", M, 1.55, 7.6, 2000, 1250, "Immigration application page");
  txt(s, "IMMIGRATION TRACKER", { x: 8.65, y: 1.6, w: 4.1, h: 0.3, fontSize: 11, bold: true, color: GREEN, charSpacing: 2 });
  await checks(s, [
    ["Every stage in one timeline", "From submission to fingerprints to decision."],
    ["Key details at a glance", "Office, voivodeship, case reference and appointment."],
    ["Reminders you control", "Dates exactly as the office states them."],
    ["Linked checklists and files", "Everything for this application, together."],
  ], 8.65, 2.1, 4.1, { gap: 0.98 });
  s.addNotes("The immigration tracker is the heart of the MVP. Users record each application, its stage history, appointments and reminders, with checklists and documents attached.");

  // ================= 7. CHECKLISTS =================
  s = pres.addSlide({ masterName: "SM Light", sectionTitle: "Product" });
  s.addText("Document checklists that show what's left", { placeholder: "title" });
  txt(s, "CHECKLISTS", { x: M, y: 1.6, w: 4.1, h: 0.3, fontSize: 11, bold: true, color: GREEN, charSpacing: 2 });
  await checks(s, [
    ["Ready-made starting lists", "e.g. TRC documents: passport, photos, insurance…"],
    ["Progress you can see", "2 of 8 done, at a glance."],
    ["Add your own items", "Every office asks for something slightly different."],
    ["Honest by design", "Suggestions are clearly labelled, never presented as official."],
  ], M, 2.1, 4.3, { gap: 0.98 });
  shot(s, "checklist.png", 5.73, 1.55, 7.0, 2000, 1470, "TRC documents checklist");
  s.addNotes("Checklists help users prepare complete applications. Suggested items are a starting point; SettleMate always tells users to confirm the exact list with their office.");

  // ================= 8. SETTLEMENT PLAN =================
  s = pres.addSlide({ masterName: "SM Light", sectionTitle: "Product" });
  s.addText("A personal settlement plan from day one", { placeholder: "title" });
  shot(s, "plan.png", M, 1.55, 7.6, 2000, 1250, "My settlement plan");
  txt(s, "MY PLAN", { x: 8.65, y: 1.6, w: 4.1, h: 0.3, fontSize: 11, bold: true, color: GREEN, charSpacing: 2 });
  await checks(s, [
    ["15 practical steps", "From copying key documents to budgeting your first months."],
    ["Grouped by stage", "Before arrival, first week and beyond."],
    ["Details on demand", "Each step expands with a plain-language explanation."],
    ["Tick off as you go", "A progress bar keeps motivation up."],
  ], 8.65, 2.1, 4.1, { gap: 0.98 });
  s.addNotes("The settlement plan turns the overwhelming first months into a clear sequence of practical steps.");

  // ================= 9. DOCUMENTS / MOBILE =================
  s = pres.addSlide({ masterName: "SM Light", sectionTitle: "Product" });
  s.addText("Private document vault, on any device", { placeholder: "title" });
  // phone frame
  const pw = 2.55, ph = pw * 2200 / 1082;
  const px = 1.6, py = 1.55;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: px - 0.14, y: py - 0.14, w: pw + 0.28, h: 5.0 + 0.28, rectRadius: 0.4, fill: { color: NAVY }, line: { type: "none" }, shadow: sh() });
  s.addImage({ path: path.join(IMG, "docs-mobile.png"), x: px, y: py, w: pw, h: 5.0, sizing: { type: "crop", w: pw, h: 5.0 }, altText: "Documents page on mobile" });
  const feats = [
    ["LuFolderLock", "Private storage", "Only the owner can open files, through links that expire after a minute."],
    ["LuShieldCheck", "Shared only with consent", "Documents are not shown to the AI assistant unless the user allows it."],
    ["LuBellRing", "Expiry dates tracked", "Store a document's expiry date and get reminded in time."],
    ["LuSmartphone", "Works on your phone", "Snap a PDF or photo and upload it straight from mobile."],
  ];
  for (let i = 0; i < 4; i++) {
    const cx = 5.2 + (i % 2) * 3.85, cy = 1.55 + Math.floor(i / 2) * 2.6;
    card(s, cx, cy, 3.6, 2.35, WHITE, "doc" + i);
    await iconBubble(s, cx + 0.3, cy + 0.3, 0.62, feats[i][0], TINT_G, HEX.accent1);
    txt(s, feats[i][1], { x: cx + 0.3, y: cy + 1.05, w: 3.05, h: 0.4, fontSize: 16, bold: true, color: INK });
    txt(s, feats[i][2], { x: cx + 0.3, y: cy + 1.45, w: 3.05, h: 0.8, fontSize: 13, color: MUTED, valign: "top" });
  }
  s.addNotes("Documents are stored privately in the EU. Files open only through short-lived links, and nothing is shared with AI without explicit consent. The whole app is responsive and works on phones.");

  // ================= 10. AI ASSISTANT =================
  s = pres.addSlide({ masterName: "SM Dark", sectionTitle: "Product" });
  s.addText("Coming next: the AI settlement assistant", { placeholder: "title" });
  pill(s, "In development", M, 1.55, 1.9, AMBER, WHITE);
  await checks(s, [
    ["Ask anything, in your language", "English, Polish, Nepali, Hindi or Ukrainian."],
    ["Step-by-step answers", "Clear actions, not walls of legal text."],
    ["Links to official sources", "gov.pl, UdSC, ZUS and NFZ, with review dates."],
    ["Knows your situation", "Uses your profile and applications to tailor answers."],
  ], M, 2.3, 5.8, { gap: 0.98, color: WHITE, sub: TINT, iconHex: "4CC487" });
  shot(s, "hero-ill.png", 7.7, 1.5, 4.6, 562, 565, "AI assistant preview");
  s.addNotes("The AI assistant is the next phase. It answers questions in the user's language, cites official sources and stays grounded in the user's own situation.");

  // ================= 11. TRUST =================
  pres.addSection({ title: "Why SettleMate" });
  s = pres.addSlide({ masterName: "SM Light", sectionTitle: "Why SettleMate" });
  s.addText("Built on trust", { placeholder: "title" });
  const trust = [
    ["LuLanguages", "Plain-language explanations", "Official procedures turned into simple steps, without the jargon."],
    ["LuBuilding2", "Grounded in official sources", "Links to gov.pl, UdSC, ZUS and NFZ, showing when information was last reviewed."],
    ["LuListChecks", "Your progress, organised", "Application stages, documents, deadlines and checklists in one place."],
    ["LuShieldCheck", "Private by design", "Data protected per user, stored in the EU, and never shared with AI without consent."],
  ];
  const tw4 = (W - 2 * M - 0.75) / 4;
  for (let i = 0; i < 4; i++) {
    const cx = M + i * (tw4 + 0.25), cy = 1.55;
    card(s, cx, cy, tw4, 2.75, WHITE, "trust" + i);
    await iconBubble(s, cx + 0.28, cy + 0.3, 0.62, trust[i][0], TINT_G, HEX.accent1);
    txt(s, trust[i][1], { x: cx + 0.28, y: cy + 1.05, w: tw4 - 0.5, h: 0.65, fontSize: 15, bold: true, color: INK, valign: "top" });
    txt(s, trust[i][2], { x: cx + 0.28, y: cy + 1.7, w: tw4 - 0.5, h: 0.95, fontSize: 12, color: MUTED, valign: "top" });
  }
  txt(s, "Available in five languages", { x: M, y: 4.6, w: 5, h: 0.4, fontSize: 17, bold: true, color: INK });
  s.addImage({ path: path.join(IMG, "langs.png"), x: M, y: 5.1, w: 6.6, h: 6.6 * 210 / 920, altText: "English, Polski, Nepali, Hindi, Ukrainian" });
  card(s, 7.75, 4.65, 4.98, 1.55, TINT, "disclaimer", false);
  await iconBubble(s, 8.0, 4.92, 0.5, "LuInfo", WHITE, HEX.dk2);
  txt(s, "SettleMate provides general information, not legal advice. For complex cases we always suggest speaking with a qualified professional.",
    { x: 8.7, y: 4.85, w: 3.85, h: 1.15, fontSize: 13, color: NAVY, valign: "middle" });
  s.addNotes("Trust is the product. We explain clearly, link to official sources, keep data private, and are transparent that we provide information, not legal advice.");

  // ================= 12. WHO IT'S FOR =================
  s = pres.addSlide({ masterName: "SM Light", sectionTitle: "Why SettleMate" });
  s.addText("Who SettleMate is for", { placeholder: "title" });
  const who = [
    ["LuGraduationCap", "Students", "Study-based residence, PESEL, health insurance and a first rental."],
    ["LuBriefcase", "Employees", "Work permits, employment contracts, ZUS, taxes and a TRC for work."],
    ["LuRocket", "Business owners", "Setting up a company and the permits that come with it."],
    ["LuUsers", "Family members", "Joining a partner or parent, family reunification and daily life."],
    ["LuSearch", "Job seekers", "Understanding work rights and what is needed before a first job."],
  ];
  const ww = (W - 2 * M - 4 * 0.22) / 5;
  for (let i = 0; i < 5; i++) {
    const cx = M + i * (ww + 0.22), cy = 1.55;
    card(s, cx, cy, ww, 3.25, WHITE, "who" + i);
    await iconBubble(s, cx + (ww - 0.85) / 2, cy + 0.35, 0.85, who[i][0], NAVY, "FFFFFF");
    txt(s, who[i][1], { x: cx + 0.15, y: cy + 1.4, w: ww - 0.3, h: 0.45, fontSize: 16, bold: true, color: INK, align: "center" });
    txt(s, who[i][2], { x: cx + 0.2, y: cy + 1.9, w: ww - 0.4, h: 1.2, fontSize: 12, color: MUTED, valign: "top", align: "center" });
  }
  card(s, M, 5.15, W - 2 * M, 1.2, NAVY, "where", false);
  await iconBubble(s, M + 0.3, 5.43, 0.64, "LuMapPin", HEX.accent1, "FFFFFF");
  txt(s, [
    { text: "Starting in Warsaw, built for all of Poland.  ", options: { bold: true, color: WHITE } },
    { text: "Voivodeship-aware from day one, so new cities can be added without rebuilding.", options: { color: TINT } },
  ], { x: M + 1.2, y: 5.15, w: 10.6, h: 1.2, fontSize: 15, valign: "middle" });
  s.addNotes("Onboarding asks which of these situations fits best, and the guidance adapts to it. We launch in Warsaw (Mazowieckie) and expand city by city.");

  // ================= 13. PLANS =================
  s = pres.addSlide({ masterName: "SM Light", sectionTitle: "Why SettleMate" });
  s.addText("Free to start, with more to come", { placeholder: "title" });
  const plans = [
    ["Free", "For getting started", "Free", ["Basic guides", "Limited AI questions", "Basic settlement checklist"], false],
    ["Plus", "For people with an active application", "Coming soon", ["More AI questions", "Immigration case tracking", "Personalised settlement plan"], true],
    ["Premium", "For managing everything in one place", "Coming soon", ["Higher AI limits", "Advanced reminders", "Document organisation", "Additional personalised features"], false],
  ];
  const pw3 = (W - 2 * M - 0.6) / 3;
  const chk = await icon("LuCheck", HEX.accent1);
  for (let i = 0; i < 3; i++) {
    const [name, sub, price, items, hl] = plans[i];
    const cx = M + i * (pw3 + 0.3), cy = 1.55;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: cx, y: cy, w: pw3, h: 4.75, rectRadius: 0.14, fill: { color: WHITE }, line: hl ? { color: HEX.dk2, width: 2 } : { type: "none" }, shadow: sh() });
    txt(s, name, { x: cx + 0.35, y: cy + 0.35, w: 2, h: 0.4, fontSize: 18, bold: true, color: INK });
    if (i > 0) pill(s, "Not available yet", cx + pw3 - 2.0, cy + 0.37, 1.65, TINT, MUTED);
    txt(s, sub, { x: cx + 0.35, y: cy + 0.8, w: pw3 - 0.7, h: 0.35, fontSize: 13, color: MUTED });
    txt(s, price, { x: cx + 0.35, y: cy + 1.35, w: pw3 - 0.7, h: 0.7, fontSize: 30, bold: true, color: NAVY });
    items.forEach((it, j) => {
      s.addImage({ data: chk, x: cx + 0.35, y: cy + 2.35 + j * 0.5, w: 0.26, h: 0.26 });
      txt(s, it, { x: cx + 0.75, y: cy + 2.3 + j * 0.5, w: pw3 - 1.1, h: 0.36, fontSize: 14, color: INK, valign: "middle" });
    });
  }
  s.addNotes("Users can start for free today. Paid plans will be announced before anything changes for existing users.");

  // ================= 14. ROADMAP =================
  pres.addSection({ title: "Roadmap" });
  s = pres.addSlide({ masterName: "SM Light", sectionTitle: "Roadmap" });
  s.addText("Roadmap", { placeholder: "title" });
  const road = [
    ["Foundation", "Brand, 5 languages, secure accounts, landing page", "done"],
    ["User platform", "Onboarding, dashboard, profile, GDPR tools", "done"],
    ["Immigration MVP", "Tracker, checklists, reminders, documents, plan", "done"],
    ["AI assistant", "Multilingual chat with official-source citations", "next"],
    ["More modules", "Jobs, housing, banking, healthcare guides", "later"],
    ["Admin & security", "Content review tools and security hardening", "later"],
    ["Public launch", "Testing and launch on settlemate.pl", "later"],
  ];
  const rx0 = M + 0.78, rx1 = W - M - 0.78, step = (rx1 - rx0) / 6, ly = 2.75;
  s.addShape(pres.shapes.LINE, { x: rx0, y: ly, w: step * 2, h: 0, line: { color: HEX.accent1, width: 4 } });
  s.addShape(pres.shapes.LINE, { x: rx0 + step * 2, y: ly, w: step * 4, h: 0, line: { color: "B9C7DA", width: 3, dashType: "dash" } });
  const doneIc = await icon("LuCheck", "FFFFFF");
  for (let i = 0; i < 7; i++) {
    const cx = rx0 + i * step, st = road[i][2];
    const d = 0.62;
    const fill = st === "done" ? GREEN : st === "next" ? AMBER : WHITE;
    s.addShape(pres.shapes.OVAL, { x: cx - d / 2, y: ly - d / 2, w: d, h: d, fill: { color: fill }, line: st === "later" ? { color: "B9C7DA", width: 2 } : { color: LIGHT, width: 3 } });
    if (st === "done") s.addImage({ data: doneIc, x: cx - 0.17, y: ly - 0.17, w: 0.34, h: 0.34 });
    else txt(s, String(i + 1), { x: cx - d / 2, y: ly - d / 2, w: d, h: d, fontSize: 15, bold: true, color: st === "next" ? WHITE : MUTED, align: "center", valign: "middle" });
    const lab = st === "done" ? "Done" : st === "next" ? "Next" : "Planned";
    txt(s, lab.toUpperCase(), { x: cx - 0.85, y: 1.7, w: 1.7, h: 0.3, fontSize: 10, bold: true, charSpacing: 1.5, align: "center", color: st === "done" ? GREEN : st === "next" ? AMBER : MUTED });
    card(s, cx - 0.78, 3.35, 1.56, 2.55, st === "later" ? LIGHT : WHITE, "road" + i, st !== "later");
    if (st === "later") s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: cx - 0.82, y: 3.35, w: 1.64, h: 2.55, rectRadius: 0.14, fill: { type: "none" }, line: { color: "C9D4E3", width: 1, dashType: "dash" } });
    txt(s, road[i][0], { x: cx - 0.64, y: 3.5, w: 1.3, h: 0.65, fontSize: 14, bold: true, color: INK, valign: "top" });
    txt(s, road[i][1], { x: cx - 0.64, y: 4.2, w: 1.3, h: 1.55, fontSize: 12, color: MUTED, valign: "top" });
  }
  txt(s, "Live preview already deployed; settlemate.pl domain secured.", { x: M, y: 6.25, w: 8, h: 0.35, fontSize: 12, italic: true, color: MUTED });
  s.addNotes("Three of seven phases are built: foundation, user platform and the immigration MVP. The AI assistant is next, followed by more guide modules, admin tools and the public launch.");

  // ================= 15. CLOSING =================
  s = pres.addSlide({ masterName: "SM Cover", sectionTitle: "Roadmap" });
  s.addImage({ path: path.join(BRAND, "settlemate-icon-512-transparent.png"), x: (W - 1.3) / 2, y: 1.0, w: 1.3, h: 1.3 });
  txt(s, "Your life in Poland, made easier.", { x: 1, y: 2.6, w: W - 2, h: 0.9, fontSize: 40, bold: true, color: WHITE, align: "center" });
  txt(s, "Let's help newcomers settle with confidence, together.", { x: 1, y: 3.5, w: W - 2, h: 0.5, fontSize: 18, color: TINT, align: "center" });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: (W - 3.6) / 2, y: 4.45, w: 3.6, h: 0.75, rectRadius: 0.37, fill: { color: GREEN }, line: { type: "none" } });
  txt(s, "settlemate.pl", { x: (W - 3.6) / 2, y: 4.45, w: 3.6, h: 0.75, fontSize: 22, bold: true, color: WHITE, align: "center", valign: "middle", hyperlink: { url: "https://settlemate.pl" } });
  const tags = ["Free to start", "5 languages", "Links to official sources", "Private by design"];
  const tagIc = await icon("LuCircleCheck", "4CC487");
  const tws = [1.55, 1.5, 2.5, 1.9];
  let tx2 = (W - (tws.reduce((a, b) => a + b) + 0.3 * 3)) / 2;
  for (let i = 0; i < 4; i++) {
    s.addImage({ data: tagIc, x: tx2, y: 5.72, w: 0.26, h: 0.26 });
    txt(s, tags[i], { x: tx2 + 0.36, y: 5.67, w: tws[i] - 0.36, h: 0.36, fontSize: 13, color: TINT, valign: "middle" });
    tx2 += tws[i] + 0.3;
  }
  s.addNotes("Close with the tagline and invite questions. Point clients to settlemate.pl.");

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
})().catch((e) => { console.error(e); process.exit(1); });
