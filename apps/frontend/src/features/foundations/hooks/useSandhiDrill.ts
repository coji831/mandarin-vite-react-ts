/**
 * @file hooks/useSandhiDrill.ts
 * @description State machine for the tone sandhi drill: rules → loading → active → results,
 * plus the error path. Auto-advances 1.2 s after each answer and submits the attempt on
 * completion (submission failure is non-critical; results display locally).
 * Story 21.17: Tone Sandhi Practice Quiz
 */

import { useCallback, useState, useRef, useEffect } from "react";
import {
  getSandhiDrillQuestions,
  calculateScore,
  submitSandhiDrillAttempt,
} from "../services/sandhiDrillService";
import type { DrillQuestion } from "../services/sandhiDrillService";

export const QUESTION_COUNT = 10;

export type DrillPhase = "rules" | "active" | "results" | "loading" | "error";

export interface DrillAnswer {
  questionId: string;
  selected: string;
  correctAnswer: string;
  ruleId: string;
}

export function useSandhiDrill() {
  const [phase, setPhase] = useState<DrillPhase>("rules");
  const [questions, setQuestions] = useState<DrillQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<DrillAnswer[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const fetchQuestions = useCallback(async () => {
    setPhase("loading");
    setError(null);
    try {
      const data = await getSandhiDrillQuestions(QUESTION_COUNT);
      setQuestions(data);
      setCurrentIndex(0);
      setAnswers([]);
      setSelectedAnswer(null);
      setShowFeedback(false);
      setPhase("active");
    } catch {
      setError("Failed to load sandhi drill questions. Please try again.");
      setPhase("error");
    }
  }, []);

  const handleStart = useCallback(() => {
    fetchQuestions();
  }, [fetchQuestions]);

  const handleSelectAnswer = useCallback(
    (answer: string) => {
      if (showFeedback) return;
      setSelectedAnswer(answer);
      setShowFeedback(true);

      const question = questions[currentIndex];
      const newAnswers = [
        ...answers,
        {
          questionId: question.id,
          selected: answer,
          correctAnswer: question.correctAnswer,
          ruleId: question.ruleId,
        },
      ];
      setAnswers(newAnswers);

      // Auto-advance after a short delay
      timeoutRef.current = setTimeout(() => {
        if (currentIndex < questions.length - 1) {
          setCurrentIndex((prev) => prev + 1);
          setSelectedAnswer(null);
          setShowFeedback(false);
        } else {
          // Quiz complete — submit results
          const result = calculateScore(newAnswers);
          submitSandhiDrillAttempt(result.score, result.total, result.ruleScores).catch(() => {
            // Non-critical: results display locally even if submission fails
          });
          setPhase("results");
        }
      }, 1200);
    },
    [showFeedback, questions, currentIndex, answers],
  );

  const handleReviewRules = useCallback(() => {
    setPhase("rules");
    setQuestions([]);
    setCurrentIndex(0);
    setAnswers([]);
    setSelectedAnswer(null);
    setShowFeedback(false);
  }, []);

  const handleTryAgain = useCallback(() => {
    fetchQuestions();
  }, [fetchQuestions]);

  return {
    phase,
    questions,
    currentIndex,
    answers,
    selectedAnswer,
    showFeedback,
    error,
    handleStart,
    handleSelectAnswer,
    handleReviewRules,
    handleTryAgain,
  };
}
