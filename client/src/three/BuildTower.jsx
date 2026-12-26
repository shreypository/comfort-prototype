import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { FLOOR_H, rng, canvasTexture, noiseTexture } from './Tower.jsx';

// The construction model used by the home page: Comfort Heights, two facing blocks around a pool courtyard.
// It is built the way a real tower is:
//   stage 0  structure   concrete slabs, columns and the core rise first
//   stage 1  envelope    ochre piers, cream infill walls and windows follow a few floors behind
//   stage 2  fit-out     balconies slide out, glass rails, the yellow terrace frames, then the roof pergola
// then the courtyard is landscaped: lawn, pool, palms, hedges and lamps.
// A tower crane works in the courtyard and green safety netting wraps the open floors until they are finished.
// The facade follows the client's own elevations: ochre piers, cream bays, white balconies with glass rails,
// yellow cantilevered frames at the corners and a white pergola on the roof.

const SLAB = 0.6;
const BODY = FLOOR_H - SLAB;
const W = 30; // block width (x)
const D = 17; // block depth (z)
const GAP = 10; // courtyard between the blocks
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const ease = (t) => 1 - Math.pow(1 - t, 3);
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const stagesOf = (b, floors) => {
  const s = b * (floors + 6);
  return [s, s - 3, s - 5.2];
};

const box = new THREE.BoxGeometry(1, 1, 1);
const cyl = new THREE.CylinderGeometry(1, 1, 1, 12);
const ico = new THREE.IcosahedronGeometry(1, 2);
const plane = new THREE.PlaneGeometry(1, 1);
const trunkGeo = new THREE.CylinderGeometry(0.16, 0.3, 1, 8);
const frondGeo = (() => {
  const g = new THREE.ConeGeometry(0.5, 4.2, 3, 1);
  g.rotateX(Math.PI / 2);
  g.translate(0, 0, 2.1);
  return g;
})();

// A unit box whose texture coordinates are scaled to real-world size, so plaster keeps its grain on any wall.
const geoCache = new Map();
function uvBox(sx, sy, sz, tile = 2.6) {
  const key = `${sx}|${sy}|${sz}|${tile}`;
  if (geoCache.has(key)) return geoCache.get(key);
  const g = new THREE.BoxGeometry(1, 1, 1);
  const uv = g.attributes.uv;
  const dims = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]];
  for (let f = 0; f < 6; f++) {
    for (let v = 0; v < 4; v++) {
      const i = f * 4 + v;
      uv.setXY(i, (uv.getX(i) * dims[f][0]) / tile, (uv.getY(i) * dims[f][1]) / tile);
    }
  }
  geoCache.set(key, g);
  return g;
}

function concreteTexture() {
  const r = rng(21);
  return canvasTexture(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = '#e4e1da';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 24000; i++) {
        const v = 170 + r() * 70;
        g.fillStyle = `rgba(${v | 0},${(v - 3) | 0},${(v - 8) | 0},${0.16 + r() * 0.3})`;
        g.fillRect(r() * w, r() * h, 1 + r() * 2.4, 1 + r() * 2.4);
      }
      g.fillStyle = 'rgba(70,64,58,0.12)';
      for (let y = 0; y < h; y += 64) g.fillRect(0, y, w, 2);
      g.fillStyle = 'rgba(46,42,38,0.34)';
      for (let y = 32; y < h; y += 128) for (let x = 32; x < w; x += 128) {
        g.beginPath();
        g.arc(x, y, 3.4, 0, 6.283);
        g.fill();
      }
    },
    { repeat: true }
  );
}

function grassTexture() {
  const r = rng(5);
  return canvasTexture(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = '#5f8a3e';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 11000; i++) {
        const l = 30 + r() * 30;
        g.fillStyle = `hsl(${86 + r() * 26},${36 + r() * 24}%,${l}%)`;
        g.fillRect(r() * w, r() * h, 1 + r() * 3, 2 + r() * 5);
      }
    },
    { repeat: true }
  );
}

function paverTexture() {
  return canvasTexture(
    256,
    256,
    (g, w, h) => {
      g.fillStyle = '#cfcbc2';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(70,66,60,0.35)';
      g.lineWidth = 2;
      for (let i = 0; i <= w; i += 64) {
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i, h);
        g.stroke();
        g.beginPath();
        g.moveTo(0, i);
        g.lineTo(w, i);
        g.stroke();
      }
    },
    { repeat: true }
  );
}

function netTexture() {
  return canvasTexture(
    128,
    128,
    (g, w, h) => {
      g.fillStyle = 'rgba(46,130,76,0.1)';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(18,86,48,0.8)';
      g.lineWidth = 2.2;
      for (let i = 0; i <= w; i += 32) {
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i, h);
        g.stroke();
        g.beginPath();
        g.moveTo(0, i);
        g.lineTo(w, i);
        g.stroke();
      }
    },
    { repeat: true }
  );
}

function trussTexture() {
  return canvasTexture(
    128,
    128,
    (g, w, h) => {
      g.strokeStyle = '#ffffff';
      g.lineWidth = 8;
      g.beginPath();
      g.moveTo(5, 0);
      g.lineTo(5, h);
      g.moveTo(w - 5, 0);
      g.lineTo(w - 5, h);
      g.stroke();
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(5, 0);
      g.lineTo(w - 5, h);
      g.moveTo(w - 5, 0);
      g.lineTo(5, h);
      g.stroke();
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(0, 3);
      g.lineTo(w, 3);
      g.moveTo(0, h - 3);
      g.lineTo(w, h - 3);
      g.stroke();
    },
    { repeat: true }
  );
}

const WIN_COL = ['#16335c', '#1f4272', '#112a4e', '#1a3a66'];
const WIN_GLOW = ['#ffb86a', '#ffd694', '#ffa257', '#000000'];

// How far the evening lights are up (0 by day, 1 at night), shared by every floodlit material.
const NIGHT = { value: 0 };

// Architectural lighting: at night the walls are washed from the ground and from the crown, so the building keeps its
// own colours against the dark sky instead of going black around the windows.
function floodlit(mat, gain, tint = '#ffd9a8') {
  const uGain = { value: gain };
  const uTint = { value: new THREE.Color(tint) };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uNight: NIGHT, uGain, uTint });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFlood;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 fw = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          fw = instanceMatrix * fw;
        #endif
        vFlood = (modelMatrix * fw).xyz;`
      );
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight;\nuniform float uGain;\nuniform vec3 uTint;\nvarying vec3 vFlood;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float up = 0.75 * exp(-max(vFlood.y, 0.0) / 13.0);
        float crown = 0.6 * smoothstep(30.0, 50.0, vFlood.y);
        float beam = 0.72 + 0.28 * pow(abs(sin(vFlood.x * 0.37 + 0.6)), 3.0);
        totalEmissiveRadiance += diffuseColor.rgb * uTint * uNight * uGain * (0.34 + up + crown) * beam;`
      );
  };
  mat.customProgramCacheKey = () => 'flood';
  return mat;
}

// A lumpy crown of leaves in place of a smooth ball.
const leafGeo = (() => {
  const g = new THREE.IcosahedronGeometry(1, 3);
  const v = g.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i), y = v.getY(i), z = v.getZ(i);
    const k = 1 + 0.2 * Math.sin(x * 7.1 + y * 3.3) * Math.sin(y * 6.7 + z * 4.1) + 0.14 * Math.sin(z * 11.3 + x * 5.9);
    v.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return g;
})();

