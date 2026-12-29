/**
 * @file apps/backend/src/modules/activity/__tests__/activity-event-schema.test.ts
 * @description Contract + schema tests for Epic 32 / Story 32-1: the closed
 *   15-member taxonomy in `@mandarin/shared-types` and the strict Zod schemas
 *   for the five closed-epic write-surface members.
 */
import { describe, it, expect } from "vitest";
import { ACTIVITY_EVENT_TYPES } from "@mandarin/shared-types";
import {
  activityEventSchema,
  CLOSED_EPIC_ACTIVITY_EVENT_TYPES,
  parseActivityEvent,
} from "../schemas/activity-event.schema.js";

const EXPECTED_EVENT_TYPES = [
  "conversation_started",
  "conversation_turn",
  "topic_coverage",
  "vocab_produced",
  "speaking_session_logged",
  "speaking_zero_output_flagged",
  "account_registered",
  "review_rating",
  "pinyin_reveal_logged",
  "gate_passed",
  "quiz_completed",
  "register_cta_shown",
  "track_selected",
  "reader_tokens_opened",
  "typing_candidate_wrong",
  "listening_practice_completed",
];

const VALID_EVENTS = {
  account_registered: {
    type: "account_registered",
    payload: {},
  },
  review_rating: {
    type: "review_rating",
    payload: {
      itemType: "vocab",
      itemId: "word-1",
      rating: "again",
      skillDimension: "tone",
      source: "srs",
      responseMs: 1200,
    },
  },
  quiz_completed: {
    type: "quiz_completed",
    payload: {
      quizType: "pinyin",
      passed: true,
      totalScore: 8,
      maxScore: 10,
      accuracy: 0.8,
      responseMs: 4500,
    },
  },
  gate_passed: {
    type: "gate_passed",
    payload: {
      attemptNumber: 1,
      correctPairs: 4,
      totalPairs: 4,
    },
  },
  track_selected: {
    type: "track_selected",
    payload: {
      track: "standard_hsk",
      previousTrack: null,
      changed: true,
      source: "goal_router",
    },
  },
} as const;

describe("ActivityEvent taxonomy contract (shared-types)", () => {
  it("exports exactly the 16 closed taxonomy members in README order", () => {
    expect(ACTIVITY_EVENT_TYPES).toHaveLength(16);
    expect([...ACTIVITY_EVENT_TYPES]).toEqual(EXPECTED_EVENT_TYPES);
  });

  it("does not contain the withdrawn or deferred event names", () => {
    const names = [...ACTIVITY_EVENT_TYPES] as string[];
    expect(names).not.toContain("track_preference_selected");
    expect(names).not.toContain("track_switch_intent");
    expect(names).not.toContain("PathTransitionEvent");
  });

  it("closed-epic schema list covers exactly 5 members of the taxonomy", () => {
    expect([...CLOSED_EPIC_ACTIVITY_EVENT_TYPES]).toEqual([
      "account_registered",
      "review_rating",
      "quiz_completed",
      "gate_passed",
      "track_selected",
    ]);
    for (const type of CLOSED_EPIC_ACTIVITY_EVENT_TYPES) {
      expect(ACTIVITY_EVENT_TYPES).toContain(type);
    }
  });
});

