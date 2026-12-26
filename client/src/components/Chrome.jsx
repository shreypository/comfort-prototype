import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Wordmark, Btn, Mark } from './Ui.jsx';
import { LogoSvg } from './LogoSvg.jsx';
import { useEnquiry } from './Enquiry.jsx';
import { catalogue, waLink } from '../lib/data.js';

const LINKS = [
  { to: '/projects', label: 'Projects' },
  { to: '/about', label: 'About' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/contact', label: 'Contact' },
];

// The top bar scrolls away with the page. Once you have scrolled, a small dock holds the menu and the one action.
export function Nav() {
  const { open } = useEnquiry();
  const [menu, setMenu] = useState(false);
  // The menu grows out of the button that was pressed.
  const toggleMenu = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const m = document.getElementById('menu');
    if (m) { m.style.setProperty('--ox', `${r.left + r.width / 2}px`); m.style.setProperty('--oy', `${r.top + r.height / 2}px`); }
    setMenu((v) => !v);
  };
  const [docked, setDocked] = useState(false);
  const sentinel = useRef();
  const { pathname } = useLocation();

  useEffect(() => setMenu(false), [pathname]);
  useEffect(() => {
    document.body.classList.toggle('no-scroll', menu);
    return () => document.body.classList.remove('no-scroll');
  }, [menu]);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setDocked(!e.isIntersecting), { threshold: 0 });
    io.observe(sentinel.current);
    return () => io.disconnect();
  }, []);

  return (
    <>
      <span ref={sentinel} className="sentinel" aria-hidden="true" />
      <header className="topbar">
        <a className="skip" href="#main">Skip to content</a>
        <Wordmark height={57} />
        <nav className="topbar__links" aria-label="Main">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} className={({ isActive }) => `topbar__link ${isActive ? 'is-active' : ''}`}>
              <span className="nl__fill" aria-hidden="true" />
              <span className="nl__r" aria-hidden="true" />
              <span className="nl__b" aria-hidden="true" />
              <span className="nl__t">{l.label}</span>
            </NavLink>
          ))}
          <button type="button" className="topbar__link topbar__link--cta" onClick={() => open()}>
            <span className="nl__fill" aria-hidden="true" />
            <span className="nl__r" aria-hidden="true" />
            <span className="nl__b" aria-hidden="true" />
            <span className="nl__t">Book a visit</span>
          </button>
        </nav>
        <button className="burger" aria-expanded={menu} aria-controls="menu" onClick={toggleMenu}>
          <span className="sr">Menu</span>
          <i /><i />
        </button>
      </header>

      <div className={`dock ${docked || menu ? 'is-in' : ''}`}>
        <Link to="/" className="dock__mark" aria-label="Comfort Builders, home"><Mark size={34} /><b>Comfort</b></Link>
        <button className="dock__book" onClick={() => open()}>Book a visit</button>
        <button className="dock__menu" aria-expanded={menu} aria-controls="menu" onClick={toggleMenu}>
          <span className="sr">{menu ? 'Close menu' : 'Open menu'}</span>
          <i /><i /><i />
        </button>
      </div>

      <a className="wafab" href={waLink()} target="_blank" rel="noreferrer" aria-label="Chat with us on WhatsApp">
          <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path fill="currentColor" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
          </svg>
      </a>

      <div id="menu" className="menu" hidden={!menu}>
        {[...LINKS, { to: '/career', label: 'Career' }].map((l) => (
          <Link key={l.to} to={l.to} className="menu__link">{l.label}</Link>
        ))}
        <Btn variant="dark" onClick={() => { setMenu(false); open(); }}>Book a visit</Btn>
      </div>
    </>
  );
}

export function Footer() {
  const c = catalogue.company;
  const { open } = useEnquiry();
  const groups = [
    ['Ongoing', 'ongoing'],
    ['Upcoming', 'upcoming'],
    ['Completed', 'completed'],
  ];
  return (
    <footer className="footer on-dark">
      <div className="footer__top">
        <div className="footer__col footer__col--intro">
          <Wordmark tone="dark" height={55} />
          <p>Developing in Bengaluru since {c.since}.</p>
          <Btn variant="light" onClick={() => open()}>Book a visit</Btn>
        </div>
        <nav aria-label="Footer" className="footer__col">
          <p className="footer__h">Pages</p>
          {[
            ['/projects', 'Projects'],
            ['/about', 'About'],
            ['/gallery', 'Gallery'],
            ['/career', 'Career'],
            ['/contact', 'Contact'],
          ].map(([to, label]) => (
            <Link key={to} to={to} className="footer__link">{label}</Link>
          ))}
        </nav>
        <div className="footer__col footer__col--projects">
          <p className="footer__h">Projects</p>
          <div className="footer__groups">
            {groups.map(([label, status]) => {
              const list = catalogue.projects.filter((p) => p.status === status);
              return list.length ? (
                <div key={status} className="footer__group">
                  <p className="footer__sub">{label}</p>
                  {list.map((p) => (
                    <Link key={p.slug} to={`/projects/${p.slug}`} className="footer__link">{p.name}</Link>
                  ))}
                </div>
              ) : null;
            })}
          </div>
        </div>
        <div className="footer__col">
          <p className="footer__h">Visit or Call</p>
          <address>
            {c.address.map((l) => <span key={l}>{l}</span>)}
          </address>
          {c.phones.map((p) => <a key={p} href={`tel:${p.replace(/\s/g, '')}`} className="footer__link">{p}</a>)}
          <a href={`mailto:${c.email}`} className="footer__link">{c.email}</a>
          <a href={`mailto:${c.email2}`} className="footer__link">{c.email2}</a>
          <a href={waLink()} target="_blank" rel="noreferrer" className="footer__link">WhatsApp Us</a>
        </div>
      </div>
      <div className="footer__giant" aria-hidden="true"><LogoSvg tone="dark" /></div>
      <div className="footer__bar">
        <p>RERA No. {c.reraNumber}</p>
        <p>&copy; {new Date().getFullYear()} Comfort Builders &amp; Developers</p>
      </div>
    </footer>
  );
}
