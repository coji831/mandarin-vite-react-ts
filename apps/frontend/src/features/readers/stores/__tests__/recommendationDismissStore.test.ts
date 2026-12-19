/**
 * @file stores/__tests__/recommendationDismissStore.test.ts
 * @description Tests for the persisted "Next to read" dismissal set (Epic 39 / Story 39-7).
 * The dismissed passage ids survive a reload: a fresh rehydrate reads them back
 * from localStorage, and nothing else is written there.
 */
import { describe, it, expect, beforeEach } from "vitest";
import {
  RECOMMENDATION_DISMISS_STORAGE_KEY,
  useRecommendationDismissStore,
} from "../recommendationDismissStore";

describe("recommendationDismissStore", () => {
  beforeEach(() => {
    window.localStorage.clear();
    useRecommendationDismissStore.setState({ dismissedPassageIds: [] });
  });

  it("starts with nothing dismissed", () => {
    expect(useRecommendationDismissStore.getState().dismissedPassageIds).toEqual([]);
  });

  it("records a dismissal once, even when repeated", () => {
    const { dismiss } = useRecommendationDismissStore.getState();
    dismiss("p1");
    dismiss("p1");
    dismiss("p2");

    expect(useRecommendationDismissStore.getState().dismissedPassageIds).toEqual(["p1", "p2"]);
  });

  it("persists the dismissed ids under its own localStorage key", () => {
    useRecommendationDismissStore.getState().dismiss("p1");

    const raw = window.localStorage.getItem(RECOMMENDATION_DISMISS_STORAGE_KEY);
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw as string).state).toEqual({ dismissedPassageIds: ["p1"] });
  });

  it("reads the persisted ids back after a reload", async () => {
    window.localStorage.setItem(
      RECOMMENDATION_DISMISS_STORAGE_KEY,
      JSON.stringify({ state: { dismissedPassageIds: ["p9"] }, version: 0 }),
    );

    await useRecommendationDismissStore.persist.rehydrate();

    expect(useRecommendationDismissStore.getState().dismissedPassageIds).toEqual(["p9"]);
  });
});
