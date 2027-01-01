/**
 * ReviewView.tsx
 * Phase 1 Review — Main orchestrator component.
 * Renders header, ReviewCard (3-sided flip card), and progress bar.
 * Supports presetType/presetSource props to auto-start the session via URL params.
 *
 * Epic 35 / Story 35-12 (A28(1)): the picker lives only on the ReviewPage
 * overview entry; this Focus session never renders `ReviewPicker`.
 */
import { useCallback, useEffect } from "react";
import { useReview } from "../hooks/useReview";
import { useAudioWindowExpiry } from "../hooks/useAudioWindowExpiry";
import type { ReviewSource } from "../types";
import { useAudioItemPlayback } from "shared/hooks";
import { isAuthFailure } from "shared/api";
import { ReviewCard } from "./ReviewCard";
import { ReviewComplete } from "./ReviewComplete";
import { Alert, Progress } from "@coji831/spine-react";
import { Button, ErrorScreen, LoadingScreen, GuestUpsell } from "shared/components";
import { login_page } from "shared/constants";
import { useAuth } from "features/auth";
import {
  AudioFirstHostNotes,
  AudioFirstStateView,
  AudioWindowCue,
  WINDOW_EXPIRED_ANNOUNCEMENT,
  resolveWindowConfig,
  useAudioFirstTrack,
  useOnlineStatus,
} from "features/audio-first";

type ReviewViewProps = {
  onBack: () => void;
  presetType?: string | null;
  presetSource?: string | null;
};

