// Builds presentation/CALIBRA_CODE_V2_Presentation.pptx: case study + V2 redesign + follow-up usability study.
// Earlier decks (build_deck.cjs, build_deck_v2.cjs) and their outputs are left unchanged.
// Follow-up results come only from UX_SUMMARY (ux_summary.json written by analysis/ux_followup.py on real,
// non-demo sessions). Without it the results slide says so and shows no numbers.
// Run from research_phase3/:  NODE_PATH=<dir with pptxgenjs> APPLY_THEME=<pptx skill>/scripts/apply_theme.js node scripts/build_deck_v2.cjs
// Every number comes from tables/*.csv (see 03_statistical_analysis.md); screenshots come from
// scripts/ui/capture_case_study.cjs (local demo-mode server) via scripts/ui/build_v2_assets.py.
const pptxgen = require("pptxgenjs");
const fs = require("fs");
const path = require("path");
const R = path.resolve(__dirname, "..");
const A = (f) => path.join(R, "presentation", "v2_assets", f);
const F = (f) => path.join(R, "figures", f);
const A3 = (f) => path.join(R, "presentation", "v3_assets", f);
const UX = process.env.UX_SUMMARY && fs.existsSync(process.env.UX_SUMMARY) ? JSON.parse(fs.readFileSync(process.env.UX_SUMMARY, "utf8")) : null;
const UXF = (f) => path.join(path.dirname(process.env.UX_SUMMARY || "."), f);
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
const PROVENANCE = 29; // backup slide number referenced in the notes; asserted at build time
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
txt(s, "A Python debugging workspace that asks students to verify AI code only when the suggestion looks risky. Built, tested with 24 students, evaluated, then redesigned as V2 with a follow-up usability study.", { x: 0.6, y: 4.05, w: 5.5, h: 1.2, fontSize: 16, color: C.background2 });
box(s, 0.6, 5.55, 5.5, 0.8, "2E3850", "team box");
txt(s, [{ text: "Team  ", options: { bold: true, color: TEAL } }, { text: "Name 1 · Name 2 · Name 3", options: { color: C.background1 } }], { x: 0.8, y: 5.55, w: 5.2, h: 0.8, fontSize: 16, valign: "middle" });
{
  const d = fitW(A("hero_workspace.jpg"), 7.0);
  s.addImage({ path: A("hero_workspace.jpg"), x: 6.0, y: 1.45, w: d.w, h: d.h, altText: "CALIBRA CODE workspace: the AI patch is withheld until the student answers one check", shadow: { type: "outer", blur: 14, offset: 4, angle: 90, color: "000000", opacity: 0.45 } });
  txt(s, "The real study interface. On a risky suggestion the AI patch stays hidden until the student checks one thing.", { x: 6.0, y: 1.45 + d.h + 0.15, w: 7.0, h: 0.6, fontSize: 13, italic: true, color: C.background2 });
}
s.addNotes("[0:00\u20130:15] Hi, we are [names]. CALIBRA CODE is a debugging workspace that tries to give students the right amount of trust in AI code. We built it, tested it with 24 students, found where the interface failed, and redesigned it.");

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
s.addNotes("[0:15\u20130:45] AI code often looks right. This fix passes all three visible tests but fails a hidden one, because it never removes duplicates. The only clue is one checker line. When the patch was simply shown, students accepted or kept 61% of wrong fixes: 23 students with a valid Direct task; the paired tests use 22. So: can an interface ask for checking only when it matters?");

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
s.addNotes("[0:45\u20131:05] Every student used all three versions. Direct AI shows the patch at once. Always Verify asks the same question every time. CALIBRA asks only when the suggestion looks risky, and on high risk hides the patch until one targeted check. Real screenshots of the build we tested.");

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
s.addNotes("[1:05\u20131:25] CALIBRA adds points for risk signals: a checker warning, accepting the last fix unchecked, difficulty, the student being unsure. A failing visible test or 4 points means strong support; 2 or 3 an evidence question; otherwise no required check. Fixed, explainable rules, not machine learning.");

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
s.addNotes("[1:25\u20131:55] Click to play; talk over it. Diagnosis first. Risky, so the patch is hidden. One question about the flagged line. Feedback, then the patch. It passes the visible tests, but the checker flags line 6. Only then the decision. If the video fails, the six steps tell the same story.");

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
s.addNotes(`[1:55–2:15] Within-subjects: each student used all three interfaces, in six counterbalanced orders. 24 of 32 completed; 142 tasks after two logged technical failures. Every part had one right and one wrong AI suggestion. Tests were planned before data collection. If asked about data handling: backup slide ${PROVENANCE} (data provenance and disclosures).`);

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
s.addNotes("[2:15\u20132:45] Two results held. Workload: 7.7 TLX points lower than Always Verify; 20 of 24 students lower. Not lower than Direct, so checking still costs effort. Preference: 13 of 24 chose CALIBRA. Fairly: for least effort most chose Direct, and trust was split.");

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
s.addNotes("[2:45\u20133:05] Our main hypothesis was not supported: 61, 50 and 65 percent of wrong suggestions kept, no significant difference. The bars use 23, 24 and 23 students; the test uses the 22 with complete pairs. Correctness did not improve either. Why not?");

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
s.addNotes("[3:05\u20133:30] In 13 CALIBRA tasks the student answered the check correctly: they found the flaw. Only 4 of 13 ended with the right decision; Always Verify 6 of 12. Checking was not the problem; acting on it was. We call it the verification\u2013decision gap. Small numbers, so descriptive.");

