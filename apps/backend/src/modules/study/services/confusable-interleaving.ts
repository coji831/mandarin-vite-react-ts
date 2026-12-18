/**
 * @file apps/backend/src/modules/study/services/confusable-interleaving.ts
 * @description Confusable-similar interleaving (Epic 35 / Story 35-7, A28(2),
 * D6).
 *
 * Scope is the reading/recognition block selection only — the function takes
 * the already-selected band candidates, so interleaving can never cross bands.
 * Candidates carry an optional `interleaveGroup` key assigned by the candidate
 * provider from the phonetic-cluster / homophone data:
 *   - a group with ≤ 1 selected member is unaffected: its members keep their
 *     order and their `interleaveGroup` key is cleared (never emitted);
 *   - members of a group with > 1 selected member keep `interleaveGroup` and
 *     are interleaved: groups round-robin among themselves, and the resulting
 *     grouped sequence is spread evenly between the blocked (non-confusable)
 *     items;
 *   - blocked items stay in their original relative order (blocking is kept
 *     for non-confusable word material).
 */
import type { StudyCandidate } from "../types/index.js";

/** Strip a candidate's group key (used for ungrouped / singleton members). */
function withoutGroup(candidate: StudyCandidate): StudyCandidate {
  const { interleaveGroup: _ignored, ...rest } = candidate;
  return rest;
}

/**
 * Interleave confusable-group members inside one selected reading block while
 * preserving blocked-item order. Deterministic; returns a new array.
 */
export function interleaveConfusableCandidates(
  candidates: readonly StudyCandidate[],
): StudyCandidate[] {
  if (candidates.length === 0) return [];

  // Count each group's selected members — only groups > 1 are confusable.
  const groupCounts = new Map<string, number>();
  for (const candidate of candidates) {
    const group = candidate.interleaveGroup;
    if (!group) continue;
    groupCounts.set(group, (groupCounts.get(group) ?? 0) + 1);
  }
  const activeGroups = new Set<string>();
  for (const [group, count] of groupCounts) {
    if (count > 1) activeGroups.add(group);
  }

  const blocked: StudyCandidate[] = [];
  const groupedQueues = new Map<string, StudyCandidate[]>();
  for (const candidate of candidates) {
    const group = candidate.interleaveGroup;
    if (!group || !activeGroups.has(group)) {
      blocked.push(withoutGroup(candidate));
      continue;
    }
    const normalized: StudyCandidate = { ...candidate, interleaveGroup: group };
    const queue = groupedQueues.get(group);
    if (queue) {
      queue.push(normalized);
    } else {
      groupedQueues.set(group, [normalized]);
    }
  }

  // Round-robin across groups in first-appearance order so members of the same
  // group alternate with members of other confusable groups.
  const queues = [...groupedQueues.values()];
  const grouped: StudyCandidate[] = [];
  if (queues.length > 0) {
    const cursors = queues.map(() => 0);
    let remaining = queues.reduce((sum, queue) => sum + queue.length, 0);
    let queueIndex = 0;
    while (remaining > 0) {
      const position = queueIndex % queues.length;
      const queue = queues[position];
      const cursor = cursors[position];
      if (cursor < queue.length) {
        grouped.push(queue[cursor]);
        cursors[position] = cursor + 1;
        remaining -= 1;
      }
      queueIndex += 1;
    }
  }

  if (blocked.length === 0) return grouped;
  if (grouped.length === 0) return blocked;

  // Spread the grouped sequence across the gaps around blocked items. The
  // first `remainder` gaps take one extra item (deterministic).
  const gaps = blocked.length + 1;
  const base = Math.floor(grouped.length / gaps);
  let remainder = grouped.length % gaps;
  const result: StudyCandidate[] = [];
  let cursor = 0;
  for (let gap = 0; gap < gaps; gap += 1) {
    let take = base;
    if (remainder > 0) {
      take += 1;
      remainder -= 1;
    }
    for (let index = 0; index < take; index += 1) {
      result.push(grouped[cursor]);
      cursor += 1;
    }
    if (gap < blocked.length) result.push(blocked[gap]);
  }
  return result;
}