function useBuildMaterials() {
  return useMemo(() => {
    const concrete = concreteTexture();
    const plaster = noiseTexture(9, 2600, 150, 70);
    plaster.repeat.set(1, 1);
    const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.84, ...o });
    const grass = grassTexture();
    grass.repeat.set(26, 15);
    const paver = paverTexture();
    paver.repeat.set(5, 5);
    const interior = [
      ...WIN_COL.map((c, i) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.6, roughness: 0.1, envMapIntensity: 2.2, emissive: new THREE.Color(WIN_GLOW[i]), emissiveIntensity: 0 })),
      ...['#a3bcc0', '#8fabb1'].map((c, i) => new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.3, roughness: 0.05, envMapIntensity: 2.4, clearcoat: 1, transparent: true, opacity: 0.9, emissive: new THREE.Color(i ? '#ffd694' : '#ffb86a'), emissiveIntensity: 0 })),
    ];
    return {
      interior,
      concrete: new THREE.MeshStandardMaterial({ map: concrete, color: '#aaa69e', roughness: 0.96, bumpMap: concrete, bumpScale: 1.4 }),
      ochre: floodlit(std('#86610f', { bumpMap: plaster, bumpScale: 0.5, roughness: 0.62 }), 1.2, '#ffd593'),
      ochreDark: floodlit(std('#553c08', { roughness: 0.62 }), 1.05, '#ffd593'),
      grey: std('#b3b4b0', { roughness: 0.6 }),
      scaf: new THREE.MeshStandardMaterial({ color: '#9aa0a4', metalness: 0.7, roughness: 0.4 }),
      carA: std('#c8cdd2', { metalness: 0.5, roughness: 0.3 }),
      carB: std('#7b1e24', { metalness: 0.5, roughness: 0.3 }),
      carC: std('#1f2a3a', { metalness: 0.5, roughness: 0.3 }),
      cream: floodlit(std('#d9d0bd', { bumpMap: plaster, bumpScale: 0.4 }), 0.62),
      creamDark: floodlit(std('#a89c86', { bumpMap: plaster, bumpScale: 0.4 }), 0.62),
      white: floodlit(std('#f2efe8', { roughness: 0.55 }), 0.55),
      yellow: floodlit(std('#f7b200', { roughness: 0.4, bumpMap: plaster, bumpScale: 0.3 }), 1.3, '#ffe29a'),
      led: new THREE.MeshStandardMaterial({ color: '#fff1d2', roughness: 0.4, emissive: '#ffc766', emissiveIntensity: 0 }),
      rail: new THREE.MeshPhysicalMaterial({ color: '#bcd9d6', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.5, envMapIntensity: 2, depthWrite: false }),
      metal: new THREE.MeshStandardMaterial({ color: '#0c0d10', metalness: 0.75, roughness: 0.32 }),
      solar: new THREE.MeshStandardMaterial({ color: '#39465a', metalness: 0.55, roughness: 0.28, envMapIntensity: 1.8 }),
      timber: std('#8a6a47', { roughness: 0.7 }),
      leaf: floodlit(std('#2f6b22', { roughness: 1 }), 0.34, '#e6f09a'),
      leafLight: floodlit(std('#57962a', { roughness: 1 }), 0.34, '#e6f09a'),
      frond: std('#3f7a2f', { roughness: 0.9, side: THREE.DoubleSide }),
      trunk: std('#6b5a44', { roughness: 1 }),
      soil: std('#7d6a50', { roughness: 1 }),
      grass: new THREE.MeshStandardMaterial({ map: grass, roughness: 1 }),
      paver: new THREE.MeshStandardMaterial({ map: paver, roughness: 0.9 }),
      stone: floodlit(std('#d6d1c6', { map: concrete, roughness: 0.8 }), 0.3),
      stoneDark: std('#a8a398', { map: concrete, roughness: 0.84 }),
      water: new THREE.MeshPhysicalMaterial({ color: '#2a95c0', roughness: 0.02, metalness: 0.1, envMapIntensity: 2.6, clearcoat: 1 }),
      lamp: new THREE.MeshStandardMaterial({ color: '#f6e3b0', emissive: '#ffcf80', emissiveIntensity: 0 }),
      rebar: new THREE.MeshStandardMaterial({ color: '#6a4a38', metalness: 0.6, roughness: 0.55 }),
      crane: new THREE.MeshStandardMaterial({ color: '#f0b323', roughness: 0.5, metalness: 0.3 }),
      steel: new THREE.MeshStandardMaterial({ color: '#50555a', roughness: 0.5, metalness: 0.6 }),
      weight: new THREE.MeshStandardMaterial({ color: '#8d8b86', map: concrete, roughness: 0.9 }),
      cabin: new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.5 }),
      beacon: new THREE.MeshStandardMaterial({ color: '#ff3b30', emissive: '#ff2a1f', emissiveIntensity: 0 }),
      netTex: netTexture(),
      trussTex: trussTexture(),
    };
  }, []);
}

// The facade rhythm of one block, left to right as seen from the front. The second block is its mirror image.
const SEGS = [
  { t: 'wing', w: 4.5, ring: true },
  { t: 'pier', w: 4 },
  { t: 'win', w: 2 },
  { t: 'bay', w: 7.5 },
  { t: 'win', w: 2.5 },
  { t: 'pier', w: 4 },
  { t: 'wing', w: 5.5, ring: true },
];
const SEGMENTS = (() => {
  let x = -W / 2;
  return SEGS.map((s) => {
    const o = { ...s, x0: x, xc: x + s.w / 2 };
    x += s.w;
    return o;
  });
})();