// ======================= 10. Findings -> requirements =======================
pres.addSection({ title: "Redesign" });
s = content("From findings to requirements", "What the study and our review told us to fix", "Redesign");
{
  const head = ["What we found", "Evidence", "V2 design response"];
  const rows = [
    ["Students found the flaw, then kept the wrong patch", "Study: 4 of 13 correct checks → right decision", "Check shrinks to its result; evidence summary + warning sit directly above Accept / Edit / Reject"],
    ["Decisive evidence buried below the fold (U1, severity 4)", "Expert review; decision buttons ~1.75 screens down", "Two panels; evidence and decision in one view"],
    ["Two identical test tables (U2)", "Expert review", "“Your code” results under the editor; the AI fix’s results only in the evidence card"],
    ["Adaptive steps feel unpredictable (U4)", "Expert review; participant comments (CALIBRA theme)", "Every check says why it is asked; per-task stage bar"],
    ["Long, repetitive session; progress easy to lose", "Session design: 27 per-task ratings + 3 × 20-item questionnaires; team observations", "“Task n of 4” always visible; one short questionnaire per version"],
    ["Many actions compete for attention", "Team observations; walkthrough", "One primary next action in a fixed footer, with a one-line hint"],
  ];
  const cell = (t, o = {}) => ({ text: t, options: { fontSize: 13, color: C.text1, valign: "middle", ...o } });
  s.addTable(
    [head.map((h) => cell(h, { bold: true, color: C.background1, fill: { color: C.text2 } })), ...rows.map((r, i) => [cell(r[0], { bold: true, fill: { color: i % 2 ? C.background1 : HEX.mist } }), cell(r[1], { color: SLATE, fill: { color: i % 2 ? C.background1 : HEX.mist } }), cell(r[2], { color: PURPLE, bold: true, fill: { color: i % 2 ? C.background1 : HEX.mist } })])],
    { x: 0.5, y: 1.45, w: 12.35, colW: [4.0, 3.7, 4.65], rowH: 0.7, border: { type: "solid", pt: 0.5, color: HEX.line }, margin: [4, 8, 4, 8] },
  );
  txt(s, "The redesign targets identifiable problems; whether it fixes them is tested in the follow-up study, not assumed. Expert-review links to the gap are plausible, not causal.", { x: 0.5, y: 6.55, w: 12.35, h: 0.45, fontSize: 12, italic: true, color: SLATE });
}
s.addNotes("[3:30–4:10] Our results told us what to fix. Students found the flaw but kept the patch. The decisive evidence was below the fold: the decision buttons sat almost two screens down. Two test tables looked identical. Adaptive steps felt unpredictable. And the session was long and repetitive: 27 per-task ratings plus three 20-item questionnaires. Each problem has a specific V2 response on the right. Whether V2 actually fixes them, we test, not assume.");

