import type { ReactNode } from 'react';

export interface ControlsRowProps {
  children: ReactNode;
}

/** Single row of kit controls under a figure stage (max 4 controls per 02-visual-style.md §3). */
export function ControlsRow({ children }: ControlsRowProps) {
  return <div className="kit-controls">{children}</div>;
}
