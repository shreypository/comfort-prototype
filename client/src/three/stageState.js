// Shared, mutable scene state. Scroll triggers write the target values; the rig damps toward them.
export function createStageState(initial = {}) {
  const s = {
    build: 1,
    dusk: 0,
    rot: 0.55,
    zoom: 1.34,
    lift: 0.22,
    look: 0.38,
    pan: 0,
    span: 86,
    mx: 0,
    my: 0,
    reduced: false,
    onBg: null,
    ...initial,
  };
  ['build', 'dusk', 'rot', 'zoom', 'lift', 'look', 'pan'].forEach((k) => (s['s_' + k] = s[k]));
  return s;
}