// ======================= 11. V1 vs V2 =======================
s = content("CALIBRA CODE V2", "Same task, same moment: V1 vs V2", "Redesign");
{
  const H = 5.1, Y = 1.45;
  const d1 = fitH(A3("v1_letter_full.png"), H);
  chip(s, 0.5, Y - 0.02, "V1 · original", HEX.slate, C.background1, 1.55);
  shot(s, A3("v1_letter_full.png"), 0.5, Y + 0.42, d1.w, d1.h, "V1 full page at the decision stage");
  // where the first screen ends, and where the decision buttons are (measured from the DOM: 1000 of 1989 px; decisions at 1754 px)
  const top = Y + 0.42, hh = d1.h;
  const yFold = top + (1000 / 1989) * hh, yDec = top + (1754 / 1989) * hh;
  s.addShape(pres.shapes.LINE, { x: 0.35, y: yFold, w: d1.w + 0.3, h: 0, line: { color: HEX.red, width: 2, dashType: "dash" }, objectName: "fold line" });
  txt(s, "end of first screen", { x: 0.5 + d1.w + 0.1, y: yFold - 0.17, w: 1.6, h: 0.34, fontSize: 11, bold: true, color: RED });
  arrow(s, 0.5 + d1.w + 1.2, yDec + 0.22, 0.5 + d1.w + 0.05, yDec + 0.05, HEX.red, "decision pointer");
  txt(s, "decision buttons: 1.75 screens down", { x: 0.5 + d1.w + 0.1, y: yDec + 0.2, w: 1.75, h: 0.6, fontSize: 11, bold: true, color: RED });
  const X2 = 6.45, W2 = 6.1;
  const d2 = fitW(A3("v2_letter_decide.png"), W2);
  chip(s, X2, Y - 0.02, "V2 · redesign", PURPLE, C.background1, 1.55);
  shot(s, A3("v2_letter_decide.png"), X2, Y + 0.42, d2.w, d2.h, "V2 workspace at the decision stage");
  const yb = Y + 0.42 + d2.h + 0.2;
  box(s, X2, yb, W2, 0.85, HEX.lav, "v2 caption");
  txt(s, [{ text: "One view  ", options: { bold: true, color: PURPLE } }, { text: "Task progress, the AI fix, the evidence (fails 1 visible test), the finished check and the decision are all visible without scrolling.", options: { color: C.text1 } }], { x: X2 + 0.2, y: yb, w: W2 - 0.4, h: 0.85, fontSize: 13, valign: "middle" });
  txt(s, "Task letter-grade, decision stage, 1600 × 1000 window, local demo build. Positions measured from the page; a design measurement, not participant data.", { x: X2, y: yb + 0.92, w: W2, h: 0.4, fontSize: 10.5, italic: true, color: SLATE });
}
s.addNotes("[4:10–4:50] Here is the same task at the same moment. On the left, the original: three dense columns. The decision buttons are below this red line, about 1.75 screens down, so the evidence and the decision are never seen together. On the right, V2: two panels, task progress at the top, and the fix, the evidence, the finished check and the decision in one view. This is measured from the page, not from participants.");

