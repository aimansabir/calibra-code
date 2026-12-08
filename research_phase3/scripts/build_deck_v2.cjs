// Builds presentation/CALIBRA_CODE_Improved_Presentation.pptx: the product case-study version of the deck.
// The earlier deck (build_deck.cjs -> CALIBRA_CODE_Final_Presentation.pptx) is left unchanged.
// Run from research_phase3/:  NODE_PATH=<dir with pptxgenjs> APPLY_THEME=<pptx skill>/scripts/apply_theme.js node scripts/build_deck_v2.cjs
// Every number comes from tables/*.csv (see 03_statistical_analysis.md); screenshots come from
// scripts/ui/capture_case_study.cjs (local demo-mode server) via scripts/ui/build_v2_assets.py.
const pptxgen = require("pptxgenjs");
const fs = require("fs");
const path = require("path");
const R = path.resolve(__dirname, "..");
const A = (f) => path.join(R, "presentation", "v2_assets", f);
const F = (f) => path.join(R, "figures", f);
const { applyTheme } = require(process.env.APPLY_THEME);

const THEME = {
  name: "CALIBRA CODE case study",
  headFontFace: "Calibri",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "1F2430", lt1: "FFFFFF", dk2: "232B3E", lt2: "F2F4F8",
    accent1: "7B4FC9", accent2: "0F9E99", accent3: "5A6578", accent4: "D7263D",
    accent5: "E9E3F7", accent6: "E8A33D", hlink: "0F9E99", folHlink: "7B4FC9",
  },
};
// hex copies for options that only accept hex
const HEX = { purple: "7B4FC9", teal: "0F9E99", slate: "5A6578", red: "D7263D", amber: "E8A33D", ink: "1F2430", navy: "232B3E", line: "D5DAE3", mist: "F2F4F8", lav: "E9E3F7", tealSoft: "DDF3F2", redSoft: "FBE3E6" };
// condition colour code, used everywhere (matches the analysis figures): Direct = slate, Always Verify = teal, CALIBRA = purple
const COND = { direct: HEX.slate, always: HEX.teal, calibra: HEX.purple };

const pres = new pptxgen();
let SLIDES = 0;
const _add = pres.addSlide.bind(pres);
pres.addSlide = (o) => { SLIDES++; return _add(o); };
const PROVENANCE = 23; // backup slide number referenced in the notes; asserted at build time
pres.layout = "LAYOUT_WIDE"; // 13.33 x 7.5
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "CALIBRA CODE: Designing for Appropriate Trust in AI";
const C = pres.SchemeColor;
const PURPLE = C.accent1, TEAL = C.accent2, SLATE = C.accent3, RED = C.accent4, AMBER = C.accent6, LAV = C.accent5;

pres.defineSlideMaster({
  title: "TITLE_DARK",
  background: { color: C.text2 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 1.55, w: 5.6, h: 2.3, fontSize: 44, bold: true, color: C.background1, valign: "bottom", align: "left" }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "CLOSING_DARK",
  background: { color: C.text2 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.75, w: 12.1, h: 1.6, fontSize: 34, bold: true, color: C.background1, valign: "top", align: "left" }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: C.background1 },
  margin: [0.5, 0.5, 0.6, 0.5],
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.5, y: 0.52, w: 12.3, h: 0.75, fontSize: 28, bold: true, color: C.text2, valign: "top", align: "left", margin: 0 }, text: "" } },
    { text: { text: "CALIBRA CODE · Designing for Appropriate Trust in AI · IBA Karachi", options: { x: 0.5, y: 7.08, w: 8, h: 0.28, fontSize: 10, color: SLATE } } },
  ],
  slideNumber: { x: 12.3, y: 7.08, w: 0.6, h: 0.28, fontSize: 10, color: SLATE, align: "right" },
});

let s;
const txt = (sl, t, o) => sl.addText(t, { isTextBox: true, fontSize: 16, color: C.text1, valign: "top", margin: 0, ...o });
const content = (kicker, title, section) => {
  const sl = pres.addSlide({ masterName: "CONTENT", sectionTitle: section });
  txt(sl, kicker.toUpperCase(), { x: 0.5, y: 0.22, w: 9, h: 0.3, fontSize: 12, bold: true, color: TEAL, charSpacing: 2 });
  sl.addText(title, { placeholder: "title" });
  return sl;
};
const box = (sl, x, y, w, h, fill, name, line) =>
  sl.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.1, fill: { color: fill }, line: { color: line || fill, width: line ? 1 : 0 }, objectName: name });
const shot = (sl, file, x, y, w, h, alt) => {
  sl.addShape(pres.shapes.RECTANGLE, { x: x - 0.03, y: y - 0.03, w: w + 0.06, h: h + 0.06, fill: { color: C.background1 }, line: { color: HEX.line, width: 1 }, shadow: { type: "outer", blur: 6, offset: 2, angle: 90, color: "000000", opacity: 0.15 }, objectName: "frame " + alt.slice(0, 30) });
  sl.addImage({ path: file, x, y, w, h, altText: alt });
};
const imgSize = (file) => {
  // PNG/JPEG pixel size without dependencies
  const b = fs.readFileSync(file);
  if (b[0] === 0x89) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  let i = 2;
  while (i < b.length) {
    const m = b[i + 1], len = b.readUInt16BE(i + 2);
    if (m >= 0xc0 && m <= 0xc3) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
    i += 2 + len;
  }
  throw new Error("size? " + file);
};
const fitW = (file, w) => { const z = imgSize(file); return { w, h: (w * z.h) / z.w }; };
const fitH = (file, h) => { const z = imgSize(file); return { w: (h * z.w) / z.h, h }; };
const chip = (sl, x, y, label, fill, color, w) => {
  const width = w || Math.max(0.9, label.length * 0.085 + 0.35);
  box(sl, x, y, width, 0.34, fill, "chip " + label);
  txt(sl, label, { x, y, w: width, h: 0.34, fontSize: 12, bold: true, color: color || C.background1, align: "center", valign: "middle" });
  return width;
};
const num = (sl, x, y, n, fill, d = 0.42) => {
  sl.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { color: C.background1, width: 1.5 }, objectName: "marker " + n });
  txt(sl, String(n), { x, y, w: d, h: d, fontSize: d > 0.4 ? 16 : 13, bold: true, color: C.background1, align: "center", valign: "middle" });
};
const arrow = (sl, x1, y1, x2, y2, color, name) =>
  sl.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1) || 0.001, h: Math.abs(y2 - y1) || 0.001, flipV: y2 < y1, flipH: x2 < x1, line: { color, width: 2.25, endArrowType: "triangle" }, objectName: name });