// Every repeated part of one block, grouped into instanced meshes.
function planBlock(floors, id, mir, mats) {
  const layers = {};
  const add = (key, geo, mat, e, opts = {}) => {
    if (!layers[key]) layers[key] = { geo, mat, entries: [], ...opts };
    layers[key].entries.push(e);
  };
  const E = (stage, lead, f, px, py, pz, sx, sy, sz, mode = 'grow', dir = 1) => ({ stage, lead, f, px: px * mir, py, pz, sx, sy, sz, mode, dir });
  const CAST = { cast: true, receive: true };

  for (let f = 0; f < floors; f++) {
    const ft = floors - 1 - f; // floors below the roof
    const ringFloor = ft === 2 || ft === 3;

    // stage 0: structure
    add('slab', uvBox(W - 0.2, SLAB, D - 0.2), mats.concrete, E(0, -0.75, f, 0, SLAB / 2, 0, W - 0.2, SLAB, D - 0.2), CAST);
    add('core', uvBox(4.4, BODY, 5.6), mats.concrete, E(0, -0.4, f, 0, SLAB + BODY / 2, 0, 4.4, BODY, 5.6), CAST);
    SEGMENTS.forEach((sg, i) => {
      const x = Math.max(-W / 2 + 0.4, Math.min(W / 2 - 0.4, sg.x0));
      [1, -1].forEach((s) => add('col', uvBox(0.55, BODY, 0.55), mats.concrete, E(0, 0, f, x, SLAB + BODY / 2, s * (D / 2 - 0.5), 0.55, BODY, 0.55), CAST));
      if (i === SEGMENTS.length - 1) [1, -1].forEach((s) => add('col', uvBox(0.55, BODY, 0.55), mats.concrete, E(0, 0, f, W / 2 - 0.4, SLAB + BODY / 2, s * (D / 2 - 0.5), 0.55, BODY, 0.55), CAST));
    });

    const winAt = (xc, s, face, k) => {
      const vi = (f * 3 + k * 5 + id * 2 + (s > 0 ? 1 : 0)) % 4;
      add('wframe', box, mats.white, E(1, -0.3, f, xc, 1.95, s * (face + 0.02), 1.3, 1.55, 0.1), { cast: true });
      add(`wglass${vi}`, box, mats.interior[vi], E(1, -0.35, f, xc, 1.95, s * (face + 0.04), 1.08, 1.33, 0.1));
      add('ledge', box, mats.white, E(2, -0.3, f, xc, SLAB + 0.42, s * (face + 0.22), 1.7, 0.12, 0.46), { cast: true });
      add('shade', box, mats.white, E(2, -0.35, f, xc, 2.78, s * (face + 0.3), 1.62, 0.07, 0.62), { cast: true });
    };

    // scaffolding stands in front of the long facades while the work is open, and comes down as the fit-out passes
    [1, -1].forEach((s) => {
      for (let k = 0; k <= 10; k++) {
        add('scafpole', box, mats.scaf, { ...E(0, -0.6, f, -W / 2 - 1 + (k * (W + 2)) / 10, FLOOR_H / 2, s * (D / 2 + 2.9), 0.09, FLOOR_H, 0.09), until: -0.6 });
      }
      [1.15, 2.25].forEach((y) => add('scafrail', box, mats.scaf, { ...E(0, -0.6, f, 0, y, s * (D / 2 + 2.9), W + 2, 0.07, 0.07), until: -0.6 }));
      add('scafdeck', box, mats.timber, { ...E(0, -0.6, f, 0, 1.15, s * (D / 2 + 2.45), W + 2, 0.06, 0.9), until: -0.6 });
    });

    // stage 1 and 2: the two long facades
    [1, -1].forEach((s) => {
      SEGMENTS.forEach((sg, si) => {
        if (sg.t === 'pier') {
          add('pier', uvBox(4, FLOOR_H, 2), mats.ochre, E(1, -0.1, f, sg.xc, FLOOR_H / 2, s * (D / 2 + 0.2), sg.w, FLOOR_H, 2), CAST);
          winAt(sg.xc, s, D / 2 + 1.2, si);
          [-1, 1].forEach((e) => add('rib', box, mats.ochreDark, E(1, -0.2, f, sg.xc + e * 1.55, FLOOR_H / 2, s * (D / 2 + 1.22), 0.16, FLOOR_H, 0.08)));
        } else if (sg.t === 'bay') {
          add('baywall', uvBox(7.5, FLOOR_H, 0.4), mats.creamDark, E(1, -0.2, f, sg.xc, FLOOR_H / 2, s * (D / 2 - 1.9), sg.w, FLOOR_H, 0.4), CAST);
          const dw = sg.w - 1.9;
          if (f > 0) {
            const di = (f + id + (s > 0 ? 1 : 0)) % 2;
            add(`door${di}`, box, mats.interior[4 + di], E(1, -0.4, f, sg.xc, SLAB + BODY / 2 + 0.05, s * (D / 2 - 1.66), dw, BODY - 0.45, 0.06));
            [-1, 0, 1].forEach((k) => add('mull', box, mats.white, E(1, -0.4, f, sg.xc + (k * dw) / 3 - (k ? 0 : 0), SLAB + BODY / 2 + 0.05, s * (D / 2 - 1.62), 0.09, BODY - 0.45, 0.1)));
            add('balcony', uvBox(5.6, 0.3, 2.9), mats.white, E(2, 0, f, sg.xc, 0.15, s * (D / 2 - 0.25), sg.w - 1.8, 0.3, 2.9, 'out', s), CAST);
            add('soffit', box, mats.led, E(2, -0.4, f, sg.xc, 0.02, s * (D / 2 + 1.14), sg.w - 2.4, 0.05, 0.08));
            add('railglass', box, mats.rail, E(2, -0.35, f, sg.xc, 0.3 + 0.52, s * (D / 2 + 1.15), sg.w - 1.8, 1.05, 0.05));
            add('railcap', box, mats.white, E(2, -0.45, f, sg.xc, 0.3 + 1.06, s * (D / 2 + 1.15), sg.w - 1.8, 0.07, 0.12), { cast: true });
            add('ac', box, mats.grey, E(2, -0.5, f, sg.xc + (f % 3 === 0 ? -1 : 1) * (sg.w / 2 - 1.5), 0.3 + 0.28, s * (D / 2 - 1.2), 0.9, 0.56, 0.42), { cast: true });
            if ((f + id + (s > 0 ? 1 : 0)) % 3 === 0) add('pot', ico, mats.leaf, E(2, -0.6, f, sg.xc + ((f + id) % 2 ? 1 : -1) * (sg.w / 2 - 1.9), 0.3 + 0.62, s * (D / 2 + 0.7), 0.5, 0.6, 0.5));
          } else {
            // the entrance: a glass lobby under a white canopy on two slim columns
            add('lobby', box, mats.interior[4], E(1, -0.3, f, sg.xc, 1.55, s * (D / 2 - 1.66), dw, 2.5, 0.06));
            add('canopy', uvBox(5.6, 0.26, 2.8), mats.white, E(2, 0, f, sg.xc, FLOOR_H - 0.45, s * (D / 2 - 0.2), sg.w - 1.8, 0.26, 2.8, 'out', s), CAST);
            [-1, 1].forEach((e) => add('lcol', box, mats.metal, E(2, -0.2, f, sg.xc + e * (sg.w / 2 - 1.2), 1.35, s * (D / 2 + 1.0), 0.18, 2.7, 0.18), { cast: true }));
          }
          [-1, 1].forEach((e) => add('pilaster', uvBox(0.9, FLOOR_H, 2.9), mats.ochre, E(1, 0, f, sg.xc + e * (sg.w / 2 - 0.45), FLOOR_H / 2, s * (D / 2 - 0.25), 0.9, FLOOR_H, 2.9), CAST));
        } else {
          // cream wall: a window stack, or the wing with its balcony and terrace frame
          add(`wall${sg.w}`, uvBox(sg.w, FLOOR_H, 0.7), mats.cream, E(1, -0.2, f, sg.xc, FLOOR_H / 2, s * (D / 2 - 0.35), sg.w, FLOOR_H, 0.7), CAST);
          add('band', box, mats.white, E(2, -0.3, f, sg.xc, FLOOR_H - 0.07, s * (D / 2 + 0.05), sg.w, 0.14, 0.12), { cast: true });
          if (sg.t === 'win') {
            winAt(sg.xc, s, D / 2, si);
          } else {
            const out = sg.xc < 0 ? -1 : 1;
            winAt(sg.xc - out * (sg.w / 2 - 1.2), s, D / 2, si);
            if (!ringFloor && f > 0) {
              const bx = sg.xc + out * 0.85;
              add('wdoor', box, mats.interior[4 + ((f + id) % 2)], E(1, -0.4, f, bx, 1.7, s * (D / 2 + 0.04), 1.5, 2.2, 0.06));
              add('wbal', uvBox(2.2, 0.26, 1.6), mats.white, E(2, 0, f, bx, 0.13, s * (D / 2 + 0.7), 2.2, 0.26, 1.6, 'out', s), CAST);
              add('wrail', box, mats.rail, E(2, -0.35, f, bx, 0.26 + 0.5, s * (D / 2 + 1.46), 2.2, 1.0, 0.05));
              add('wcap', box, mats.white, E(2, -0.45, f, bx, 0.26 + 1.0, s * (D / 2 + 1.46), 2.2, 0.07, 0.12));
            }
            if (sg.ring && ft === 3) {
              // The yellow terrace frame: two storeys, open to the front, a planted terrace inside.
              const rw = sg.w + 3.6;
              const cx = sg.xc + out * 1.7;
              const fz = s * (D / 2);
              add('ringslab', uvBox(6, 1, 5.2), mats.yellow, E(2, 0, f, cx, 0.36, fz, rw, 1, 5.2), CAST);
              add('ringslab', uvBox(6, 1, 5.2), mats.yellow, E(2, -0.3, f, cx, 2 * FLOOR_H - 0.36, fz, rw, 1, 5.2), CAST);
              add('ringled', box, mats.led, E(2, -0.5, f, cx, -0.2, s * (D / 2 + 2.56), rw - 0.2, 0.12, 0.12));
              add('ringled', box, mats.led, E(2, -0.6, f, cx, 2 * FLOOR_H - 0.92, s * (D / 2 + 2.56), rw - 1.8, 0.12, 0.12));
              [-1, 1].forEach((e) => add('ringside', uvBox(0.95, 2 * FLOOR_H - 1.4, 5.2), mats.yellow, E(2, -0.1, f, cx + e * (rw / 2 - 0.475), FLOOR_H, fz, 0.95, 2 * FLOOR_H - 1.4, 5.2), CAST));
              [0, 1].forEach((k) => {
                add('terrace', uvBox(5, 0.22, 3.6), mats.white, E(2, -0.2 - k * 0.3, f + k, cx, 0.8, s * (D / 2 + 0.1), rw - 1.3, 0.22, 3.6, 'out', s), CAST);
                add('railglass', box, mats.rail, E(2, -0.6 - k * 0.3, f + k, cx, 0.94 + 0.52, s * (D / 2 + 1.85), rw - 1.3, 1.0, 0.05));
                add('railcap', box, mats.white, E(2, -0.7 - k * 0.3, f + k, cx, 0.94 + 1.02, s * (D / 2 + 1.85), rw - 1.3, 0.07, 0.12));
                add('planter', box, mats.leafLight, E(2, -0.5 - k * 0.3, f + k, cx, 0.9 + 0.3, s * (D / 2 + 1.35), rw - 2.2, 0.5, 0.8));
                add('shrub', ico, mats.leaf, E(2, -0.6 - k * 0.3, f + k, cx - 0.8 + k * 1.6, 1.0 + 1.0, s * (D / 2 + 0.5), 1.1, 1.15, 1.1));
                add('shrub', ico, mats.leaf, E(2, -0.65 - k * 0.3, f + k, cx + 1.2 - k * 1.2, 1.0 + 0.7, s * (D / 2 + 1.0), 0.8, 0.8, 0.8));
              });
            }
          }
        }
      });
    });

    // the two short ends of the block
    [1, -1].forEach((e) => {
      add('endwall', uvBox(0.7, FLOOR_H, D - 1.4), mats.cream, E(1, -0.2, f, e * (W / 2 - 0.35), FLOOR_H / 2, 0, 0.7, FLOOR_H, D - 1.4), CAST);
      add('endpier', uvBox(1.2, FLOOR_H, 3.6), mats.ochre, E(1, -0.1, f, e * (W / 2), FLOOR_H / 2, 0, 1.2, FLOOR_H, 3.6), CAST);
      [-1, 1].forEach((z) => add('strip', uvBox(0.1, FLOOR_H, 1.0), mats.stoneDark, E(1, -0.25, f, e * (W / 2 + 0.04), FLOOR_H / 2, z * 3.3, 0.1, FLOOR_H, 1.0)));
      const vi = (f + id + (e > 0 ? 1 : 0)) % 4;
      add('xframe', box, mats.white, E(1, -0.3, f, e * (W / 2 + 0.02), 1.95, -5.4, 0.1, 1.55, 1.3), { cast: true });
      add(`xglass${vi}`, box, mats.interior[vi], E(1, -0.35, f, e * (W / 2 + 0.04), 1.95, -5.4, 0.1, 1.33, 1.08));
      if (f > 0) {
        add('xdoor', box, mats.interior[4 + ((f + id) % 2)], E(1, -0.4, f, e * (W / 2 + 0.04), 1.7, 5.4, 0.06, 2.2, 1.5));
        const dir = e * mir;
        add('xbal', uvBox(1.6, 0.26, 2.2), mats.white, E(2, 0, f, e * (W / 2 + 0.7), 0.13, 5.4, 1.6, 0.26, 2.2, 'outx', dir), CAST);
        add('xrail', box, mats.rail, E(2, -0.35, f, e * (W / 2 + 1.46), 0.26 + 0.5, 5.4, 0.05, 1.0, 2.2));
      }
    });
  }
  return { layers: Object.entries(layers).map(([key, l]) => ({ key, ...l })) };
}

