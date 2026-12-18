import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Btn, Arrow, Count } from '../components/Ui.jsx';
import { useEnquiry } from '../components/Enquiry.jsx';
import { catalogue, yearsSince } from '../lib/data.js';
import { useReveal, useDrift, reduced } from '../lib/motion.js';
import PageHero from '../components/PageHero.jsx';
import CurvedCarousel from '../components/CurvedCarousel.jsx';

const VALUES = [
  ['Ethical, Value-Based Business.', 'We do business the way we would want it done with us.'],
  ['Open in Every Transaction.', 'What you are buying, what it costs and what comes with it, said plainly.'],
  ['Access and Value.', 'Homes that are easy to reach and that hold their value over the years.'],
  ['Quality and Fresh Thinking.', 'Years of experience in construction and property management, applied with care.'],
  ['Long Relationships.', 'We would rather you refer us to a friend than sell you something once.'],
];

const STORY = [
  ['What We Do', 'We build homes, villas and commercial complexes in Bengaluru, and manage property too. We aim to be the builder you would send your family to.'],
  ['Where We Began', 'Comfort Builders started in Bengaluru with property development as its main focus. Over the years we have worked on a range of prestigious real estate projects with the city\u2019s leading developers, and we have clients well beyond Bengaluru.'],
  ['How We Plan', 'Our projects are planned around good amenities and a relaxed ambience. Our marketing team knows Bengaluru\u2019s property market well, which helps buyers close a deal that is fair to them.'],
];

const VMP = [
  { t: 'Our Vision', k: 'vision', d: 'Our vision is to be Bengaluru\u2019s prominent Real Estate Service Provider. We seek to achieve long term relationships through collaboration, grounded on the pillars of integrity and harmony.' },
  { t: 'Our Mission', k: 'mission', d: 'We are committed to accomplishing our vision by creating an energetic, productive and result oriented work environment to enable us to provide superior quality services to our customers and on time delivery of projects. Our success is measured by the outcomes we achieve for our clients.' },
  { t: 'Our Philosophy', k: 'philosophy', d: 'With our legacy and expertise of over 35 years, we aspire to craft luxurious lifestyles by introducing new concepts, setting new benchmarks, constructing and delivering top notch real estate experiences.' },
];

