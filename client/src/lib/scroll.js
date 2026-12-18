// The one smooth-scroll instance (Lenis), shared so other parts of the app can drive the page without importing App.
let instance = null;
export const setLenis = (l) => {
  instance = l;
};
export const getLenis = () => instance;
