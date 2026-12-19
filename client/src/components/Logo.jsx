import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { LogoSvg, LOGO_ASPECT } from './LogoSvg.jsx';

// The header logo. It is the plain vector logo until someone points at it (or tabs to it); only then is the 3D logo loaded.
// Phones never load it. This keeps three.js and a second graphics context out of the first load.
const Logo3D = lazy(() => import('./Logo3D.jsx'));

export default function Logo({ height = 52, tone = 'light', className = '', to = '/', label = 'Comfort Builders and Developers, home' }) {
  const [live, setLive] = useState(false);
  const fine = typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const wake = () => fine && setLive(true);
  const plain = (
    <Link to={to} className={`logo3d ${className}`} style={{ width: height * LOGO_ASPECT, height }} aria-label={label} onPointerEnter={wake} onFocus={wake}>
      <LogoSvg className="logo3d__fallback" tone={tone} />
    </Link>
  );
  if (!live) return plain;
  return (
    <Suspense fallback={plain}>
      <Logo3D height={height} tone={tone} className={className} to={to} label={label} />
    </Suspense>
  );
}
