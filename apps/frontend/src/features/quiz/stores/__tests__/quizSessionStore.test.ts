// @vitest-environment node
/**
 * quizSessionStore — the session announcement + the guest completion path.
 *
 * Epic 26 §26.2.4: one `role="status"` node in QuizSessionPage reads
 * `announcement`, and the store is its only writer. The completion summary is
 * composed ONCE at the RESULTS transition from LOCAL state — never from
 * `completionResult`, which lands later and would announce the same fact twice.
 *
 * Epic 26 §26.4.5: `initialize` calls `createQuizAttempt` unconditionally (the
 * server's OptionalAuthGuard returns a mock and writes no row). This file asserts
 * the client half — one call, no auth branch — and that the session still
 * completes from local state when the attempt id is a mock. The row-level
 * assertion ("0 QuizAttempt rows for a guest") lives in the controller test.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { useQuizSessionStore } from "../quizSessionStore";
import { quizService } from "../../services/quizService";
import { createInitialSession } from "../../types";
import type { QuizQuestion } from "../../types";

/** Exactly what the server's OptionalAuthGuard stub returns for a guest attempt. */
const GUEST_STUB_RESULT = {
  totalScore: 0,
  maxScore: 0,
  passed: false,
  accuracy: 0,
  categoryBreakdown: { pinyin: 0, tones: 0, pairs: 0, rules: 0 },
};

const STRATEGY_CONFIG = {
  type: "audio-to-pinyin-tone",
  questionCount: 10,
  passThreshold: 0.6,
  timeLimitMinutes: 2.5,
  tierRules: null,
};

function makeQuestion(index: number): QuizQuestion {
  return {
    id: `q${index + 1}`,
    audioKey: "bā",
    correctPinyin: "ba",
    correctTone: 1,
    category: "pinyin",
    displayPinyin: "bā",
  };
}

const TEN_QUESTIONS = Array.from({ length: 10 }, (_, i) => makeQuestion(i));

let submitSpy: ReturnType<typeof vi.spyOn>;

function stubServices(questions: QuizQuestion[]) {
  vi.spyOn(quizService, "getQuizConfig").mockResolvedValue(STRATEGY_CONFIG);
  vi.spyOn(quizService, "fetchQuestions").mockResolvedValue(questions);
  vi.spyOn(quizService, "createQuizAttempt").mockResolvedValue({
    id: "guest-mock-attempt",
  } as Awaited<ReturnType<typeof quizService.createQuizAttempt>>);
  vi.spyOn(quizService, "completeQuizAttempt").mockResolvedValue(GUEST_STUB_RESULT);
  submitSpy = vi.spyOn(quizService, "submitAnswer").mockResolvedValue({
    correct: true,
  } as Awaited<ReturnType<typeof quizService.submitAnswer>>);
}

async function answerAll(correct: boolean) {
  const total = useQuizSessionStore.getState().questions.length;
  for (let i = 0; i < total; i += 1) {
    await useQuizSessionStore.getState().submitAnswer(correct ? "ba" : "bo", correct ? 1 : 3);
    if (useQuizSessionStore.getState().phase === "FEEDBACK") {
      useQuizSessionStore.getState().nextQuestion();
    }
  }
}

