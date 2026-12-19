import bundled from '@shared/projects.json';

// The catalogue ships with the bundle, so pages never wait on the network.
export const catalogue = bundled;
export const STATUS_LABEL = { ongoing: 'Ongoing', upcoming: 'Upcoming', completed: 'Completed' };
export const bySlug = (slug) => bundled.projects.find((p) => p.slug === slug);
export const yearsSince = () => new Date().getFullYear() - bundled.company.since;
export const waLink = (text = 'Hello, I would like to know more about your projects.') =>
  `https://wa.me/${bundled.company.whatsapp}?text=${encodeURIComponent(text)}`;
