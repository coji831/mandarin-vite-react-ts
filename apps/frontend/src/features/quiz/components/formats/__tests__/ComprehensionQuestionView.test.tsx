/**
 * ComprehensionQuestionView — Story 35-12 (Q8 FE).
 *
 * Pins the typed path (labelled Input + Submit disabled until non-empty, Enter
 * with the IME composition guard, heading focus on swap, loading/error/empty
 * states) and the choice path (reuses `MultipleChoiceView` as-is).
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { ComprehensionQuestionView } from "../ComprehensionQuestionView";
import { useQuizSessionStore } from "../../../stores/quizSessionStore";
import { createInitialSession } from "../../../types";
import { useScriptStore } from "shared/store";
import scriptMap from "shared/script/scriptMap.generated.json";
import { showTraditionalScript } from "src/mocks/scriptMapFixture";
import type { QuizQuestion } from "../../../types";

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

const SECOND_TYPED: QuizQuestion = {
  ...TYPED,
  id: "comp-q-typed-5",
  question: "Where does this sentence take place?",
  sentence: "他去公园了。",
  correctAnswer: "公园",
  acceptedAnswers: ["公园"],
};

const CHOICE: QuizQuestion = {
  id: "comp-q-choice-1",
  audioKey: "",
  correctPinyin: "小王",
  correctTone: 0,
  category: "comprehension",
  question: "Who or what is this sentence about?",
  sentence: "小王昨天去了北京。",
  prompt: "小王昨天去了北京。 — Who or what is this sentence about?",
  correctAnswer: "小王",
  correctIndex: 0,
  choices: ["小王", "北京", "昨天"],
  answerMode: "choice",
  options: [
    { id: "小王", glyph: "小王", meaning: "" },
    { id: "北京", glyph: "北京", meaning: "" },
    { id: "昨天", glyph: "昨天", meaning: "" },
  ],
};

function seed(question: QuizQuestion | null, extra: Partial<QuizQuestion> = {}) {
  useQuizSessionStore.setState({
    ...createInitialSession("comprehension"),
    phase: "INPUT",
    questions: question ? [{ ...question, ...extra }] : [],
    currentIndex: 0,
  });
}

function renderView() {
  return render(
    <MemoryRouter>
      <ComprehensionQuestionView />
    </MemoryRouter>,
  );
}

describe("ComprehensionQuestionView — typed branch", () => {
  beforeEach(() => {
    seed(TYPED);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders the prompt, sentence, and labelled input", () => {
    renderView();

    expect(
      screen.getByRole("heading", { name: "Who or what is this sentence about?" }),
    ).toBeVisible();
    expect(screen.getByText("小王昨天去了北京。")).toBeInTheDocument();
    expect(screen.getByLabelText("Your answer")).toBeInTheDocument();
  });

  it("keeps Submit aria-disabled until the input is non-empty and submits the typed text", async () => {
    const user = userEvent.setup();
    const submitSpy = vi
      .spyOn(useQuizSessionStore.getState(), "submitAnswer")
      .mockResolvedValue(undefined);
    renderView();

    const submit = screen.getByRole("button", { name: "Submit" });
    expect(submit).toHaveAttribute("aria-disabled", "true");
    await user.click(submit);
    expect(submitSpy).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText("Your answer"), "小王");
    expect(submit).not.toHaveAttribute("aria-disabled", "true");

    await user.click(submit);
    expect(submitSpy).toHaveBeenCalledWith("小王", 0);
  });

  it("submits on Enter but ignores Enter while an IME composition is in flight", () => {
    const submitSpy = vi
      .spyOn(useQuizSessionStore.getState(), "submitAnswer")
      .mockResolvedValue(undefined);
    renderView();

    const field = screen.getByLabelText("Your answer");
    fireEvent.change(field, { target: { value: "小王" } });

    fireEvent.keyDown(field, { key: "Enter", isComposing: true });
    expect(submitSpy).not.toHaveBeenCalled();

    fireEvent.keyDown(field, { key: "Enter", keyCode: 229 });
    expect(submitSpy).not.toHaveBeenCalled();

    fireEvent.keyDown(field, { key: "Enter" });
    expect(submitSpy).toHaveBeenCalledWith("小王", 0);
  });

  it("moves focus to the heading when the question swaps", () => {
    useQuizSessionStore.setState({ questions: [TYPED, SECOND_TYPED] });
    renderView();

    const firstHeading = screen.getByRole("heading", {
      name: "Who or what is this sentence about?",
    });
    expect(firstHeading).toHaveFocus();

    act(() => {
      useQuizSessionStore.setState({ currentIndex: 1 });
    });

    const secondHeading = screen.getByRole("heading", {
      name: "Where does this sentence take place?",
    });
    expect(secondHeading).toHaveFocus();
  });

  it("locks the input and Submit while submitting (aria-disabled, never disabled)", async () => {
    const user = userEvent.setup();
    let resolveSubmit: () => void = () => {};
    const submitSpy = vi.spyOn(useQuizSessionStore.getState(), "submitAnswer").mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveSubmit = resolve;
        }),
    );
    renderView();

    await user.type(screen.getByLabelText("Your answer"), "小王");
    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(screen.getByRole("group", { name: "Comprehension question" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
    const lockedButton = screen.getByRole("button", { name: /Submitting/i });
    expect(lockedButton).toHaveAttribute("aria-disabled", "true");
    expect(lockedButton).not.toBeDisabled();

    await act(async () => {
      resolveSubmit();
    });
    await waitFor(() => expect(screen.getByRole("button", { name: "Submit" })).toBeInTheDocument());
    expect(submitSpy).toHaveBeenCalledTimes(1);
  });

  it("shows an inline error Alert when the store reports a submit error", () => {
    vi.spyOn(useQuizSessionStore.getState(), "submitAnswer").mockResolvedValue(undefined);
    useQuizSessionStore.setState({ error: "Network down" });
    renderView();

    expect(screen.getByText("Could not submit your answer")).toBeInTheDocument();
    expect(screen.getByText("Network down")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});

describe("ComprehensionQuestionView — choice branch", () => {
  beforeEach(() => {
    seed(CHOICE);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("reuses MultipleChoiceView and submits the chosen answer text", async () => {
    const user = userEvent.setup();
    const submitSpy = vi
      .spyOn(useQuizSessionStore.getState(), "submitAnswer")
      .mockResolvedValue(undefined);
    renderView();

    expect(
      screen.getByRole("heading", {
        name: "小王昨天去了北京。 — Who or what is this sentence about?",
      }),
    ).toBeVisible();

    const option = screen.getByRole("radio", { name: "小王" });
    await user.click(option);

    expect(submitSpy).toHaveBeenCalledWith("小王", 0);
  });
});

describe("ComprehensionQuestionView — empty state", () => {
  it("renders an Empty with an exit action when there is no question", () => {
    seed(null);
    renderView();

    expect(screen.getByText("No comprehension questions yet")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Back to Practices" })).toBeInTheDocument();
  });
});

describe("ComprehensionQuestionView — traditional script (Story 49-4)", () => {
  afterEach(() => {
    useScriptStore.getState().reset();
    vi.restoreAllMocks();
  });

  it("shows the sentence converted and submits a traditional answer in simplified", async () => {
    showTraditionalScript();
    seed(TYPED, { sentence: "小王学习。" });
    const submitSpy = vi
      .spyOn(useQuizSessionStore.getState(), "submitAnswer")
      .mockResolvedValue(undefined);
    renderView();

    expect(screen.getByText("小王學習。")).toHaveAttribute("lang", "zh-Hant");
    const input = screen.getByLabelText("Your answer");
    await userEvent.type(input, "學習{Enter}");

    expect(submitSpy).toHaveBeenCalledWith("学习", 0);
  });

  it.each([
    ["看着", "看著", "看着"],
    ["于是", "於是", "于是"],
    ["他看着你。", "他看著妳。", "他看着你。"],
    ["看着", "看者", "看者"],
  ])("answer %s typed as %s submits %s", async (expected, typed, submitted) => {
    useScriptStore.setState({ script: "traditional", map: scriptMap });
    seed(TYPED, { correctAnswer: expected, acceptedAnswers: [expected.normalize("NFKC")] });
    const submitSpy = vi
      .spyOn(useQuizSessionStore.getState(), "submitAnswer")
      .mockResolvedValue(undefined);
    renderView();

    await userEvent.type(screen.getByLabelText("Your answer"), `${typed}{Enter}`);

    expect(submitSpy).toHaveBeenCalledWith(submitted.normalize("NFKC"), 0);
  });
});