const bar = (sl, labels, values, colors, o) =>
  sl.addChart(pres.charts.BAR, [{ name: o.name, labels, values }], {
    x: o.x, y: o.y, w: o.w, h: o.h, barDir: o.dir || "col", barGapWidthPct: 55, chartColors: colors,
    showValue: true, dataLabelFormatCode: o.fmt || "0.0", dataLabelPosition: "outEnd", dataLabelFontSize: o.labelSize || 18, dataLabelFontBold: true, dataLabelColor: HEX.ink, dataLabelFontFace: "+mn-lt",
    catAxisLabelFontSize: o.catSize || 15, catAxisLabelColor: HEX.ink, catAxisLabelFontFace: "+mn-lt", catAxisLineShow: true, catAxisLineColor: HEX.line,
    valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: o.max, valGridLine: { style: "none" }, catGridLine: { style: "none" },
    showLegend: false, showTitle: false, objectName: o.name,
  });

// ======================= 1. Title =======================
pres.addSection({ title: "Introduction" });
s = pres.addSlide({ masterName: "TITLE_DARK", sectionTitle: "Introduction" });
txt(s, "HCI FINAL PROJECT · IBA KARACHI · 9 DECEMBER 2026", { x: 0.6, y: 0.65, w: 5.6, h: 0.35, fontSize: 12, bold: true, color: TEAL, charSpacing: 2 });
s.addText([{ text: "CALIBRA CODE", options: { breakLine: true } }, { text: "Designing for Appropriate Trust in AI", options: { fontSize: 28, bold: false, color: LAV } }], { placeholder: "title" });
txt(s, "A Python debugging workspace that asks students to verify AI code only when the suggestion looks risky. Built, tested with 24 students, evaluated and redesigned.", { x: 0.6, y: 4.05, w: 5.5, h: 1.2, fontSize: 16, color: C.background2 });
box(s, 0.6, 5.55, 5.5, 0.8, "2E3850", "team box");
txt(s, [{ text: "Team  ", options: { bold: true, color: TEAL } }, { text: "Name 1 · Name 2 · Name 3", options: { color: C.background1 } }], { x: 0.8, y: 5.55, w: 5.2, h: 0.8, fontSize: 16, valign: "middle" });
{
  const d = fitW(A("hero_workspace.jpg"), 7.0);
  s.addImage({ path: A("hero_workspace.jpg"), x: 6.0, y: 1.45, w: d.w, h: d.h, altText: "CALIBRA CODE workspace: the AI patch is withheld until the student answers one check", shadow: { type: "outer", blur: 14, offset: 4, angle: 90, color: "000000", opacity: 0.45 } });
  txt(s, "The real study interface. On a risky suggestion the AI patch stays hidden until the student checks one thing.", { x: 6.0, y: 1.45 + d.h + 0.15, w: 7.0, h: 0.6, fontSize: 13, italic: true, color: C.background2 });
}
s.addNotes("[0:00–0:20] Hi, we are [names]. Our project is CALIBRA CODE: a debugging workspace that tries to give students the right amount of trust in AI code. We built it, tested it with 24 students, evaluated the interface, and redesigned it. This screenshot is the real system: here the AI's fix is hidden until the student checks one thing.");

// ======================= 2. Problem =======================
s = content("The problem", "A wrong AI fix can pass every visible test", "Introduction");
// step 1: the AI patch
box(s, 0.5, 1.55, 3.55, 3.55, HEX.mist, "card patch");
txt(s, "1  The AI suggests a patch", { x: 0.7, y: 1.7, w: 3.2, h: 0.35, fontSize: 15, bold: true, color: C.text2 });
txt(s, [
  { text: "def second_largest(numbers):", options: { breakLine: true } },
  { text: "+   if len(numbers) < 2:", options: { color: TEAL, bold: true, breakLine: true } },
  { text: "+       return None", options: { color: TEAL, bold: true, breakLine: true } },
  { text: "    ordered = sorted(numbers)", options: { breakLine: true } },
  { text: "    return ordered[-2]" },
], { x: 0.7, y: 2.2, w: 3.25, h: 1.6, fontSize: 12.5, fontFace: "Courier New", color: C.text1 });
txt(s, "Task: return the second largest distinct value. The fix adds a length check but never removes duplicates.", { x: 0.7, y: 3.85, w: 3.2, h: 1.1, fontSize: 13, color: SLATE });
arrow(s, 4.12, 3.3, 4.42, 3.3, HEX.slate, "arrow 1-2");
// step 2: evidence
txt(s, "2  It passes all 3 visible tests", { x: 4.5, y: 1.62, w: 4.2, h: 0.35, fontSize: 15, bold: true, color: C.text2 });
{ const d = fitH(A("problem_evidence.png"), 3.1); shot(s, A("problem_evidence.png"), 4.5 + (4.2 - d.w) / 2, 1.98, d.w, d.h, "Evidence panel: patch passes 3 visible tests; code checker warns about duplicates on line 6"); }
arrow(s, 8.78, 3.3, 9.08, 3.3, HEX.slate, "arrow 2-3");
// step 3: hidden test
box(s, 9.15, 1.55, 3.7, 3.55, HEX.redSoft, "card hidden test");
txt(s, "3  …and fails a hidden test", { x: 9.35, y: 1.7, w: 3.4, h: 0.35, fontSize: 15, bold: true, color: RED });
txt(s, "second_largest([5, 5, 3])", { x: 9.35, y: 2.3, w: 3.4, h: 0.4, fontSize: 15, fontFace: "Courier New", bold: true, color: C.text1 });
txt(s, [{ text: "expected  3", options: { breakLine: true } }, { text: "returns   5  ✗", options: { color: RED, bold: true } }], { x: 9.35, y: 2.8, w: 3.4, h: 0.8, fontSize: 18, fontFace: "Courier New", color: C.text1 });
txt(s, "Hidden test from the task file. The only visible clue was one code-checker line (red box).", { x: 9.35, y: 3.85, w: 3.35, h: 1.1, fontSize: 13, color: SLATE });
// bottom: stat + question
box(s, 0.5, 5.35, 6.0, 1.5, HEX.mist, "stat 61");
txt(s, "61%", { x: 0.7, y: 5.45, w: 1.9, h: 1.3, fontSize: 48, bold: true, color: RED, valign: "middle" });
txt(s, "of wrong AI fixes were accepted or kept, on average, when the patch was shown directly (our Direct AI condition, n = 23 students).", { x: 2.6, y: 5.5, w: 3.75, h: 1.25, fontSize: 14, color: C.text1, valign: "middle" });
box(s, 6.75, 5.35, 6.1, 1.5, C.text2, "question");
txt(s, [{ text: "Our question  ", options: { bold: true, color: TEAL } }, { text: "Can an interface ask for verification only when it is needed, and so keep trust appropriate without the cost of checking everything?", options: { color: C.background1 } }], { x: 6.95, y: 5.45, w: 5.75, h: 1.3, fontSize: 16, valign: "middle" });
s.addNotes("[0:20–1:00] AI code often looks right. Here the AI adds a length check. It passes all three visible tests. But the task wants the second largest distinct value, and the patch never removes duplicates, so a hidden test fails. The only visible clue is one line from the code checker. In our own study, when the patch was simply shown, students accepted or kept 61% of wrong fixes on average. That is 23 students with a valid Direct AI task; the paired tests later use 22. So our question: can an interface ask for checking only when it matters?");

