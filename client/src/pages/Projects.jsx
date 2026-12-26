import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Btn, Eyebrow, Nums } from '../components/Ui.jsx';
import { useEnquiry } from '../components/Enquiry.jsx';
import { catalogue } from '../lib/data.js';
import { imgOf } from '../lib/media.js';
import { useReveal } from '../lib/motion.js';
import PlanCard from '../components/PlanCard.jsx';

const { projects } = catalogue;
const ongoing = projects.filter((p) => p.status === 'ongoing');
const upcoming = projects.filter((p) => p.status === 'upcoming');
const built = projects.filter((p) => p.status === 'completed');

const coverOf = (p) => {
  if (p.gallery?.length) {
    const g = p.gallery[p.coverIndex || 0];
    return { src: g.src, alt: `${p.name}: ${g.cap}` };
  }
  const m = imgOf(p.slug);
  return { src: m.src, alt: m.alt };
};

// Ongoing projects: large showcase panels, the picture first, the facts as bold figures.
function Showcase({ p, n }) {
  const c = coverOf(p);
  return (
    <Link to={`/projects/${p.slug}`} className="pshow" data-r data-r-delay={String((n - 1) * 0.1)}>
      <img className="pshow__img" src={c.src} alt={c.alt} width="1400" height="900" loading="lazy" />
      <span className="pshow__scrim" aria-hidden="true" />
      <span className="pshow__top">
        <span className="pshow__live"><i aria-hidden="true" />Construction Under Way</span>
        <span className="pshow__no" aria-hidden="true">{String(n).padStart(2, '0')}</span>
      </span>
      <span className="pshow__body">
        <span className="pshow__where">{p.locality} <i>&middot;</i> {p.kind}</span>
        <span className="pshow__name">{p.name}</span>
        {p.tagline && <span className="pshow__tag">{p.tagline}</span>}
        {p.stats && (
          <span className="pshow__facts">
            {p.stats.map(([k, v]) => (
              <span key={k}><b><Nums>{v}</Nums></b><small>{k}</small></span>
            ))}
          </span>
        )}
        <span className="pshow__go">View Project
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 9h13M10 3.5 15.5 9 10 14.5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
        </span>
      </span>
    </Link>
  );
}

export default function Projects() {
  const root = useRef();
  const { open } = useEnquiry();
  const [on, setOn] = useState(0);
  useReveal(root, []);

  return (
    <div ref={root} className="props">
      <section className="ptop">
        <div className="ptop__l">
          <h1 className="h1" data-r data-r-delay="0.05">Our <em>Projects.</em></h1>
        </div>
      </section>

      <section className="psec" aria-labelledby="sec-ongoing">
        <header className="psec__head" data-r>
          <h2 id="sec-ongoing" className="psec__title">Ongoing</h2>
          <span className="psec__count">{String(ongoing.length).padStart(2, '0')}</span>
        </header>
        <div className="pshows">
          {ongoing.map((p, i) => <Showcase key={p.slug} p={p} n={i + 1} />)}
        </div>
      </section>

      <section className="psec" aria-labelledby="sec-upcoming">
        <header className="psec__head" data-r>
          <h2 id="sec-upcoming" className="psec__title">Upcoming</h2>
          <span className="psec__count">{String(upcoming.length).padStart(2, '0')}</span>
        </header>
        <div className="pplans">
          {upcoming.map((p) => <PlanCard key={p.slug} p={p} data-r onRegister={(slug) => open({ project: slug })} />)}
        </div>
      </section>

      <section className="pmore">
        <div className="pmore__head">
          <Eyebrow data-r>Already Built · {String(built.length).padStart(2, '0')}</Eyebrow>
          <h2 className="h2" data-r data-r-delay="0.05">Everything Else <span className="grey">We Have Built</span></h2>
        </div>
        <div className="pmore__body">
          <div className="pmore__pic" data-r>
            {built.map((p, i) => {
              const m = imgOf(p.slug);
              return <img key={p.slug} className={on === i ? 'is-on' : ''} src={m.src} alt={on === i ? m.alt : ''} width="1200" height="1500" loading={i < 2 ? 'eager' : 'lazy'} />;
            })}
          </div>
          <ul className="pmore__list" data-r>
            {built.map((p, i) => (
              <li key={p.slug}>
                <Link to={`/projects/${p.slug}`} className={`mr ${on === i ? 'is-on' : ''}`} onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)}>
                  <span className="mr__main">
                    <b>{p.name}</b>
                    <small>{p.locality}, Bengaluru</small>
                  </span>
                  <span className="mr__pills"><i>{p.units}</i><i>{p.kind}</i></span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="pcta">
        <img src="/img/vimalaprabha/dusk.webp" alt="" width="1200" height="900" loading="lazy" />
        <div className="pcta__in">
          <Eyebrow data-r>Get Started</Eyebrow>
          <h2 className="h1" data-r data-r-delay="0.05">Your Next Home <em>Starts Here</em></h2>
          <Btn variant="light" onClick={() => open()} data-r data-r-delay="0.1">Book a Visit</Btn>
        </div>
      </section>
    </div>
  );
}
