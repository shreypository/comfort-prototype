import { useEffect, useId, useRef, useState } from 'react';
import { EnquiryForm, DevelopForm } from '../components/Enquiry.jsx';
import { catalogue, waLink } from '../lib/data.js';
import { useReveal, useDrift } from '../lib/motion.js';
import PageHero from '../components/PageHero.jsx';

const MAP =
  'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d242.98401925467957!2d77.57967144967326!3d12.988199149995554!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bae1615e596ecd9%3A0x9e1c41ce5e105539!2s2%2C%20N%20Park%20Rd%2C%20Kumara%20Park%20East%2C%20Seshadripuram%2C%20Bengaluru%2C%20Karnataka%20560001!5e0!3m2!1sen!2sin!4v1581414789211!5m2!1sen!2sin';

const Svg = ({ children }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {children}
  </svg>
);
const PinIcon = () => <Svg><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.4" /></Svg>;
const PhoneIcon = () => <Svg><path d="M5 4.5h3.2l1.6 4-2 1.3a11 11 0 0 0 5.4 5.4l1.3-2 4 1.6V18a1.8 1.8 0 0 1-2 1.8A14.5 14.5 0 0 1 3.2 6.5 1.8 1.8 0 0 1 5 4.5Z" /></Svg>;
const MailIcon = () => <Svg><rect x="3.5" y="5.5" width="17" height="13" rx="2" /><path d="m4 7 8 6 8-6" /></Svg>;
const ChatIcon = () => <Svg><path d="M5 18.5 6.2 15A7.5 7.5 0 1 1 9 17.8L5 18.5Z" /></Svg>;
const ArrowIcon = () => <Svg><path d="M7 17 17 7M9 7h8v8" /></Svg>;

// A contact detail as a tile: an icon square, a small label, the details. On hover the tile lifts, the icon fills and the arrow arrives.
function Tile({ icon, label, children, href, external }) {
  const inner = (
    <>
      <span className="ctile__icon">{icon}</span>
      <span className="ctile__body">
        <span className="ctile__label">{label}</span>
        <span className="ctile__text">{children}</span>
      </span>
      {href && <span className="ctile__go"><ArrowIcon /></span>}
    </>
  );
  return href ? (
    <a className="ctile" href={href} {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}>{inner}</a>
  ) : (
    <div className="ctile ctile--static">{inner}</div>
  );
}

// One card that opens to show its form. Only one is open at a time, and the panel grows smoothly.
function Accordion({ id, open, onToggle, kicker, title, children }) {
  const uid = useId();
  const head = `${uid}-h`;
  const body = `${uid}-b`;
  return (
    <section className={`acc ${open ? 'is-open' : ''}`} id={id}>
      <h2 className="acc__h">
        <button id={head} type="button" className="acc__btn" aria-expanded={open} aria-controls={body} onClick={onToggle}>
          <span className="acc__txt">
            <span className="acc__kicker">{kicker}</span>
            <span className="acc__title">{title}</span>
          </span>
          <span className="acc__plus" aria-hidden="true"><i /><i /></span>
        </button>
      </h2>
      <div id={body} className="acc__panel" role="region" aria-labelledby={head} inert={open ? undefined : ''}>
        <div className="acc__inner">
          <div className="acc__pad">{children}</div>
        </div>
      </div>
    </section>
  );
}

// The page background: a tiny blurred preview shows at once, and the sharp picture fades in over it as soon as it has arrived.
function ContactBg() {
  const [ready, setReady] = useState(false);
  const img = useRef();
  useEffect(() => {
    if (img.current?.complete && img.current.naturalWidth) setReady(true);
  }, []);
  return (
    <div className={`contact__bg ${ready ? 'is-ready' : ''}`} aria-hidden="true">
      <img ref={img} src="/img/heights/01-front-elevation.webp" alt="" width="1800" height="1002" decoding="async" fetchpriority="high" onLoad={() => setReady(true)} />
    </div>
  );
}

export default function Contact() {
  const root = useRef();
  const [open, setOpen] = useState('');
  useReveal(root, []);
  useDrift(root, []);
  const c = catalogue.company;
  const toggle = (k) => () => setOpen((o) => (o === k ? '' : k));
  return (
    <div ref={root} className="page contact">
      <ContactBg />
      <PageHero>
        <span className="eyebrow" data-r>Get in touch</span>
        <h1 className="h1" data-r data-r-delay="0.05">Let&rsquo;s <em>Talk.</em></h1>
        <p className="lead" data-r data-r-delay="0.08">Call, message or visit. Or leave your number and we will call you back.</p>
      </PageHero>
      <div className="contact__grid">
        <div className="contact__info">
          <div data-r>
            <Tile icon={<PinIcon />} label="Head office" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.address.join(', '))}`} external>
              {c.address.map((l) => <span key={l} className="ctile__line">{l}</span>)}
            </Tile>
          </div>
          <div data-r data-r-delay="0.06">
            <Tile icon={<PhoneIcon />} label="Call us" href={`tel:${c.phones[0].replace(/\s/g, '')}`}>
              {c.phones.map((p) => <span key={p} className="ctile__line">{p}</span>)}
              <span className="ctile__line ctile__soft">Fax {c.fax}</span>
            </Tile>
          </div>
          <div data-r data-r-delay="0.12">
            <Tile icon={<MailIcon />} label="Write to us">
              {[c.email, c.email2].map((m) => <a key={m} className="ctile__line ctile__mail" href={`mailto:${m}`}>{m}</a>)}
            </Tile>
          </div>
          <div data-r data-r-delay="0.18">
            <Tile icon={<ChatIcon />} label="WhatsApp" href={waLink()} external>
              <span className="ctile__line">Message us on WhatsApp</span>
            </Tile>
          </div>
        </div>

        <div className="contact__cards" data-r data-r-delay="0.1">
          <Accordion id="callback" open={open === 'callback'} onToggle={toggle('callback')} kicker="We call you" title="Request a Call Back?">
            <p className="acc__sub">Leave your number. We call you back, usually within the working day.</p>
            <EnquiryForm source="contact:callback" compact />
          </Accordion>
          <Accordion id="develop" open={open === 'develop'} onToggle={toggle('develop')} kicker="Landowners" title="Want Us to Develop Your Property?">
            <p className="acc__sub">Tell us about your land or building. We will get in touch to discuss how Comfort Builders can bring it to life.</p>
            <DevelopForm />
          </Accordion>
        </div>
      </div>
      <div className="contact__map" data-r>
        <iframe title="Map to the Comfort Builders head office on North Park Road, Bengaluru" src={MAP} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
      </div>
    </div>
  );
}