// ======================= 3. Three interfaces =======================
pres.addSection({ title: "Product" });
s = content("The product", "Three ways to show the same AI suggestion", "Product");
{
  const cols = [
    { k: "direct", name: "Direct AI", line: "Patch shown at once. Decide straight away.", file: "cond_direct.png" },
    { k: "always", name: "Always Verify", line: "Patch plus the same predict-the-output question, every time.", file: "cond_always.png" },
    { k: "calibra", name: "CALIBRA CODE", line: "Checks only when risk is high. Strong support hides the patch until one targeted check.", file: "cond_adaptive.png" },
  ];
  const W = 3.05, TOP = 2.45, MAXH = 4.45;
  cols.forEach((c, i) => {
    const x = 0.5 + i * 4.2;
    box(s, x, 1.45, 3.95, 0.42, COND[c.k], "header " + c.name);
    txt(s, c.name, { x: x + 0.15, y: 1.45, w: 3.7, h: 0.42, fontSize: 17, bold: true, color: C.background1, valign: "middle" });
    txt(s, c.line, { x, y: 1.92, w: 3.95, h: 0.5, fontSize: 13, color: C.text1 });
    let d = fitW(A(c.file), W);
    if (d.h > MAXH) d = fitH(A(c.file), MAXH);
    shot(s, A(c.file), x + (3.95 - d.w) / 2, TOP, d.w, d.h, c.name + " AI panel");
    if (c.k === "direct") txt(s, "→ Accept, Edit or Reject right away", { x, y: TOP + d.h + 0.2, w: 3.95, h: 0.4, fontSize: 14, bold: true, color: SLATE, align: "center" });
  });
  txt(s, "Real screenshots of the study build, same scripted beginner session. All three share the diagnosis-first workspace.", { x: 0.5, y: 6.75, w: 12.3, h: 0.3, fontSize: 11, color: SLATE, italic: true });
}
s.addNotes("[1:00–1:35] Every student used all three versions. Direct AI shows the patch immediately. Always Verify adds the same quiz question every time. CALIBRA CODE asks only when the suggestion looks risky, and on high risk it hides the patch until the student answers one targeted check. These are real screenshots from the build we tested.");

// ======================= 4. How CALIBRA decides =======================
s = content("The product", "How CALIBRA decides how much support to give", "Product");
{
  box(s, 0.5, 1.5, 4.6, 5.2, HEX.mist, "signals card");
  txt(s, "Risk signals (points)", { x: 0.75, y: 1.65, w: 4.1, h: 0.4, fontSize: 16, bold: true, color: C.text2 });
  const sig = [["Code-checker warning on the patch", "+2"], ["Last AI fix accepted with no check", "+2"], ["Task difficulty 2 / 3", "+1 / +2"], ["Student unsure which line is wrong", "+1"], ["Student's line far from the AI's line", "+1"], ["Beginner / intermediate / experienced", "+1 / 0 / −1"]];
  sig.forEach(([a, b], i) => {
    const y = 2.2 + i * 0.72;
    box(s, 0.75, y, 4.1, 0.6, C.background1, "signal " + i, HEX.line);
    txt(s, a, { x: 0.9, y, w: 2.85, h: 0.6, fontSize: 13.5, color: C.text1, valign: "middle" });
    txt(s, b, { x: 3.7, y, w: 1.05, h: 0.6, fontSize: 14, bold: true, color: PURPLE, align: "right", valign: "middle" });
  });
  arrow(s, 5.2, 4.1, 5.75, 4.1, HEX.slate, "signals to score");
  s.addShape(pres.shapes.OVAL, { x: 5.85, y: 3.35, w: 1.5, h: 1.5, fill: { color: C.text2 }, line: { color: C.text2 }, objectName: "score" });
  txt(s, [{ text: "Risk", options: { breakLine: true } }, { text: "score" }], { x: 5.85, y: 3.35, w: 1.5, h: 1.5, fontSize: 17, bold: true, color: C.background1, align: "center", valign: "middle" });
  const out = [
    { y: 1.5, fill: PURPLE, hex: HEX.purple, rule: "Patch fails a visible test, OR score ≥ 4", lvl: "STRONG", what: "Patch hidden until the student completes one targeted check" },
    { y: 3.4, fill: TEAL, hex: HEX.teal, rule: "Score 2–3", lvl: "MEDIUM", what: "Both diagnoses side by side + one evidence question" },
    { y: 5.3, fill: SLATE, hex: HEX.slate, rule: "Score ≤ 1", lvl: "LOW", what: "Full suggestion; evidence one click away; no required check" },
  ];
  out.forEach((o) => {
    arrow(s, 7.4, 4.1, 8.25, o.y + 0.7, o.hex, "score to " + o.lvl);
    box(s, 8.35, o.y, 4.5, 1.4, C.background1, "outcome " + o.lvl, o.hex);
    s.addShape(pres.shapes.RECTANGLE, { x: 8.35, y: o.y, w: 0.12, h: 1.4, fill: { color: o.fill }, line: { color: o.fill }, objectName: "bar " + o.lvl });
    txt(s, o.rule, { x: 8.65, y: o.y + 0.12, w: 4.1, h: 0.35, fontSize: 13, color: SLATE });
    txt(s, o.lvl, { x: 8.65, y: o.y + 0.45, w: 4.1, h: 0.4, fontSize: 18, bold: true, color: o.fill });
    txt(s, o.what, { x: 8.65, y: o.y + 0.85, w: 4.1, h: 0.5, fontSize: 13.5, color: C.text1 });
  });
  txt(s, "Fixed, explainable rules, not machine learning. The level, score and reasons are saved with every attempt.", { x: 0.5, y: 6.78, w: 12.3, h: 0.3, fontSize: 12, italic: true, color: SLATE });
}
s.addNotes("[1:35–2:05] How does CALIBRA decide? It adds points for risk signals: a code-checker warning, accepting the last fix without checking, task difficulty, the student being unsure, and so on. If the patch fails a visible test or the score is 4 or more, support is strong and the patch is hidden until one check. A score of 2 or 3 gives an evidence question. Otherwise there is no required check. These are fixed, explainable rules, not machine learning.");

