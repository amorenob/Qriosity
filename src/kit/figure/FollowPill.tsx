export interface FollowPillProps {
  onClick: () => void;
  label?: string;
}

/**
 * Shown whenever the reader manipulates a figure (`following === false`),
 * letting them re-sync with the active step in the prose (04-figures.md §3).
 */
export function FollowPill({ onClick, label = 'Follow text' }: FollowPillProps) {
  return (
    <button type="button" className="kit-follow-pill" onClick={onClick}>
      <span aria-hidden="true">↺</span>
      <span>{label}</span>
    </button>
  );
}