describe("quizSessionStore — announcements (§26.2.4)", () => {
  beforeEach(() => {
    useQuizSessionStore.setState(createInitialSession("audio-to-pinyin-tone"));
    stubServices(TEN_QUESTIONS);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("announces the session start, the verdict, and the advance", async () => {
    await useQuizSessionStore.getState().initialize("audio-to-pinyin-tone");
    // No remote attempt: the local evaluation is the verdict (an online guest's
    // stub answers cannot contradict it for this strategy either).
    useQuizSessionStore.setState({ attemptId: null });
    expect(useQuizSessionStore.getState().announcement).toBe("Session started. Question 1 of 10.");

    await useQuizSessionStore.getState().submitAnswer("ba", 1);
    expect(useQuizSessionStore.getState().announcement).toBe("Correct. Tone 1.");

    useQuizSessionStore.getState().nextQuestion();
    expect(useQuizSessionStore.getState().announcement).toBe("Question 2 of 10.");

    await useQuizSessionStore.getState().submitAnswer("bo", 3);
    expect(useQuizSessionStore.getState().announcement).toBe(
      "Incorrect. The answer is bā, tone 1.",
    );
  });

  it("announces the timer thresholds only, never the ticking value", async () => {
    await useQuizSessionStore.getState().initialize("audio-to-pinyin-tone");

    useQuizSessionStore.setState({ timer: 20 });
    useQuizSessionStore.getState().tick();
    expect(useQuizSessionStore.getState().timer).toBe(19);
    expect(useQuizSessionStore.getState().announcement).toBe("Session started. Question 1 of 10.");

    useQuizSessionStore.setState({ timer: 31 });
    useQuizSessionStore.getState().tick();
    expect(useQuizSessionStore.getState().announcement).toBe("30 seconds left");

    useQuizSessionStore.setState({ timer: 11 });
    useQuizSessionStore.getState().tick();
    expect(useQuizSessionStore.getState().announcement).toBe("10 seconds left");

    useQuizSessionStore.setState({ timer: 1 });
    useQuizSessionStore.getState().tick();
    expect(useQuizSessionStore.getState().phase).toBe("RESULTS");
    expect(useQuizSessionStore.getState().announcement).toBe("Time is up. Showing your results.");
  });

  it("composes the completion summary once, at the transition, from local state", async () => {
    vi.restoreAllMocks();
    stubServices([makeQuestion(0)]);
    await useQuizSessionStore.getState().initialize("audio-to-pinyin-tone");

    await useQuizSessionStore.getState().submitAnswer("ba", 1);

    // Local state says passed; the server stub that lands later says otherwise
    // and must not be able to rewrite (or re-announce) the summary. The summary
    // deliberately states FACTS only: `tierRules` can raise a format's threshold
    // server-side, so a local "Passed." could contradict the badge.
    expect(useQuizSessionStore.getState().phase).toBe("RESULTS");
    expect(useQuizSessionStore.getState().announcement).toBe("Quiz complete. 1 of 1, 100 percent.");

    await vi.waitFor(() => {
      expect(useQuizSessionStore.getState().completionResult).toEqual(GUEST_STUB_RESULT);
    });
    expect(useQuizSessionStore.getState().announcement).toBe("Quiz complete. 1 of 1, 100 percent.");
  });
});

describe("quizSessionStore — guest completion path (§26.4.5)", () => {
  beforeEach(() => {
    useQuizSessionStore.setState(createInitialSession("audio-to-pinyin-tone"));
    stubServices(TEN_QUESTIONS);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("asks for an attempt once — no client-side auth branch — and completes from local state", async () => {
    await useQuizSessionStore.getState().initialize("audio-to-pinyin-tone");

    // The client does not branch on auth: the server's OptionalAuthGuard decides.
    expect(quizService.createQuizAttempt).toHaveBeenCalledTimes(1);
    expect(useQuizSessionStore.getState().attemptId).toBe("guest-mock-attempt");

    await answerAll(true);

    expect(useQuizSessionStore.getState().phase).toBe("RESULTS");
    expect(useQuizSessionStore.getState().score).toBe(10);
    await vi.waitFor(() => {
      expect(useQuizSessionStore.getState().completionResult).toEqual(GUEST_STUB_RESULT);
    });
    // The mock id is only ever used to address the attempt, never to invent a score.
    expect(submitSpy).toHaveBeenCalled();
    const attemptIds = (submitSpy.mock.calls as [string, unknown][]).map(([id]) => id);
    expect(attemptIds.every((id) => id === "guest-mock-attempt")).toBe(true);
  });
});

describe("quizSessionStore — practice-format announcements (§26.3)", () => {
  beforeEach(() => {
    useQuizSessionStore.setState(createInitialSession("cloze"));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("announces the cloze verdict the strategy authored, not a tone", async () => {
    useQuizSessionStore.setState({
      phase: "INPUT",
      questions: [
        {
          id: "cloze-1",
          audioKey: "",
          correctPinyin: "\u628a",
          correctTone: 0,
          category: "cloze",
          chinese: "\u6211\u628a\u4eba\u6253\u4e86\u3002",
        },
        { id: "cloze-2", audioKey: "", correctPinyin: "\u628a", correctTone: 0, category: "cloze" },
      ],
      currentIndex: 0,
      attemptId: null,
    });

    await useQuizSessionStore.getState().submitAnswer("\u88ab", 0);

    expect(useQuizSessionStore.getState().announcement).toBe("Incorrect. The answer is \u628a.");
  });

  it("announces the tone-judgment verdict in words", async () => {
    useQuizSessionStore.setState({
      strategyType: "tone-judgment",
      phase: "INPUT",
      questions: [
        {
          id: "tsj-1",
          audioKey: "",
          correctPinyin: "n\u01d0",
          correctTone: 2,
          category: "tone-judgment",
          targetSyllable: "n\u01d0",
          baseTone: 3,
        },
        {
          id: "tsj-2",
          audioKey: "",
          correctPinyin: "n\u01d0",
          correctTone: 2,
          category: "tone-judgment",
        },
      ],
      currentIndex: 0,
      attemptId: null,
    });

    await useQuizSessionStore.getState().submitAnswer("n\u01d0", 2);

    expect(useQuizSessionStore.getState().announcement).toBe("Correct. A rising tone.");
  });
});

describe("quizSessionStore — quiz-failure hint threading (Story 35-4)", () => {
  beforeEach(() => {
    useQuizSessionStore.setState(createInitialSession("audio-to-pinyin-tone"));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("threads the current question's failedItemType/failedItemId to quizService.submitAnswer", async () => {
    const hintQuestion: QuizQuestion = {
      ...makeQuestion(0),
      failedItemType: "word",
      failedItemId: "w_00001",
    };
    stubServices([hintQuestion, makeQuestion(1)]);
    await useQuizSessionStore.getState().initialize("audio-to-pinyin-tone");

    await useQuizSessionStore.getState().submitAnswer("bo", 3);

    expect(submitSpy).toHaveBeenCalledTimes(1);
    const [attemptId, payload] = submitSpy.mock.calls[0] as [string, Record<string, unknown>];
    expect(attemptId).toBe("guest-mock-attempt");
    expect(payload).toMatchObject({
      questionIndex: 0,
      pinyinInput: "bo",
      selectedTone: 3,
      failedItemType: "word",
      failedItemId: "w_00001",
    });
  });

  it("passes no hints when the current question carries none", async () => {
    stubServices(TEN_QUESTIONS);
    await useQuizSessionStore.getState().initialize("audio-to-pinyin-tone");

    await useQuizSessionStore.getState().submitAnswer("ba", 1);

    const [, payload] = submitSpy.mock.calls[0] as [string, Record<string, unknown>];
    expect(payload.failedItemType).toBeUndefined();
    expect(payload.failedItemId).toBeUndefined();
  });
});

describe("quizSessionStore — comprehension passageId + server grading (Story 35-12)", () => {
  const TYPED: QuizQuestion = {
    id: "comp-q-typed-4",
    audioKey: "",
    correctPinyin: "小王",
    correctTone: 0,
    category: "comprehension",
    question: "Who or what is this sentence about?",
    sentence: "小王昨天去了北京。",
    correctAnswer: "小王",
    answerMode: "typed",
    acceptedAnswers: ["小王"],
  };

  beforeEach(() => {
    useQuizSessionStore.setState(createInitialSession("comprehension"));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("threads passageId into question generation and attempt creation", async () => {
    stubServices([TYPED, { ...TYPED, id: "comp-q-typed-5" }]);

    await useQuizSessionStore.getState().initialize("comprehension", "passage-1");

    expect(quizService.fetchQuestions).toHaveBeenCalledWith("comprehension", 10, "passage-1");
    expect(quizService.createQuizAttempt).toHaveBeenCalledWith(
      "comprehension",
      3,
      expect.any(Object),
      "passage-1",
    );
    expect(useQuizSessionStore.getState().passageId).toBe("passage-1");
  });

  it("uses the server verdict and rebuilds the authored feedback for a typed answer", async () => {
    stubServices([TYPED, { ...TYPED, id: "comp-q-typed-5" }]);
    await useQuizSessionStore.getState().initialize("comprehension", "passage-1");

    // The mocked backend verdict is `correct: true`; the local typed evaluation
    // never claims correctness, so the server verdict must win and the
    // announcement must match it.
    await useQuizSessionStore.getState().submitAnswer("小王", 0);

    const state = useQuizSessionStore.getState();
    expect(state.phase).toBe("FEEDBACK");
    expect(state.answers[0].correct).toBe(true);
    expect(state.answers[0].feedback).toBe("Correct. 小王昨天去了北京。");
    expect(state.announcement).toBe("Correct. 小王昨天去了北京。");
  });
});