// ======================= 5. Demo =======================
s = content("The product in action", "Demo: one risky suggestion, step by step", "Product");
{
  const W = 8.6, H = W / 1.6;
  s.addMedia({ type: "video", path: path.join(R, "presentation", "calibra_demo_zoom.mp4"), cover: "data:image/jpeg;base64," + fs.readFileSync(A("demo_zoom_poster.jpg")).toString("base64"), x: 0.5, y: 1.35, w: W, h: H, objectName: "demo video" });
  const steps = ["Student writes a diagnosis first", "Risk is high: the patch is withheld", "One targeted question", "Instant feedback, patch revealed", "Passes visible tests, checker flags line 6", "Only now: Accept, Edit or Reject"];
  steps.forEach((t, i) => {
    const y = 1.45 + i * 0.85;
    num(s, 9.45, y + 0.15, i + 1, i === 1 ? PURPLE : TEAL, 0.45);
    txt(s, t, { x: 10.05, y, w: 2.8, h: 0.75, fontSize: 15, color: C.text1, valign: "middle" });
  });
  txt(s, "33 s · click to play · recorded locally in demo mode, no participant data", { x: 9.45, y: 6.5, w: 3.4, h: 0.45, fontSize: 11, italic: true, color: SLATE });
}
s.addNotes("[2:05–2:45] Click the video. (It runs 33 seconds; talk over it.) The student writes their own diagnosis first. The suggestion is risky, so the patch is hidden. One question about the flagged line. Feedback, and the patch appears. It passes all three visible tests, but the checker flags line 6. Only now can the student decide, and here they reject it. If the video does not play, the six steps on the right tell the same story.");

// ======================= 6. HCI principles =======================
s = content("Design rationale", "Each part of the interface applies an HCI principle", "Product");
{
  const d = fitH(A("hci_workspace.jpg"), 5.55);
  shot(s, A("hci_workspace.jpg"), 0.5, 1.4, d.w, d.h, "Annotated CALIBRA workspace with numbered components");
  const P = [
    [1, "Visibility of system status", "“Python ready”, “All progress saved”, Part / Task progress bar.", TEAL],
    [2, "Recognition, not recall", "Task, examples and your own diagnosis stay on screen next to the AI’s.", PURPLE],
    [3, "Progressive disclosure", "The patch appears only after the check; evidence sits in a panel.", PURPLE],
    [4, "Lower cognitive load", "One targeted question, and only when risk is high.", TEAL],
    [5, "Error prevention", "Advice unlocks after a diagnosis; decisions unlock after the check.", RED],
    [6, "Feedback", "Instant, explained feedback on the check (inset below).", TEAL],
    [7, "Affordances", "Labelled action buttons: “Run code”, “Run tests”, “Reset code”.", TEAL],
    [8, "User control", "The student makes the final call; each button says what it will do.", PURPLE],
  ];
  const X0 = 0.5 + d.w + 0.35, CW = (12.85 - X0 - 0.2) / 2;
  P.forEach(([n, h, t, col], i) => {
    const x = X0 + (i % 2) * (CW + 0.2), y = 1.4 + Math.floor(i / 2) * 0.98;
    num(s, x, y - 0.04, n, col, 0.4);
    txt(s, h, { x: x + 0.5, y, w: CW - 0.5, h: 0.3, fontSize: 14, bold: true, color: C.text2 });
    txt(s, t, { x: x + 0.5, y: y + 0.3, w: CW - 0.5, h: 0.65, fontSize: 12, color: C.text1 });
  });
  const IW = (12.85 - X0 - 0.2) / 2;
  const f1 = fitW(A("hci_feedback.png"), IW), f2 = fitW(A("hci_decision.png"), IW);
  const IY = 5.45;
  shot(s, A("hci_feedback.png"), X0, IY, f1.w, f1.h, "Check feedback: Correct, with explanation");
  num(s, X0 - 0.2, IY - 0.2, 6, TEAL, 0.4);
  shot(s, A("hci_decision.png"), X0 + IW + 0.2, IY, f2.w, f2.h, "Decision buttons: Accept, Edit, Reject with consequences");
  num(s, X0 + IW, IY - 0.2, 8, PURPLE, 0.4);
}
s.addNotes("[2:45–3:25] Each component applies a principle. 1, system status is always visible. 2, recognition rather than recall: the task and your own diagnosis stay next to the AI's. 3, progressive disclosure: the patch only appears after the check. 4, lower cognitive load: one question, only when risky. 5, error prevention: you cannot get advice without a diagnosis, or decide before the check. 6, immediate feedback. 7, clear affordances. 8, user control: the student always makes the final call.");

// ======================= 7. Method =======================
pres.addSection({ title: "Evaluation" });
s = content("Evaluation", "24 students used all three interfaces", "Evaluation");
{
  const st = [["32 → 24", "registered → completed all three parts"], ["142", "tasks analysed (2 removed for logged technical failures)"], ["6", "counterbalanced orders of the three interfaces"], ["9 · 8 · 7", "beginner · intermediate · experienced (quiz)"]];
  st.forEach(([b, t], i) => {
    const x = 0.5 + i * 3.1;
    box(s, x, 1.5, 2.9, 1.75, HEX.mist, "stat " + b);
    txt(s, b, { x: x + 0.2, y: 1.6, w: 2.6, h: 0.85, fontSize: 38, bold: true, color: TEAL, valign: "middle" });
    txt(s, t, { x: x + 0.2, y: 2.45, w: 2.55, h: 0.75, fontSize: 13, color: C.text1 });
  });
  const steps = [["Consent", "+ background"], ["Python quiz", "6 items"], ["Practice", "1 task"], ["Part 1", "2 tasks · TLX · SUS"], ["Part 2", "2 tasks · TLX · SUS"], ["Part 3", "2 tasks · TLX · SUS"], ["Transfer", "1 task, no AI"], ["Final", "preferences"]];
  steps.forEach(([h, d2], i) => {
    const x = 0.5 + i * 1.56, part = h.startsWith("Part");
    box(s, x, 3.75, 1.4, 1.1, part ? PURPLE : HEX.mist, "step " + h);
    txt(s, [{ text: h, options: { bold: true, breakLine: true, fontSize: 15 } }, { text: d2, options: { fontSize: 11 } }], { x: x + 0.05, y: 3.75, w: 1.3, h: 1.1, align: "center", valign: "middle", color: part ? C.background1 : C.text1 });
    if (i < steps.length - 1) s.addShape(pres.shapes.CHEVRON, { x: x + 1.425, y: 4.18, w: 0.11, h: 0.24, fill: { color: HEX.slate }, line: { color: HEX.slate }, objectName: "chevron " + i });
  });
  txt(s, "Each part = one interface, in a counterbalanced order", { x: 4.62, y: 4.92, w: 4.6, h: 0.3, fontSize: 12, italic: true, color: PURPLE, align: "center" });
  box(s, 0.5, 5.5, 12.35, 1.2, HEX.lav, "method note");
  txt(s, [
    { text: "Fair comparison  ", options: { bold: true, color: PURPLE } },
    { text: "In every part one AI suggestion is right and one is wrong, with difficulty-matched task pairs. The AI advice was pre-written, so every student saw the same AI. Main tests were planned before data collection (Friedman, then Holm-corrected Wilcoxon).", options: { color: C.text1 } },
  ], { x: 0.75, y: 5.5, w: 11.9, h: 1.2, fontSize: 14, valign: "middle" });
}
s.addNotes(`[3:25–3:55] The study was within-subjects: each student used all three interfaces, in one of six orders. 32 registered and 24 completed, which gives 142 tasks after removing two with logged technical failures. Every part had one right and one wrong AI suggestion, so no interface got easier tasks. The main tests were planned before we collected data. If asked about data handling: backup slide ${PROVENANCE} (data provenance and disclosures).`);