// The roof of one block: the white slab, lift core and penthouse, solar panels, pergolas, and green terraces on the pier tops.
function Roof({ mats, mir }) {
  const m = (x) => x * mir;
  const piers = SEGMENTS.filter((s) => s.t === 'pier');
  const bay = SEGMENTS.find((s) => s.t === 'bay');
  return (
    <>
      <mesh geometry={box} material={mats.white} position={[0, 0.22, 0]} scale={[W + 1.2, 0.44, D + 1.2]} castShadow receiveShadow />
      {[1, -1].map((s) => (
        <mesh key={`par${s}`} geometry={box} material={mats.white} position={[0, 0.7, s * (D / 2 + 0.5)]} scale={[W + 1.2, 0.5, 0.2]} castShadow />
      ))}
      {[1, -1].map((s) => (
        <mesh key={`parx${s}`} geometry={box} material={mats.white} position={[s * (W / 2 + 0.5), 0.7, 0]} scale={[0.2, 0.5, D + 1.2]} castShadow />
      ))}
      <mesh geometry={box} material={mats.white} position={[m(-1.5), 2.0, -1.4]} scale={[16, 3.2, 6.2]} castShadow receiveShadow />
      <mesh geometry={box} material={mats.white} position={[m(-6.5), 1.4, 3.0]} scale={[7, 2, 4.4]} castShadow receiveShadow />
      <mesh geometry={box} material={mats.creamDark} position={[m(9), 2.0, -2.4]} scale={[4.4, 3.2, 4.4]} castShadow receiveShadow />
      <mesh geometry={box} material={mats.white} position={[m(9), 3.75, -2.4]} scale={[4.8, 0.3, 4.8]} castShadow />
      {Array.from({ length: 5 }, (_, i) => (
        <mesh key={`sol${i}`} geometry={box} material={mats.solar} position={[m(-8.5 + i * 3.7), 3.78, -1.4]} rotation={[-0.32, 0, 0]} scale={[3.3, 0.07, 3.6]} castShadow />
      ))}
      {Array.from({ length: 3 }, (_, i) => (
        <mesh key={`solb${i}`} geometry={box} material={mats.solar} position={[m(-8.5 + i * 3.6), 3.0, 3.0]} rotation={[-0.32, 0, 0]} scale={[3.2, 0.07, 3.2]} castShadow />
      ))}
      {[-1, 1].map((e) => (
        <group key={`tank${e}`} position={[m(e * 3.4 - 12), 0.45, -5.2]}>
          <mesh geometry={cyl} material={mats.white} position={[0, 0.8, 0]} scale={[1.05, 1.6, 1.05]} castShadow />
          <mesh geometry={cyl} material={mats.grey} position={[0, 1.7, 0]} scale={[1.1, 0.12, 1.1]} />
        </group>
      ))}
      <mesh geometry={box} material={mats.metal} position={[m(9), 6.2, -2.4]} scale={[0.07, 4.6, 0.07]} />
      <mesh geometry={box} material={mats.metal} position={[m(9), 7.6, -2.4]} scale={[1.6, 0.05, 0.05]} />
      <mesh geometry={box} material={mats.metal} position={[m(9), 6.7, -2.4]} scale={[1.0, 0.05, 0.05]} />
      {/* the crown: the piers rise past the roof as open portals, a yellow frame spans the bay between them */}
      {[1, -1].map((s) => (
        <group key={`crown${s}`} position={[0, 0, s * (D / 2 + 0.2)]}>
          {piers.map((p) => (
            <group key={p.xc} position={[m(p.xc), 0, 0]}>
              {[-1, 1].map((e) => (
                <mesh key={e} geometry={box} material={mats.ochre} position={[e * (p.w / 2 - 0.45), 3.1, 0]} scale={[0.9, 6.2, 2]} castShadow receiveShadow />
              ))}
              <mesh geometry={box} material={mats.ochre} position={[0, 6.6, 0]} scale={[p.w, 0.8, 2]} castShadow />
              <mesh geometry={box} material={mats.led} position={[0, 6.14, s * 0.9]} scale={[p.w - 1.8, 0.12, 0.14]} />
            </group>
          ))}
          <mesh geometry={box} material={mats.yellow} position={[m(bay.xc), 4.7, s * 0.3]} scale={[bay.w + 1.2, 0.8, 1.4]} castShadow />
          {[-1, 1].map((e) => (
            <mesh key={e} geometry={box} material={mats.yellow} position={[m(bay.xc + e * 1.9), 2.4, s * 0.3]} scale={[0.7, 4, 1.4]} castShadow />
          ))}
          <mesh geometry={box} material={mats.led} position={[m(bay.xc), 4.24, s * 1.0]} scale={[bay.w + 1.2, 0.12, 0.14]} />
          <mesh geometry={box} material={mats.led} position={[0, 0.34, s * 0.52]} scale={[W + 1.2, 0.14, 0.14]} />
        </group>
      ))}
      {/* pier tops: white cap, green terrace, glass rail */}
      {piers.flatMap((p) =>
        [1, -1].map((s) => (
          <group key={`${p.xc}${s}`} position={[m(p.xc), 0, s * (D / 2)]}>
            <mesh geometry={box} material={mats.white} position={[0, 0.2, 0]} scale={[p.w + 0.7, 0.4, 2.0]} castShadow receiveShadow />
            <mesh geometry={box} material={mats.leafLight} position={[0, 0.5, 0]} scale={[p.w - 0.4, 0.2, 1.4]} />
            <mesh geometry={box} material={mats.rail} position={[0, 0.9, s * 0.98]} scale={[p.w + 0.7, 0.8, 0.05]} />
            <mesh geometry={ico} material={mats.leaf} position={[-0.9, 0.95, 0]} scale={[0.55, 0.55, 0.55]} />
            <mesh geometry={ico} material={mats.leaf} position={[0.9, 0.85, 0]} scale={[0.45, 0.45, 0.45]} />
          </group>
        ))
      )}
      {/* pergolas over the bay: white fins on slim posts */}
      {[1, -1].map((s) => (
        <group key={`per${s}`} position={[m(bay.xc), 0, s * (D / 2 - 2.6)]}>
          {[-1, 1].flatMap((e) => [-1, 1].map((g) => (
            <mesh key={`${e}${g}`} geometry={box} material={mats.white} position={[e * (bay.w / 2 - 0.3), 1.5, g * 2.3]} scale={[0.22, 3.0, 0.22]} castShadow />
          )))}
          {Array.from({ length: 11 }, (_, i) => (
            <mesh key={i} geometry={box} material={mats.white} position={[-bay.w / 2 + 0.4 + (i * (bay.w - 0.8)) / 10, 3.25, 0]} rotation={[0, 0, 0]} scale={[0.26, 0.2, 5.4]} castShadow />
          ))}
          <mesh geometry={box} material={mats.white} position={[0, 3.45, 2.5]} scale={[bay.w, 0.28, 0.3]} castShadow />
          <mesh geometry={box} material={mats.white} position={[0, 3.45, -2.5]} scale={[bay.w, 0.28, 0.3]} castShadow />
        </group>
      ))}
      {/* roof glass edge and a planted terrace at the ends */}
      {[1, -1].map((s) => (
        <mesh key={`edge${s}`} geometry={box} material={mats.rail} position={[0, 1.0, s * (D / 2 + 0.55)]} scale={[W - 10, 0.8, 0.05]} />
      ))}
      {[-1, 1].map((e) => (
        <group key={`tr${e}`} position={[m(e * 11.5), 0, 0]}>
          <mesh geometry={box} material={mats.leafLight} position={[0, 0.5, 0]} scale={[5.4, 0.14, 4]} />
          <mesh geometry={ico} material={mats.leaf} position={[-1, 1.0, 0.5]} scale={[0.7, 0.7, 0.7]} castShadow />
          <mesh geometry={ico} material={mats.leaf} position={[1.2, 0.9, -0.6]} scale={[0.55, 0.55, 0.55]} castShadow />
        </group>
      ))}
    </>
  );
}