// Line icons that draw themselves when their panel opens.
function Icon({ k }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round', pathLength: 1 };
  return (
    <svg viewBox="0 0 24 24" width="44" height="44" focusable="false">
      {k === 'vision' && (<><path {...common} d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" /><circle {...common} cx="12" cy="12" r="3" /></>)}
      {k === 'mission' && (<><circle {...common} cx="12" cy="12" r="9" /><circle {...common} cx="12" cy="12" r="5" /><path {...common} d="M12 12 21 3M17 3h4v4" /></>)}
      {k === 'philosophy' && (<><path {...common} d="M12 2 22 12 12 22 2 12Z" /><path {...common} d="m12 7 5 5-5 5-5-5Z" /></>)}
    </svg>
  );
}

// Line drawings for the three "who we are" cards: a skyline with a crane, a compass, and a floor plan with its dimension lines.
function TrioArt({ i }) {
  const c = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round', pathLength: 1 };
  return (
    <svg viewBox="0 0 160 92" width="100%" height="100%" focusable="false" preserveAspectRatio="xMidYMid meet">
      {i === 0 && (<>
        <path {...c} d="M8 84h144" />
        <path {...c} d="M20 84V34h28v50M26 44h16M26 54h16M26 64h16M26 74h16" />
        <path {...c} d="M60 84V14h34v70M67 26h20M67 36h20M67 46h20M67 56h20M67 66h20M67 76h20" />
        <path {...c} d="M106 84V46h30v38M112 56h18M112 66h18M112 76h18" />
        <path {...c} d="M77 14V5h32M109 5v9M77 5l-6 5" />
      </>)}
      {i === 1 && (<>
        <circle {...c} cx="80" cy="46" r="34" />
        <circle {...c} cx="80" cy="46" r="26" />
        <path {...c} d="M80 12v6M80 74v6M46 46h6M108 46h6" />
        <g className="tcard__needle"><path {...c} d="m80 24 8 22-8 22-8-22Z" /><path {...c} d="M72 46h16" /></g>
      </>)}
      {i === 2 && (<>
        <path {...c} d="M30 10h100v62H30Z" />
        <path {...c} d="M30 40h56M86 10v62M86 54h44M60 72v-14" />
        <path {...c} d="M62 40a8 8 0 0 0-8-8" />
        <path {...c} d="M30 82h100M30 78v8M130 78v8M136 10v62M132 10h8M132 72h8" />
      </>)}
    </svg>
  );
}

// One line icon per value: a shield, an open eye, a place, a spark, two linked rings.
function ValIcon({ i }) {
  const c = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round', pathLength: 1 };
  return (
    <svg viewBox="0 0 24 24" width="40" height="40" focusable="false">
      {i === 0 && (<><path {...c} d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6Z" /><path {...c} d="m8.5 12 2.5 2.5 5-5" /></>)}
      {i === 1 && (<><path {...c} d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" /><circle {...c} cx="12" cy="12" r="3" /></>)}
      {i === 2 && (<><path {...c} d="M12 21s-6-5.4-6-10.5a6 6 0 0 1 12 0C18 15.6 12 21 12 21Z" /><circle {...c} cx="12" cy="10.5" r="2" /></>)}
      {i === 3 && <path {...c} d="m12 3 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" />}
      {i === 4 && (<><circle {...c} cx="9" cy="12" r="5" /><circle {...c} cx="15" cy="12" r="5" /></>)}
    </svg>
  );
}

// A soft light follows the pointer across the panel under it.
const spot = (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
};

export default function About() {
  const root = useRef();
  const [on, setOn] = useState(0);
  const [val, setVal] = useState(0);
  const [paused, setPaused] = useState(false);
  const { open } = useEnquiry();
  useReveal(root, []);
  useDrift(root, []);
  // the values turn over by themselves until you point at them
  useEffect(() => {
    if (paused || reduced()) return undefined;
    const t = setTimeout(() => setVal((v) => (v + 1) % VALUES.length), 5200);
    return () => clearTimeout(t);
  }, [val, paused]);
  const c = catalogue.company;
  return (
    <div ref={root} className="page about">
      <PageHero>
        <h1 className="h1" data-r>More Than Just <em>Comfort.</em></h1>
        <p className="lead" data-r data-r-delay="0.06">
          A Bengaluru property developer for <Count value={String(yearsSince())} /> years, treating every home as our own.
        </p>
      </PageHero>
      <div className="bleed" data-r><CurvedCarousel /></div>

      <section className="trio" aria-labelledby="trio-title">
        <div className="trio__head">
          <span className="eyebrow" data-r>Who we are</span>
          <h2 id="trio-title" className="trio__title" data-r data-r-delay="0.05">Builders of Homes, <em>and of Trust.</em></h2>
        </div>
        <div className="trio__track" aria-hidden="true">
          {STORY.map(([k], i) => (
            <div key={k} className="trio__node"><b>{String(i + 1).padStart(2, '0')}</b><i /></div>
          ))}
        </div>
        <div className="trio__grid">
          {STORY.map(([k, d], i) => (
            <article key={k} className="tcard" data-r data-r-delay={String(i * 0.1)} onPointerMove={spot}>
              <div className="tcard__art" aria-hidden="true"><TrioArt i={i} /></div>
              <h3 className="tcard__k">{k}</h3>
              <p>{d}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="about__note">
        <figure className="plate plate--tall" data-r>
          <div className="plate__frame plate__frame--tall plate__frame--portrait">
            <img src="/img/photos/murthy.jpg" width="936" height="1170" loading="lazy" alt="Mr T. Narasimha Murthy, Managing Partner of Comfort Builders & Developers, in a cream suit and red tie" />
          </div>
          <figcaption>Mr T. Narasimha Murthy, {c.partnerTitle}.</figcaption>
        </figure>
        <div className="about__letter">
          <h2 className="head" data-r>The Visionary.</h2>
          <p className="letter__lead" data-r>
            Comfort is the brain child of Mr T Narasimha Murthy, a first generation entrepreneur, who has reached the pinnacle of success. He has been the guiding strength behind the exceptional growth of the company. He is an engineering graduate with MBA in Construction Management.
          </p>
          <div className="letter__cols">
          <p data-r>
            Mr T N Murthy has been a driving force behind the company&rsquo;s growth strategy, creating long term competitive advantages across seven lines of business.
          </p>
          <p data-r>
            He has charted an extraordinary journey, delivering over 30 projects with a cumulative constructed development exceeding 1 million sq ft across residential and commercial segments. His commitment to quality construction and a customer centric approach have fostered associations with over 1000 plus happy families.
          </p>
          <p data-r>
            All Comfort Builders &amp; Developers&rsquo; projects reflect the core values of integrity and transparency throughout the project cycle, contributing to the esteemed reputation of the brand.
          </p>
          </div>
          <blockquote className="founder" data-r>
            <span className="founder__label">Founder&rsquo;s note</span>
            <p>At Comfort Builders, we combine time tested construction principles with the best of modern design, to create homes where dreams come to life in perfect balance.</p>
          </blockquote>
          <p className="sign" data-r>{c.partner}<br /><small>{c.partnerTitle}, Comfort Builders &amp; Developers</small></p>
        </div>
      </section>

      <section className="vmp" aria-labelledby="vmp-title">
        <div className="vmp__head">
          <span className="eyebrow" data-r>What guides us</span>
          <h2 id="vmp-title" className="vmp__title" data-r data-r-delay="0.05">Vision, Mission <em>and Philosophy.</em></h2>
        </div>
        <div className="vmp2" data-r data-r-delay="0.1" onMouseLeave={() => setOn(0)}>
          {VMP.map((v, i) => (
            <article
              key={v.t}
              className={`vmp2__panel vmp2__panel--${v.k} ${on === i ? 'is-on' : ''}`}
              tabIndex={0}
              aria-label={v.t}
              onMouseEnter={() => setOn(i)}
              onFocus={() => setOn(i)}
              onClick={() => setOn(i)}
              onPointerMove={spot}
            >
              <span className="vmp2__num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <span className="vmp2__icon" aria-hidden="true"><Icon k={v.k} /></span>
              <span className="vmp2__vt" aria-hidden="true">{v.t}</span>
              <div className="vmp2__body">
                <h3 className="vmp2__t">{v.t}</h3>
                <p>{v.d}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="vals" aria-labelledby="vals-title">
        <div className="vals__head">
          <span className="eyebrow" data-r>Our Values</span>
          <h2 id="vals-title" className="vals__title" data-r data-r-delay="0.05">What We Hold <em>To.</em></h2>
        </div>
        <div className="vals__body" data-r data-r-delay="0.1" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
          <ol className="vals__list">
            {VALUES.map(([t], i) => (
              <li key={t}>
                <button type="button" className={`vals__row ${val === i ? 'is-on' : ''}`} aria-pressed={val === i} onMouseEnter={() => setVal(i)} onFocus={() => setVal(i)} onClick={() => setVal(i)}>
                  <span className="vals__n">{String(i + 1).padStart(2, '0')}</span>
                  <span className="vals__t">{t}</span>
                  <svg className="vals__go" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 9h13M10 3.5 15.5 9 10 14.5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
                </button>
              </li>
            ))}
          </ol>
          <div className="vals__panel" onPointerMove={spot} aria-live="polite">
            <span className="vals__big" aria-hidden="true">{String(val + 1).padStart(2, '0')}</span>
            <div className="vals__show" key={val}>
              <span className="vals__icon" aria-hidden="true"><ValIcon i={val} /></span>
              <h3>{VALUES[val][0]}</h3>
              <p>{VALUES[val][1]}</p>
            </div>
            <i className={`vals__bar ${paused ? 'is-paused' : ''}`} key={`b${val}`} aria-hidden="true" />
          </div>
        </div>
      </section>

      <section className="note">
        <p className="note__title" data-r>Want to Meet the Team?</p>
        <p data-r>Visit us at {c.address.join(', ')}, or book a site visit and we will come to you.</p>
        <div className="note__actions" data-r>
          <Btn onClick={() => open()}>Book a site visit <Arrow /></Btn>
          <Link className="textlink" to="/contact">Contact details</Link>
        </div>
      </section>
    </div>
  );
}
