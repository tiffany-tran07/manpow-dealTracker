import { useEffect } from 'react';
import { animate, stagger } from 'animejs';

// Fades the main page blocks in whenever any dependency changes. Skipped when
// the user prefers reduced motion.
export function useIntroAnimation(containerRef, deps) {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !containerRef.current) return undefined;
    const targets = containerRef.current.querySelectorAll('.page > *');
    if (!targets.length) return undefined;
    const intro = animate(targets, { opacity: [0, 1], translateY: [6, 0], delay: stagger(30), duration: 200, ease: 'out(2)' });
    return () => intro.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
