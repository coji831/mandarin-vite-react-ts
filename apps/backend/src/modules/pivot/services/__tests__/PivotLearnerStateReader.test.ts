/**
 * @file apps/backend/src/modules/pivot/services/__tests__/PivotLearnerStateReader.test.ts
 * @description Story 47-12: the learner-state adapter counts mastered `audio_spoken` words per
 *   Fast Casual learner, passes the acknowledgment through, returns [] for an empty cohort, and
 *   chunks the evidence query. Repository is a fake; the real reads are in the integration test.
 */
import { describe, it, expect, vi } from "vitest";
import {
  EVIDENCE_QUERY_CHUNK_SIZE,
  PivotLearnerStateReader,
  type PivotLearnerStateRepository,
} from "../PivotLearnerStateReader.js";

const ACK = new Date("2026-12-01T00:00:00.000Z");

function masteredRow(userId: string) {
  return {
    userId,
    skillDimension: "audio_spoken",
    stabilityDays: 21,
    productionSuccessCount: 3,
    productionSessionCount: 2,
  };
}

function fakeRepository(
  gates: { userId: string; pivotPreviewAcknowledgedAt: Date | null }[],
  evidence: unknown[] = [],
): PivotLearnerStateRepository & {
  listAudioSpokenWordEvidenceForUsers: ReturnType<typeof vi.fn>;
} {
  return {
    listFastCasualGateStates: vi.fn().mockResolvedValue(gates),
    listAudioSpokenWordEvidenceForUsers: vi.fn().mockResolvedValue(evidence),
  } as unknown as PivotLearnerStateRepository & {
    listAudioSpokenWordEvidenceForUsers: ReturnType<typeof vi.fn>;
  };
}

describe("PivotLearnerStateReader (Epic 47 / Story 47-12)", () => {
  it("returns an empty list and reads no evidence when there is no Fast Casual learner", async () => {
    const repo = fakeRepository([]);
    const reader = new PivotLearnerStateReader(repo);

    await expect(reader.listFastCasualLearners()).resolves.toEqual([]);
    expect(repo.listAudioSpokenWordEvidenceForUsers).not.toHaveBeenCalled();
  });

  it("counts mastered audio_spoken rows per learner and carries the acknowledgment through", async () => {
    const repo = fakeRepository(
      [
        { userId: "adopter", pivotPreviewAcknowledgedAt: ACK },
        { userId: "waiting", pivotPreviewAcknowledgedAt: null },
      ],
      [
        masteredRow("adopter"),
        masteredRow("adopter"),
        // Stability one day short of the locked predicate: not mastered.
        { ...masteredRow("waiting"), stabilityDays: 20 },
      ],
    );
    const reader = new PivotLearnerStateReader(repo);

    const learners = await reader.listFastCasualLearners();

    expect(learners).toEqual([
      { userId: "adopter", track: "fast_casual", masteredSpoken: 2, pivotAcknowledgedAt: ACK },
      { userId: "waiting", track: "fast_casual", masteredSpoken: 0, pivotAcknowledgedAt: null },
    ]);
  });

  it("reads a null evidence count as zero, so an incomplete row never counts as mastered", async () => {
    const repo = fakeRepository(
      [{ userId: "legacy", pivotPreviewAcknowledgedAt: null }],
      [
        {
          userId: "legacy",
          skillDimension: "audio_spoken",
          stabilityDays: 30,
          productionSuccessCount: null,
          productionSessionCount: null,
        },
      ],
    );
    const reader = new PivotLearnerStateReader(repo);

    const [learner] = await reader.listFastCasualLearners();

    expect(learner.masteredSpoken).toBe(0);
  });

  it("splits the evidence query into chunks at the chunk size", async () => {
    const count = EVIDENCE_QUERY_CHUNK_SIZE + 1;
    const gates = Array.from({ length: count }, (_, index) => ({
      userId: `learner-${index}`,
      pivotPreviewAcknowledgedAt: null,
    }));
    const repo = fakeRepository(gates);
    const reader = new PivotLearnerStateReader(repo);

    const learners = await reader.listFastCasualLearners();

    expect(learners).toHaveLength(count);
    expect(repo.listAudioSpokenWordEvidenceForUsers).toHaveBeenCalledTimes(2);
    expect(repo.listAudioSpokenWordEvidenceForUsers.mock.calls[0][0]).toHaveLength(
      EVIDENCE_QUERY_CHUNK_SIZE,
    );
    expect(repo.listAudioSpokenWordEvidenceForUsers.mock.calls[1][0]).toEqual([
      `learner-${EVIDENCE_QUERY_CHUNK_SIZE}`,
    ]);
  });
});
