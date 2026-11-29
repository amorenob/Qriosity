import { useEffect, useState } from 'react';

export type DepthLevel = 'intuition' | 'mechanics' | 'deep';

declare global {
  interface Window {
    __depth?: DepthLevel;
  }
}

/**
 * Reads the chapter's current depth setting (`intuition` | `mechanics` | `deep`).
 * Subscribes to `'book:depth'` events dispatched by the chapter depth toggle.
 */
export function useDepth(initial: DepthLevel = 'intuition'): DepthLevel {
  const [depth, setDepth] = useState<DepthLevel>(initial);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const current =
      window.__depth ||
      (document.documentElement.dataset.depth as DepthLevel | undefined);
    if (current === 'intuition' || current === 'mechanics' || current === 'deep') {
      setDepth(current);
    }

    const onDepth = (ev: Event) => {
      const detail = (ev as CustomEvent<{ depth?: DepthLevel }>).detail;
      if (detail?.depth) {
        setDepth(detail.depth);
      }
    };
    window.addEventListener('book:depth', onDepth);
    return () => window.removeEventListener('book:depth', onDepth);
  }, []);

  return depth;
}