// ======================= 12. V2 design moves =======================
s = content("CALIBRA CODE V2", "Five interaction changes, not just a new look", "Redesign");
{
  const item = (x, y, w, n, head, principle, body, file, iw) => {
    num(s, x, y, n, PURPLE, 0.4);
    txt(s, head, { x: x + 0.5, y: y - 0.02, w: w - 0.5, h: 0.32, fontSize: 15, bold: true, color: C.text2 });
    chip(s, x + 0.5, y + 0.33, principle, HEX.lav, PURPLE, Math.min(w - 0.5, principle.length * 0.085 + 0.4));
    txt(s, body, { x: x + 0.5, y: y + 0.72, w: w - 0.5, h: 0.3, fontSize: 12, color: C.text1 });
    if (file) {
      const d = fitW(A3(file), iw || w - 0.5);
      shot(s, A3(file), x + 0.5, y + 1.08, d.w, d.h, head);
      return d.h;
    }
    return 0;
  };
  const LW = 6.2, RX = 6.85, RW = 6.0;
  item(0.5, 1.45, LW, 1, "Progress always visible", "Visibility of system status", "Task n of 4 and a segment bar in the header.", "v2_header.png");
  item(0.5, 3.0, LW, 2, "A stage bar for each task", "Recognition, not recall", "Diagnose → Suggestion → Check → Decide → Submit.", "v2_stages.png", 3.6);
  item(0.5, 4.88, LW, 3, "One next action", "Reduce competing choices", "One purple button in a fixed footer, with a one-line hint.", "v2_foot.png", 3.2);
  item(RX, 1.45, RW, 4, "Evidence next to the decision", "Visibility · error prevention", "Summary chips for tests and the code checker; details one click away.", "v2_evidence.png", 4.6);
  item(RX, 4.2, RW, 5, "Shorter journey", "Cognitive load · user control", "A one-screen onboarding; checks say why they are asked; one short questionnaire per version instead of after every task.", null);
  box(s, RX + 0.5, 5.55, RW - 0.5, 1.1, HEX.mist, "kept constant");
  txt(s, [{ text: "Kept the same  ", options: { bold: true, color: TEAL } }, { text: "adaptive rules, AI suggestions, tasks, grader and event log. Only the interaction design changed.", options: { color: C.text1 } }], { x: RX + 0.7, y: 5.55, w: RW - 0.9, h: 1.1, fontSize: 13, valign: "middle" });
}
s.addNotes("[4:50–5:25] V2 is not just a new colour scheme; five interaction changes. One, progress is always visible. Two, each task has a stage bar, so students know where they are. Three, there is one primary next action. Four, the evidence summary sits right above the decision. Five, a shorter journey: one-screen onboarding, checks that explain themselves, and one questionnaire per version. The adaptive rules underneath are exactly the same.");

// ======================= 13. Follow-up study design =======================
pres.addSection({ title: "Follow-up study" });
s = content("Follow-up usability study", "Does V2 reduce fatigue without weakening verification?", "Follow-up study");
{
  box(s, 0.5, 1.4, 12.35, 0.75, C.text2, "rq");
  txt(s, [{ text: "New research question  ", options: { bold: true, color: TEAL } }, { text: "Can a streamlined interface reduce interaction fatigue and improve usability while preserving meaningful verification of AI-generated code?", options: { color: C.background1 } }], { x: 0.7, y: 1.4, w: 12.0, h: 0.75, fontSize: 14.5, valign: "middle" });
  // design diagram
  txt(s, "Within-subjects, counterbalanced (planned n = 6)", { x: 0.5, y: 2.4, w: 6, h: 0.35, fontSize: 15, bold: true, color: C.text2 });
  const row = (y, label, a, b) => {
    txt(s, label, { x: 0.5, y, w: 1.3, h: 0.6, fontSize: 13, bold: true, color: SLATE, valign: "middle" });
    [a, b].forEach((v, i) => {
      const x = 1.85 + i * 2.25;
      box(s, x, y, 2.05, 0.6, v === "V1" ? HEX.slate : PURPLE, "block " + label + i);
      txt(s, [{ text: v + "  ", options: { bold: true } }, { text: i === 0 ? "tasks X" : "tasks Y", options: { fontSize: 12 } }], { x, y, w: 2.05, h: 0.6, fontSize: 15, color: C.background1, align: "center", valign: "middle" });
    });
  };
  row(2.85, "3 students", "V1", "V2");
  row(3.6, "3 students", "V2", "V1");
  txt(s, "Each version: 2 debugging tasks (one correct, one wrong AI fix), then the same short questionnaire. Same adaptive mechanism in both.", { x: 0.5, y: 4.35, w: 6.0, h: 0.8, fontSize: 12.5, color: C.text1 });
  box(s, 0.5, 5.25, 6.0, 1.45, HEX.redSoft, "limits");
  txt(s, [{ text: "Honest limits  ", options: { bold: true, color: RED } }, { text: "Formative, 6 people: no statistical claims. Layout and questionnaire flow change together, so we evaluate the whole experience, not single changes. Task sets not perfectly matched (order counterbalanced).", options: { color: C.text1 } }], { x: 0.7, y: 5.25, w: 5.65, h: 1.45, fontSize: 12, valign: "middle" });
  // measures
  txt(s, "What we measure (not “does it look better?”)", { x: 6.9, y: 2.4, w: 6, h: 0.35, fontSize: 15, bold: true, color: C.text2 });
  const M = [
    ["Behaviour (logged)", "Task time without questionnaires · time to decision · dead clicks on disabled or non-interactive areas · correct AI decisions", TEAL],
    ["Observed", "Help requests · moments of confusion (defined coding sheet)", TEAL],
    ["Objective probes", "“What did the evidence show?” and “How many tasks are left?”, scored against what really happened", PURPLE],
    ["Self-report", "SUS · effort · repetitiveness · engagement · progress · next-action clarity · final preference", SLATE],
  ];
  M.forEach(([h, b, col], i) => {
    const y = 2.85 + i * 0.98;
    s.addShape(pres.shapes.RECTANGLE, { x: 6.9, y, w: 0.1, h: 0.85, fill: { color: col }, line: { color: col }, objectName: "m bar " + i });
    txt(s, h, { x: 7.15, y, w: 5.7, h: 0.3, fontSize: 13.5, bold: true, color: C.text2 });
    txt(s, b, { x: 7.15, y: y + 0.3, w: 5.7, h: 0.6, fontSize: 12, color: C.text1 });
  });
}
s.addNotes("[5:25–6:00] A redesign is only a claim until people use it. So we added a follow-up study with its own question: can a streamlined interface reduce fatigue while keeping meaningful verification? Six students use both versions, half starting with each. We measure behaviour, not opinions about looks: task time without questionnaires, dead clicks, help requests, and two objective probes: what did the evidence show, and how many tasks are left. Six people is formative, so no significance claims.");