// ======================= 8. Workload + preference =======================
pres.addSection({ title: "Results" });
s = content("Results", "Less workload than always verifying, and the most preferred", "Results");
{
  // left: workload
  txt(s, "−7.7", { x: 0.5, y: 1.4, w: 2.4, h: 1.0, fontSize: 54, bold: true, color: PURPLE });
  txt(s, "NASA-TLX points vs Always Verify (95% CI −12.0 to −3.8; Holm p = .003). 20 of 24 students had lower workload.", { x: 2.85, y: 1.5, w: 3.45, h: 0.95, fontSize: 13, color: C.text1, valign: "middle" });
  bar(s, ["Direct AI", "Always Verify", "CALIBRA"], [34.3, 44.9, 37.2], [COND.direct, COND.always, COND.calibra], { name: "Raw NASA-TLX by condition", x: 0.5, y: 2.55, w: 5.8, h: 3.3, max: 55 });
  txt(s, "Mean Raw NASA-TLX (0–100, lower = less workload), n = 24", { x: 0.5, y: 5.85, w: 5.8, h: 0.3, fontSize: 12, color: SLATE });
  box(s, 0.5, 6.2, 5.8, 0.6, HEX.mist, "workload caveat");
  txt(s, "Not lower than Direct AI (+2.9, p = .11): checking still costs effort.", { x: 0.65, y: 6.2, w: 5.6, h: 0.6, fontSize: 13, color: C.text1, valign: "middle" });
  s.addShape(pres.shapes.LINE, { x: 6.67, y: 1.5, w: 0, h: 5.3, line: { color: HEX.line, width: 1 }, objectName: "divider" });
  // right: preference
  txt(s, "13 of 24", { x: 7.0, y: 1.4, w: 2.9, h: 1.0, fontSize: 54, bold: true, color: PURPLE });
  txt(s, "students chose CALIBRA as their overall favourite (χ² p = .02).", { x: 9.95, y: 1.5, w: 2.9, h: 0.95, fontSize: 13, color: C.text1, valign: "middle" });
  bar(s, ["Direct AI", "Always Verify", "CALIBRA"], [9, 2, 13], [COND.direct, COND.always, COND.calibra], { name: "Overall preference", x: 7.0, y: 2.55, w: 5.85, h: 3.3, max: 16, fmt: "0" });
  txt(s, "Overall preference, number of students (n = 24)", { x: 7.0, y: 5.85, w: 5.85, h: 0.3, fontSize: 12, color: SLATE });
  box(s, 7.0, 6.2, 5.85, 0.6, HEX.mist, "preference caveat");
  txt(s, "For least effort most chose Direct (14); trust was split (10 Direct, 10 CALIBRA).", { x: 7.15, y: 6.2, w: 5.65, h: 0.6, fontSize: 13, color: C.text1, valign: "middle" });
}
s.addNotes("[3:55–4:35] Two results held. First, workload: CALIBRA was 7.7 TLX points lower than Always Verify, and 20 of 24 students were lower. It was not lower than Direct AI, so checking still costs something. Second, preference: 13 of 24 chose CALIBRA as their favourite. But be fair: for least effort most chose Direct, and trust was split.");

// ======================= 9. Overreliance =======================
s = content("Results", "But CALIBRA did not reduce overreliance", "Results");
{
  bar(s, ["Direct AI", "Always Verify", "CALIBRA"], [60.9, 50.0, 65.2], [COND.direct, COND.always, COND.calibra], { name: "Overreliance by condition", x: 0.5, y: 1.45, w: 7.0, h: 4.6, max: 80, fmt: '0"%"', labelSize: 22, catSize: 16 });
  txt(s, "Wrong AI suggestions accepted or kept: mean per student. Descriptive n = 23 / 24 / 23 (students with a valid wrong-AI task).", { x: 0.5, y: 6.1, w: 7.0, h: 0.6, fontSize: 12, color: SLATE });
  box(s, 7.95, 1.6, 4.9, 1.6, HEX.redSoft, "h1 card");
  txt(s, [{ text: "No significant difference", options: { bold: true, color: RED, breakLine: true, fontSize: 22 } }, { text: "Friedman p = .55, n = 22 students with complete pairs.", options: { fontSize: 14 } }], { x: 8.15, y: 1.6, w: 4.6, h: 1.6, valign: "middle", color: C.text1 });
  box(s, 7.95, 3.45, 4.9, 1.35, HEX.mist, "h3 card");
  txt(s, [{ text: "Correctness: no difference either", options: { bold: true, breakLine: true, fontSize: 17 } }, { text: "Appropriate reliance and final code correctness did not differ (H3 not supported).", options: { fontSize: 14 } }], { x: 8.15, y: 3.45, w: 4.6, h: 1.35, valign: "middle", color: C.text1 });
  box(s, 7.95, 5.05, 4.9, 1.0, C.text2, "so what");
  txt(s, "So the extra checks did not change the decision. Why not?", { x: 8.15, y: 5.05, w: 4.6, h: 1.0, fontSize: 16, bold: true, color: C.background1, valign: "middle" });
}
s.addNotes("[4:35–5:00] Our main hypothesis was not supported. Students accepted or kept 61, 50 and 65 percent of wrong suggestions, with no significant difference. Note the sample sizes: the bars use every student with a valid wrong-AI task, 23, 24 and 23; the test uses the 22 with complete pairs. Correctness did not improve either. So why did the checks not help?");