function Block({ x, z, floors, mats, state, id, mir }) {
  const { layers } = useMemo(() => planBlock(floors, id, mir, mats), [floors, id, mir, mats]);
  const refs = useRef([]);
  const roof = useRef();
  const rods = useRef();
  const planes = useRef([]);
  const last = useRef(-1);
  const cache = useRef([]);
  const m = useMemo(() => new THREE.Matrix4(), []);
  const pos = useMemo(() => new THREE.Vector3(), []);
  const scl = useMemo(() => new THREE.Vector3(), []);
  const quat = useMemo(() => new THREE.Quaternion(), []);
  const netMats = useMemo(
    () =>
      [0, 1, 2, 3].map(() => {
        const t = mats.netTex.clone();
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.needsUpdate = true;
        return new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: 0.9 });
      }),
    [mats]
  );

  const apply = (build) => {
    const N = stagesOf(build, floors);
    layers.forEach((L, i) => {
      const mesh = refs.current[i];
      if (!mesh) return;
      // Most parts are either not started or already finished, and do not change from one frame to the next.
      // Only the parts whose progress moved are recomputed, and only that slice of the buffer is sent to the graphics card.
      const seen = cache.current[i] || (cache.current[i] = new Float32Array(L.entries.length).fill(-1));
      let lo = Infinity;
      let hi = -1;
      L.entries.forEach((e, k) => {
        let t = ease(clamp01(N[e.stage] + e.lead - e.f));
        if (e.until !== undefined) t *= 1 - ease(clamp01(N[2] + e.until - e.f));
        if (t < 0.0008) t = 0;
        if (t === seen[k]) return;
        seen[k] = t;
        if (t === 0) {
          pos.set(0, -400, 0);
          scl.set(0.0001, 0.0001, 0.0001);
        } else if (e.mode === 'out') {
          pos.set(x + e.px, e.f * FLOOR_H + e.py, z + e.pz - e.dir * (e.sz / 2) * (1 - t));
          scl.set(e.sx, e.sy, Math.max(e.sz * t, 0.0001));
        } else if (e.mode === 'outx') {
          pos.set(x + e.px - e.dir * (e.sx / 2) * (1 - t), e.f * FLOOR_H + e.py, z + e.pz);
          scl.set(Math.max(e.sx * t, 0.0001), e.sy, e.sz);
        } else {
          pos.set(x + e.px, e.f * FLOOR_H + (e.py - e.sy / 2) + (e.sy * t) / 2, z + e.pz);
          scl.set(e.sx, Math.max(e.sy * t, 0.0001), e.sz);
        }
        m.compose(pos, quat, scl);
        mesh.setMatrixAt(k, m);
        if (k < lo) lo = k;
        if (k > hi) hi = k;
      });
      if (hi >= 0) {
        const a = mesh.instanceMatrix;
        a.clearUpdateRanges();
        a.addUpdateRange(lo * 16, (hi - lo + 1) * 16);
        a.needsUpdate = true;
      }
    });

    if (roof.current) {
      const t = ease(clamp01(N[2] - (floors - 0.9)));
      roof.current.visible = t > 0.002;
      roof.current.scale.set(1, Math.max(t, 0.001), 1);
    }

    // rebar stubs on the newest slab, until the structure is topped out
    if (rods.current) {
      const topF = Math.min(N[0], floors);
      const live = N[0] > 0.25 && N[0] < floors + 0.2;
      const yTop = topF * FLOOR_H;
      const pts = [];
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => pts.push([sx * (W / 2 - 0.4), sz * (D / 2 - 0.4)]));
      [-0.5, 0.5].forEach((o) => [1, -1].forEach((s) => pts.push([o * W * 0.8, s * (D / 2 - 0.4)])));
      [1, -1].forEach((s) => pts.push([s * (W / 2 - 0.4), 0]));
      pts.forEach(([px, pz], i) => {
        pos.set(x + px, yTop + 0.9, z + pz);
        scl.set(live ? 0.045 : 0.0001, live ? 1.8 : 0.0001, live ? 0.045 : 0.0001);
        m.compose(pos, quat, scl);
        rods.current.setMatrixAt(i, m);
      });
      rods.current.instanceMatrix.needsUpdate = true;
    }

    // safety netting wraps the floors that are open or still being finished
    const yb = Math.max(0, Math.min(N[2], floors)) * FLOOR_H;
    const yt = Math.max(0, Math.min(N[0], floors)) * FLOOR_H + 1.5;
    const h = yt - yb;
    const show = N[0] > 0.4 && N[2] < floors - 0.25 && h > 1;
    const specs = [
      { rx: 0, px: 0, pz: D / 2 + 3.6, width: W + 6 },
      { rx: Math.PI, px: 0, pz: -(D / 2 + 3.6), width: W + 6 },
      { rx: Math.PI / 2, px: W / 2 + 2.6, pz: 0, width: D + 7 },
      { rx: -Math.PI / 2, px: -(W / 2 + 2.6), pz: 0, width: D + 7 },
    ];
    planes.current.forEach((pl, i) => {
      if (!pl) return;
      pl.visible = show;
      if (!show) return;
      const s = specs[i];
      pl.position.set(x + s.px, yb + h / 2, z + s.pz);
      pl.rotation.set(0, s.rx, 0);
      pl.scale.set(s.width, h, 1);
      const t = netMats[i].map;
      t.repeat.set(s.width / 6.4, h / 6.4);
      t.offset.set(0, (yb / 6.4) % 1);
    });
  };

  useLayoutEffect(() => {
    apply(state.s_build);
    last.current = state.s_build;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layers]);

  useFrame(() => {
    if (Math.abs(state.s_build - last.current) > 0.00008) {
      apply(state.s_build);
      last.current = state.s_build;
    }
  });

  return (
    <group>
      {layers.map((L, i) => (
        <instancedMesh key={L.key} ref={(el) => (refs.current[i] = el)} args={[L.geo, L.mat, L.entries.length]} castShadow={!!L.cast} receiveShadow={!!L.receive} frustumCulled={false} />
      ))}
      <instancedMesh ref={rods} args={[cyl, mats.rebar, 10]} castShadow frustumCulled={false} />
      {netMats.map((mt, i) => (
        <mesh key={i} ref={(el) => (planes.current[i] = el)} geometry={plane} material={mt} visible={false} />
      ))}
      <group ref={roof} position={[x, floors * FLOOR_H, z]}>
        <Roof mats={mats} mir={mir} />
      </group>
    </group>
  );
}

