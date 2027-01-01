/**
 * AudioPlayer.tsx
 * Phase 1 Gate Quiz — Audio playback using shared per-item audio hook
 *
 * Plays audio for quiz questions using character from question data.
 * Routes through useAudioItemPlayback → the shared AudioManager with the
 * default word contract (guest + user POST /v1/tts; network/5xx → browser-TTS
 * candidate; auth/rate-limit → empty candidates silent skip; blocked autoplay
 * → "Tap to play" affordance). Play state lives in `useAudioPlayer`.
 */

import { Button, Icon } from "shared/components";
import type { ButtonVariant } from "shared/components";
import { useAudioPlayer } from "../hooks/useAudioPlayer";

type AudioPlayerProps = {
  /** Pinyin audio key (e.g., "bā") */
  audioKey: string;
  /** Chinese character for TTS (if available, skips API lookup) */
  character?: string | null;
  /** Custom label for the button */
  label?: string;
  /**
   * Button weight. Defaults to `primary` (the player IS the action when it
   * stands alone); a host that already owns the viewport's one primary — the
   * quiz feedback card, where `Next Question` is the way on — passes `ghost`.
   */
  variant?: ButtonVariant;
};

/** Audio playback button using shared per-item audio hook */
export function AudioPlayer({
  audioKey,
  character,
  label = "Play Audio",
  variant = "primary",
}: AudioPlayerProps) {
  const { hasPlayed, isBlocked, buttonDisabled, isPlaying, isLoading, error, handlePlay } =
    useAudioPlayer({ audioKey, character });

  return (
    <div className="flex-center">
      <Button
        variant={variant}
        size="md"
        onClick={handlePlay}
        disabled={buttonDisabled}
        title={
          isBlocked
            ? "Tap to play audio"
            : isPlaying
              ? "Playing audio..."
              : hasPlayed
                ? "Replay audio"
                : "Play audio"
        }
        className="quiz-audio-btn hover-lift disabled:op-60"
      >
        <span className="flex-center">
          {isLoading ? "…" : <Icon name="audio" size={24} aria-hidden />}
        </span>
        <span className="font-md">
          {isBlocked
            ? "Tap to play"
            : error
              ? "Error"
              : isLoading
                ? "Loading..."
                : isPlaying
                  ? "Playing..."
                  : label}
        </span>
      </Button>
    </div>
  );
}