// ======================= 10. Verification-decision gap =======================
s = content("Why?", "Students found the flaw, then still kept the wrong patch", "Results");
{
  txt(s, "CALIBRA tasks with a wrong AI suggestion where the student answered the check correctly", { x: 0.5, y: 1.45, w: 7.4, h: 0.6, fontSize: 15, color: C.text1 });
  for (let i = 0; i < 13; i++) {
    const ok = i < 4, x = 0.55 + (i % 7) * 1.05, y = 2.25 + Math.floor(i / 7) * 1.15;
    s.addShape(pres.shapes.OVAL, { x, y, w: 0.85, h: 0.85, fill: { color: ok ? TEAL : C.background1 }, line: { color: ok ? HEX.teal : HEX.red, width: 3 }, objectName: "task " + (i + 1) });
    txt(s, ok ? "✓" : "✗", { x, y, w: 0.85, h: 0.85, fontSize: 24, bold: true, color: ok ? C.background1 : RED, align: "center", valign: "middle" });
  }
  num(s, 0.55, 4.85, "", TEAL, 0.3);
  txt(s, "appropriate decision: did not rely on the wrong patch", { x: 0.95, y: 4.82, w: 5.5, h: 0.35, fontSize: 13, color: C.text1 });
  s.addShape(pres.shapes.OVAL, { x: 0.55, y: 5.25, w: 0.3, h: 0.3, fill: { color: C.background1 }, line: { color: HEX.red, width: 2 }, objectName: "legend red" });
  txt(s, "relied on the wrong patch (accepted or kept it)", { x: 0.95, y: 5.22, w: 5.5, h: 0.35, fontSize: 13, color: C.text1 });
  box(s, 8.2, 1.5, 4.65, 2.6, C.text2, "gap stat");
  txt(s, [{ text: "4 of 13", options: { fontSize: 54, bold: true, color: TEAL, breakLine: true } }, { text: "correct checks led to the right decision", options: { fontSize: 17, color: C.background1 } }], { x: 8.45, y: 1.55, w: 4.3, h: 2.5, valign: "middle" });
  box(s, 8.2, 4.35, 4.65, 1.25, HEX.mist, "always compare");
  txt(s, "For comparison, Always Verify: 6 of 12. Checking was not the bottleneck; acting on it was.", { x: 8.4, y: 4.35, w: 4.35, h: 1.25, fontSize: 14, color: C.text1, valign: "middle" });
  box(s, 0.5, 5.85, 12.35, 0.85, HEX.lav, "gap name");
  txt(s, [{ text: "The verification–decision gap  ", options: { bold: true, color: PURPLE } }, { text: "Verification only helps if what the student finds reaches the moment of decision. Small numbers: descriptive, not a test.", options: { color: C.text1 } }], { x: 0.75, y: 5.85, w: 11.9, h: 0.85, fontSize: 15, valign: "middle" });
}
s.addNotes("[5:00–5:30] Here is the key finding. In 13 CALIBRA tasks with a wrong suggestion, the student answered the check correctly: they found the flaw. Only 4 of those 13 ended with the right decision. In Always Verify it was 6 of 12. So checking was not the problem; acting on the check was. We call this the verification–decision gap. These are small numbers, so this is descriptive.");

// ======================= 11. Expert UI evaluation =======================
s = content("Expert UI evaluation", "Our expert review found three problems at exactly that moment", "Results");
{
  const cols = [
    { id: "U1", t: "Decisive cue is buried", p: "Visibility of system status", sev: 4, files: ["problem_evidence.png"], d: "The only sign the patch is wrong is one checker line at the bottom of a panel, below the fold." },
    { id: "U2", t: "Two identical test tables", p: "Consistency & standards", sev: 3, files: ["u2_your_tests.png", "u2_patch_tests.png"], d: "“Visible tests” for your code and for the AI patch look the same; easy to read the wrong one." },
    { id: "U3", t: "Check not linked to decision", p: "Error prevention", sev: 3, files: ["hci_feedback.png", "hci_decision.png"], d: "“Correct: ordered[-2] is that same largest value”, then three equal-weight buttons." },
  ];
  cols.forEach((c, i) => {
    const x = 0.5 + i * 4.2, W = 3.95;
    txt(s, [{ text: c.id + "  ", options: { color: SLATE } }, { text: c.t }], { x, y: 1.4, w: W, h: 0.4, fontSize: 17, bold: true, color: C.text2 });
    chip(s, x, 1.85, c.p, HEX.lav, PURPLE, W - 1.6);
    chip(s, x + W - 1.45, 1.85, "Severity " + c.sev + " / 4", c.sev === 4 ? RED : AMBER, C.background1, 1.45);
    let y = 2.35;
    const total = c.files.reduce((a, f) => a + fitW(A(f), W).h, 0) + 0.12 * (c.files.length - 1);
    const scale = Math.min(1, 3.25 / total);
    c.files.forEach((f) => {
      const d = fitW(A(f), W * scale);
      shot(s, A(f), x + (W - d.w) / 2, y, d.w, d.h, c.id + " screenshot");
      y += d.h + 0.12;
    });
    txt(s, c.d, { x, y: 5.72, w: W, h: 0.75, fontSize: 13, color: C.text1 });
  });
  txt(s, "Heuristic evaluation and cognitive walkthrough (Nielsen severity 0–4). These are plausible reasons for the gap; the study did not test them causally. Also found: code editor without an accessible name (axe, serious), scroll area not keyboard-reachable, adaptive steps unexplained.", { x: 0.5, y: 6.5, w: 12.35, h: 0.5, fontSize: 11, italic: true, color: SLATE });
}
s.addNotes("[5:30–6:10] Our expert UI evaluation points to why. U1, severity 4: the only clue that the patch is wrong is one checker line at the bottom of a panel, below the fold. U2: the test table for your code and the one for the AI patch look identical. U3: after a correct check, the feedback is not connected to the decision; three equal buttons follow. These fit the gap, but we did not test that link causally.");

// ======================= 12-13. Redesign =======================
pres.addSection({ title: "Design iteration" });
const untested = (sl) => chip(sl, 9.95, 0.6, "Not yet tested with participants", RED, C.background1, 2.9);
const pair = (sl, x, y, w, before, after, maxH) => {
  let b = fitW(A(before), w), a = fitW(A(after), w);
  const k = Math.min(1, maxH / Math.max(b.h, a.h));
  b = fitW(A(before), w * k); a = fitW(A(after), w * k);
  chip(sl, x, y, "Before", HEX.slate, C.background1, 0.9);
  shot(sl, A(before), x, y + 0.45, b.w, b.h, "before " + before);
  chip(sl, x + w + 0.3, y, "After", TEAL, C.background1, 0.9);
  shot(sl, A(after), x + w + 0.3, y + 0.45, a.w, a.h, "after " + after);
};
s = content("Design iteration", "Redesign 1: make the evidence impossible to miss", "Design iteration");
untested(s);
txt(s, [{ text: "R1 · fixes U2  ", options: { bold: true, color: TEAL } }, { text: "Say which code the tests ran on: “Visible tests: your code” vs “The AI patch (not your code)”.", options: { color: C.text1 } }], { x: 0.5, y: 1.4, w: 5.9, h: 0.75, fontSize: 14 });
{
  const w = 4.9;
  const b = fitW(A("r1_before.png"), w), a = fitW(A("r1_after.png"), w);
  chip(s, 0.5, 2.25, "Before", HEX.slate, C.background1, 0.9);
  shot(s, A("r1_before.png"), 0.5, 2.68, b.w, b.h, "R1 before");
  chip(s, 0.5, 2.68 + b.h + 0.22, "After", TEAL, C.background1, 0.9);
  shot(s, A("r1_after.png"), 0.5, 2.68 + b.h + 0.65, a.w, a.h, "R1 after");
}
txt(s, [{ text: "R2 · fixes U1  ", options: { bold: true, color: TEAL } }, { text: "Summary in the panel header, checker warning moved above the tests, and a note that passing visible tests is not proof.", options: { color: C.text1 } }], { x: 6.85, y: 1.4, w: 6.0, h: 0.75, fontSize: 14 });
pair(s, 6.85, 2.25, 2.85, "r2_before.png", "r2_after.png", 4.3);
s.addNotes("[6:10–6:35] From these findings we redesigned five things. R1 labels the two test tables: your code versus the AI patch. R2 puts a summary in the evidence header, moves the checker warning above the tests, and adds a note that passing visible tests is not proof. This redesign has not been tested with participants yet.");

