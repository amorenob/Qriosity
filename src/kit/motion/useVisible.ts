import { useEffect, useState, type RefObject } from 'react';

/**
 * Tracks whether an element is currently visible in the viewport.
 * Used to pause animation/sim loops when a figure scrolls off-screen (03-motion.md §5).
 */
export function useVisible(
  ref: RefObject<Element | null>,
  rootMargin = '80px',
): boolean {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setVisible(entry.isIntersecting);
        }
      },
      { rootMargin, threshold: 0 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [ref, rootMargin]);

  return visible;
}