// ======================= 14. Follow-up results =======================
s = content("Follow-up usability study", UX ? `Results: ${UX.n_complete} participant${UX.n_complete === 1 ? "" : "s"}, V1 vs V2` : "Results: data collection in progress", "Follow-up study");
{
  const KEY = ["task_time_s_total", "dead_presses", "help_requests", "confusion_moments", "evidence_probe_correct", "progress_probe_correct", "appropriate_decisions", "sus", "ux_repetitive", "ux_effort"];
  const rows = KEY.map((k) => {
    const m = UX && UX.measures.find((x) => x.key === k);
    const label = { task_time_s_total: "Task time, 2 tasks (s) ↓", dead_presses: "Dead clicks ↓", help_requests: "Help requests ↓", confusion_moments: "Confusion moments ↓", evidence_probe_correct: "Found the evidence (probe) ↑", progress_probe_correct: "Knew tasks left (probe) ↑", appropriate_decisions: "Appropriate AI decisions (of 2) ↑", sus: "SUS (0–100) ↑", ux_repetitive: "Felt repetitive (1–7) ↓", ux_effort: "Mental effort (1–7) ↓" }[k];
    if (!m || !m.n) return [label, "–", "–", "–"];
    const f = (v) => (Math.round(v * 10) / 10).toString();
    return [label, f(m.v1_median), f(m.v2_median), `${m.better_in_v2} better · ${m.worse_in_v2} worse · ${m.tied} tied (n = ${m.n})`];
  });
  const cell = (t, o = {}) => ({ text: t, options: { fontSize: 13, color: C.text1, valign: "middle", ...o } });
  s.addTable(
    [["Measure", "V1 median", "V2 median", "Participants (V2 vs V1)"].map((h) => cell(h, { bold: true, color: C.background1, fill: { color: C.text2 } })), ...rows.map((r, i) => r.map((c, j) => cell(c, { bold: j === 0, fill: { color: i % 2 ? C.background1 : HEX.mist }, align: j && j < 3 ? "center" : "left" })))],
    { x: 0.5, y: 1.45, w: 8.2, colW: [3.0, 1.2, 1.2, 2.8], rowH: 0.44, border: { type: "solid", pt: 0.5, color: HEX.line }, margin: [3, 8, 3, 8] },
  );
  if (UX && UX.n_complete > 0) {
    const pref = UX.preferences.ux_prefer_overall || { v1: 0, v2: 0 };
    box(s, 9.0, 1.45, 3.85, 1.9, C.text2, "pref");
    txt(s, [{ text: `${pref.v2} of ${pref.v1 + pref.v2}`, options: { fontSize: 44, bold: true, color: TEAL, breakLine: true } }, { text: "would rather use V2 for their own coding", options: { fontSize: 14, color: C.background1 } }], { x: 9.2, y: 1.45, w: 3.5, h: 1.9, valign: "middle" });
    if (fs.existsSync(UXF("fig_ux_core.png"))) { const d = fitW(UXF("fig_ux_core.png"), 3.85); shot(s, UXF("fig_ux_core.png"), 9.0, 3.55, d.w, Math.min(d.h, 2.9), "Paired per-participant plots"); }
  } else {
    box(s, 9.0, 1.45, 3.85, 4.4, HEX.lav, "pending");
    txt(s, [
      { text: "No results yet", options: { fontSize: 22, bold: true, color: PURPLE, breakLine: true } },
      { text: "The study mode, logging, questionnaire and analysis are built and tested end to end in demo mode. This table fills from real sessions only (demo data is excluded). Nothing here is estimated.", options: { fontSize: 13.5, color: C.text1 } },
    ], { x: 9.2, y: 1.55, w: 3.5, h: 4.2, valign: "top" });
  }
  txt(s, "Medians over participants; “better” counts people, not significance. Formative evaluation; results describe the redesigned experience as a whole.", { x: 0.5, y: 6.55, w: 12.35, h: 0.4, fontSize: 11.5, italic: true, color: SLATE });
}
s.addNotes(UX && UX.n_complete > 0
  ? `[6:00–6:40] These are the follow-up results from ${UX.n_complete} participants. Read the table as medians and as how many people did better or worse in V2. Say the ones that went against V2 as clearly as the ones that favour it. This is formative: it tells us where V2 helps and where it still needs work, not a statistical proof.`
  : "[6:00–6:40] This is where the follow-up results go. The study mode is built and tested end to end, but we have not run the six sessions yet, so the table is empty on purpose: we will not show estimated numbers. What we can say is how we will judge it: V2 must cut time, dead clicks and confusion, and students must still find the evidence and make the right call.");