function trussMaterial(mats, color = '#f0b323') {
  const t = mats.trussTex.clone();
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map: t, color, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.55, metalness: 0.3 });
}

// A lattice tower crane. The trolley runs along the jib, the load swings on its cable, and the beacon blinks.
function Crane({ x, z, floors, state, mats }) {
  const g = useRef();
  const jib = useRef();
  const trolley = useRef();
  const cable = useRef();
  const hookGroup = useRef();
  const mastBits = useRef([]);
  const mastPlanes = useMemo(() => [0, 1, 2, 3].map(() => trussMaterial(mats)), [mats]);
  const jibPlanes = useMemo(() => [0, 1, 2].map(() => trussMaterial(mats)), [mats]);
  const lastH = useRef(-1);

  useFrame(() => {
    const b = state.s_build;
    const N = stagesOf(b, floors);
    const H = Math.min(N[0], floors) * FLOOR_H + 13;
    const show = Math.min(smooth(0.004, 0.03, b), 1 - smooth(floors - 2.8, floors - 1.2, N[2]));
    g.current.visible = show > 0.01;
    if (show <= 0.01) return;
    g.current.scale.set(show, show, show);
    if (Math.abs(H - lastH.current) > 0.02) {
      lastH.current = H;
      mastBits.current.forEach((o) => {
        if (!o) return;
        o.scale.y = H;
        o.position.y = H / 2;
      });
      mastPlanes.forEach((mt) => mt.map.repeat.set(1, H / 1.4));
      jib.current.position.y = H;
    }
    const t = state.reduced ? 0 : performance.now() / 1000;
    jib.current.rotation.y = 0.5 + b * 5 + t * 0.07;
    trolley.current.position.x = 15 + Math.sin(t * 0.22) * 6;
    const len = 7 + (1 + Math.sin(t * 0.37)) * 3.4;
    cable.current.scale.y = len;
    cable.current.position.y = -0.55 - len / 2;
    hookGroup.current.position.y = -0.55 - len;
    hookGroup.current.rotation.z = Math.sin(t * 0.9) * 0.025;
    mats.beacon.emissiveIntensity = 1.2 + Math.sin(t * 4) * 1.2;
  });

  const post = (sx, sz, i) => (
    <mesh key={`p${i}`} ref={(el) => (mastBits.current[i] = el)} geometry={box} material={mats.crane} position={[sx * 0.7, 6, sz * 0.7]} scale={[0.13, 12, 0.13]} castShadow />
  );
  return (
    <group ref={g} position={[x, 0, z]}>
      {[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sz], i) => post(sx, sz, i))}
      <mesh ref={(el) => (mastBits.current[4] = el)} geometry={plane} material={mastPlanes[0]} position={[0, 6, 0.7]} scale={[1.4, 12, 1]} />
      <mesh ref={(el) => (mastBits.current[5] = el)} geometry={plane} material={mastPlanes[1]} position={[0, 6, -0.7]} scale={[1.4, 12, 1]} />
      <mesh ref={(el) => (mastBits.current[6] = el)} geometry={plane} material={mastPlanes[2]} position={[0.7, 6, 0]} rotation={[0, Math.PI / 2, 0]} scale={[1.4, 12, 1]} />
      <mesh ref={(el) => (mastBits.current[7] = el)} geometry={plane} material={mastPlanes[3]} position={[-0.7, 6, 0]} rotation={[0, Math.PI / 2, 0]} scale={[1.4, 12, 1]} />
      <group ref={jib} position={[0, 12, 0]}>
        <mesh geometry={box} material={mats.crane} position={[12, 1.05, 0]} scale={[25, 0.12, 0.12]} castShadow />
        <mesh geometry={box} material={mats.crane} position={[12, -0.1, 0.6]} scale={[25, 0.12, 0.12]} castShadow />
        <mesh geometry={box} material={mats.crane} position={[12, -0.1, -0.6]} scale={[25, 0.12, 0.12]} castShadow />
        <mesh geometry={plane} material={jibPlanes[0]} position={[12, 0.5, 0.6]} scale={[25, 1.1, 1]} onUpdate={() => jibPlanes[0].map.repeat.set(25 / 1.1, 1)} />
        <mesh geometry={plane} material={jibPlanes[1]} position={[12, 0.5, -0.6]} scale={[25, 1.1, 1]} onUpdate={() => jibPlanes[1].map.repeat.set(25 / 1.1, 1)} />
        <mesh geometry={box} material={mats.crane} position={[-4.5, 0.5, 0]} scale={[9, 0.12, 0.12]} castShadow />
        <mesh geometry={plane} material={jibPlanes[2]} position={[-4.5, 0.5, 0.5]} scale={[9, 1.1, 1]} onUpdate={() => jibPlanes[2].map.repeat.set(9 / 1.1, 1)} />
        {[0, 1, 2].map((i) => (
          <mesh key={i} geometry={box} material={mats.weight} position={[-7.6 + i * 1.2, 0.05, 0]} scale={[1.1, 1.2, 1.5]} castShadow />
        ))}
        <mesh geometry={box} material={mats.cabin} position={[1.4, -0.9, 0.9]} scale={[1.7, 1.5, 1.6]} castShadow />
        <mesh geometry={box} material={mats.interior[4]} position={[2.26, -0.85, 0.9]} scale={[0.04, 0.9, 1.2]} />
        <mesh geometry={box} material={mats.crane} position={[0, 3.2, 0]} scale={[0.22, 4.6, 0.22]} castShadow />
        <mesh geometry={box} material={mats.steel} position={[11, 3.2, 0]} rotation={[0, 0, -0.2018]} scale={[22.5, 0.05, 0.05]} />
        <mesh geometry={box} material={mats.steel} position={[-4, 3.2, 0]} rotation={[0, 0, 0.5126]} scale={[9.2, 0.05, 0.05]} />
        <mesh geometry={ico} material={mats.beacon} position={[0, 5.65, 0]} scale={[0.26, 0.26, 0.26]} />
        <group ref={trolley} position={[15, 0, 0]}>
          <mesh geometry={box} material={mats.steel} position={[0, -0.35, 0]} scale={[1.1, 0.45, 1.5]} castShadow />
          <mesh ref={cable} geometry={cyl} material={mats.steel} position={[0, -4, 0]} scale={[0.03, 7, 0.03]} />
          <group ref={hookGroup} position={[0, -7.5, 0]}>
            <mesh geometry={box} material={mats.steel} scale={[0.55, 0.7, 0.55]} castShadow />
            {[[-0.9, 0.4], [0.9, 0.4]].map(([sx, sy], i) => (
              <mesh key={i} geometry={box} material={mats.steel} position={[sx * 0.5, -0.9, 0]} rotation={[0, 0, sx > 0 ? 0.62 : -0.62]} scale={[0.03, 1.5, 0.03]} />
            ))}
            <mesh geometry={box} material={mats.timber} position={[0, -2.2, 0]} scale={[2.6, 1.4, 1.2]} castShadow />
          </group>
        </group>
      </group>
    </group>
  );
}

