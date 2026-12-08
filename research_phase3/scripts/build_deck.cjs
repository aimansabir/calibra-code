// Builds presentation/CALIBRA_CODE_Final_Presentation.pptx from the Phase 3 figures and screenshots.
// Run: NODE_PATH=<dir with pptxgenjs> node scripts/build_deck.cjs   (from research_phase3/)
// Every number on the slides comes from tables/*.csv produced by scripts/run_analysis.py.
const pptxgen = require("pptxgenjs");
const path = require("path");
const R = path.resolve(__dirname, "..");
const F = (f) => path.join(R, "figures", f);
const S = (f) => path.join(R, "screenshots", f);
const { applyTheme } = require(process.env.APPLY_THEME);

const THEME = {
  name: "CALIBRA CODE",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "1F2430", lt1: "FFFFFF", dk2: "2D2A4A", lt2: "F3F0FA",
    accent1: "7B4FC9", accent2: "10A39E", accent3: "4A5568", accent4: "D7263D",
    accent5: "B8A3E3", accent6: "E8A33D", hlink: "7B4FC9", folHlink: "5A3A96",
  },
};
const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.33 x 7.5
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "CALIBRA CODE: Phase 3 results";
const C = pres.SchemeColor;
const PURPLE = C.accent1, TEAL = C.accent2, SLATE = C.accent3, RED = C.accent4, AMBER = C.accent6;

// ---------- layouts ----------
pres.defineSlideMaster({
  title: "TITLE_DARK",
  background: { color: C.text2 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 1.4, w: 6.6, h: 2.4, fontSize: 38, bold: true, color: C.background1, valign: "bottom", align: "left" }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: 0.6, y: 4.0, w: 6.6, h: 2.2, fontSize: 18, color: C.background2, valign: "top", align: "left" }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "CLOSING_DARK",
  background: { color: C.text2 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 0.5, w: 11.7, h: 1.2, fontSize: 34, bold: true, color: C.background1, valign: "middle", align: "left" }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: C.background1 },
  margin: [0.5, 0.5, 0.6, 0.5],
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.5, y: 0.3, w: 12.3, h: 0.9, fontSize: 30, bold: true, color: C.text2, valign: "middle", align: "left" }, text: "" } },
    { text: { text: "CALIBRA CODE · HCI Phase 3 · IBA Karachi", options: { x: 0.5, y: 7.05, w: 6, h: 0.3, fontSize: 10, color: SLATE } } },
  ],
  slideNumber: { x: 12.3, y: 7.05, w: 0.6, h: 0.3, fontSize: 10, color: SLATE },
});

let notesN = 0;
const content = (title, section) => {
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: section });
  s.addText(title, { placeholder: "title" });
  return s;
};
const txt = (s, t, o) => s.addText(t, { isTextBox: true, fontSize: 16, color: C.text1, valign: "top", ...o });
const card = (s, x, y, w, h, fill, name) =>
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.12, fill: { color: fill }, line: { color: fill }, objectName: name });
const stat = (s, x, y, w, big, small, col) => {
  card(s, x, y, w, 1.55, C.background2, "stat " + small);
  txt(s, big, { x: x + 0.15, y: y + 0.1, w: w - 0.3, h: 0.8, fontSize: 36, bold: true, color: col, fontFace: THEME.headFontFace, margin: 0 });
  txt(s, small, { x: x + 0.15, y: y + 0.9, w: w - 0.3, h: 0.55, fontSize: 13, color: C.text1, margin: 0 });
};
const img = (s, file, x, y, w, ratio, alt) => s.addImage({ path: file, x, y, w, h: w / ratio, altText: alt });
const bullets = (s, items, o) =>
  s.addText(items.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < items.length - 1, paraSpaceAfter: 8 } })), { isTextBox: true, fontSize: 16, color: C.text1, valign: "top", ...o });