describe("ActivityEvent strict Zod schemas (closed-epic members)", () => {
  describe("accepts a valid fixture for each of the five members", () => {
    for (const [name, event] of Object.entries(VALID_EVENTS)) {
      it(name, () => {
        const parsed = activityEventSchema.safeParse(event);
        expect(parsed.success).toBe(true);
        const result = parseActivityEvent(event);
        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data).toEqual(event);
        }
      });
    }
  });

  it("accepts experimentId and variant on all five members", () => {
    for (const [name, event] of Object.entries(VALID_EVENTS)) {
      const withExperiment = {
        type: event.type,
        payload: {
          ...event.payload,
          experimentId: "exp-1",
          variant: "variant-a",
        },
      };
      expect(parseActivityEvent(withExperiment).success, `${name} experimentId`).toBe(true);

      const withNulls = {
        type: event.type,
        payload: {
          ...event.payload,
          experimentId: null,
          variant: null,
        },
      };
      expect(parseActivityEvent(withNulls).success, `${name} nullable experimentId`).toBe(true);
    }
  });

  it("accepts responseMs on review_rating and quiz_completed only", () => {
    expect(
      parseActivityEvent({
        type: "review_rating",
        payload: { ...VALID_EVENTS.review_rating.payload, responseMs: 0 },
      }).success,
    ).toBe(true);
    expect(
      parseActivityEvent({
        type: "quiz_completed",
        payload: { ...VALID_EVENTS.quiz_completed.payload, responseMs: 250 },
      }).success,
    ).toBe(true);

    const withoutResponseMs = {
      account_registered: { ...VALID_EVENTS.account_registered.payload, responseMs: 100 },
      gate_passed: { ...VALID_EVENTS.gate_passed.payload, responseMs: 100 },
      track_selected: { ...VALID_EVENTS.track_selected.payload, responseMs: 100 },
    };
    for (const [type, payload] of Object.entries(withoutResponseMs)) {
      const result = parseActivityEvent({ type, payload });
      expect(result.success, `${type} rejects responseMs`).toBe(false);
    }
  });

  it("rejects an unknown event type", () => {
    const result = parseActivityEvent({
      type: "track_preference_selected",
      payload: { track: "standard_hsk" },
    });
    expect(result.success).toBe(false);
  });

  it("rejects unknown keys on payloads", () => {
    for (const [name, event] of Object.entries(VALID_EVENTS)) {
      const result = parseActivityEvent({
        type: event.type,
        payload: { ...event.payload, unexpectedKey: true },
      });
      expect(result.success, `${name} unknown payload key`).toBe(false);
    }
    const topLevel = parseActivityEvent({
      ...VALID_EVENTS.account_registered,
      unexpectedKey: true,
    });
    expect(topLevel.success).toBe(false);
  });

  it("rejects createdAt and timestamp fields on payloads", () => {
    for (const [name, event] of Object.entries(VALID_EVENTS)) {
      for (const field of ["createdAt", "timestamp"]) {
        const result = parseActivityEvent({
          type: event.type,
          payload: { ...event.payload, [field]: "2026-12-17T00:00:00.000Z" },
        });
        expect(result.success, `${name} rejects payload ${field}`).toBe(false);

        const topLevel = parseActivityEvent({
          ...event,
          [field]: "2026-12-17T00:00:00.000Z",
        });
        expect(topLevel.success, `${name} rejects top-level ${field}`).toBe(false);
      }
    }
  });

  it("rejects empty required strings", () => {
    expect(
      parseActivityEvent({
        type: "review_rating",
        payload: { itemType: "", itemId: "word-1", rating: "good" },
      }).success,
    ).toBe(false);
    expect(
      parseActivityEvent({
        type: "review_rating",
        payload: { itemType: "vocab", itemId: "word-1", rating: "" },
      }).success,
    ).toBe(false);
    expect(
      parseActivityEvent({
        type: "track_selected",
        payload: {
          track: "fast_casual",
          previousTrack: "standard_hsk",
          changed: true,
          source: "",
        },
      }).success,
    ).toBe(false);
  });

  it("rejects invalid numbers (negative, Infinity, NaN)", () => {
    const invalidNumbers = [-1, Number.POSITIVE_INFINITY, Number.NaN];

    for (const value of invalidNumbers) {
      expect(
        parseActivityEvent({
          type: "review_rating",
          payload: { ...VALID_EVENTS.review_rating.payload, responseMs: value },
        }).success,
        `review_rating responseMs ${String(value)}`,
      ).toBe(false);

      expect(
        parseActivityEvent({
          type: "quiz_completed",
          payload: { ...VALID_EVENTS.quiz_completed.payload, responseMs: value },
        }).success,
        `quiz_completed responseMs ${String(value)}`,
      ).toBe(false);

      for (const field of ["totalScore", "maxScore", "accuracy"]) {
        expect(
          parseActivityEvent({
            type: "quiz_completed",
            payload: { ...VALID_EVENTS.quiz_completed.payload, [field]: value },
          }).success,
          `quiz_completed ${field} ${String(value)}`,
        ).toBe(false);
      }

      expect(
        parseActivityEvent({
          type: "gate_passed",
          payload: { ...VALID_EVENTS.gate_passed.payload, attemptNumber: value },
        }).success,
        `gate_passed attemptNumber ${String(value)}`,
      ).toBe(false);
    }

    expect(
      parseActivityEvent({
        type: "gate_passed",
        payload: { ...VALID_EVENTS.gate_passed.payload, correctPairs: -1 },
      }).success,
    ).toBe(false);
    expect(
      parseActivityEvent({
        type: "gate_passed",
        payload: { ...VALID_EVENTS.gate_passed.payload, totalPairs: 0 },
      }).success,
    ).toBe(false);
    expect(
      parseActivityEvent({
        type: "gate_passed",
        payload: { ...VALID_EVENTS.gate_passed.payload, attemptNumber: 1.5 },
      }).success,
    ).toBe(false);
  });

  it("rejects an invalid track value", () => {
    expect(
      parseActivityEvent({
        type: "track_selected",
        payload: {
          track: "unknown_track",
          previousTrack: null,
          changed: true,
          source: "goal_router",
        },
      }).success,
    ).toBe(false);
  });

  it("requires account_registered payload to be empty/base-only", () => {
    expect(parseActivityEvent({ type: "account_registered", payload: {} }).success).toBe(true);
    expect(
      parseActivityEvent({
        type: "account_registered",
        payload: { track: "standard_hsk" },
      }).success,
    ).toBe(false);
  });
});
