import { useEffect } from 'react';
import { animate, stagger } from 'animejs';

const TARGETS = '.page-head, .landscape-panel, .field-overview, .overview-section';

// Fades page sections in whenever any dependency changes. Skipped when the
// user prefers reduced motion.
export function useIntroAnimation(containerRef, deps) {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !containerRef.current) return undefined;
    const targets = containerRef.current.querySelectorAll(TARGETS);
    if (!targets.length) return undefined;
    const intro = animate(targets, { opacity: [0, 1], translateY: [10, 0], delay: stagger(55), duration: 410, ease: 'out(3)' });
    return () => intro.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