// ---------- 1 Title ----------
pres.addSection({ title: "Introduction" });
let s = pres.addSlide({ masterName: "TITLE_DARK", sectionTitle: "Introduction" });
s.addText("CALIBRA CODE: asking students to verify AI code only when it looks risky", { placeholder: "title" });
s.addText([
  { text: "Phase 3 results: a within-subjects study with 24 students", options: { breakLine: true } },
  { text: "HCI Final Project · IBA Karachi · 9 December 2026", options: { fontSize: 16 } },
], { placeholder: "body" });
s.addImage({ path: path.join(R, "presentation", "hero_workspace.png"), x: 7.55, y: 1.55, w: 5.3, h: 5.3 / (2160 / 1035), altText: "Screenshot of CALIBRA CODE: strong support withholds the AI patch until the student answers a check", shadow: { type: "outer", blur: 8, offset: 3, angle: 90, color: "000000", opacity: 0.35 } });
txt(s, "The real study interface: on a risky suggestion, the patch stays hidden until the student checks it.", { x: 7.55, y: 4.25, w: 5.3, h: 0.7, fontSize: 13, italic: true, color: C.background2, margin: 0 });
s.addNotes("Introduce the team and the one-line idea. CALIBRA CODE is a Python debugging workspace that asks for extra checking of an AI suggestion only when the suggestion looks risky. Today: what we built, how we tested it with 24 students, what held up and what did not, and what the UI evaluation says we should change. (~20 s)");

// ---------- 2 Problem ----------
s = content("Students accept AI code they have not checked", "Introduction");
bullets(s, [
  "AI coding assistants are often wrong in ways that pass a quick look (Pearce et al. 2022; Perry et al. 2023).",
  "Overreliance means accepting a wrong suggestion; underreliance means rejecting a right one (Parasuraman & Riley 1997; Lee & See 2004).",
  "Forcing a check on every suggestion reduces overreliance but users dislike it and it costs effort (Buçinca et al. 2021).",
], { x: 0.5, y: 1.5, w: 6.6, h: 3.0 });
stat(s, 0.5, 4.75, 6.6, "61%", "of wrong AI fixes were accepted or kept, on average, when the patch was simply shown (Direct AI condition, our data, n = 22)", RED);
card(s, 7.6, 1.6, 5.2, 4.2, C.background2, "research question card");
txt(s, "Research question", { x: 7.9, y: 1.85, w: 4.6, h: 0.4, fontSize: 14, bold: true, color: PURPLE, margin: 0 });
txt(s, "Can an adaptive interface ask for verification only when it is needed, and so keep reliance appropriate without the workload of checking everything?", { x: 7.9, y: 2.35, w: 4.6, h: 3.2, fontSize: 22, fontFace: THEME.headFontFace, color: C.text2, margin: 0 });
s.addNotes("The problem: AI code suggestions are often wrong in subtle ways and people accept them anyway. Prior work shows cognitive forcing (making people check) reduces overreliance, but people dislike it and it adds work. Our question is whether we can get the benefit with less of the cost, by asking for checks only when the suggestion looks risky. Point to the 61% card: in our own Direct AI condition students on average accepted or kept 61% of wrong fixes (per-student mean, n = 22). (~45 s)");

