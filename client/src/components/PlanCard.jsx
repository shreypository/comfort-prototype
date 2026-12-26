import { Link } from 'react-router-dom';

// Upcoming projects. A drawing on a blueprint, not yet a building. A project in a new city gets its own card:
// the road from Bengaluru, ending at the Mysuru palace skyline.
export default function PlanCard({ p, onRegister, className = '', ...rest }) {
  const newCity = p.city === 'Mysuru';
  return (
    <article className={`pplan ${newCity ? 'pplan--city' : ''} ${className}`} {...rest}>
      <div className="pplan__art" aria-hidden="true">
        {newCity ? <RouteArt /> : <FloorArt />}
      </div>
      <div className="pplan__txt">
        <span className="pplan__stamp">{newCity ? 'New City' : 'Coming Soon'}</span>
        <h3 className="pplan__name">{newCity ? 'Next Stop: Mysuru.' : p.name}</h3>
        <p className="pplan__where">
          {newCity ? p.locality : `${p.locality}, Bengaluru`} <i>&middot;</i> {p.kind}
        </p>
        {p.tagline && <p className="pplan__tag">{p.tagline}</p>}
        <div className="pplan__actions">
          <button type="button" className="pplan__reg" onClick={() => onRegister(p.slug)}>Register Interest</button>
          <Link className="textlink" to={`/projects/${p.slug}`}>View Details</Link>
        </div>
      </div>
    </article>
  );
}

const FloorArt = () => (
  <svg viewBox="0 0 220 130" preserveAspectRatio="xMidYMid meet">
    <g fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path className="pplan__draw" pathLength="1" d="M40 14h140v86H40Z" />
      <path className="pplan__draw" pathLength="1" d="M40 54h78M118 14v86M118 76h62M82 100v-24" />
      <path className="pplan__draw" pathLength="1" d="M92 54a10 10 0 0 0-10-10" />
      <path pathLength="1" d="M40 114h140M40 109v10M180 109v10M192 14v86M187 14h10M187 100h10" opacity="0.7" />
    </g>
  </svg>
);

const RouteArt = () => (
  <svg viewBox="0 0 240 170" preserveAspectRatio="xMidYMid meet">
    {/* the palace skyline */}
    <g fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M96 112h136M102 112V84h18v28M208 112V84h18v28M120 112V92h88v20" />
      <path d="M102 84c0-9 9-11 9-17 0 6 9 8 9 17M208 84c0-9 9-11 9-17 0 6 9 8 9 17" />
      <path d="M146 92c0-19 18-23 18-36 0 13 18 17 18 36M164 56V44M164 44l9 3-9 4" />
      <path d="M126 112v-9a5 5 0 0 1 10 0v9M142 112v-9a5 5 0 0 1 10 0v9M157 112v-13a7 7 0 0 1 14 0v13M176 112v-9a5 5 0 0 1 10 0v9M192 112v-9a5 5 0 0 1 10 0v9" />
    </g>
    {/* the road from Bengaluru */}
    <path className="pplan__road" d="M22 146C70 160 70 122 110 134s58 20 80-10" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="6 7" strokeLinecap="round" />
    <circle cx="22" cy="146" r="5" fill="currentColor" />
    <path d="M190 124c-8-9-10-13-10-17a10 10 0 0 1 20 0c0 4-2 8-10 17Z" fill="currentColor" />
    <circle cx="190" cy="107" r="3.4" fill="#0a1b4d" />
    <g fill="currentColor" fontSize="9" fontWeight="700" letterSpacing="1.6">
      <text x="14" y="165">BENGALURU</text>
      <text x="178" y="146">MYSURU</text>
    </g>
  </svg>
);
