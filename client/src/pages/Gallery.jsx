import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReveal } from '../lib/motion.js';
import { catalogue } from '../lib/data.js';
import { imgOf } from '../lib/media.js';
import PageHero from '../components/PageHero.jsx';
import Viewer from '../components/Viewer.jsx';

// Only Comfort Builders' own projects: the photographs the site holds, and the illustrative renders (each labelled as such).
function projectPictures() {
  return catalogue.projects.flatMap((p) => {
    if (p.gallery?.length) {
      return p.gallery.map((g) => ({ src: g.src, title: p.name, meta: `${g.cap}. ${g.photo ? 'Photograph' : 'Illustrative render'}`, alt: `${p.name}: ${g.cap}` }));
    }
    const m = imgOf(p.slug);
    return [{ src: m.src, title: p.name, meta: `${p.locality}. ${m.kind === 'render' ? 'Illustrative render' : 'Photograph'}`, alt: m.alt }];
  });
}

export default function Gallery() {
  const root = useRef();
  useReveal(root, []);
  const [viewer, setViewer] = useState(null);
  const items = useMemo(() => projectPictures(), []);

  return (
    <div ref={root} className="page page--tight">
      <PageHero row>
        <h1 className="h1" data-r data-r-delay="0.05"><em>Gallery.</em></h1>
        <p className="lead" data-r data-r-delay="0.08">Our projects, in pictures.</p>
      </PageHero>

      <ul className="gal2">
        {items.map((it, i) => (
          <li key={it.src} className="gtile" style={{ '--i': Math.min(i, 14) }}>
            <button type="button" className="gtile__btn" onClick={() => setViewer({ start: i })} aria-label={`Open picture: ${it.title}. ${it.meta}`}>
              <span className="gtile__frame">
                <img src={it.src} alt={it.alt} loading={i < 8 ? 'eager' : 'lazy'} />
                <span className="gtile__zoom" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 20 20"><path d="M8.5 3a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM13 13l4 4M8.5 6v5M6 8.5h5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
                </span>
              </span>
              <span className="gtile__cap"><b>{it.title}</b><small>{it.meta}</small></span>
            </button>
          </li>
        ))}
        <li className="gtile" style={{ '--i': Math.min(items.length, 14) }}>
          <div className="gtile__slot">
            <p className="gtile__slotk">More to Come</p>
            <p>Site progress, completed homes and handovers, as Comfort Builders sends them.</p>
            <Link className="textlink" to="/contact">Send Us Photographs</Link>
          </div>
        </li>
      </ul>

      {viewer && (
        <Viewer
          items={items.map((s) => ({ src: s.src, alt: s.alt, cap: `${s.title}. ${s.meta}` }))}
          start={viewer.start}
          onClose={() => setViewer(null)}
          label="Gallery pictures"
        />
      )}
    </div>
  );
}