// ---------- 3 System ----------
s = content("Three interfaces: same tasks, different verification", "Introduction");
const conds = [
  ["Direct AI", "Advice shown right after the student's diagnosis. No check.", SLATE],
  ["Always Verify", "Every suggestion needs a 'predict the output' answer before deciding.", TEAL],
  ["CALIBRA CODE", "Rule-based risk score picks low, medium or strong support per suggestion.", PURPLE],
];
conds.forEach(([h, d, col], i) => {
  const y = 1.45 + i * 1.75;
  card(s, 0.5, y, 4.6, 1.55, C.background2, "condition " + h);
  s.addShape(pres.shapes.OVAL, { x: 0.7, y: y + 0.25, w: 0.35, h: 0.35, fill: { color: col }, line: { color: col }, objectName: "dot " + h });
  txt(s, h, { x: 1.2, y: y + 0.18, w: 3.8, h: 0.45, fontSize: 18, bold: true, color: C.text2, margin: 0 });
  txt(s, d, { x: 0.7, y: y + 0.7, w: 4.25, h: 0.8, fontSize: 14, margin: 0 });
});
img(s, F("fig00_adaptive_flowchart.png"), 5.4, 1.55, 7.4, 1.74, "Flowchart of the adaptive rules: signals add points, score and failing tests set low, medium or strong support");
txt(s, "Signals: checker warning +2, diagnosis disagrees +1, unsure +1, difficulty +1/+2, beginner +1 / experienced −1, last accept unchecked +2. Strong if a visible test fails or score ≥ 4.", { x: 5.4, y: 5.95, w: 7.4, h: 0.8, fontSize: 12, color: SLATE, margin: 0 });
s.addNotes("All three conditions share one workspace. The student must write a diagnosis before seeing any advice. Direct AI just shows the patch. Always Verify asks a predict-the-output question every time. CALIBRA CODE adds points for risk signals, such as a code checker warning or the student disagreeing with the AI, and picks low, medium or strong support. Strong support withholds the patch until the student does one check. The rules are fixed and explainable, not a trained model. (~60 s)");

// ---------- 4 Method ----------
pres.addSection({ title: "Method" });
s = content("Method: every student used all three interfaces", "Method");
stat(s, 0.5, 1.45, 2.85, "32 → 24", "registered → completed all three parts", PURPLE);
stat(s, 3.6, 1.45, 2.85, "142", "experimental tasks analysed (2 excluded for technical failure)", PURPLE);
stat(s, 6.7, 1.45, 2.85, "6", "counterbalanced condition orders (two Latin squares)", PURPLE);
stat(s, 9.8, 1.45, 3.0, "9 / 8 / 7", "beginner / intermediate / experienced (6-item quiz)", PURPLE);
const steps = [["Consent", "+ background"], ["Python quiz", "6 items"], ["Practice", "1 task"], ["Part 1", "2 tasks + TLX/SUS"], ["Part 2", "2 tasks + TLX/SUS"], ["Part 3", "2 tasks + TLX/SUS"], ["Transfer", "no AI"], ["Final", "preferences, debrief"]];
steps.forEach(([h, d], i) => {
  const x = 0.5 + i * 1.56, part = h.startsWith("Part");
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 3.3, w: 1.4, h: 1.05, rectRadius: 0.1, fill: { color: part ? PURPLE : C.background2 }, line: { color: part ? PURPLE : C.background2 }, objectName: "step " + h });
  txt(s, [{ text: h, options: { bold: true, breakLine: true } }, { text: d, options: { fontSize: 11 } }], { x: x + 0.05, y: 3.35, w: 1.3, h: 0.95, fontSize: 14, align: "center", valign: "middle", color: part ? C.background1 : C.text1, margin: 0 });
  if (i < steps.length - 1) s.addShape(pres.shapes.CHEVRON, { x: x + 1.425, y: 3.71, w: 0.11, h: 0.24, fill: { color: SLATE }, line: { color: SLATE }, objectName: "arrow " + i });
});
bullets(s, [
  "3 difficulty-matched task pairs: in every part one AI suggestion is right and one is wrong; pre-written advice, so everyone saw the same AI.",
  "Analysis planned before data collection (Friedman + Holm-corrected Wilcoxon); Phase 3 adds bootstrap 95% CIs and 4 labelled sensitivity analyses. Every number is scripted.",
], { x: 0.5, y: 4.75, w: 12.3, h: 2.0 });
s.addNotes("Within-subjects design: each student did two tasks in each interface, in one of six counterbalanced orders. Each pair of tasks has one correct and one wrong AI suggestion at matched difficulty, so no condition got easier tasks. 32 registered, 24 completed; incomplete participants are excluded from paired tests as pre-registered, and two tasks with logged technical failures were dropped. Analysis follows the plan written in Phase 1: Friedman, then Wilcoxon with Holm correction. Bootstrap CIs and the four sensitivity analyses are Phase 3 additions and are labelled as such. Walk the timeline left to right in one breath. (~60 s)");

