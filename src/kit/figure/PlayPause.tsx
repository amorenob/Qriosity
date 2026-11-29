export interface PlayPauseProps {
  playing: boolean;
  onToggle: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  canPrev?: boolean;
  canNext?: boolean;
  label?: string;
}

/**
 * Playback / discrete process-stepper controls (03-motion.md §3).
 * Periodic phenomena and steppers start paused with an explicit play button.
 */
export function PlayPause({
  playing,
  onToggle,
  onPrev,
  onNext,
  canPrev = true,
  canNext = true,
  label = 'Playback',
}: PlayPauseProps) {
  return (
    <div className="kit-playpause" role="group" aria-label={label}>
      {onPrev && (
        <button
          type="button"
          className="kit-icon-btn"
          disabled={!canPrev}
          onClick={onPrev}
          aria-label="Previous step"
        >
          ←
        </button>
      )}
      <button
        type="button"
        className={`kit-icon-btn ${playing ? 'kit-icon-btn--active' : ''}`.trim()}
        onClick={onToggle}
        aria-pressed={playing}
        aria-label={playing ? 'Pause' : 'Play'}
      >
        <span aria-hidden="true">{playing ? '❚❚' : '▶'}</span>
        <span>{playing ? 'Pause' : 'Play'}</span>
      </button>
      {onNext && (
        <button
          type="button"
          className="kit-icon-btn"
          disabled={!canNext}
          onClick={onNext}
          aria-label="Next step"
        >
          →
        </button>
      )}
    </div>
  );
}
