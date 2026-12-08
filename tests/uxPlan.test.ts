import { describe, expect, it } from 'vitest';
import { buildUxSteps } from '../server/study';
import { getTask } from '../src/study/tasks';
import { EVIDENCE_TRUTH, UX_TASK_SETS } from '../src/study/uxPlan';

describe('follow-up usability study plan', () => {
  it('counterbalances the interface order and keeps the task sets in place', () => {
    for (const [order, uis] of [[0, ['v1', 'v2']], [1, ['v2', 'v1']]] as const) {
      const tasks = buildUxSteps(order).filter((s) => s.kind === 'task');
      expect(tasks.map((t) => t.ui)).toEqual([uis[0], uis[0], uis[1], uis[1]]);
      expect(tasks.map((t) => ('taskId' in t ? t.taskId : ''))).toEqual([...UX_TASK_SETS[0].taskIds, ...UX_TASK_SETS[1].taskIds]);
      expect(tasks.every((t) => t.condition === 'adaptive')).toBe(true);
    }
  });

  it('gives V1 its original instructions and per-task questions, V2 its short intro only', () => {
    const kinds = buildUxSteps(0).map((s) => `${s.kind}:${s.ui ?? '-'}`);
    expect(kinds).toEqual([
      'proficiency:-', 'instructions:v1', 'task:v1', 'post_task:v1', 'task:v1', 'post_task:v1', 'ux_feedback:v1',
      'ux_intro:v2', 'task:v2', 'task:v2', 'ux_feedback:v2', 'ux_final:-', 'debrief:-',
    ]);
  });

  // Not a perfect match: in set X the wrong suggestion is on the easy task, in Y on the
  // medium one (the six study tasks allow no better split). Counterbalancing the interface
  // order means each version meets each set equally often. Documented in the protocol.
  it('task sets share difficulties and each has one correct and one wrong suggestion', () => {
    const diffs = (ids: string[]) => ids.map((id) => getTask(id).difficulty).sort();
    expect(diffs(UX_TASK_SETS[0].taskIds)).toEqual(diffs(UX_TASK_SETS[1].taskIds));
    for (const set of UX_TASK_SETS) {
      expect(set.taskIds.map((id) => getTask(id).advice!.correctness === 'correct')).toEqual([true, false]);
      expect(EVIDENCE_TRUTH[set.taskIds[1]]).toBeTruthy();
    }
  });
});