// ---------- 5 H1/H3 ----------
pres.addSection({ title: "Results" });
s = content("Reliance and correctness did not differ between interfaces", "Results");
img(s, F("fig05_overreliance.png"), 0.5, 1.35, 4.4, 1.27, "Overreliance by condition, participant means with 95% CI");
img(s, F("fig04_appropriate_reliance.png"), 5.0, 1.35, 4.4, 1.27, "Appropriate reliance by condition, participant means with 95% CI");
card(s, 9.7, 1.35, 3.1, 5.4, C.background2, "takeaway H1 H3");
txt(s, [
  { text: "H1 not supported", options: { bold: true, color: RED, breakLine: true } },
  { text: "Overreliance on wrong AI: Direct 61%, Always 50%, CALIBRA 65% (Friedman p = .55).", options: { breakLine: true } },
  { text: " ", options: { breakLine: true } },
  { text: "H3 not supported", options: { bold: true, color: RED, breakLine: true } },
  { text: "Appropriate reliance 63 / 69 / 67% (p = .56); final code correct 58 / 65 / 60% (p = .41).", options: { breakLine: true } },
  { text: " ", options: { breakLine: true } },
  { text: "CIs are wide: 2 tasks per condition per student.", options: { italic: true, color: SLATE } },
], { x: 9.9, y: 1.55, w: 2.75, h: 5.0, fontSize: 15, margin: 0 });
s.addNotes("The main behavioural result is a null. Overreliance on wrong AI suggestions was about the same in all three interfaces; CALIBRA CODE was numerically highest. Appropriate reliance and final correctness also did not differ. Using the stricter wording from our plan, only plain Accepts of wrong advice, gives Direct 41%, Always 27%, CALIBRA 32%, still not significant (p = .61). With only two tasks per condition per student the confidence intervals are wide, so we cannot claim 'no effect' either. (~60 s)");

// ---------- 6 H2 ----------
s = content("CALIBRA CODE cut workload compared with Always Verify", "Results");
img(s, F("fig12_raw_tlx.png"), 0.5, 1.35, 7.2, 1.51, "Raw NASA-TLX by condition, participant means with 95% CI");
stat(s, 8.1, 1.35, 4.7, "−7.7 points", "Raw TLX, CALIBRA vs Always Verify; 95% CI [−12.0, −3.8]", TEAL);
card(s, 8.1, 3.1, 4.7, 3.65, C.background2, "takeaway H2");
txt(s, [
  { text: "H2 supported", options: { bold: true, color: TEAL, breakLine: true } },
  { text: "Holm p = .003, r = −.75; 20 of 24 students lower. Held in all 5 analyses (Holm p ≤ .005).", options: { breakLine: true } },
  { text: " ", options: { breakLine: true } },
  { text: "Time per task: Direct 4.8 min; Always and CALIBRA both 6.3 min. Lower workload, not faster.", options: {} },
], { x: 8.3, y: 3.3, w: 4.3, h: 3.3, fontSize: 15, margin: 0 });
s.addNotes("Our clearest finding: workload. Raw NASA-TLX was 7.7 points lower in CALIBRA CODE than in Always Verify, with a confidence interval well clear of zero, and 20 of 24 students rated it lower. It held in every sensitivity analysis, including using the TLX values exactly as exported. Note that CALIBRA was not faster than Always Verify; both took about 6.3 minutes per task versus 4.8 for Direct. So it felt less demanding without saving time. CALIBRA versus Direct was not significantly different (+2.9, p = .11). (~50 s)");