// ======================= 14. Conclusion =======================
pres.addSection({ title: "Conclusion" });
s = pres.addSlide({ masterName: "CLOSING_DARK", sectionTitle: "Conclusion" });
s.addText([{ text: "Asking students to verify AI code is easy.", options: { breakLine: true } }, { text: "Turning what they find into a better decision is the real design problem.", options: { color: TEAL } }], { placeholder: "title" });
{
  const T = [
    ["What worked", "Adaptive checks cut workload vs always verifying (−7.7 TLX) and were the most preferred (13 of 24)."],
    ["What did not", "No drop in overreliance. In 9 of 13 cases students found the flaw and still kept the wrong patch."],
    ["What we did about it", "Turned each finding into a requirement and built V2: evidence next to the decision, visible progress, one next action, shorter journey. Tested in a follow-up study."],
  ];
  T.forEach(([h, t], i) => {
    const x = 0.6 + i * 4.15;
    box(s, x, 2.75, 3.9, 2.05, "2E3850", "takeaway " + i);
    txt(s, h, { x: x + 0.25, y: 2.92, w: 3.4, h: 0.4, fontSize: 17, bold: true, color: i === 1 ? AMBER : TEAL });
    txt(s, t, { x: x + 0.25, y: 3.4, w: 3.45, h: 1.8, fontSize: 15, color: C.background1 });
  });
  txt(s, [{ text: "Next  ", options: { bold: true, color: TEAL } }, { text: UX && UX.n_complete > 0 ? "A larger study of V2: does evidence at the decision close the gap, not just reduce fatigue?" : "Run the six follow-up sessions, then a larger study: does evidence at the decision close the gap?", options: { color: C.background1 } }], { x: 0.6, y: 5.2, w: 12.1, h: 0.45, fontSize: 17 });
  txt(s, "Original study: H1 not supported · H2 supported · H3 not supported · H4 supported (descriptive) · H5 inconclusive. The follow-up asks a separate question and does not change these.", { x: 0.6, y: 6.5, w: 12.1, h: 0.4, fontSize: 12, color: C.background2 });
}
s.addNotes("[6:40\u20137:20] To conclude: asking for verification is easy; turning what students find into a better decision is the real design problem. Adaptive checking cut workload versus checking everything, and students preferred it, but it did not reduce overreliance. So we turned each finding into a design requirement, built V2, and are testing it with users, measuring behaviour, not looks. Thank you.");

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

