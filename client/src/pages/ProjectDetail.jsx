import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Btn, Eyebrow, Nums } from '../components/Ui.jsx';
import { EnquiryForm, useEnquiry } from '../components/Enquiry.jsx';
import Viewer from '../components/Viewer.jsx';
import { bySlug, catalogue, STATUS_LABEL } from '../lib/data.js';
import { imgOf } from '../lib/media.js';
import { reduced, useReveal } from '../lib/motion.js';

// A small line icon for each quality, chosen from its wording.
const ICONS = {
  tower: 'M6 21V7l6-4 6 4v14M3 21h18M10 11h4M10 15h4',
  home: 'M3 11 12 4l9 7M5 10v10h14V10M10 20v-6h4v6',
  stairs: 'M4 20h4v-4h4v-4h4V8h4',
  path: 'M4 20c4-1 4-6 8-7s4-6 8-9',
  leaf: 'M5 19C5 10 11 5 20 4c0 9-5 15-14 15ZM5 19 14 10',
  pool: 'M8 14V6a2 2 0 1 1 4 0M13 14V6a2 2 0 1 1 4 0M8 10h5M3 18c2 0 2 1.5 4.5 1.5S10 18 12 18s2.5 1.5 4.5 1.5S19 18 21 18',
  club: 'm12 3 2.5 5.5 6 .7-4.5 4 1.3 6L12 16.3 6.7 19.2 8 13.2l-4.5-4 6-.7Z',
  gym: 'M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12',
  games: 'M5 5h14v14H5ZM9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01',
  train: 'M7 3h10a2 2 0 0 1 2 2v10a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2ZM5 11h14M8 21l2-3M16 21l-2-3M9 14.5h.01M15 14.5h.01',
  pin: 'M12 21s-6-5.4-6-10.5a6 6 0 0 1 12 0C18 15.6 12 21 12 21ZM12 12.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  gem: 'M6 4h12l3 5-9 11L3 9ZM3 9h18M9 4 7 9l5 11M15 4l2 5-5 11',
  spark: 'm12 3 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z',
};
const RULES = [
  [/metro|mall/i, 'train'], [/pool/i, 'pool'], [/clubhouse/i, 'club'], [/gym/i, 'gym'], [/indoor|games/i, 'games'],
  [/walking|promenade/i, 'path'], [/landscap|green/i, 'leaf'], [/duplex/i, 'stairs'], [/tower/i, 'tower'],
  [/residence|home|bhk|apartment/i, 'home'], [/prime|location|address|road|nagar|park|bengaluru|mysuru|mysore/i, 'pin'],
  [/luxur|exclusive|elegant|gracious|generous|signature|distinct/i, 'gem'],
];
const iconOf = (text) => (RULES.find(([re]) => re.test(text)) || [0, 'spark'])[1];
const Ico = ({ name }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d={ICONS[name]} />
  </svg>
);

export default function ProjectDetail() {
  const { slug } = useParams();
  const p = bySlug(slug);
  if (!p) return <Navigate to="/projects" replace />;
  return <Detail key={p.slug} p={p} />;
}