// ---------- 7 Preferences ----------
s = content("Students preferred CALIBRA CODE overall", "Results");
img(s, F("fig20_preferences.png"), 0.5, 1.35, 8.6, 2.46, "Counts of preferred condition for overall, trust and least-effort questions");
stat(s, 9.4, 1.35, 3.4, "13 / 24", "chose CALIBRA CODE overall (χ² p = .021)", PURPLE);
stat(s, 9.4, 3.1, 3.4, "68.9 vs 60.4", "SUS, CALIBRA vs Always (Holm p = .20, n.s.)", PURPLE);
bullets(s, [
  "Least effort: Direct 14, CALIBRA 8, Always 2. Trust: Direct 10, CALIBRA 10, Always 4.",
  "Comments: \"didn't mind the question since it wasn't every time\" vs \"not sure why one task had more steps\".",
], { x: 0.5, y: 5.0, w: 8.6, h: 1.8, fontSize: 15 });
s.addNotes("Overall preference favoured CALIBRA CODE: 13 of 24, versus 9 for Direct and only 2 for Always Verify. Direct won 'least effort', which matches the time data. SUS was numerically higher for CALIBRA than Always Verify but not significant after correction. Comments show both sides: students liked that checks were not every time, but some did not understand why tasks had different steps. (~40 s)");

// ---------- 8 H4 + gap ----------
s = content("Support targeted risk, but checks did not become decisions", "Results");
img(s, F("fig16_17_adaptive_support.png"), 0.5, 1.35, 8.0, 2.3, "Adaptive support level by proficiency and by AI correctness");
stat(s, 8.8, 1.35, 4.0, "11/17 vs 5/14", "strong support: beginners vs experienced (H4 supported, descriptive)", PURPLE);
stat(s, 8.8, 3.1, 4.0, "4 of 13", "wrong-AI tasks where a correct check still led to the right decision", RED);
bullets(s, [
  "Strong support went to 20 of 23 wrong-AI tasks; experienced students were interrupted on 1 of 7 correct-AI tasks, beginners on 7 of 9.",
  "Students often answered the check correctly and then accepted the wrong patch anyway.",
], { x: 0.5, y: 5.0, w: 8.0, h: 1.8, fontSize: 15 });
s.addNotes("H4: the engine behaved as designed. Beginners got strong support on 11 of 17 tasks, experienced students on 5 of 14, and experienced students were rarely interrupted when the AI was right. This is descriptive, and proficiency is built into the score, so it is partly by construction. The key insight is the verification-decision gap: on wrong-AI tasks in CALIBRA where the student answered the check correctly, only 4 of 13 then made the right decision. The check found the problem but the interface did not connect it to Accept, Edit or Reject. (~60 s)");

