import { bySlug } from './data.js';

// The client's own picture of each project. A project without one falls back to the tower render.
const PIC = {
  'comfort-heights': { src: '/img/heights/06-corner-view.webp', kind: 'render' },
  'comfort-vimalaprabha': { src: '/img/vimalaprabha/day.webp', kind: 'render' },
  'comfort-arizona': { src: '/img/projects/arizona.webp', kind: 'render' },
  'comfort-vishwasta': { src: '/img/projects/vishwasta.webp', kind: 'render' },
  'comfort-greens': { src: '/img/projects/greens.webp', kind: 'render' },
  'comfort-manor': { src: '/img/projects/manor.webp', kind: 'render' },
  'kaushal-emerald': { src: '/img/photos/pro3.jpg', kind: 'photo' },
};

export function imgOf(slug) {
  const p = bySlug(slug);
  const name = p ? p.name : slug;
  if (p?.city === 'Mysuru') return { src: '/img/renders/mysuru.svg', alt: 'A route from Bengaluru to the palace city of Mysuru', kind: 'render' };
  if (PIC[slug]) return { ...PIC[slug], alt: `${PIC[slug].kind === 'render' ? 'Illustrative render of ' : ''}${name}${p ? ', ' + p.locality : ''}` };
  return { src: `/img/renders/${slug}.jpg`, alt: `Illustrative 3D render of ${name}${p ? ', ' + p.locality : ''}`, kind: 'render' };
}

// Pictures for the About page carousel, in running order.
export const CAROUSEL = [
  { src: '/img/heights/01-front-elevation.webp', alt: 'Illustrative render of the two towers of Comfort Heights' },
  { src: '/img/vimalaprabha/day.webp', alt: 'Illustrative render of Comfort Vimalaprabha' },
  { src: '/img/projects/arizona.webp', alt: 'Illustrative render of Comfort Arizona' },
  { src: '/img/projects/greens.webp', alt: 'Illustrative render of Comfort Greens' },
  { src: '/img/photos/pro3.jpg', alt: 'Kaushal Emerald, a glass-fronted commercial complex' },
  { src: '/img/projects/vishwasta.webp', alt: 'Illustrative render of Comfort Vishwasta' },
  { src: '/img/projects/manor.webp', alt: 'Illustrative render of Comfort Manor' },
  { src: '/img/heights/04-courtyard-pool.webp', alt: 'Illustrative render of the Comfort Heights courtyard and pool' },
];
