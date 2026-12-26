/**
 * @file features/speaking/components/SpeakingSurface.tsx
 * @description The A1 shadowing + A2 read-aloud speaking surface at
 * `/speak` (Epic 31 Story 31-7; README Design note §1):
 * `detail` / `focus` / `detail` measure.
 *
 * Page anatomy: `PageShell archetype="detail"` → `PageStack size="default"` →
 * (`role="status"` live region · `Progress` · `PageHeader` · task
 * `Box variant="card"` · `CompletionSlot` last child). One `h1` via
 * `PageHeader`, one primary CTA in `CompletionSlot`, no page max-width or
 * page-scoped layout CSS — all styling is shared components and globals
 * utilities. Composes the registry components plus `PitchRecorder` (31-6).
 */
import { useEffect } from "react";
import { Empty, Progress } from "@coji831/spine-react";
import {
  Button,
  CompletionSlot,
  ErrorScreen,
  LoadingScreen,
  PageHeader,
  PageLinks,
  PageShell,
  PageStack,
} from "shared/components";
import { speak_prompt } from "shared/constants";
import { useAudioItemPlayback, useHanzi } from "shared/hooks";
import {
  BACK_TO_LEARN_LABEL,
  CHECK_AGAIN_LABEL,
  COMPLETION_LABEL,
  EMPTY_PROMPTS_DESCRIPTION,
  EMPTY_PROMPTS_TITLE,
  LOAD_ERROR_FALLBACK,
  LOAD_ERROR_TITLE,
  LOADING_MESSAGE,
  PROGRESS_LABEL,
  QUOTA_EXHAUSTED_DESCRIPTION,
  QUOTA_EXHAUSTED_TITLE,
  QUOTA_NEXT_STEP_FALLBACK,
} from "../constants";
import { useSpeakingSession } from "../hooks";
import { SpeakingTaskCard } from "./SpeakingTaskCard";

const PROMPT_LINKS = [{ label: "Guided speaking prompt", to: speak_prompt }];

export function SpeakingSurface() {
  const session = useSpeakingSession();
  const audio = useAudioItemPlayback();
  const { text, lang } = useHanzi();

  const promptId = session.prompt?.id ?? null;
  // Explicit play only — stop the shared model audio when the prompt changes
  // or the surface unmounts (never autoplay).
  useEffect(() => {
    return () => {
      audio.stop();
    };
  }, [audio.stop, promptId]);

  if (session.loadState === "loading") {
    return (
      <PageShell archetype="detail">
        <LoadingScreen message={LOADING_MESSAGE} />
      </PageShell>
    );
  }

  if (session.loadState === "error") {
    return (
      <PageShell archetype="detail">
        <PageStack size="default">
          <ErrorScreen
            title={LOAD_ERROR_TITLE}
            error={session.loadError ?? LOAD_ERROR_FALLBACK}
            onRetry={session.handleReload}
          />
          <PageLinks label="More speaking" links={PROMPT_LINKS} />
        </PageStack>
      </PageShell>
    );
  }

  const handlePlayModelAudio = () => {
    if (!session.prompt) return;
    audio.play(session.prompt.chinese, { textIsChinese: true });
  };

  const showQuotaEmpty = session.prompt !== null && session.quotaExhausted;
  const showPromptsEmpty = session.prompt === null;
  const hasPrompt = session.prompt !== null;

  return (
    <PageShell archetype="detail">
      <PageStack size="default">
        <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {text(session.announcement)}
        </p>

        <Progress
          value={session.progressValue}
          label={PROGRESS_LABEL}
          aria-label={PROGRESS_LABEL}
        />

        <PageHeader
          eyebrow={session.eyebrow}
          title={text(session.headerTitle)}
          titleLang={session.prompt ? lang : undefined}
          description={session.instruction}
        />

        {/* Feature-owned focus anchor adjacent to the prompt header; PageHeader
            keeps no ref API. Focused only on prompt advance / after scoring. */}
        <span ref={session.focusAnchorRef} tabIndex={-1} className="sr-only">
          {text(session.announcement)}
        </span>

        {session.prompt && (
          <SpeakingTaskCard
            formatLabel={session.formatLabel}
            prompt={session.prompt}
            take={session.take}
            evaluating={session.evaluating}
            verdict={session.verdict}
            error={session.recorderError}
            disabled={session.quotaExhausted}
            modelAudioPlaying={audio.isPlaying}
            modelAudioLoading={audio.isLoading}
            modelAudioError={audio.error}
            onPlayModelAudio={handlePlayModelAudio}
            onTake={session.handleTake}
            onRetry={session.handleRetryScoring}
            onDiscard={session.handleDiscard}
          />
        )}

        {showPromptsEmpty && (
          <Empty
            title={EMPTY_PROMPTS_TITLE}
            description={EMPTY_PROMPTS_DESCRIPTION}
            action={
              <Button variant="secondary" onClick={session.handleReload}>
                {CHECK_AGAIN_LABEL}
              </Button>
            }
          />
        )}

        {showQuotaEmpty && (
          <Empty
            title={QUOTA_EXHAUSTED_TITLE}
            description={session.quota?.message ?? QUOTA_EXHAUSTED_DESCRIPTION}
            action={
              <div className="flex-col gap-sm">
                <p className="font-sm text-secondary m-0">
                  {session.quota?.nextStep ?? QUOTA_NEXT_STEP_FALLBACK}
                </p>
                <Button variant="secondary" onClick={session.handleExit}>
                  {BACK_TO_LEARN_LABEL}
                </Button>
              </div>
            }
          />
        )}

        <PageLinks label="More speaking" links={PROMPT_LINKS} />

        <CompletionSlot
          label={COMPLETION_LABEL}
          note={
            hasPrompt && !session.quotaExhausted && session.quota?.message
              ? session.quota.message
              : undefined
          }
          primary={
            <Button
              variant="primary"
              onClick={session.primaryAction.onClick}
              disabled={session.primaryAction.disabled}
              loading={session.primaryAction.loading}
            >
              {session.primaryAction.label}
            </Button>
          }
          secondary={
            hasPrompt && !session.quotaExhausted && !(session.verdict && session.isLastPrompt) ? (
              <Button variant="ghost" onClick={session.handleExit} disabled={session.evaluating}>
                {BACK_TO_LEARN_LABEL}
              </Button>
            ) : undefined
          }
        />
      </PageStack>
    </PageShell>
  );
}
