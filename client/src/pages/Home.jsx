import { lazy, Suspense, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { createStageState } from '../three/stageState.js';
import ProjectRail from '../components/ProjectRail.jsx';
import Localities from '../components/Localities.jsx';
import { Btn, Eyebrow, Count } from '../components/Ui.jsx';
import { LogoSvg } from '../components/LogoSvg.jsx';
import LOGO from '../lib/logoShapes.json';
import { useEnquiry } from '../components/Enquiry.jsx';
import { catalogue, STATUS_LABEL, yearsSince } from '../lib/data.js';
import { imgOf } from '../lib/media.js';
import { gsap, useReveal, useDrift, reduced } from '../lib/motion.js';
import { useScrollGate } from '../lib/paging.js';

// The 3D code (three.js, about 420 KB compressed) is fetched only after the opening picture has played.
const TowerStage = lazy(() => import('../three/TowerStage.jsx'));

const { company, projects, zones } = catalogue;
const completed = projects.filter((p) => p.status === 'completed');
const localities = [...new Set(projects.map((p) => p.locality.replace(' 9th Phase', '')))];

// Placeholder until the client gives the exact figure.
const HAPPY_CUSTOMERS = '50+';

const STEPS = [
  { t: 'Register Under RERA', d: 'The project is registered, so you can look it up before you commit.' },
  { t: 'Certificates and Licensing', d: 'Occupancy and completion certificates are in place, and banks lend against the project.', more: `Home loans from ${company.banks.slice(0, -1).join(', ')} and ${company.banks[company.banks.length - 1]}.` },
  { t: 'Keys, and the Housewarming', d: 'You receive your keys, and we hand over the home we promised.' },
];

const STEP_ICONS = [
  <svg key="a" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M7 3h7l4 4v14H7z" /><path d="M14 3v4h4" /><path d="M9.5 14.5l2 2 3.5-4" /></svg>,
  <svg key="b" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="9" r="5" /><path d="M9 13.5 8 21l4-2 4 2-1-7.5" /></svg>,
  <svg key="c" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="8" cy="15" r="4" /><path d="M11 12l9-9" /><path d="M16 7l3 3" /><path d="M14 9l2 2" /></svg>,
];

const SERVICES = [
  { n: '01', t: 'Property development', to: '/projects', slug: 'comfort-heights', items: ['Apartments', 'Villas', 'Commercial complexes', 'In and around Bengaluru'] },
  { n: '02', t: 'Construction and quality', to: '/about', slug: 'comfort-vimalaprabha', items: ['Planning and design', 'Construction', 'Quality of workmanship', 'Attention to detail'] },
  { n: '03', t: 'Buying with confidence', to: '/contact', slug: 'comfort-vishwasta', items: ['RERA compliance', 'OC/CC in place', 'Home loans from SBI, HDFC, Axis, LICHFL', 'Open, fair dealing'] },
  { n: '04', t: 'Property management', to: '/about', slug: 'comfort-greens', items: ['Property management services', 'Long-term customer relationships', 'Knowledge of the Bengaluru market'] },
];

// The story has three steps, one scroll each. Each step then plays by itself (times are in seconds from its scroll).
//   scroll 1: the opening words swipe up and the tower is built, start to finish, in the open part of the screen (9.8 s)
//   scroll 2: "Our story" leaves and the three cards come in, one below the other; still daytime (2.8 s)
//   scroll 3: the cards leave, evening comes on, the windows light up and the figures count up (4.8 s)
export default function Home() {
  const root = useRef();
  const { open } = useEnquiry();
  useReveal(root, []);
  useDrift(root, []);
  return (
    <div ref={root} className="home">
      <Story open={open} />
      <ProjectRail />
      <Services />
      <Localities />
      <Stats />
      <Matcher open={open} />
      <Cta open={open} />
    </div>
  );
}

// One word of the headline, inside a mask so it can rise into view.
const Word = ({ children, em }) => <span className="hw"><span>{em ? <em>{children}</em> : children}</span></span>;

// The page opens on the picture and a few words. Each scroll plays one step of the story (see above). The camera never moves:
// the tower is built in the area to the right of the words, so nothing ever covers it.
function Story({ open }) {
  const section = useRef();
  const stage = useMemo(() => createStageState({ build: 0, dusk: 0, rot: 0.3, zoom: 1.0, lift: 0.12, look: 0.6, pan: 0 }), []);
  const steps = useRef([]);
  const intro = useRef(null);
  const [show3d, setShow3d] = useState(false);
  const grid = useMemo(() => (window.matchMedia('(min-aspect-ratio: 1/1)').matches ? { cols: 10, rows: 4 } : window.matchMedia('(max-width: 600px) and (max-aspect-ratio: 3/5)').matches ? { cols: 4, rows: 7 } : { cols: 4, rows: 5 }), []);
  const gate = useRef(null);
  const finalize = useRef(() => {});
  const applyNow = useRef(() => {});

  useLayoutEffect(() => {
    const root = section.current;
    stage.onBg = (hex) => {
      root.style.backgroundColor = hex;
    };
    document.body.classList.add('hero-on');
    const bgNight = root.querySelector('.story__bgl--night');
    const stripDay = root.querySelector('.hero__navveil:not(.hero__navveil--night)');
    const stripNight = root.querySelector('.hero__navveil--night');
    const desktopMq = window.matchMedia('(min-width: 901px)');
    // The 3D canvas covers the whole width so nothing is clipped at its edge. The camera is widened and slid so the building
    // stays exactly in the free area to the right of the words (a hidden marker, .story__area, says where that area starts).
    const area = root.querySelector('.story__area');
    const fit = () => {
      const W = root.clientWidth || 1;
      const l = window.matchMedia('(min-width: 901px)').matches ? area.getBoundingClientRect().left - root.getBoundingClientRect().left : 0;
      stage.span = (86 * W) / Math.max(1, W - l);
      stage.pan = stage.s_pan = l / W;
      stage.wake?.();
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(root);
    const prog = { b: 0, d: 0 };
    let lastD = -1;
    const apply = () => {
      if (stage.build !== prog.b || stage.dusk !== prog.d) stage.wake?.();
      stage.build = prog.b;
      stage.dusk = prog.d;
      if (prog.d !== lastD) {
        lastD = prog.d;
        if (bgNight) bgNight.style.opacity = prog.d.toFixed(3);
        // on desktop the strip under the nav turns from pale to dark with the evening (the two cross-fade, so no pale band shows through)
        if (desktopMq.matches) {
          if (stripDay) stripDay.style.opacity = (1 - prog.d).toFixed(3);
          if (stripNight) stripNight.style.opacity = prog.d.toFixed(3);
        }
        root.classList.toggle('is-night', prog.d > 0.55);
        document.body.classList.toggle('story-night', prog.d > 0.55);
      }
    };
    applyNow.current = apply;
    const playFigures = () => root.querySelectorAll('.sblock--end .count').forEach((c) => c.dispatchEvent(new Event('count:play')));
    const ctx = gsap.context(() => {
      const hero = root.querySelector('.sblock--hero');
      const story = root.querySelector('[data-step="story"]');
      const stack = root.querySelector('[data-step="stack"]');
      const figs = root.querySelector('[data-step="figures"]');
      const cards = Array.from(stack.querySelectorAll('.card'));
      gsap.set([story, stack, figs], { autoAlpha: 0 });
      const step = () =>
        gsap.timeline({ paused: true, defaults: { ease: 'none' }, onUpdate: apply, onComplete: () => gate.current?.stepDone(), onReverseComplete: () => gate.current?.stepUndone() });

      // scroll 1: the words swipe up, the picture breaks apart and drifts away, and the tower is built while "Our story" waits on the left
      const t1 = step();
      const tiles = Array.from(root.querySelectorAll('.hero__tile'));
      const pic = root.querySelector('.hero__pic');
      const tilesWrap = root.querySelector('.hero__tiles');
      const sky = root.querySelector('.hero__sky');
      const glow = root.querySelector('.hero__glow');
      const cols = grid.cols;
      const rowsN = grid.rows;
      // each tile flies outward from the middle of the picture, with a little lift and spin; the numbers are fixed so it plays the same every time
      const rnd = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
      const fly = (i) => {
        const c = i % cols, r = Math.floor(i / cols);
        const dx = c - (cols - 1) / 2, dy = r - (rowsN - 1) / 2;
        const k = 70 + rnd(i, 1) * 110;
        return { x: dx * k * 0.9 + (rnd(i, 2) - 0.5) * 120, y: dy * k * 0.7 - 120 - rnd(i, 3) * 260, rotation: (rnd(i, 4) - 0.5) * 70, scale: 0.35 + rnd(i, 5) * 0.4 };
      };
      t1.to(hero, { yPercent: -115, autoAlpha: 0, duration: 0.9, ease: 'power3.in' }, 0);
      t1.to(glow, { autoAlpha: 0, duration: 0.3 }, 0.2);
      // the small logo in the top bar comes back as the big one leaves (it is hidden while the opening picture is up)
      t1.call(() => document.body.classList.toggle('hero-on', t1.reversed()), null, 0.35);
      t1.set(pic, { autoAlpha: 0 }, 0.25);
      t1.set(tilesWrap, { autoAlpha: 1 }, 0.25);
      t1.fromTo(tiles, { x: 0, y: 0, rotation: 0, scale: 1 }, { x: (i) => fly(i).x, y: (i) => fly(i).y, rotation: (i) => fly(i).rotation, scale: (i) => fly(i).scale, duration: 1.7, ease: 'power2.in', stagger: { amount: 0.55, from: 'center', grid: [rowsN, cols] } }, 0.25);
      t1.fromTo(tiles, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.9, ease: 'power1.in', stagger: { amount: 0.55, from: 'center', grid: [rowsN, cols] } }, 0.85);
      t1.to(sky, { autoAlpha: 0, duration: 1.2, ease: 'power1.inOut' }, 0.5);
      // on desktop the strip under the nav stays for the whole story; on a phone it goes with the picture
      if (!window.matchMedia('(min-width: 901px)').matches) t1.to(root.querySelectorAll('.hero__navveil'), { autoAlpha: 0, duration: 0.4 }, 0.1);
      t1.to(prog, { b: 1, duration: 8.8, ease: 'sine.inOut' }, 1.0);
      t1.fromTo(story, { y: 60, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, ease: 'expo.out' }, 1.6);
      t1.to({}, { duration: 0.01 }, 9.8);

      // scroll 2: the story card swipes up and the three cards come in one under the other
      const t2 = step();
      t2.to(story, { y: -80, autoAlpha: 0, duration: 0.7, ease: 'power2.in' }, 0);
      t2.set(stack, { autoAlpha: 1 }, 0.5);
      t2.fromTo(cards, { y: 70, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.4, ease: 'expo.out' }, 0.55);
      t2.to({}, { duration: 0.01 }, 2.8);

      // scroll 3: the cards swipe up, the evening comes on, and the figures arrive and count
      const t3 = step();
      t3.to(stack, { y: -80, autoAlpha: 0, duration: 0.7, ease: 'power2.in' }, 0);
      t3.to(prog, { d: 1, duration: 4.2, ease: 'sine.inOut' }, 0.3);
      // on a phone the building and its picture slide down a little to make room for the heading above them
      if (!desktopMq.matches) t3.to([root.querySelector('.story__stage'), ...root.querySelectorAll('.story__bgl')], { y: 84, duration: 1.2, ease: 'power2.inOut' }, 0.2);
      t3.fromTo(figs, { y: 60, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, ease: 'expo.out' }, 1.2);
      t3.call(() => !t3.reversed() && playFigures(), null, 2.0);
      t3.to({}, { duration: 0.01 }, 4.8);

      steps.current = [t1, t2, t3];

      // the opening: a soft blurred copy of the picture fades up at once, then the sharp picture opens outward from the sun, and the words rise into place
      const lq = root.querySelector('.hero__lq');
      const words = root.querySelectorAll('.hero__tag .hw > span');
      const lead = root.querySelector('.hero__lead');
      const cue = root.querySelector('.scrollcue');
      const mark = root.querySelector('.hero__tag em');
      const logoPaths = Array.from(root.querySelectorAll('.hero__logo path'));
      const rays = logoPaths.slice(0, LOGO.rays.length);
      const letters = logoPaths.slice(LOGO.rays.length);
      const sun = getComputedStyle(root).getPropertyValue('--sun').trim() || '55% 59%';
      const iris = (r) => `circle(${r}% at ${sun})`;
      gsap.set([sky, lq], { autoAlpha: 0 });
      const phone = !desktopMq.matches;
      if (phone) gsap.set(pic, { autoAlpha: 0, scale: 1.06 });
      else gsap.set(pic, { clipPath: iris(0), scale: 1.14, transformOrigin: sun });
      gsap.set(glow, { autoAlpha: 0 });
      gsap.set(rays, { autoAlpha: 0, scale: 0.55, svgOrigin: `${LOGO.center[0]} ${LOGO.center[1]}` });
      gsap.set(letters, { autoAlpha: 0, y: 40 });
      gsap.set(words, { yPercent: 118, rotation: 5, transformOrigin: '0% 100%' });
      gsap.set([lead, cue], { autoAlpha: 0, y: 18 });
      if (mark) mark.style.setProperty('--u', 0);
      const pulse = { play() {}, kill() {} };
      const tl = gsap.timeline({ paused: true, onComplete: () => !t1.isActive() && t1.progress() === 0 && pulse.play() });
      gsap.to([sky, lq], { autoAlpha: 1, duration: 0.8, ease: 'power1.out' });
      if (phone) tl.to(pic, { autoAlpha: 1, scale: 1, duration: 1.6, ease: 'power2.out' }, 0.35);
      else {
        tl.to(pic, { clipPath: iris(135), duration: 2.2, ease: 'power3.inOut' }, 0.35);
        tl.to(pic, { scale: 1, duration: 2.8, ease: 'expo.out' }, 0.35);
      }
      tl.to(lq, { autoAlpha: 0, duration: 0.8, ease: 'power1.inOut' }, 1.9);
      // the logo: the rays sweep out along the arc, then the lettering rises under them
      tl.to(rays, { autoAlpha: 1, scale: 1, duration: 0.9, ease: 'back.out(1.6)', stagger: { each: 0.03, from: 'start' } }, 0.8);
      tl.to(letters, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out', stagger: 0.05 }, 1.5);
      tl.to(words, { yPercent: 0, rotation: 0, duration: 1.1, ease: 'expo.out', stagger: 0.09 }, 2.1);
      tl.to(mark, { '--u': 1, duration: 0.9, ease: 'power3.inOut' }, 2.7);
      tl.to(lead, { autoAlpha: 1, y: 0, duration: 1.0, ease: 'power3.out' }, 2.5);
      tl.to(cue, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out' }, 3.0);
      tl.to(glow, { autoAlpha: 0.35, duration: 1.2 }, 1.8);
      intro.current = { tl, pulse };
      // the story backgrounds load after the opening picture has shown, so they never compete with it
      const showBg = () => root.classList.add('bg-ready');
      // the 3D code is fetched and started once the opening has played, so it never competes with it
      const start3d = () => setShow3d(true);
      tl.eventCallback('onComplete', () => { showBg(); setTimeout(start3d, 250); });
      setTimeout(showBg, 6000);
      setTimeout(start3d, 6500);

      // start once the sharp picture is ready to show (or after 3.5 s whatever happens), so it never pops in half drawn
      const url = (getComputedStyle(pic).backgroundImage.match(/url\(["']?(.*?)["']?\)/) || [])[1];
      let go = () => { go = () => {}; tl.play(); };
      if (url) {
        const im = new Image();
        im.src = url;
        (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => go());
        setTimeout(() => go(), 3500);
      } else go();
    }, section);

    // arrived part-way down, or reduced motion: show the finished story at once
    finalize.current = () => {
      intro.current?.tl.progress(1, true);
      intro.current?.pulse.kill();
      document.body.classList.remove('hero-on');
      steps.current.forEach((t) => t.progress(1, true));
      apply();
      playFigures();
    };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root.classList.add('bg-ready');
      setShow3d(true);
      finalize.current();
      stage.s_build = 1;
      stage.s_dusk = 1;
    }
    apply();
    if (import.meta.env.DEV) {
      window.__stage = stage;
      // development only: __story(step, seconds) shows step 0, 1 or 2 at a moment in its time, everything before it finished
      window.__story = (i, sec = 0) => {
        intro.current?.tl.progress(1, true);
        intro.current?.pulse.kill();
        root.classList.add('bg-ready');
        setShow3d(true);
        document.body.classList.toggle('hero-on', i === 0);
        steps.current.forEach((t, k) => (k < i ? t.progress(1, true) : t.pause(0)));
        steps.current[i]?.time(sec, true);
        apply();
      };
    }
    return () => {
      stage.onBg = null;
      ro.disconnect();
      document.body.classList.remove('story-night', 'hero-on');
      ctx.revert();
      steps.current = [];
    };
  }, [stage]);

  gate.current = useScrollGate(section, {
    steps: 3,
    onStep: (i, resume) => {
      if (reduced()) {
        finalize.current();
        gate.current?.stepDone();
        gate.current?.stepDone();
        gate.current?.stepDone();
      } else if (resume) steps.current[i]?.timeScale(1).play();
      else {
        if (i === 0) {
          intro.current?.tl.progress(1, true);
          setShow3d(true);
        }
        stage.wake?.();
        steps.current[i]?.timeScale(1).play(0);
      }
    },
    // a scroll up plays the last step backwards at the same speed; a scroll the other way mid-step turns it round on the spot
    onBack: (i) => {
      if (reduced()) {
        steps.current[i]?.progress(0, true);
        applyNow.current();
        gate.current?.stepUndone();
      } else steps.current[i]?.timeScale(1).reverse();
    },
    onSkip: () => finalize.current(),
  });

  return (
    <section ref={section} className="story" style={{ backgroundColor: '#f3f3f0' }}>
      <div className="story__bg" aria-hidden="true">
        <div className="story__bgl story__bgl--day" />
        <div className="story__bgl story__bgl--night" />
      </div>

      <div className="story__area" aria-hidden="true" />
      <div className="story__stage">
        {show3d && (
          <Suspense fallback={null}>
            <TowerStage state={stage} palette="ochre" floors={14} blocks={2} transparent className="story__canvas" label="The Comfort Builders apartment blocks being built, then lit for the evening" />
          </Suspense>
        )}
      </div>

      <div className="hero__vis" role="img" aria-label="Comfort Vimalaprabha and Comfort Heights at sunrise, an illustrative render">
        <div className="hero__sky" />
        <div className="hero__media">
          <div className="hero__lqwrap"><div className="hero__lq" /></div>
          <div className="hero__pic" />
          <div className="hero__glow" />
          <div className="hero__tiles" style={{ '--cols': grid.cols, '--rows': grid.rows }}>
            {Array.from({ length: grid.cols * grid.rows }, (_, i) => {
              const c = i % grid.cols;
              const r = Math.floor(i / grid.cols);
              return <i key={i} className="hero__tile" style={{ backgroundPosition: `${(c / (grid.cols - 1)) * 100}% ${(r / (grid.rows - 1)) * 100}%` }} />;
            })}
          </div>
        </div>
        <div className="hero__navveil" />
        <div className="hero__navveil hero__navveil--night" />
      </div>

      <div className="story__blocks">
        <div className="sblock sblock--hero">
          <div className="sblock__in">
            <h1 className="hero__logo"><LogoSvg title="Comfort Builders & Developers" /></h1>
            <p className="hero__tag">
              <Word>Building</Word> <Word>Bengaluru&rsquo;s</Word> <Word em>Homes</Word> <Word>Since</Word> <Word>1990.</Word>
            </p>
            <p className="lead hero__lead">We plan, build and hand over apartments and commercial spaces across Bengaluru.</p>
          </div>
          <p className="scrollcue" aria-hidden="true"><span>Scroll once to start building</span><i /></p>
        </div>

        <div data-step="story" className="sblock sblock--left">
          <div className="sblock__in card">
            <Eyebrow>Our story</Eyebrow>
            <p className="statement">
              Comfort Builders &amp; Developers personify affluent living, with a focus on attention to detail with uncompromised quality and ensuring timely project delivery. Based in Bengaluru, we can proudly call ourselves one of the leading property developers, with a prominent and diverse portfolio covering property development and management services. Our rich experience of over 35 years is spread over the development of residential projects as well as commercial complexes in and around Bengaluru.
            </p>
            <Link className="textlink" to="/about">Read our story</Link>
          </div>
        </div>

        <div data-step="stack" className="sblock sblock--left">
          <div className="sblock__in stack">
            {STEPS.map((s, i) => (
              <div key={s.t} className="card step">
                <div className="step__txt">
                  <p className="step__no"><span>{String(i + 1).padStart(2, '0')}</span> / {String(STEPS.length).padStart(2, '0')}</p>
                  <h2 className="h2">{s.t}</h2>
                  <p className="step__d">{s.d}{s.more ? ` ${s.more}` : ''}</p>
                </div>
                <span className="step__ico" aria-hidden="true">{STEP_ICONS[i]}</span>
              </div>
            ))}
          </div>
        </div>

        <div data-step="figures" className="sblock sblock--left sblock--end">
          <div className="sblock__in card">
            <div className="figs__head">
              <Eyebrow>Lit from the inside</Eyebrow>
              <h2 className="h2"><Count manual value={String(yearsSince())} /> Years in <em>One City.</em></h2>
            </div>
            <dl className="bignums">
              <div><dt>Building since</dt><dd><Count manual value={String(company.since)} /></dd></div>
              <div><dt>Happy customers</dt><dd><Count manual value={HAPPY_CUSTOMERS} delay={0.15} /></dd></div>
              <div><dt>Localities</dt><dd><Count manual value={`${localities.length}+`} delay={0.3} /></dd></div>
            </dl>
            <Btn variant="light" onClick={() => open()}>Book a site visit</Btn>
          </div>
        </div>
      </div>
    </section>
  );
}

// Numbered rows. On hover a blue sweep fills the row and a picture slides in beside the arrow.
function Services() {
  return (
    <section className="svc" id="services">
      <div className="svc__head">
        <div>
          <Eyebrow data-r>What we do</Eyebrow>
          <h2 className="h2" data-r data-r-delay="0.05">Everything a Buyer Needs, <em>in One Place.</em></h2>
        </div>
        <p className="svc__count" data-r><span>Services</span><Count value={`${SERVICES.length}+`} /></p>
      </div>
      <ul className="svc__list">
        {SERVICES.map((s) => (
          <li key={s.n} data-r>
            <Link to={s.to} className="svc__row">
              <span className="svc__sweep" />
              <span className="svc__n">{s.n}</span>
              <span className="svc__t">{s.t}</span>
              <ul className="svc__items">
                {s.items.map((it) => <li key={it}><b>+</b>{it}</li>)}
              </ul>
              <span className="svc__media">
                <span className="svc__thumb"><img src={`${imgOf(s.slug).src}`} width="400" height="225" loading="lazy" alt="" /></span>
                <span className="svc__arrow" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 18 18"><path d="M2 9h13M10 3.5 15.5 9 10 14.5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Stats() {
  return (
    <section className="stats">
      <div className="stats__mosaic">
        <div className="tile tile--navy" data-r>
          <Eyebrow>Open space</Eyebrow>
          <p className="tile__fig"><Count value="60%" /></p>
          <p className="tile__cap">Open space, as published for our current projects. Ask us for the figure for the project you are considering.</p>
        </div>
        <div className="tile tile--blue" data-r data-r-delay="0.1">
          <Eyebrow>Our record</Eyebrow>
          <p className="tile__fig"><Count value={`${completed.length}+`} /></p>
          <p className="tile__cap">Completed projects, from apartments in J P Nagar and Indiranagar to commercial complexes in Kumara Park East and Shankarapuram.</p>
        </div>
      </div>
    </section>
  );
}

function Matcher({ open }) {
  const [bhk, setBhk] = useState(3);
  const [zone, setZone] = useState('any');
  const list = useRef();
  const results = projects.filter((p) => p.residential && (bhk === 'any' || p.bhk.includes(bhk)) && (zone === 'any' || p.zone === zone));
  useLayoutEffect(() => {
    if (reduced() || !list.current) return;
    gsap.fromTo(list.current.children, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.06, ease: 'expo.out', clearProps: 'transform' });
  }, [bhk, zone]);
  return (
    <section id="match" className="match">
      <div className="match__ask">
        <Eyebrow data-r>Find your home</Eyebrow>
        <h2 className="h2" data-r data-r-delay="0.05">Which Home <em>Fits You?</em></h2>
        <fieldset data-r>
          <legend>How many bedrooms?</legend>
          <div className="chips">
            {[2, 3, 4].map((n) => (
              <button key={n} className="chip" aria-pressed={bhk === n} onClick={() => setBhk(n)}>{n} BHK</button>
            ))}
            <button className="chip" aria-pressed={bhk === 'any'} onClick={() => setBhk('any')}>Any</button>
          </div>
        </fieldset>
        <fieldset data-r>
          <legend>Which part of the city?</legend>
          <div className="chips">
            {zones.map((z) => (
              <button key={z.id} className="chip" aria-pressed={zone === z.id} onClick={() => setZone(z.id)}>{z.name}</button>
            ))}
            <button className="chip" aria-pressed={zone === 'any'} onClick={() => setZone('any')}>Anywhere</button>
          </div>
        </fieldset>
      </div>
      <div className="match__out" aria-live="polite">
        <p className="match__count">{results.length ? `${results.length} ${results.length === 1 ? 'project fits' : 'projects fit'}` : 'No project fits yet'}</p>
        <ul ref={list}>
          {results.map((p) => (
            <li key={p.slug}>
              <Link to={`/projects/${p.slug}`} className="mrow">
                <span className="mrow__sweep" />
                <span className="match__name">{p.name}</span>
                <span className="match__meta">{p.locality} &middot; {p.units} &middot; {STATUS_LABEL[p.status]}</span>
              </Link>
            </li>
          ))}
        </ul>
        {!results.length && <p>Nothing matches that exactly. Tell us what you are looking for and we will call you when something does.</p>}
        <Btn variant="dark" onClick={() => open({ bhk: bhk === 'any' ? '' : bhk })}>Talk to us about {bhk === 'any' ? 'your home' : `a ${bhk} BHK`}</Btn>
      </div>
    </section>
  );
}

function Cta({ open }) {
  return (
    <section className="cta on-dark">
      <img data-drift src="/img/heights/06-corner-view.webp" width="2200" height="1563" loading="lazy" alt="Illustrative render of Comfort Heights, Kanakapura Road, Bengaluru" />
      <div className="cta__text">
        <Eyebrow data-r>Visit us</Eyebrow>
        <h2 className="h2" data-r data-r-delay="0.05">Come and <em>See It</em> for Yourself.</h2>
        <p data-r>Book a site visit. We will show you the plans, the paperwork and the building, and you decide in your own time.</p>
        <div className="cta__row" data-r>
          <Btn variant="light" onClick={() => open()}>Book a site visit</Btn>
          <Btn variant="ghost-light" to="/contact">Contact us</Btn>
        </div>
      </div>
    </section>
  );
}