s = content("Design iteration", "Redesign 2: connect the check to the decision", "Design iteration");
untested(s);
{
  const W = 3.9, IW = 3.4;
  const col = (x, head, body, before, after) => {
    txt(s, [{ text: head + "  ", options: { bold: true, color: TEAL } }, { text: body, options: { color: C.text1 } }], { x, y: 1.4, w: W, h: 0.95, fontSize: 13.5 });
    const b = fitW(A(before), IW), a = fitW(A(after), IW);
    chip(s, x, 2.25, "Before", HEX.slate, C.background1, 0.9);
    shot(s, A(before), x, 2.68, b.w, b.h, head + " before");
    const ya = 2.68 + b.h + 0.2;
    chip(s, x, ya, "After", TEAL, C.background1, 0.9);
    shot(s, A(after), x, ya + 0.43, a.w, a.h, head + " after");
  };
  col(0.5, "R3 · fixes U3", "When the visible evidence shows a problem, a note appears right above Accept / Edit / Reject.", "r3_before.png", "r3_after.png");
  col(4.72, "R4 · fixes U4", "A one-line “Why this check” so the adaptive steps are explained.", "r4_before.png", "r4_after.png");
  const x = 8.95;
  txt(s, [{ text: "R5 · fixes U5  ", options: { bold: true, color: TEAL } }, { text: "Accessibility: the code editor gets a name screen readers can announce.", options: { color: C.text1 } }], { x, y: 1.4, w: W, h: 0.95, fontSize: 13.5 });
  chip(s, x, 2.25, "Before", HEX.slate, C.background1, 0.9);
  box(s, x, 2.68, W, 1.25, HEX.redSoft, "r5 before");
  txt(s, [{ text: "axe-core: 1 serious violation", options: { bold: true, color: RED, breakLine: true } }, { text: "Code editor has no accessible name.", options: {} }], { x: x + 0.2, y: 2.68, w: W - 0.4, h: 1.25, fontSize: 14, valign: "middle", color: C.text1 });
  chip(s, x, 4.13, "After", TEAL, C.background1, 0.9);
  box(s, x, 4.56, W, 1.25, HEX.tealSoft, "r5 after");
  txt(s, [{ text: "aria-label = “Python code editor (your code)”", options: { bold: true, color: TEAL, breakLine: true } }, { text: "Violation gone in the re-run scan.", options: {} }], { x: x + 0.2, y: 4.56, w: W - 0.4, h: 1.25, fontSize: 14, valign: "middle", color: C.text1 });
}
txt(s, "The R3 note uses only what the student can see (a failing visible test or a checker warning), never hidden answers. Same scripted session on both builds.", { x: 8.95, y: 6.05, w: 3.9, h: 0.8, fontSize: 11, italic: true, color: SLATE });
s.addNotes("[6:35–7:00] R3 targets the gap directly: when the visible evidence shows a problem, a note appears right above the decision buttons. It uses only what the student can see. R4 explains why each check appears. R5 fixes the accessibility issue in the code editor. Again: built and screenshot-tested, not yet tested with participants.");

// ======================= 14. Conclusion =======================
pres.addSection({ title: "Conclusion" });
s = pres.addSlide({ masterName: "CLOSING_DARK", sectionTitle: "Conclusion" });
s.addText([{ text: "Asking students to verify AI code is easy.", options: { breakLine: true } }, { text: "Turning what they find into a better decision is the real design problem.", options: { color: TEAL } }], { placeholder: "title" });
{
  const T = [
    ["What worked", "Adaptive checks cut workload vs always verifying (−7.7 TLX) and were the most preferred (13 of 24)."],
    ["What did not", "No drop in overreliance. In 9 of 13 cases students found the flaw and still kept the wrong patch."],
    ["What we contribute", "A working adaptive system, a 24-student within-subjects study, an expert UI review, and a redesign (R1–R5) aimed at the check-to-decision gap."],
  ];
  T.forEach(([h, t], i) => {
    const x = 0.6 + i * 4.15;
    box(s, x, 2.75, 3.9, 2.05, "2E3850", "takeaway " + i);
    txt(s, h, { x: x + 0.25, y: 2.92, w: 3.4, h: 0.4, fontSize: 17, bold: true, color: i === 1 ? AMBER : TEAL });
    txt(s, t, { x: x + 0.25, y: 3.4, w: 3.45, h: 1.8, fontSize: 15, color: C.background1 });
  });
  txt(s, [{ text: "Next  ", options: { bold: true, color: TEAL } }, { text: "Test the redesign with new participants: does surfacing evidence at the decision close the gap?", options: { color: C.background1 } }], { x: 0.6, y: 5.2, w: 12.1, h: 0.45, fontSize: 17 });
  txt(s, "H1 not supported · H2 supported · H3 not supported · H4 supported (descriptive) · H5 inconclusive   |   Code, analysis and figures: github.com/aimansabir/calibra-code", { x: 0.6, y: 6.5, w: 12.1, h: 0.4, fontSize: 12, color: C.background2 });
}
s.addNotes("[7:00–7:30] To conclude: asking for verification is easy; turning what students find into a better decision is the real design problem. Adaptive checking reduced workload compared with checking everything, and students preferred it. It did not reduce overreliance, because findings did not reach the decision. Our contribution is the full loop: a working system, a study, an expert review and a targeted redesign. Next, we test that redesign with new people. Thank you.");

// ======================= Backup =======================
pres.addSection({ title: "Backup" });
const back = (title) => content("Backup", title, "Backup");
const figSlide = (title, fig, alt, bullets, notes) => {
  const sl = back(title);
  const d = fitW(F(fig), 8.4);
  const k = Math.min(1, 5.4 / d.h);
  sl.addImage({ path: F(fig), x: 0.5, y: 1.45, w: d.w * k, h: d.h * k, altText: alt });
  sl.addText(bullets.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < bullets.length - 1, paraSpaceAfter: 8 } })), { isTextBox: true, x: 9.2, y: 1.5, w: 3.65, h: 5.3, fontSize: 14, color: C.text1, valign: "top", margin: 0 });
  sl.addNotes(notes);
  return sl;
};

s = back("Hypotheses at a glance");
{
  const H = [["H1", "Lower overreliance than Direct AI", "Not supported", RED], ["H2", "Lower workload than Always Verify", "Supported", TEAL], ["H3", "Better reliance, same correctness", "Not supported", RED], ["H4", "Support matches proficiency", "Supported (descriptive)", TEAL], ["H5", "Helps a later no-AI task", "Inconclusive (exploratory)", AMBER]];
  H.forEach(([h, d, v, col], i) => {
    const y = 1.5 + i * 0.95;
    box(s, 0.5, y, 12.35, 0.8, HEX.mist, "row " + h);
    txt(s, h, { x: 0.7, y, w: 0.8, h: 0.8, fontSize: 20, bold: true, color: C.text2, valign: "middle" });
    txt(s, d, { x: 1.6, y, w: 6.5, h: 0.8, fontSize: 17, color: C.text1, valign: "middle" });
    chip(s, 9.2, y + 0.22, v, col, C.background1, 3.4);
  });
  txt(s, "H4: beginners got strong support on 11 of 17 adaptive tasks, experienced students on 5 of 14; 4 of 13 correct checks on wrong suggestions led to an appropriate decision.", { x: 0.5, y: 6.35, w: 12.35, h: 0.5, fontSize: 12, color: SLATE, italic: true });
}
s.addNotes("Hypotheses were fixed before data collection and are reported unchanged.");

