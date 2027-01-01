/**
 * @file hooks/useStrokeQuiz.ts
 * @description The writing canvas of the `write` frame (Epic 55 / Story 55-11): hanzi-writer's quiz mode, which checks
 * each drawn stroke for shape and order. A wrong stroke is not kept. The hook reports how many strokes are right so far;
 * "Show strokes" plays the character and then resumes the quiz where the learner was.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { loadStrokeData } from "shared/components";
import type { StrokeDataStatus } from "../types";

const CANVAS_SIZE = 240;
const HINT_AFTER_MISSES = 3;

type Writer = {
  quiz: (options: Record<string, unknown>) => unknown;
  cancelQuiz: () => void;
  animateCharacter: (options?: { onComplete?: () => void }) => unknown;
  hideCharacter: () => unknown;
};

export interface UseStrokeQuizResult {
  /** Attach to the element the canvas is drawn in. */
  canvasRef: (node: HTMLDivElement | null) => void;
  status: StrokeDataStatus;
  total: number;
  /** Strokes accepted so far, each right in shape and order. */
  written: number;
  mistakes: number;
  /** True once the strokes were shown for this attempt. */
  shown: boolean;
  playing: boolean;
  showStrokes: () => void;
  clear: () => void;
}

const FRESH = { written: 0, mistakes: 0, shown: false, playing: false };

export function useStrokeQuiz(character: string): UseStrokeQuizResult {
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const [data, setData] = useState<{ status: StrokeDataStatus; total: number }>({
    status: "loading",
    total: 0,
  });
  const [attempt, setAttempt] = useState(FRESH);
  const writerRef = useRef<Writer | null>(null);
  const writtenRef = useRef(0);

  /** Starts the quiz at the given stroke; the strokes before it stay on the canvas. */
  const startQuiz = useCallback((from: number) => {
    writerRef.current?.quiz({
      quizStartStrokeNum: from,
      showHintAfterMisses: HINT_AFTER_MISSES,
      onCorrectStroke: (stroke: { strokeNum: number }) => {
        writtenRef.current = stroke.strokeNum + 1;
        setAttempt((current) => ({ ...current, written: stroke.strokeNum + 1 }));
      },
      onMistake: () => setAttempt((current) => ({ ...current, mistakes: current.mistakes + 1 })),
    });
  }, []);

  useEffect(() => {
    if (!node) return;
    let active = true;
    writtenRef.current = 0;
    setData({ status: "loading", total: 0 });
    setAttempt(FRESH);
    const fail = () => {
      if (active) setData({ status: "missing", total: 0 });
    };

    void import("hanzi-writer")
      .then(({ default: HanziWriter }) => {
        if (!active) return;
        const ink = getComputedStyle(node).color || undefined;
        const writer = HanziWriter.create(node, character, {
          width: CANVAS_SIZE,
          height: CANVAS_SIZE,
          padding: 8,
          showCharacter: false,
          showOutline: false,
          strokeColor: ink,
          drawingColor: ink,
          drawingWidth: 20,
          charDataLoader: (char, onLoad, onError) => {
            loadStrokeData<Parameters<typeof onLoad>[0]>(char).then(onLoad).catch(onError);
          },
          onLoadCharDataSuccess: (loaded) => {
            if (!active) return;
            setData({ status: "ready", total: loaded.strokes.length });
            // The writer is assigned after `create` returns, and a cached load can finish before that.
            queueMicrotask(() => {
              if (active) startQuiz(0);
            });
          },
          onLoadCharDataError: fail,
        });
        writerRef.current = writer as unknown as Writer;
      })
      .catch(fail);

    return () => {
      active = false;
      writerRef.current?.cancelQuiz();
      writerRef.current = null;
      node.replaceChildren();
    };
  }, [node, character, startQuiz]);

  const showStrokes = useCallback(() => {
    const writer = writerRef.current;
    if (!writer) return;
    writer.cancelQuiz();
    setAttempt((current) => ({ ...current, shown: true, playing: true }));
    writer.animateCharacter({
      onComplete: () => {
        if (writerRef.current !== writer) return;
        writer.hideCharacter();
        setAttempt((current) => ({ ...current, playing: false }));
        startQuiz(writtenRef.current);
      },
    });
  }, [startQuiz]);

  const clear = useCallback(() => {
    const writer = writerRef.current;
    if (!writer) return;
    writer.cancelQuiz();
    writer.hideCharacter();
    writtenRef.current = 0;
    setAttempt((current) => ({ ...FRESH, shown: current.shown }));
    startQuiz(0);
  }, [startQuiz]);

  return {
    canvasRef: setNode,
    status: data.status,
    total: data.total,
    ...attempt,
    showStrokes,
    clear,
  };
}
