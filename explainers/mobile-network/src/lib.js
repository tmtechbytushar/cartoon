import * as T from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export { T };

// Two-tap hardware PCF: soft enough at this scale, and much cheaper in software GL.
const c = T.ShaderChunk.shadowmap_pars_fragment;
T.ShaderChunk.shadowmap_pars_fragment = c.replace(/shadow = \(\s*texture\( shadowMap, vec3\( shadowCoord\.xy \+ vogelDiskSample\( 0, 5, phi \)[\s\S]*?\) \* 0\.2;/,
  'shadow = 0.5 * ( texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) + texture( shadowMap, vec3( shadowCoord.xy - vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) );');

export const COL = { amber: '#ffab24', mint: '#4fe3cf', coral: '#ff7a5c', ink: '#0d1b2a', white: '#fdf6ea' };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const ease = (t) => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); };
export const back = (a, b, x) => { const t = clamp((x - a) / (b - a)) - 1; return 1 + 2.2 * t * t * t + 1.2 * t * t; };
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const V = (x, y, z) => new T.Vector3(x, y, z);

const flat = (g) => (g.index ? g.toNonIndexed() : g);
const G = {
  box: flat(new T.BoxGeometry(1, 1, 1)), plane: flat(new T.PlaneGeometry(1, 1)),
  cyl: flat(new T.CylinderGeometry(1, 1, 1, 14)), cyl6: flat(new T.CylinderGeometry(1, 1, 1, 6)), cyl24: flat(new T.CylinderGeometry(1, 1, 1, 32)),
  cone: flat(new T.ConeGeometry(1, 1, 10)), sph: flat(new T.SphereGeometry(1, 18, 12)), ico: flat(new T.IcosahedronGeometry(1, 1)),
  dish: flat(new T.SphereGeometry(1, 20, 6, 0, Math.PI * 2, 0, 0.9)),
};
const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3(), col = new T.Color();

// Collects thousands of coloured primitives into a single mesh.
export class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; }
  geo(g, mat, color, ao = 1) {
    g = flat(g); const P = g.attributes.position, N = g.attributes.normal; nm.getNormalMatrix(mat); col.set(color);
    let lo = 1e9, hi = -1e9; if (ao < 1) { g.computeBoundingBox(); lo = g.boundingBox.min.y; hi = g.boundingBox.max.y; }
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); const k = ao < 1 ? lerp(ao, 1, (v.y - lo) / (hi - lo || 1)) : 1;
      v.applyMatrix4(mat); this.p.push(v.x, v.y, v.z); n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(n.x, n.y, n.z);
      this.c.push(col.r * k, col.g * k, col.b * k);
    }
    return this;
  }
  add(name, x, y, z, sx, sy, sz, color, rx = 0, ry = 0, rz = 0, ao = 1) { m4.compose(new T.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), new T.Vector3(sx, sy, sz)); return this.geo(G[name], m4, color, ao); }
  // y is the underside of the box
  box(x, y, z, w, h, d, color, ry = 0, ao = 1) { return this.add('box', x, y + h / 2, z, w, h, d, color, 0, ry, 0, ao); }
  rbox(x, y, z, w, h, d, r, color, rx = 0, ry = 0, rz = 0) { m4.compose(new T.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), new T.Vector3(1, 1, 1)); return this.geo(new RoundedBoxGeometry(w, h, d, 3, r), m4, color); }
  rod(a, b, r, color, g = 'cyl6') { const d = b.clone().sub(a), L = d.length(); m4.compose(a.clone().add(b).multiplyScalar(0.5), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), new T.Vector3(r, L, r)); return this.geo(G[g], m4, color); }
  tube(pts, r, color, seg = 40, rad = 8) { return this.geo(new T.TubeGeometry(new T.CatmullRomCurve3(pts), seg, r, rad), new T.Matrix4(), color); }
  geometry(smooth) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); return smooth ? mergeVertices(g) : g; }
  mesh(mat = LIT, cast = true) { const m = new T.Mesh(this.geometry(), mat); m.castShadow = m.receiveShadow = cast; return m; }
}
export const LIT = new T.MeshLambertMaterial({ vertexColors: true });
export const SHINY = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.15 });
export const GLOW = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
export const glow = (color, o = 1, add = true) => new T.MeshBasicMaterial({ color, transparent: true, opacity: o, depthWrite: false, toneMapped: false, blending: add ? T.AdditiveBlending : T.NormalBlending, side: T.DoubleSide, fog: false });