function Detail({ p }) {
  const root = useRef();
  const { open } = useEnquiry();
  useReveal(root, []);
  const others = catalogue.projects.filter((x) => x.slug !== p.slug && x.status === p.status).slice(0, 3);

  // every picture of this project: its own set if it has one, else the single picture the site holds for it
  const pics = useMemo(() => {
    if (p.gallery?.length) return p.gallery.map((g) => ({ src: g.src, cap: g.cap, tall: g.tall, alt: `${p.name}: ${g.cap}` }));
    const m = imgOf(p.slug);
    return [{ src: m.src, alt: m.alt, cap: m.kind === 'render' ? 'An illustrative render, not the final design.' : '' }];
  }, [p]);
  const many = pics.length > 1;
  const [idx, setIdx] = useState(0);
  const [seen, setSeen] = useState(2);
  const [viewer, setViewer] = useState(null); // null, or { grid, start }
  const hold = useRef(false);
  const touch = useRef(null);
  const go = useCallback((d) => {
    setIdx((i) => {
      const n = (i + d + pics.length) % pics.length;
      setSeen((s) => Math.max(s, n + 2));
      return n;
    });
  }, [pics.length]);

  // the pictures change by themselves, until you touch them
  useEffect(() => {
    if (!many || reduced() || viewer) return undefined;
    const t = setInterval(() => !hold.current && go(1), 6500);
    return () => clearInterval(t);
  }, [many, viewer, go]);
  useEffect(() => {
    if (!many || viewer) return undefined;
    const onKey = (e) => {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [many, viewer, go]);
  // the top bar sits over the picture, so its links turn light on this page
  useEffect(() => {
    document.body.classList.add('story-night');
    return () => document.body.classList.remove('story-night');
  }, []);

  const onDown = (e) => {
    touch.current = e.clientX;
  };
  const onUp = (e) => {
    if (touch.current === null) return;
    const dx = e.clientX - touch.current;
    touch.current = null;
    if (Math.abs(dx) > 50) {
      hold.current = true;
      go(dx < 0 ? 1 : -1);
    }
  };
  const step = (d) => () => {
    hold.current = true;
    go(d);
  };

  return (
    <div ref={root} className="detail">
      <section className="pstage" aria-label={`${p.name}: pictures and highlights`} onMouseEnter={() => (hold.current = true)} onMouseLeave={() => (hold.current = false)}>
        <div className="pstage__slides" onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => (touch.current = null)}>
          {pics.map((pic, k) => (
            <img
              key={pic.src}
              className={`pstage__img ${k === idx ? 'is-on' : ''} ${pic.tall ? 'pstage__img--tall' : ''}`}
              src={k < seen ? pic.src : undefined}
              alt={k === idx ? pic.alt : ''}
              aria-hidden={k !== idx}
              width="1800"
              height="1100"
              fetchpriority={k === 0 ? 'high' : undefined}
              draggable="false"
            />
          ))}
        </div>
        <div className="pstage__shade" aria-hidden="true" />

        <div className="pstage__name">
          <Link className="pstage__back" to="/projects">
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8H3M7 3 2.5 8 7 13" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
            All Projects
          </Link>
          <p className="pstage__tags"><span className={`pstage__status pstage__status--${p.status}`}>{STATUS_LABEL[p.status]}</span><span>{p.locality}</span><span>{p.kind}</span></p>
          <h1 className="pstage__h1">{p.name}</h1>
          {p.tagline && <p className="pstage__tag">{p.tagline}</p>}
          <div className="pstage__actions">
            <Btn variant="light" href={`/brochures/${p.slug}.pdf`} download={`${p.name} - Brochure.pdf`}>Download Brochure</Btn>
            <Btn variant="light" onClick={() => open({ project: p.slug })}>Book a Site Visit</Btn>
            <a className="pstage__link" href="#enquire">Or leave your number</a>
          </div>
        </div>

        {many && (
          <div className="pstage__ctl" role="group" aria-label="Picture controls">
            <button type="button" className="pstage__arrow" onClick={step(-1)} aria-label="Previous picture">
              <svg width="20" height="20" viewBox="0 0 22 22" aria-hidden="true"><path d="M14 3 6 11l8 8" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
            </button>
            <button type="button" className="pstage__arrow" onClick={step(1)} aria-label="Next picture">
              <svg width="20" height="20" viewBox="0 0 22 22" aria-hidden="true"><path d="m8 3 8 8-8 8" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
            </button>
            <p className="pstage__count" aria-live="polite">{String(idx + 1).padStart(2, '0')} <i /> {String(pics.length).padStart(2, '0')}</p>
            <button type="button" className="pstage__all" onClick={() => setViewer({ grid: true, start: idx })}>
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M1 1h6v6H1zM9 1h6v6H9zM1 9h6v6H1zM9 9h6v6H9z" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
              See All Images
            </button>
          </div>
        )}

        <aside className="ppanel" aria-label={`${p.name} highlights`}>
          <p className="ppanel__eyebrow">Highlights</p>
          <ul className="ppanel__list">
            {(p.highlights || []).map((h, i) => (
              <li key={h} style={{ '--i': i }}>
                <span className="ppanel__ico"><Ico name={iconOf(h)} /></span>
                <span>{h}</span>
              </li>
            ))}
          </ul>
          {p.stats && (
            <dl className="ppanel__stats">
              {p.stats.map(([k, v]) => (
                <div key={k}><dt>{k}</dt><dd><Nums>{v}</Nums></dd></div>
              ))}
            </dl>
          )}
        </aside>
      </section>

      <section className="dbody">
        <div className="dbody__ask">
          <Eyebrow data-r>The Details</Eyebrow>
          <h2 className="h2" data-r data-r-delay="0.05">Ask for <em>the Details.</em></h2>
          <p data-r>Floor plans, specifications and the price list are shared on request, along with the RERA number and approvals for this project.</p>
        </div>
        <div id="enquire" className="dform" data-r>
          <h2 className="h3">Request a Call Back.</h2>
          <EnquiryForm project={p.status === 'completed' ? '' : p.slug} source={'project:' + p.slug} />
        </div>
      </section>

      {others.length > 0 && (
        <section className="dmore">
          <Eyebrow data-r>More {STATUS_LABEL[p.status]} Projects</Eyebrow>
          <ul className="plain plain--links" data-r>
            {others.map((o) => (
              <li key={o.slug}>
                <Link to={'/projects/' + o.slug}>{o.name} <small>{o.locality}</small></Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {viewer && <Viewer items={pics} start={viewer.start} grid={viewer.grid} onClose={() => setViewer(null)} label={`${p.name} pictures`} />}
    </div>
  );
}