function Palm({ mats, h = 7, lean = 0.06, yaw = 0 }) {
  return (
    <group rotation={[0, yaw, 0]}>
      <mesh geometry={trunkGeo} material={mats.trunk} position={[Math.sin(lean) * h * 0.5, h / 2, 0]} rotation={[0, 0, -lean]} scale={[1, h, 1]} castShadow />
      <group position={[Math.sin(lean) * h, h, 0]}>
        {Array.from({ length: 9 }, (_, i) => (
          <group key={i} rotation={[0, (i / 9) * Math.PI * 2 + 0.3, 0]}>
            <mesh geometry={frondGeo} material={mats.frond} rotation={[0.42 + (i % 3) * 0.22, 0, 0]} scale={[1, 0.16, 0.82 + (i % 2) * 0.16]} castShadow />
          </group>
        ))}
        <mesh geometry={ico} material={mats.trunk} position={[0, -0.1, 0]} scale={[0.32, 0.3, 0.32]} />
      </group>
    </group>
  );
}

const PALMS = [
  [-44, 15, 7.4], [-36, 14.5, 6.6], [-27, 15, 7.8], [-18, 14.6, 6.8], [-10.5, 15, 7.2], [10.5, 15, 7.4], [18, 14.6, 6.6], [27, 15, 7.8], [36, 14.5, 6.8], [44, 15, 7.2],
  [-6.4, 7.5, 6.2], [6.4, 7.5, 6.4], [-6.4, -9, 6.6], [6.4, -9, 6.2],
];
const TREES = [
  [-48, -24, 3.2], [-34, -26, 3.8], [-20, -25, 3.4], [-6, -27, 3.6], [8, -26, 3.2], [22, -25, 3.8], [36, -26, 3.4], [48, -23, 3.2],
  [-49, 4, 3.0], [-49, -9, 3.4], [49, 3, 3.2], [49, -10, 3.0],
];

