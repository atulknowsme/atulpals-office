/* The drawing kit: renderer, scene, and helpers that every object is made with. */
import * as T from 'three';

/** Keeps mixed rows such as [1, 'red'] typed cell by cell. */
export const rows = <const R extends readonly (readonly unknown[])[]>(r: R): R => r;
export type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;
export type Kit = ReturnType<typeof createKit>;

export function createKit(cv: HTMLCanvasElement) {
  const R = new T.WebGLRenderer({ canvas: cv, antialias: true });
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;
  R.shadowMap.autoUpdate = false;
  R.toneMapping = T.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.2;
  const S = new T.Scene();
  S.background = new T.Color('#0d2a24');
  const mat = (c: string, r = 0.7, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  /** Everything that can be clicked */
  const hot: T.Group[] = [];
  const group = (k: string | null, x: number, y: number, z: number) => {
    const g = new T.Group();
    g.position.set(x, y, z);
    g.userData.k = k;
    S.add(g);
    if (k) hot.push(g);
    return g;
  };
  const add = (g: T.Object3D, geo: T.BufferGeometry, m: string | T.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const o = new T.Mesh(geo, typeof m === 'string' ? mat(m) : m);
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, rz);
    o.castShadow = o.receiveShadow = true;
    g.add(o);
    return o;
  };
  // Box with softened edges: real objects catch light on their corners
  const box = (w: number, h: number, d: number, q?: number) => {
      const n = 5,
        e = q ?? Math.min(0.035, Math.min(w, h, d) * 0.22),
        g = new T.BoxGeometry(1, 1, 1, n, n, n).toNonIndexed(),
        p = g.attributes.position,
        m = g.attributes.normal,
        uv = g.attributes.uv,
        H = [w / 2, h / 2, d / 2],
        v = new T.Vector3(),
        per = p.count / 6;
      for (let i = 0; i < p.count; i++) {
        const s = [p.getX(i), p.getY(i), p.getZ(i)];
        v.fromArray(s.map(a => a - (Math.sign(a) * 0.5) / n)).normalize();
        const q3 = s.map((a, k) => Math.sign(a) * (H[k] - e) + v.getComponent(k) * e);
        p.setXYZ(i, q3[0], q3[1], q3[2]);
        m.setXYZ(i, v.x, v.y, v.z);
        const f = Math.floor(i / per),
          [x, y, z] = [q3[0] / w, q3[1] / h, q3[2] / d];
        uv.setXY(i, 0.5 + (f === 0 ? -z : f === 1 ? z : f === 5 ? -x : x), 0.5 + (f === 2 ? -z : f === 3 ? z : y));
      }
      return g;
    },
    cyl = (a: number, b: number, h: number, n = 32) => new T.CylinderGeometry(a, b, h, n),
    sph = (r: number) => new T.SphereGeometry(r, 28, 20);
  const tex = (w: number, h: number, f: Draw) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    f(c.getContext('2d')!, w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const pic = (t: T.Texture, o: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ map: t, roughness: 0.9, ...o });

  // Something for metal, glass and varnish to reflect: a warm lamp and a cold window
  const environment = (() => {
    const E = new T.Scene(),
      pm = new T.PMREMGenerator(R),
      q = (c: string, k: number, w: number, h: number, x: number, y: number, z: number) => {
        const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide }));
        m.position.set(x, y, z);
        m.lookAt(0, 0, 0);
        E.add(m);
      };
    E.background = new T.Color('#14100d');
    q('#ffc27a', 9, 2.4, 1.6, -4, 4, 2);
    q('#8fc4ea', 4, 3, 4, 6, 3, -2);
    q('#8fc4ea', 1.2, 5, 3, 2, 4, 7);
    q('#4a2413', 1, 12, 12, 0, -5, 0);
    const t = pm.fromScene(E, 0.03).texture;
    pm.dispose();
    return t;
  })();
  S.environment = environment;
  const speck = (rep: number, soft = 0) => {
    const t = tex(256, 256, (c, w, h) => {
      const d = c.createImageData(w, h);
      for (let i = 0; i < d.data.length; i += 4) {
        const v = 128 + (Math.random() - 0.5) * 190;
        d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
        d.data[i + 3] = 255;
      }
      c.putImageData(d, 0, 0);
      if (soft) {
        c.filter = `blur(${soft}px)`;
        c.drawImage(c.canvas, 0, 0);
      }
    });
    t.colorSpace = T.NoColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(rep, rep);
    return t;
  };
  const grit = speck(3),
    plaster = speck(14, 1);

  return { T, R, S, mat, hot, group, add, box, cyl, sph, tex, pic, environment, grit, plaster };
}