// ---------- 9 UI evaluation ----------
pres.addSection({ title: "UI evaluation" });
s = content("UI evaluation: the evidence was there but easy to miss", "UI evaluation");
img(s, S("annotated/ann_focus_B_t07.png"), 0.5, 1.5, 5.3, 1760 / 930, "Annotated screenshot of the original adaptive workspace on the count-peaks task");
const finds = [
  ["4", "Wrong patches pass every visible test; the only cue is one checker warning, collapsed below the fold"],
  ["3", "Two identical-looking test tables test different code (yours vs the AI patch)"],
  ["3", "Check feedback ('Not quite…') is not linked to Accept / Edit / Reject, which have equal weight"],
  ["2", "Adaptive steps change without explanation; no responsive layout at 390 px"],
];
txt(s, "Original UI, count-peaks task (wrong AI patch). Numbers match the findings: ① collapsed evidence, ② test table for your code, ③ decision buttons.", { x: 0.5, y: 4.45, w: 5.3, h: 0.9, fontSize: 12, color: SLATE, margin: 0 });
txt(s, "Nielsen heuristic findings (severity 0–4)", { x: 6.0, y: 1.35, w: 6.8, h: 0.4, fontSize: 16, bold: true, color: C.text2, margin: 0 });
finds.forEach(([sev, t], i) => {
  const y = 1.95 + i * 1.18;
  s.addShape(pres.shapes.OVAL, { x: 6.0, y, w: 0.6, h: 0.6, fill: { color: Number(sev) >= 3 ? RED : AMBER }, line: { color: C.background1 }, objectName: "severity " + i });
  txt(s, sev, { x: 6.0, y, w: 0.6, h: 0.6, fontSize: 18, bold: true, color: C.background1, align: "center", valign: "middle", margin: 0 });
  txt(s, t, { x: 6.8, y: y - 0.05, w: 6.0, h: 1.05, fontSize: 15, margin: 0 });
});
txt(s, "Also: axe found unlabeled code editor and non-focusable scroll region (serious). Strengths: system status, progress, diagnosis-first, confirm dialogs.", { x: 6.0, y: 6.4, w: 6.8, h: 0.6, fontSize: 12, color: SLATE, margin: 0 });
s.addNotes("We evaluated the running app itself: scripted demo sessions, screenshots, Nielsen's heuristics, a cognitive walkthrough and automated accessibility checks. The worst problem explains the behavioural results: on the wrong patches that pass all visible tests, the only cue was one checker warning inside a collapsed panel below the fold. The test table students saw tested their own code, not the patch, and looked identical to the patch table. And the check feedback was never connected to the decision buttons. (~60 s)");

// ---------- 10 Redesign ----------
s = content("Redesign proposal: link the evidence to the decision", "UI evaluation");
img(s, S("before_after/ba_focus_B_t07_decision_panel.png"), 1.6, 1.3, 6.6, 1380 / 1000, "Before and after screenshots of the count-peaks task");
const rs = [
  ["R1", "Label test tables 'your code' vs 'AI patch'"],
  ["R2", "Evidence summary in the collapsed header: passes 4 of 4 · ⚠ 1 warning"],
  ["R3", "'Before you accept' note when visible evidence shows a problem"],
  ["R4", "Explain why this check was asked for"],
  ["R5", "Accessible label on the code editor"],
];
rs.forEach(([k, t], i) => {
  const y = 1.3 + i * 0.95;
  card(s, 9.2, y, 3.6, 0.8, C.background2, "change " + k);
  txt(s, [{ text: k + "  ", options: { bold: true, color: PURPLE } }, { text: t }], { x: 9.35, y: y + 0.05, w: 3.35, h: 0.7, fontSize: 13, valign: "middle", margin: 0 });
});
txt(s, "Built on a separate branch; tests pass. NOT evaluated with participants: a proposal, not a result.", { x: 9.2, y: 6.15, w: 3.6, h: 0.8, fontSize: 13, italic: true, color: RED, margin: 0 });
s.addNotes("Five evidence-based changes, built and screenshotted on a separate branch: label which code each test table tests; put the evidence summary and warning count in the panel header so it is visible without opening; show a 'before you accept' note when the visible evidence shows a problem; explain why a check was asked for; and fix the editor's accessibility label. These are grounded in the findings but have not been tested with users, so we present them as a proposal only. (~45 s)");