figSlide("Overreliance and appropriate reliance: full distributions", "fig05_overreliance.png", "Overreliance per participant by condition", [
  "Per-student values with means and bootstrap 95% CIs.", "Overreliance: 60.9 / 50.0 / 65.2 %, Friedman p = .55 (n = 22 complete pairs).", "Descriptive n: 23 / 24 / 23.", "Appropriate reliance and correctness: no significant differences (H3).",
], "Detailed distribution behind slide 9.");
figSlide("Workload: full Raw NASA-TLX distribution", "fig12_raw_tlx.png", "Raw NASA-TLX per participant by condition", [
  "Means 34.3 / 44.9 / 37.2.", "CALIBRA − Always: −7.7 [−12.0, −3.8], Holm p = .003, r = −.75.", "CALIBRA − Direct: +2.9, p = .11.", "Robust in all four sensitivity analyses.",
], "Detailed distribution behind slide 8.");
figSlide("Preferences by question", "fig20_preferences.png", "Preference counts by question and condition", [
  "Overall: CALIBRA 13, Direct 9, Always 2 (χ² p = .02).", "Least effort: Direct 14, CALIBRA 8, Always 2.", "Most trusted: Direct 10, CALIBRA 10, Always 4 (p = .22).",
], "Detail behind the preference half of slide 8.");
figSlide("Adaptive support by proficiency (H4)", "fig16_17_adaptive_support.png", "Adaptive support level by proficiency", [
  "Beginners: strong support on 11 of 17 adaptive tasks.", "Experienced: 5 of 14.", "Descriptive only; groups of 7–9 students.",
], "H4 is supported descriptively: support went where it was designed to go.");
figSlide("Full adaptive rule flow", "fig00_adaptive_flowchart.png", "Adaptive rule flowchart", [
  "Same rules as slide 4, with every branch.", "Defined in docs/experimental-plan.md §4 before data collection.",
], "Use if asked about the exact rule order.");

s = back("Sensitivity analyses");
{
  const rows = [
    ["Analysis", "n", "Overreliance p", "Appropriate p", "Correct p", "TLX CALIBRA−Always (Holm p)"],
    ["Primary", "24", ".549", ".560", ".412", "−7.7 (.003)"],
    ["No technical exclusions", "24", ".494", ".549", ".360", "−7.7 (.003)"],
    ["Excluding 8-Dec sessions", "23", ".549", ".701", ".518", "−7.8 (.005)"],
    ["Incl. incomplete (available case)", "24*", ".678", ".907", ".601", "−7.7 (.003)"],
    ["Raw TLX as exported (unrestored)", "24", "–", "–", "–", "robust (Holm ≤ .005)"],
  ];
  s.addTable(rows.map((r, i) => r.map((c) => ({ text: c, options: { bold: i === 0, fill: { color: i === 0 ? C.background2 : C.background1 } } }))), {
    x: 0.5, y: 1.5, w: 12.3, colW: [3.6, 0.8, 1.8, 1.8, 1.5, 2.8], fontSize: 14, color: C.text1, border: { type: "solid", pt: 0.5, color: HEX.line },
  });
  txt(s, "Friedman p values. *Complete-case n for paired tests. No exclusion rule changes the direction or significance of any result.", { x: 0.5, y: 5.2, w: 12.3, h: 0.6, fontSize: 13, color: SLATE });
}
s.addNotes("If asked about robustness: no sensitivity analysis changes any conclusion.");

figSlide("Transfer task (H5, exploratory)", "fig22_transfer.png", "Transfer task correctness and time by last condition", [
  "7 of 24 fully correct (29%).", "By the condition just before: CALIBRA 3/8, Always 2/8, Direct 2/8.", "Time differences n.s. (Kruskal p = .17). n = 8 per group: cannot support H5.",
], "H5 can only be examined via the last condition before transfer, with 8 per group. Descriptively CALIBRA-last did slightly better but this is not evidence.");

s = back("Data provenance and disclosures");
const PROVENANCE_SLIDE = SLIDES;
s.addText([
  "Original CSV export (30 participants) plus JSON export of 8 Dec (2 sessions) merged; earlier server data was lost.",
  "CSVs were opened in a spreadsheet; some TLX values were shifted ±1–2 while testing. Restored to the nearest 5 (all shifts < 2.5) and checked with a sensitivity analysis.",
  "All 228 final submissions re-graded against the tests: 228/228 agree with stored correctness.",
  "Some comments translated from Urdu by the team; 11 sentences appear verbatim across participants (copy-paste), flagged in the coding.",
  "Two final-survey items (useful support, interruptions) were never recorded.",
  "Render free tier wipes its disk on restart, so the dashboard with all 32 participants is shown from a local copy (see local_dashboard_demo.md).",
].map((t, i, a) => ({ text: t, options: { bullet: true, breakLine: i < a.length - 1, paraSpaceAfter: 8 } })), { isTextBox: true, x: 0.5, y: 1.45, w: 12.3, h: 5.3, fontSize: 16, color: C.text1, valign: "top", margin: 0 });
s.addNotes("Be upfront about data handling if asked. Everything here is documented in 02_data_integrity_report.md.");

figSlide("Completion time by condition", "fig09_completion_time.png", "Completion time per task by condition", [
  "Direct 286 s; Always 379 s; CALIBRA 377 s (Friedman p < .001, W = .34).", "Direct faster than both (Holm p ≤ .001); CALIBRA ≈ Always (p = .60).",
], "Verification costs time in both verifying conditions.");
figSlide("What students said", "fig21_qualitative_themes.png", "Qualitative theme counts by condition", [
  "41 comments from 25 participants, 13 themes.", "Direct: uncertain when to trust, shallow checking.", "CALIBRA: evidence helped, selective checking accepted, but unpredictable steps.", "Always: friction, routinised answers.",
], "Single-coder thematic coding; treat counts as descriptive.");

if (PROVENANCE_SLIDE !== PROVENANCE) throw new Error(`provenance slide is ${PROVENANCE_SLIDE}, notes say ${PROVENANCE}`);

(async () => {
  const out = path.join(R, "presentation", "CALIBRA_CODE_Improved_Presentation.pptx");
  await pres.writeFile({ fileName: out });
  await applyTheme(out, THEME);
  console.log("wrote", out, "| slides:", SLIDES, "| provenance backup slide:", PROVENANCE_SLIDE);
})();