export function ReviewView({ onBack, presetType, presetSource }: ReviewViewProps) {
  const {
    step,
    currentItem,
    loading,
    error,
    startReview,
    submitPinyin,
    selectOption,
    selectTone,
    rateItem,
    revealAnswer,
    progress,
    userPinyin,
    pinyinCorrect,
    toneCorrect,
    sessionResult,
    totalItems,
    contentType,
    source,
    unsaved,
    lost,
  } = useReview();

  const { play } = useAudioItemPlayback();
  const { isAuthenticated, sessionExpired } = useAuth();
  // Epic 38 / Story 38-7: the audio-first surface applies on the fast_casual track only.
  const { isFastCasual, isLoading: trackLoading } = useAudioFirstTrack();
  const online = useOnlineStatus();
  // The expiry message lives in the host's persistent live region: the cue unmounts
  // in the same tick as the reveal, so a region inside it would never be spoken.
  const { expiredItemId, markExpired } = useAudioWindowExpiry();
  // BM-1: a guest can DO the review (session-local queue) — only persistence is
  // locked, so the one ask appears at completion.
  const isGuest = !isAuthenticated && !sessionExpired;
  const saveNotice = lost ? (
    <Alert tone="error" title="A rating was not saved">
      It could not be sent or kept on this device.
    </Alert>
  ) : unsaved > 0 ? (
    <Alert tone="warn" title={`${unsaved} rating${unsaved === 1 ? "" : "s"} not saved yet`}>
      Kept on this device and sent the next time you review while signed in.
    </Alert>
  ) : null;

  const handlePlayAudio = useCallback(
    (text: string) => {
      play(text);
    },
    [play],
  );

  // Auto-start review when BOTH presetType AND presetSource are provided
  // (e.g., /session?type=pinyin-syllable&filter=due)
  // When only presetType is provided, the picker pre-selects the type without auto-starting.
  useEffect(() => {
    if (presetType && presetSource && step === "pick") {
      startReview(presetSource as ReviewSource, presetType);
    }
  }, [presetType, presetSource, step, startReview]);

  const windowConfig = resolveWindowConfig(currentItem ?? undefined);

  // While the track is still unknown, show the audio-first skeleton rather than
  // flashing the generic loader first.
  if (loading && (isFastCasual || trackLoading)) {
    return <AudioFirstStateView state="loading" />;
  }

  if (loading) {
    return <LoadingScreen message="Loading review items..." />;
  }

  if (error) {
    // Bug 2: mid-page session expiry (401 / 403 INVALID_TOKEN) → sign-in upsell
    // instead of a dead-end generic error screen. Non-auth errors keep ErrorScreen.
    if (isAuthFailure(error)) {
      return (
        <div className="error-screen flex-col-center gap-lg p-2xl">
          <GuestUpsell
            icon="lock"
            title="Your session expired"
            description="Your session expired — sign in again to continue reviewing."
            ctaLabel="Sign in again ▸"
            to={login_page}
          />
        </div>
      );
    }
    if (isFastCasual) {
      return (
        <AudioFirstStateView
          state="error"
          message={error.message}
          onRetry={() => startReview(source, contentType)}
        />
      );
    }
    return <ErrorScreen error={error.message} onRetry={() => startReview(source, contentType)} />;
  }

  if (step === "complete" && totalItems === 0 && !loading) {
    if (isFastCasual) return <AudioFirstStateView state="empty" />;
    return (
      <div className="flex-col-center gap-lg p-2xl">
        <h2 className="text-secondary">No items available</h2>
        <p className="text-muted">Try a different content type or source.</p>
        <Button variant="primary" onClick={() => startReview(source, contentType)}>
          Try Again
        </Button>
      </div>
    );
  }

  if (step === "pick") {
    // The picker is the ReviewPage overview entry; the session auto-starts from
    // preset params, so "pick" is only the pre-effect frame.
    return <LoadingScreen message="Loading review items..." />;
  }

  switch (step) {
    case "pinyin":
    case "tone":
    case "option":
    case "result":
      return (
        <div className="flex-col gap-lg w-full min-w-0">
          {/* Session header (rework-proposal §4): the h1 is the GLYPH under test
              and lives in the card — the chrome is a ghost eyebrow + the count,
              so chrome never outranks the thing being learned. */}
          <header className="flex-between gap-lg">
            <span className="font-xs fw-500 text-muted tracking-wide">
              Review
              {contentType
                ? ` · ${contentType.charAt(0).toUpperCase() + contentType.slice(1)}s`
                : ""}
            </span>
            <span className="font-sm text-muted">
              {progress.current} of {progress.total}
            </span>
          </header>

          {/* Audio-first answer window: input steps only, fast_casual only. The
              result step has no window; expiry reveals the answer, never advances. */}
          {isFastCasual && step !== "result" && currentItem ? (
            <AudioWindowCue
              key={currentItem.id}
              text={currentItem.character ?? currentItem.front}
              isRadical={currentItem.itemType === "radical"}
              windowMs={windowConfig.windowMs}
              replayAllowed={windowConfig.replayAllowed}
              enabled
              onExpire={() => {
                markExpired(currentItem.id);
                revealAnswer();
              }}
            />
          ) : null}
          {isFastCasual ? (
            <AudioFirstHostNotes
              announcement={
                currentItem && expiredItemId === currentItem.id ? WINDOW_EXPIRED_ANNOUNCEMENT : ""
              }
              showOffline={step === "result" && !online}
            />
          ) : null}

          {saveNotice}

          {/* Flip card */}
          <ReviewCard
            item={currentItem!}
            step={step}
            userPinyin={userPinyin}
            pinyinCorrect={pinyinCorrect}
            toneCorrect={toneCorrect}
            onSubmitPinyin={submitPinyin}
            onSelectTone={selectTone}
            onSelectOption={selectOption}
            onRate={rateItem}
            onPlayAudio={handlePlayAudio}
            ratingsDisabled={isFastCasual && !online}
          />

          {/* Progress bar */}
          <Progress value={progress.current / progress.total} aria-label="Review progress" />
        </div>
      );

    case "complete":
      return (
        <>
          {saveNotice}
          <ReviewComplete
            result={sessionResult}
            totalItems={totalItems}
            onReviewAgain={() => startReview(source, contentType)}
            onBack={onBack}
            isGuest={isGuest}
          />
        </>
      );
  }
}
