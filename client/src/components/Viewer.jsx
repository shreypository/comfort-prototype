import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

// A full-screen picture viewer. It can open on a grid of every picture, or straight onto one picture.
// Arrow keys and the buttons move between pictures, Escape goes back (from one picture to the grid, then closes).
export default function Viewer({ items, start = 0, grid = false, onClose, label = 'Pictures' }) {
  const [view, setView] = useState(grid ? 'grid' : 'one');
  const [i, setI] = useState(start);
  const closeBtn = useRef();
  const n = items.length;
  const go = (d) => setI((x) => (x + d + n) % n);

  useEffect(() => {
    const before = document.activeElement;
    document.body.classList.add('no-scroll');
    closeBtn.current?.focus();
    return () => {
      document.body.classList.remove('no-scroll');
      before?.focus?.();
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (view === 'one' && grid) setView('grid');
        else onClose();
      } else if (view === 'one' && e.key === 'ArrowRight') go(1);
      else if (view === 'one' && e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, grid, n]);

  const cur = items[i];
  return createPortal(
    <div className="viewer" role="dialog" aria-modal="true" aria-label={label}>
      <div className="viewer__bar">
        <p className="viewer__count">{view === 'grid' ? `${n} pictures` : `${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`}</p>
        <div className="viewer__tools">
          {view === 'one' && grid && (
            <button type="button" className="viewer__btn" onClick={() => setView('grid')}>
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M1 1h6v6H1zM9 1h6v6H9zM1 9h6v6H1zM9 9h6v6H9z" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
              All pictures
            </button>
          )}
          <button type="button" ref={closeBtn} className="viewer__btn viewer__btn--x" onClick={onClose} aria-label="Close">
            <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3l14 14M17 3 3 17" stroke="currentColor" strokeWidth="1.8" fill="none" /></svg>
          </button>
        </div>
      </div>

      {view === 'grid' ? (
        <ul className="viewer__grid">
          {items.map((it, k) => (
            <li key={it.src}>
              <button type="button" className="viewer__thumb" onClick={() => { setI(k); setView('one'); }} aria-label={`Open picture ${k + 1}: ${it.cap || it.alt || ''}`}>
                <img src={it.src} alt={it.alt || it.cap || ''} loading="lazy" />
                <span className="viewer__n">{String(k + 1).padStart(2, '0')}</span>
                {it.cap && <span className="viewer__cap">{it.cap}</span>}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="viewer__one">
          <button type="button" className="viewer__arrow viewer__arrow--l" onClick={() => go(-1)} aria-label="Previous picture">
            <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M14 3 6 11l8 8" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
          </button>
          <figure className="viewer__fig">
            <img key={cur.src} src={cur.src} alt={cur.alt || cur.cap || ''} />
            {cur.cap && <figcaption>{cur.cap}</figcaption>}
          </figure>
          <button type="button" className="viewer__arrow viewer__arrow--r" onClick={() => go(1)} aria-label="Next picture">
            <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="m8 3 8 8-8 8" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
          </button>
        </div>
      )}
    </div>,
    document.body
  );
}