// Expanding radio wavefront: bright at the grazing rim, almost clear in the middle.
export function waveMat(color) {
  return new T.ShaderMaterial({
    uniforms: { c: { value: new T.Color(color === COL.amber ? '#ff951c' : color) }, a: { value: 1 }, floorY: { value: 0 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: 'varying vec3 vN,vV,vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: 'varying vec3 vN,vV,vW;uniform vec3 c;uniform float a,floorY;void main(){float f=1.-abs(dot(normalize(vN),normalize(vV)));float g=smoothstep(.55,0.,vW.y-floorY);float k=.012+.8*pow(f,7.)+.06*pow(f,2.)+.34*g*g*g;gl_FragColor=vec4(c*k*a,1.);\n#include <colorspace_fragment>\n}',
  });
}
const waveGeo = new T.SphereGeometry(1, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2 + 0.0), waveFull = new T.SphereGeometry(1, 64, 40);
export class Waves {
  constructor(scene, color, count = 5, full = true) { this.m = []; for (let i = 0; i < count; i++) { const m = new T.Mesh(full ? waveFull : waveGeo, waveMat(color)); m.visible = false; m.renderOrder = 5; scene.add(m); this.m.push(m); } }
  // wavefronts leave `pos` every `period` seconds starting at t0
  set(t, pos, { t0 = 0, t1 = 1e9, speed = 12, period = 1.1, max = 50, a = 1, floor = 0.05 }) {
    const N = this.m.length, k0 = Math.floor((t - t0) / period);
    this.m.forEach((m, i) => { const k = k0 - i, r = (t - t0 - k * period) * speed; m.visible = k >= 0 && t0 + k * period < t1 && r < max && r > 0 && a > 0.01; if (m.visible) { m.position.copy(pos); m.scale.setScalar(r); m.material.uniforms.a.value = a * Math.pow(1 - r / max, 1.3); m.material.uniforms.floorY.value = floor; } });
  }
  hide() { this.m.forEach((m) => (m.visible = false)); }
}
// Tube with light pulses running along it.
export function pulseTube(curve, r, color, { seg = 200, rad = 8, base = 0.12 } = {}) {
  const mat = new T.ShaderMaterial({
    uniforms: { c: { value: new T.Color(color) }, off: { value: 0 }, n: { value: 6 }, a: { value: 1 }, base: { value: base }, head: { value: 2 }, tail: { value: -1 }, w: { value: 0.16 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'varying float u;void main(){u=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying float u;uniform vec3 c;uniform float off,n,a,base,head,tail,w;void main(){float f=fract(u*n-off);float p=smoothstep(1.-w*2.5,1.-w*.2,f)*smoothstep(1.,1.-w*.18,f);float on=step(u,head)*step(tail,u);gl_FragColor=vec4((c*(base+p*1.15)+vec3(1.,.95,.85)*p*p*.18)*a*on,1.);\n#include <colorspace_fragment>\n}',
  });
  const m = new T.Mesh(new T.TubeGeometry(curve, seg, r, rad), mat); m.renderOrder = 6; m.frustumCulled = false; return m;
}
let softTex; export function soft() { if (softTex) return softTex; const k = document.createElement('canvas'); k.width = k.height = 64; const x = k.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2, 'rgba(255,255,255,.55)'); g.addColorStop(0.5, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (softTex = new T.CanvasTexture(k)); }
export function sprite(color, size, o = 1) { const s = new T.Sprite(new T.SpriteMaterial({ map: soft(), color, transparent: true, opacity: o, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, fog: false })); s.scale.setScalar(size); s.renderOrder = 7; return s; }
export function points(list, size) { // [x,y,z,color]
  const g = new T.BufferGeometry(), p = [], c2 = []; for (const [x, y, z, k] of list) { p.push(x, y, z); col.set(k); c2.push(col.r, col.g, col.b); }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c2, 3));
  const m = new T.Points(g, new T.PointsMaterial({ map: soft(), size, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); m.renderOrder = 4; return m;
}
export function canvasTex(w, h, draw) { const k = document.createElement('canvas'); k.width = w; k.height = h; const x = k.getContext('2d'); draw(x, w, h); const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.redraw = (f) => { x.clearRect(0, 0, w, h); f(x, w, h); t.needsUpdate = true; }; return t; }
export function sky(top, mid, low, sunDir, r = 900) {
  const m = new T.Mesh(new T.SphereGeometry(r, 32, 20), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, uniforms: { a: { value: new T.Color(top) }, b: { value: new T.Color(mid) }, c: { value: new T.Color(low) }, s: { value: sunDir.clone().normalize() } },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 a,b,c,s;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){vec3 k=normalize(d);float y=k.y;vec3 o=mix(c,b,smoothstep(-.02,.2,y));o=mix(o,a,smoothstep(.14,.65,y));float g=max(dot(k,s),0.);o+=vec3(1.,.62,.3)*(pow(g,10.)*.3);
    vec2 p=k.xz/(abs(y)+.18)*vec2(1.3,2.6);float q=n(p*1.6)*.55+n(p*3.7+4.)*.3+n(p*8.)*.15;float cl=smoothstep(.52,.8,q)*smoothstep(.02,.16,y);o=mix(o,mix(vec3(1.,.72,.55),vec3(.75,.72,.82),smoothstep(.1,.5,y)),cl*.5);
    o+=vec3(step(.9985,h(floor(k.xz/(y+.3)*260.))))*smoothstep(.4,.8,y)*.35;gl_FragColor=vec4(o,1.);\n#include <colorspace_fragment>\n}`,
  })); m.frustumCulled = false; m.renderOrder = -10; return m;
}
