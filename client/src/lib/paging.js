import { useEffect } from 'react';
import { getLenis } from './scroll.js';

// A few fixed steps, one scroll gesture each. While the page is at the top:
//   - one downward gesture (wheel notch, swipe or key) plays the next step forward;
//   - one upward gesture plays the last step backwards, at the same speed;
//   - a gesture the other way WHILE a step is playing stops it on the spot and plays it back from that exact point;
//   - a gesture the same way while a step is playing is ignored (the step is already doing it).
// The page is held still the whole time. After the last step the document scrolls normally, and scrolling back up to the top and
// up once more rewinds it. A step never depends on how far a gesture travelled, and the long tail of a trackpad swipe is never
// taken for a new gesture (a new gesture is the first event after a short pause, or the first event the other way).
//
//   const gate = useScrollGate(sectionRef, { steps: 3, onStep: (i, resume) => ..., onBack: (i) => ..., onSkip: () => ... })
//   gate.stepDone()     // the step that onStep started has played to its end
//   gate.stepUndone()   // the step that onBack started has played back to its start
export function useScrollGate(ref, { steps, onStep, onBack, onSkip }) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;
    let next = 0; // steps that are fully finished: a down gesture plays step `next`, an up gesture rewinds step `next - 1`
    let playing = false;
    let active = -1; // the step that is playing now, in either direction
    let dir = 0; // 1 while it plays forward, -1 while it plays back
    let touchY = null;
    let lastWheel = 0; // when the last wheel event arrived
    let lastWheelDir = 0; // and which way it went
    let coolUntil = 0; // a step has just ended: ignore the very next instant
    let queued = 0; // how many fresh gestures the same way arrived while a step was playing: each plays one step, the moment the one before ends
    let queuedDir = 0;

    const finished = () => next >= steps;
    const hold = (on) => {
      const lenis = getLenis();
      if (lenis) (on ? lenis.stop() : lenis.start());
    };
    const atTop = () => window.scrollY <= 2;

    const playForward = (resume) => {
      hold(true);
      playing = true;
      dir = 1;
      onStep(active, resume);
    };
    const playBack = () => {
      hold(true);
      playing = true;
      dir = -1;
      onBack(active);
    };
    const begin = (d) => {
      if (performance.now() < coolUntil) return;
      if (playing) {
        // the same way while a step plays: remember it, so the next step starts as soon as this one ends
        if (d === dir) {
          queued = Math.min(queued + 1, 3);
          queuedDir = d;
          return;
        }
        // the other way while a step plays: turn it round right now, from wherever it has got to
        queued = 0;
        if (d > 0) {
          next = active; // (it was rewinding: it is not finished)
          playForward(true);
        } else playBack();
        return;
      }
      if (d > 0) {
        if (finished()) return;
        active = next;
        playForward(false);
      } else {
        if (next === 0 || !atTop()) return;
        next -= 1;
        active = next;
        playBack();
      }
    };

    const runQueued = () => {
      if (queued <= 0) return;
      queued -= 1;
      const d = queuedDir;
      setTimeout(() => begin(d), 90);
    };
    root.__stepDone = () => {
      playing = false;
      coolUntil = performance.now() + 60;
      next = active + 1;
      if (finished()) {
        queued = 0;
        hold(false);
      } else runQueued();
    };
    root.__stepUndone = () => {
      playing = false;
      coolUntil = performance.now() + 60;
      next = active;
      if (next === 0) {
        queued = 0;
        hold(false);
      } else runQueued();
    };

    const swallow = (e) => {
      if (e.cancelable) e.preventDefault();
      e.stopImmediatePropagation?.();
    };
    const blocked = () => document.body.classList.contains('no-scroll') || document.body.classList.contains('modal-open');
    // is this gesture the story's? (while a step plays, every gesture is; otherwise only the ones that start a step)
    const mine = (d) => playing || (d > 0 ? !finished() && (next > 0 || atTop()) : next > 0 && atTop());

    const onWheel = (e) => {
      const now = performance.now();
      const d = e.deltaY > 0 ? 1 : -1;
      // a new gesture: the first event after a pause, or the first event the other way (a trackpad tail never turns round)
      const fresh = now - lastWheel > 160 || d !== lastWheelDir;
      lastWheel = now;
      if (e.ctrlKey || !e.deltaY || blocked()) return;
      lastWheelDir = d;
      if (!mine(d)) return;
      swallow(e);
      if (fresh && Math.abs(e.deltaY) >= 2) begin(d);
    };
    const onTouchStart = (e) => {
      touchY = e.touches[0].clientY;
    };
    const onTouchMove = (e) => {
      if (touchY === null || blocked()) return;
      const dy = touchY - e.touches[0].clientY;
      const d = dy > 0 ? 1 : -1;
      if (!mine(d)) return;
      swallow(e);
      if (Math.abs(dy) > 24) {
        touchY = e.touches[0].clientY;
        begin(d);
      }
    };
    const onTouchEnd = () => {
      touchY = null;
    };
    const onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || blocked()) return;
      const tag = (e.target && e.target.tagName) || '';
      if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
      const spaceOk = !/BUTTON|A/.test(tag);
      const down = e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 'End' || (e.key === ' ' && !e.shiftKey && spaceOk);
      const up = e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'Home' || (e.key === ' ' && e.shiftKey && spaceOk);
      if (!down && !up) return;
      const d = down ? 1 : -1;
      if (!mine(d)) return;
      swallow(e);
      if (!e.repeat) begin(d);
    };

    // arrived some other way (a link further down the page, a reload part-way): show the finished story, no waiting
    const skip = () => {
      if (finished()) return;
      next = steps;
      playing = false;
      hold(false);
      onSkip();
    };
    const io = new IntersectionObserver(
      ([en]) => {
        if (!en.isIntersecting && next === 0 && !playing) skip();
      },
      { threshold: 0 }
    );
    io.observe(root);
    if (window.scrollY > 40) skip();

    window.addEventListener('wheel', onWheel, { passive: false, capture: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      io.disconnect();
      hold(false);
      delete root.__stepDone;
      delete root.__stepUndone;
      window.removeEventListener('wheel', onWheel, { capture: true });
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref]);

  return { stepDone: () => ref.current?.__stepDone?.(), stepUndone: () => ref.current?.__stepUndone?.() };
}
