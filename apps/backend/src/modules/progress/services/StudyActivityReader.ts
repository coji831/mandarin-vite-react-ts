/**
 * @file apps/backend/src/modules/progress/services/StudyActivityReader.ts
 * @description Answers "what did the learner study between two times" and "when did they last study" from the three
 *   sources the roadmap names: ActivityEvents (activity module), mock exams (exam-prep) and reading sessions (readers).
 *   Read-only and framework-agnostic; the Prisma-backed reads are injected.
 */
import {
  STUDY_ACTIVITY_EVENT_TYPES,
  type StudyActivityEventReads,
  type StudyActivityExamReads,
  type StudyActivityReadingReads,
} from "../types/study-activity.js";

export interface StudyActivityReaderDeps {
  events: StudyActivityEventReads;
  exams: StudyActivityExamReads;
  readings: StudyActivityReadingReads;
}

export class StudyActivityReader {
  constructor(private readonly deps: StudyActivityReaderDeps) {}

  /** The study times of one learner in `[from, to)`, oldest first. A guest id is never passed here. */
  async between(userId: string, from: Date, to: Date): Promise<Date[]> {
    const [events, exams, readings] = await Promise.all([
      this.deps.events.studyTimesBetween(userId, STUDY_ACTIVITY_EVENT_TYPES, from, to),
      this.deps.exams.completedTimesBetween(userId, from, to),
      this.deps.readings.sessionTimesBetween(userId, from, to),
    ]);
    return [...events, ...exams, ...readings].sort((a, b) => a.getTime() - b.getTime());
  }

  /** The latest study time of one learner, or null when the learner has none. */
  async latest(userId: string): Promise<Date | null> {
    const [event, exam, reading] = await Promise.all([
      this.deps.events.latestStudyTime(userId, STUDY_ACTIVITY_EVENT_TYPES),
      this.deps.exams.latestCompletedTime(userId),
      this.deps.readings.latestSessionTime(userId),
    ]);
    let latest: Date | null = null;
    for (const at of [event, exam, reading]) {
      if (at && (latest === null || at > latest)) latest = at;
    }
    return latest;
  }

  /** True when the learner has any study activity in `[from, to)`. */
  async hasActivityBetween(userId: string, from: Date, to: Date): Promise<boolean> {
    return (await this.between(userId, from, to)).length > 0;
  }
}