// ---------- 11 Conclusion ----------
pres.addSection({ title: "Conclusion" });
s = pres.addSlide({ masterName: "CLOSING_DARK", sectionTitle: "Conclusion" });
s.addText("Lower workload than always checking, but not lower overreliance", { placeholder: "title" });
const hyp = [
  ["H1", "Lower overreliance than Direct", "Not supported", RED],
  ["H2", "Lower workload than Always Verify", "Supported", TEAL],
  ["H3", "Better reliance, same correctness", "Not supported", RED],
  ["H4", "Support matches proficiency", "Supported (descriptive)", TEAL],
  ["H5", "Helps later no-AI task", "Inconclusive (exploratory)", AMBER],
];
hyp.forEach(([h, d, v, col], i) => {
  const y = 2.0 + i * 0.68;
  txt(s, h, { x: 0.8, y, w: 0.8, h: 0.55, fontSize: 18, bold: true, color: C.background1, margin: 0, valign: "middle" });
  txt(s, d, { x: 1.6, y, w: 4.4, h: 0.55, fontSize: 16, color: C.background2, margin: 0, valign: "middle" });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 6.0, y: y + 0.05, w: 2.6, h: 0.45, rectRadius: 0.1, fill: { color: col }, line: { color: col }, objectName: "verdict " + h });
  txt(s, v, { x: 6.0, y: y + 0.05, w: 2.6, h: 0.45, fontSize: 13, bold: true, color: C.background1, align: "center", valign: "middle", margin: 0 });
});
txt(s, [
  { text: "Limitations", options: { bold: true, breakLine: true } },
  { text: "24 students, 2 tasks per condition; data handled in a spreadsheet and partly re-exported; comments partly translated.", options: { breakLine: true } },
  { text: " ", options: { breakLine: true } },
  { text: "Next", options: { bold: true, breakLine: true } },
  { text: "Close the check-to-decision gap (R1–R3) and test it with new participants.", options: {} },
], { x: 9.0, y: 2.0, w: 3.8, h: 4.2, fontSize: 15, color: C.background2, margin: 0 });
txt(s, "Code, data analysis, figures and this deck: github.com/aimansabir/calibra-code", { x: 0.8, y: 6.55, w: 11.7, h: 0.45, fontSize: 14, color: C.background2, margin: 0 });
s.addNotes("To sum up: adaptive verification gave lower workload than verifying everything, and students preferred it, but it did not reduce overreliance and did not improve correctness. Support went to the right places; the problem is that finding a problem did not turn into a better decision. Limitations: small sample, two tasks per condition, and data handling issues we disclose in the report. Next step is to close the check-to-decision gap and test the redesign with new participants. Thank you. (~45 s)");

// ---------- Backup ----------
pres.addSection({ title: "Backup" });
s = content("Demo: strong support on a risky suggestion (28 s video)", "Backup");
s.addMedia({ type: "video", path: path.join(R, "presentation", "calibra_demo.mp4"), cover: "data:image/png;base64," + require("fs").readFileSync(path.join(R, "presentation", "calibra_demo_poster.png")).toString("base64"), x: 0.5, y: 1.35, w: 8.4, h: 8.4 * 900 / 1440, objectName: "demo video" });
bullets(s, [
  "Real interface, beginner profile, CALIBRA condition. The task is the \u201csecond largest value\u201d bug.",
  "Risk score 5 (code-checker warning, unsure diagnosis, task difficulty, beginner): the patch is withheld.",
  "The patch passes all 3 visible tests, yet the code checker flags line 6: a wrong fix that passes a quick look.",
  "Recorded on a local server in demo mode, not the study server; the captions are added overlays.",
], { x: 9.15, y: 1.35, w: 3.75, h: 5.2, fontSize: 14 });
s.addNotes("Use this if the live demo fails or time is short: click the video to play. It is a recording of the unmodified study interface running locally in demo mode; no participant data is shown. Point out that the AI patch passes every visible test, but the code checker flags a duplicate-value bug, which is exactly the 'passes a quick look' problem from slide 2.");

