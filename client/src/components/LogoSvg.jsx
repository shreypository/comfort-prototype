import L from '../lib/logoShapes.json';

// The static vector logo. It has no three.js in it, so the page can show the logo without loading the 3D code.
const B = L.bounds;
const BW = B.x1 - B.x0;
const BH = B.y1 - B.y0;
const TS = L.textScale;
export const LOGO_ASPECT = BW / BH;
const RB = (() => { const xs = [], ys = []; L.rays.forEach((d) => { const n = d.match(/-?\d+\.?\d*/g).map(Number); n.forEach((v, i) => (i % 2 ? ys : xs).push(v)); }); return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }; })();

// Static vector version: used while the 3D loads, if WebGL is unavailable, and for the small mark in the dock.
export function LogoSvg({ tone = 'light', mark = false, className = '', style, title = 'Comfort Builders & Developers' }) {
  const teal = tone === 'dark' ? '#7cc4b3' : L.colors.teal;
  const vb = mark ? `${RB.x0 - 6} ${RB.y0 - 6} ${RB.x1 - RB.x0 + 12} ${RB.y1 - RB.y0 + 12}` : `${B.x0} ${B.y0} ${BW} ${BH}`;
  return (
    <svg className={className} style={style} viewBox={vb} role="img" aria-label={title} focusable="false">
      {L.rays.map((d, i) => <path key={i} className="ray" d={d} fill={L.colors.gold} />)}
      {!mark && (
        <g transform={`scale(${TS})`}>
          {L.text.map((d, i) => <path key={i} className="ltr" d={d} fill={teal} fillRule="evenodd" />)}
        </g>
      )}
    </svg>
  );
}

