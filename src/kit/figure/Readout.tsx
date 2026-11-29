import { useEffect, useRef, useState } from 'react';
import { DURATION } from '../motion/tokens';

export type ReadoutItem =
  | false
  | null
  | undefined
  | [label: string, value: number | string, unit?: string];

export type ReadoutVerdict =
  | 'stable'
  | 'unstable'
  | { label: string; kind: 'good' | 'bad' | 'neutral' };

export interface ReadoutProps {
  items: ReadoutItem[];
  verdict?: ReadoutVerdict;
  /** Flash --live-wash for --dur-1 (120ms) when triggered by a step change (03-motion.md §3). */
  flashKey?: string | number | null;
  /** Announce readout changes to screen readers via a 400ms debounced live region (02-visual-style.md §6). */
  announce?: boolean;
}

function formatVal(v: number | string): string {
  if (typeof v === 'string') return v;
  if (!Number.isFinite(v)) return '—';
  if (Math.abs(v) >= 100) return v.toFixed(0);
  if (Math.abs(v) >= 10) return v.toFixed(1);
  return v.toFixed(2);
}

export function Readout({ items, verdict, flashKey, announce = true }: ReadoutProps) {
  const validItems = items.filter(
    (item): item is [string, number | string, string?] => Array.isArray(item),
  );

  const [flashing, setFlashing] = useState(false);
  const prevFlashKey = useRef(flashKey);

  useEffect(() => {
    if (flashKey === undefined || flashKey === null || flashKey === prevFlashKey.current) {
      prevFlashKey.current = flashKey;
      return;
    }
    prevFlashKey.current = flashKey;
    setFlashing(true);
    const t = window.setTimeout(() => setFlashing(false), DURATION['dur-1']);
    return () => window.clearTimeout(t);
  }, [flashKey]);

  const normalizedVerdict =
    typeof verdict === 'string'
      ? { label: verdict, kind: verdict === 'stable' ? ('good' as const) : ('bad' as const) }
      : verdict;

  // Debounced live region text (400ms per 02-visual-style.md §6)
  const summaryText =
    validItems
      .map(([lbl, val, unit]) => `${lbl} ${formatVal(val)}${unit ? ` ${unit}` : ''}`)
      .join(', ') + (normalizedVerdict ? `, ${normalizedVerdict.label}` : '');

  const [liveText, setLiveText] = useState('');
  useEffect(() => {
    if (!announce) return;
    const t = window.setTimeout(() => setLiveText(summaryText), 400);
    return () => window.clearTimeout(t);
  }, [summaryText, announce]);

  return (
    <>
      <div className={`kit-readout ${flashing ? 'kit-readout--flash' : ''}`.trim()}>
        {validItems.map(([label, value, unit]) => (
          <span key={label} className="kit-readout-item">
            <span className="kit-readout-label">{label}</span>
            <span className="kit-readout-val">{formatVal(value)}</span>
            {unit && <span className="kit-readout-unit">{unit}</span>}
          </span>
        ))}
        {normalizedVerdict && (
          <span className={`kit-verdict kit-verdict--${normalizedVerdict.kind}`}>
            {normalizedVerdict.label}
          </span>
        )}
      </div>
      {announce && (
        <span className="kit-sr-only" aria-live="polite" aria-atomic="true">
          {liveText}
        </span>
      )}
    </>
  );
}
