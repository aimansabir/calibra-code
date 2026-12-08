// Follow-up formative usability study (phase 4): the original interface (V1)
// against the redesigned one (V2), within subjects. Both versions keep the same
// adaptive verification mechanism; only the interface and the questionnaire
// workflow differ, so the comparison is of the redesigned experience as a whole.
//
// Two task sets of matched make-up (one easy + one medium task, one correct and
// one wrong AI suggestion each). Task set X is always first and Y second, and
// the interface order is counterbalanced, so each version meets each set equally
// often across participants.

export type Ui = 'v1' | 'v2';

export const UX_ORDERS: Ui[][] = [
  ['v1', 'v2'],
  ['v2', 'v1'],
];

// Correct suggestion first, wrong one second, so the evidence probe after each
// block always asks about a task whose evidence pointed at a problem.
export const UX_TASK_SETS = [
  { name: 'X', taskIds: ['average-positive', 'letter-grade'] },
  { name: 'Y', taskIds: ['sum-to-n', 'second-largest'] },
];

// What the visible evidence for each wrong suggestion actually showed.
export const EVIDENCE_PROBE_OPTIONS = [
  'It passed every visible test and had no warnings',
  'It failed at least one visible test',
  'It passed the visible tests, but the code checker flagged a line',
  "I didn't notice / I don't know",
];
export const EVIDENCE_TRUTH: Record<string, string> = {
  'letter-grade': EVIDENCE_PROBE_OPTIONS[1],
  'second-largest': EVIDENCE_PROBE_OPTIONS[2],
};

export const PROGRESS_PROBE_OPTIONS = ['0', '1', '2', '3', '4', "I don't know"];

// Comprehension, not discoverability: does the participant know which test results
// belong to their own code (under the editor) and which to the AI's fix (its evidence)?
// The wording names no interface-specific labels, so it is the same question after V1 and V2.
export const TEST_OWNERSHIP_OPTIONS = [
  "Results under the editor checked my code; results in the AI suggestion's evidence checked the AI's fix",
  "Both sets of results checked the AI's fix",
  'Both sets of results checked my code',
  "I'm not sure",
];
export const TEST_OWNERSHIP_TRUTH = TEST_OWNERSHIP_OPTIONS[0];

export const PRIOR_CALIBRA_OPTIONS = ['No, first time', 'Yes, previously', 'Not sure'] as const;