s = content("Backup: sensitivity analyses", "Backup");
const rows = [
  ["Analysis", "n", "Overreliance p", "Appropriate p", "Correct p", "TLX CALIBRA−Always (Holm p)"],
  ["Primary", "24", ".549", ".560", ".412", "−7.7 (.003)"],
  ["No technical exclusions", "24", ".494", ".549", ".360", "−7.7 (.003)"],
  ["Excluding 8-Dec sessions", "23", ".549", ".701", ".518", "−7.8 (.005)"],
  ["Incl. incomplete (available case)", "24*", ".678", ".907", ".601", "−7.7 (.003)"],
  ["Raw TLX as exported (unrestored)", "24", "–", "–", "–", "robust (Holm ≤ .005)"],
];
s.addTable(rows.map((r, i) => r.map((c) => ({ text: c, options: { bold: i === 0, fill: { color: i === 0 ? C.background2 : C.background1 } } }))), {
  x: 0.5, y: 1.5, w: 12.3, colW: [3.6, 0.8, 1.8, 1.8, 1.5, 2.8], fontSize: 14, color: C.text1, border: { type: "solid", pt: 0.5, color: "D9D4E8" },
});
txt(s, "Friedman p values. *Complete-case n for paired tests. No exclusion rule changes the direction or significance of any result.", { x: 0.5, y: 5.2, w: 12.3, h: 0.6, fontSize: 13, color: SLATE, margin: 0 });
s.addNotes("If asked about robustness: no sensitivity analysis changes any conclusion.");

s = content("Backup: transfer task (H5, exploratory)", "Backup");
img(s, F("fig22_transfer.png"), 0.5, 1.35, 8.6, 2.27, "Transfer task correctness and time by last condition");
bullets(s, [
  "7 of 24 fully correct (29%).",
  "By the condition just before: CALIBRA 3/8, Always 2/8, Direct 2/8.",
  "Time differences n.s. (Kruskal p = .17). n = 8 per group: cannot support H5.",
], { x: 9.4, y: 1.45, w: 3.4, h: 4.5, fontSize: 15 });
s.addNotes("H5 can only be examined via the last condition before transfer, with 8 per group. Descriptively CALIBRA-last did slightly better but this is not evidence.");

s = content("Backup: data provenance and disclosures", "Backup");
bullets(s, [
  "Original CSV export (30 participants) plus JSON export of 8 Dec (2 sessions) merged; earlier server data was lost.",
  "CSVs were opened in a spreadsheet; some TLX values were shifted ±1–2 while testing. Restored to the nearest 5 (all shifts < 2.5) and checked with a sensitivity analysis.",
  "All 228 final submissions re-graded against the tests: 228/228 agree with stored correctness.",
  "Some comments translated from Urdu by the team; 11 sentences appear verbatim across participants (copy-paste), flagged in the coding.",
  "Two final-survey items (useful support, interruptions) were never recorded.",
], { x: 0.5, y: 1.45, w: 12.3, h: 5.3, fontSize: 16 });
s.addNotes("Be upfront about data handling if asked. Everything here is documented in 02_data_integrity_report.md.");

s = content("Backup: completion time by condition", "Backup");
img(s, F("fig09_completion_time.png"), 0.5, 1.35, 8.6, 1.73, "Completion time per task by condition");
bullets(s, [
  "Direct 286 s; Always 379 s; CALIBRA 377 s (Friedman p < .001, W = .34).",
  "Direct faster than both (Holm p ≤ .001); CALIBRA ≈ Always (p = .60).",
], { x: 9.4, y: 1.45, w: 3.4, h: 4.5, fontSize: 15 });
s.addNotes("Verification costs time in both verifying conditions.");

s = content("Backup: what students said", "Backup");
img(s, F("fig21_qualitative_themes.png"), 0.5, 1.35, 8.6, 2.1, "Qualitative theme counts by condition");
bullets(s, [
  "41 comments from 25 participants, 13 themes.",
  "Direct: uncertain when to trust, shallow checking.",
  "CALIBRA: evidence helped, selective checking accepted, but unpredictable steps.",
  "Always: friction, routinised answers.",
], { x: 9.4, y: 1.45, w: 3.4, h: 5.0, fontSize: 15 });
s.addNotes("Single-coder thematic coding; treat counts as descriptive.");

(async () => {
  const out = path.join(R, "presentation", "CALIBRA_CODE_Final_Presentation.pptx");
  await pres.writeFile({ fileName: out });
  await applyTheme(out, THEME);
  console.log("wrote", out);
})();