s = back("V2 screens: welcome, onboarding, per-version questionnaire");
{
  const files = [["v2_welcome.png", "Welcome + setup: one screen, consent unchanged"], ["v2_intro.png", "Onboarding: four steps, one screen"], ["v2_feedback.png", "One questionnaire per version: 2 probes, 7 items, SUS"]];
  files.forEach(([f, cap], i) => {
    const x = 0.5 + i * 4.18, d = fitW(A3(f), 3.95);
    shot(s, A3(f), x, 1.6, d.w, d.h, cap);
    txt(s, cap, { x, y: 1.75 + d.h, w: 3.95, h: 0.6, fontSize: 13, color: C.text1 });
  });
  txt(s, "Participants see “first” and “second” version only, never “V1/V2” or “new”. The questionnaire is identical after both versions and always in the same style.", { x: 0.5, y: 5.4, w: 12.35, h: 0.6, fontSize: 13, italic: true, color: SLATE });
}
s.addNotes("Backup: the other V2 screens.");

// ======================= 6. HCI principles =======================
s = back("V1 design rationale: an HCI principle per component");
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
s.addNotes("Backup: the original (V1) design rationale, component by component.");

// ======================= 11. Expert UI evaluation =======================
s = back("Expert UI evaluation of V1: U1–U3 with screenshots");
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
s.addNotes("Backup: U1 severity 4 evidence buried; U2 identical test tables; U3 check not linked to the decision. Plausible reasons for the gap, not tested causally.");

// ======================= Backup: Phase 3 proposal =======================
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
s = back("Phase 3 proposal R1–R2 (small fixes, superseded by V2)");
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
s.addNotes("Backup: the first, minimal redesign. Its ideas (labelled tables, evidence summary, decision note, why-this-check, editor label) are carried into V2.");

s = back("Phase 3 proposal R3–R5 (small fixes, carried into V2)");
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
s.addNotes("Backup: R3–R5. All carried into V2.");

figSlide("Overreliance and appropriate reliance: full distributions", "fig05_overreliance.png", "Overreliance per participant by condition", [
  "Per-student values with means and bootstrap 95% CIs.", "Overreliance: 60.9 / 50.0 / 65.2 %, Friedman p = .55 (n = 22 complete pairs).", "Descriptive n: 23 / 24 / 23.", "Appropriate reliance and correctness: no significant differences (H3).",
], "Detailed distribution behind slide 8.");
figSlide("Workload: full Raw NASA-TLX distribution", "fig12_raw_tlx.png", "Raw NASA-TLX per participant by condition", [
  "Means 34.3 / 44.9 / 37.2.", "CALIBRA − Always: −7.7 [−12.0, −3.8], Holm p = .003, r = −.75.", "CALIBRA − Direct: +2.9, p = .11.", "Robust in all four sensitivity analyses.",
], "Detailed distribution behind slide 7.");
figSlide("Preferences by question", "fig20_preferences.png", "Preference counts by question and condition", [
  "Overall: CALIBRA 13, Direct 9, Always 2 (χ² p = .02).", "Least effort: Direct 14, CALIBRA 8, Always 2.", "Most trusted: Direct 10, CALIBRA 10, Always 4 (p = .22).",
], "Detail behind the preference half of slide 7.");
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
  const out = path.join(R, "presentation", "CALIBRA_CODE_V2_Presentation.pptx");
  await pres.writeFile({ fileName: out });
  await applyTheme(out, THEME);
  console.log("wrote", out, "| slides:", SLIDES, "| provenance backup slide:", PROVENANCE_SLIDE);
})();