// The ground the blocks stand on: a stone plinth, then once the building is finished the lawn, the paved courtyard and its pool, palms and hedges.
function Site({ mats, floors, state }) {
  const plinth = useRef();
  const catcher = useRef();
  const lawn = useRef();
  const sprouts = useRef([]);
  const hedge = useRef();
  const bloom = useRef();
  const hedges = useMemo(() => {
    const r = rng(33);
    const out = [];
    for (let x = -46; x <= 46; x += 4.6) if (Math.abs(x) > 5.5) out.push([x + (r() - 0.5) * 0.6, 17.4 + (r() - 0.5) * 0.4]);
    for (let x = -46; x <= 46; x += 5.2) if (Math.abs(x) > 8) out.push([x + (r() - 0.5) * 0.8, 21.6 + (r() - 0.5) * 0.4]);
    return out;
  }, []);
  const flowers = useMemo(() => {
    const r = rng(8);
    const cols = ['#e2334f', '#f2c623', '#f5f0e6', '#e86aa6'];
    return Array.from({ length: 150 }, () => ({ x: (r() - 0.5) * 92, z: 16.6 + r() * 6.6, c: cols[(r() * 4) | 0], s: 0.14 + r() * 0.1 }));
  }, []);
  const lamps = useMemo(() => [-40, -28, -16, 16, 28, 40].map((x) => [x, 18.6]), []);
  const arches = [[-32, 11.8], [-14, 11.8], [14, 11.8], [32, 11.8]];
  const sproutList = useMemo(() => [
    ...PALMS.map(([x, z, h], i) => ({ k: 'palm', x, z, h, i })),
    ...TREES.map(([x, z, s], i) => ({ k: 'tree', x, z, s, i })),
    ...arches.map(([x, z], i) => ({ k: 'arch', x, z, i })),
    ...lamps.map(([x, z], i) => ({ k: 'lamp', x, z, i })),
  ], [lamps]);

  useLayoutEffect(() => {
    const mesh = hedge.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    hedges.forEach(([x, z], i) => {
      m.compose(new THREE.Vector3(x, 0.5 + 0.42, z), new THREE.Quaternion(), new THREE.Vector3(4.1, 0.84, 1.05));
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    const bm = bloom.current;
    const c = new THREE.Color();
    flowers.forEach((f, i) => {
      m.compose(new THREE.Vector3(f.x, 0.5 + 0.18, f.z), new THREE.Quaternion(), new THREE.Vector3(f.s, f.s, f.s));
      bm.setMatrixAt(i, m);
      bm.setColorAt(i, c.set(f.c));
    });
    bm.instanceMatrix.needsUpdate = true;
    bm.instanceColor.needsUpdate = true;
  }, [hedges, flowers]);

  useFrame(() => {
    const b = state.s_build;
    const t = ease(clamp01(b / 0.04));
    const on = t > 0.002;
    // nothing of the site shows until the work begins: the opening page is the words alone
    plinth.current.visible = on;
    catcher.current.visible = on;
    if (on) plinth.current.scale.setScalar(Math.max(t, 0.001));
    const N2 = stagesOf(b, floors)[2];
    const land = ease(clamp01((N2 - (floors - 1.4)) / 1.8));
    lawn.current.visible = land > 0.002;
    lawn.current.scale.set(Math.max(land, 0.001), 1, Math.max(land, 0.001));
    sprouts.current.forEach((g, i) => {
      if (!g) return;
      const k = ease(clamp01(land * 1.5 - (i / sproutList.length) * 0.5));
      g.visible = k > 0.002;
      g.scale.setScalar(Math.max(k, 0.001));
    });
  });

  const poolW = 9;
  return (
    <group>
      <group ref={plinth}>
        <mesh geometry={box} material={mats.stone} position={[0, 0.25, 0]} scale={[102, 0.5, 62]} receiveShadow castShadow />
        <mesh geometry={box} material={mats.soil} position={[0, 0.505, 0]} scale={[100, 0.02, 60]} receiveShadow />
      </group>

      <group ref={lawn}>
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.53, 0]} receiveShadow>
          <planeGeometry args={[100, 60]} />
          <primitive object={mats.grass} attach="material" />
        </mesh>
        {/* front road-side paving and the central courtyard walk */}
        <mesh geometry={box} material={mats.paver} position={[0, 0.55, 19.4]} scale={[100, 0.05, 2.6]} receiveShadow />
        <mesh geometry={box} material={mats.paver} position={[0, 0.55, 3]} scale={[GAP + 0.4, 0.05, 36]} receiveShadow />
        <mesh geometry={box} material={mats.paver} position={[0, 0.555, -19]} scale={[GAP + 6, 0.05, 12]} receiveShadow />
        {/* the pool */}
        <mesh geometry={box} material={mats.stone} position={[0, 0.62, -1.5]} scale={[poolW + 1.6, 0.2, 9.6]} castShadow receiveShadow />
        <mesh geometry={box} material={mats.water} position={[0, 0.73, -1.5]} scale={[poolW, 0.08, 8]} />
        {[0, 1, 2].map((i) => (
          <mesh key={i} geometry={box} material={mats.stoneDark} position={[0, 0.6 - i * 0.04, 6 + i * 0.7]} scale={[poolW + 3 + i * 1.4, 0.12, 0.8]} receiveShadow />
        ))}
        {/* the compound wall at the front, with the gate between two pillars */}
        {[-1, 1].map((e) => (
          <mesh key={`wall${e}`} geometry={box} material={mats.cream} position={[e * 29.5, 1.05, 26.5]} scale={[47, 1.1, 0.5]} castShadow receiveShadow />
        ))}
        {[-6, 6, -15, 15, -29.5, 29.5, -43, 43].map((x) => (
          <group key={`pil${x}`} position={[x, 0, 26.5]}>
            <mesh geometry={box} material={mats.ochre} position={[0, 1.15, 0]} scale={[0.9, 2.2, 0.9]} castShadow />
            <mesh geometry={box} material={mats.white} position={[0, 2.3, 0]} scale={[1.15, 0.2, 1.15]} />
          </group>
        ))}
        {/* a few cars on the drive */}
        {[[-2.2, 13, 'carA'], [2.2, 18.5, 'carB'], [-2.2, 22, 'carC'], [2.2, 9.5, 'carC']].map(([x, z, c]) => (
          <group key={`${x}${z}`} position={[x, 0.82, z]}>
            <mesh geometry={box} material={mats[c]} position={[0, 0, 0]} scale={[1.9, 0.7, 4.2]} castShadow />
            <mesh geometry={box} material={mats.interior[4]} position={[0, 0.55, -0.1]} scale={[1.7, 0.55, 2.2]} castShadow />
          </group>
        ))}
        {/* the pavilion at the end of the courtyard */}
        {[-1, 1].map((e) => (
          <mesh key={e} geometry={box} material={mats.yellow} position={[e * 3.4, 2.4, -17]} scale={[0.4, 3.8, 0.4]} castShadow />
        ))}
        <mesh geometry={box} material={mats.yellow} position={[0, 4.5, -17]} scale={[7.6, 0.4, 1.2]} castShadow />
        <mesh geometry={box} material={mats.white} position={[0, 3.9, -17]} scale={[7, 0.12, 0.5]} />
        <instancedMesh ref={hedge} args={[box, mats.leaf, hedges.length]} castShadow receiveShadow frustumCulled={false} />
        <instancedMesh ref={bloom} args={[ico, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 }), flowers.length]} frustumCulled={false} />
      </group>

      {sproutList.map((s, i) => (
        <group key={`${s.k}${s.i}`} ref={(el) => (sprouts.current[i] = el)} position={[s.x, 0.54, s.z]} visible={false}>
          {s.k === 'palm' && <Palm mats={mats} h={s.h} lean={0.05 + (s.i % 3) * 0.03} yaw={s.i * 1.3} />}
          {s.k === 'tree' && (
            <>
              <mesh geometry={cyl} material={mats.trunk} position={[0, s.s * 0.9, 0]} scale={[0.22, s.s * 1.8, 0.22]} castShadow />
              <mesh geometry={leafGeo} material={mats.leaf} position={[0, s.s * 2.2, 0]} scale={[s.s * 0.8, s.s * 0.68, s.s * 0.8]} castShadow />
              <mesh geometry={leafGeo} material={mats.leafLight} position={[s.s * 0.55, s.s * 1.85, 0.4]} scale={[s.s * 0.55, s.s * 0.46, s.s * 0.55]} castShadow />
              <mesh geometry={leafGeo} material={mats.leaf} position={[-s.s * 0.55, s.s * 1.8, -0.2]} scale={[s.s * 0.5, s.s * 0.42, s.s * 0.5]} castShadow />
              <mesh geometry={leafGeo} material={mats.leafLight} position={[-s.s * 0.1, s.s * 2.75, 0.2]} scale={[s.s * 0.45, s.s * 0.4, s.s * 0.45]} castShadow />
            </>
          )}
          {s.k === 'arch' && (
            <>
              {[-1, 1].map((e) => (
                <mesh key={e} geometry={box} material={mats.white} position={[e * 1.9, 2.1, 0]} scale={[0.5, 4.2, 0.6]} castShadow />
              ))}
              <mesh geometry={box} material={mats.white} position={[0, 4.35, 0]} scale={[4.3, 0.5, 0.7]} castShadow />
            </>
          )}
          {s.k === 'lamp' && (
            <>
              <mesh geometry={cyl} material={mats.metal} position={[0, 1.6, 0]} scale={[0.07, 3.2, 0.07]} castShadow />
              <mesh geometry={ico} material={mats.lamp} position={[0, 3.3, 0]} scale={[0.26, 0.26, 0.26]} />
            </>
          )}
        </group>
      ))}

      <mesh ref={catcher} rotation-x={-Math.PI / 2} position={[0, 0.004, 0]} receiveShadow visible={false}>
        <planeGeometry args={[340, 340]} />
        <shadowMaterial transparent opacity={0.2} />
      </mesh>
    </group>
  );
}

export function BuildModel({ state, floors = 14 }) {
  const mats = useBuildMaterials();
  state.mats = mats;
  const cx = W / 2 + GAP / 2;
  useFrame(() => {
    const lit = THREE.MathUtils.smoothstep(state.s_dusk, 0.22, 0.88);
    NIGHT.value = lit;
    mats.led.emissiveIntensity = lit * 2.6;
    // At night the railing glass gives way so the lit rooms show through.
    mats.rail.opacity = THREE.MathUtils.lerp(0.5, 0.26, smooth(0.25, 0.85, state.s_dusk));
  });
  return (
    <group>
      <Site mats={mats} floors={floors} state={state} />
      <Block id={0} mir={1} x={-cx} z={0} floors={floors} mats={mats} state={state} />
      <Block id={1} mir={-1} x={cx} z={0} floors={floors} mats={mats} state={state} />
      <Crane x={0} z={-2} floors={floors} state={state} mats={mats} />
    </group>
  );
}
