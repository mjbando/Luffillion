import { useEffect, useRef, type RefObject } from 'react';

/** Keep the prompt and answer dock inside the *visible* mobile viewport, including iOS panning. */
export function useMobileKeyboardViewport(
  rootRef: RefObject<HTMLDivElement | null>,
  dockRef: RefObject<HTMLDivElement | null>,
  inputRef: RefObject<HTMLInputElement | null>,
  ready: boolean,
  answering: boolean,
) {
  const baseline = useRef({ width: 0, height: 0 });
  useEffect(() => {
    if (!ready) return;
    const root = rootRef.current, dock = dockRef.current, input = inputRef.current;
    if (!root || !dock) return;
    const viewport = window.visualViewport;
    let frame = 0;
    function sync() {
      const height = viewport?.height ?? window.innerHeight;
      const top = viewport?.offsetTop ?? 0;
      const width = window.innerWidth;
      const focused = !!input && document.activeElement === input;
      if (baseline.current.width !== width) baseline.current = { width, height: Math.max(height, window.innerHeight) };
      // A blur can arrive before Android has restored its layout height. Never
      // mistake that intermediate keyboard-sized viewport for the full screen.
      if (!focused) baseline.current.height = Math.max(baseline.current.height, height, window.innerHeight);
      const mobileLayout = width < 768 || (width < 1024 && window.matchMedia('(pointer: coarse)').matches);
      const open = answering && focused && mobileLayout && baseline.current.height - height > 100;
      root!.classList.toggle('is-mobile-keyboard-open', open);
      if (open) {
        root!.style.setProperty('--keyboard-viewport-top', `${top}px`);
        root!.style.setProperty('--keyboard-viewport-height', `${height}px`);
        root!.style.setProperty('--keyboard-dock-height', `${dock!.getBoundingClientRect().height}px`);
      }
    }
    // Focus/blur can fire before the browser has finished changing its viewport.
    function schedule() { cancelAnimationFrame(frame); frame = requestAnimationFrame(sync); }
    sync();
    window.addEventListener('resize', schedule);
    viewport?.addEventListener('resize', schedule);
    viewport?.addEventListener('scroll', schedule);
    input?.addEventListener('focus', schedule);
    input?.addEventListener('blur', schedule);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
    observer?.observe(dock);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('resize', schedule);
      viewport?.removeEventListener('resize', schedule);
      viewport?.removeEventListener('scroll', schedule);
      input?.removeEventListener('focus', schedule);
      input?.removeEventListener('blur', schedule);
      root.classList.remove('is-mobile-keyboard-open');
      root.style.removeProperty('--keyboard-viewport-top');
      root.style.removeProperty('--keyboard-viewport-height');
      root.style.removeProperty('--keyboard-dock-height');
    };
  }, [ready, answering, rootRef, dockRef, inputRef]);
}
