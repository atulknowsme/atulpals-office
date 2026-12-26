/* Everything in the room that stays put: desk, walls, clues, and how each clue moves. */
import type { Content } from '../content/index.ts';
import { calm } from '../app.ts';
import { lines, t } from '../i18n.ts';
import type { Progress } from '../state.ts';
import type { SpotName } from './camera.ts';
import { rows, type Kit } from './kit.ts';

/** What the objects need to know about this moment. `k` is how far to move toward a target this frame. */
export interface Frame {
  now: number;
  dt: number;
  k: number;
  count: number;
  uv: boolean;
  flash: number;
  at: SpotName | null;
  pulled: number;
  data: Progress;
}

export function buildObjects({ T, S, mat, hot, group, add, box, cyl, sph, tex, pic, grit, plaster }: Kit, content: Content, shapes: string[]) {
  /** Shrinks a line of text until it fits its card. */
  const fit = (c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, family: string, max: number) => {
    do c.font = `${size}px ${family}`;
    while (c.measureText(text).width > max && size-- > 12);
    c.fillText(text, x, y);
  };
  const first = content.name.split(' ')[0]!;

  // Walls and desk
  const env = group(null, 0, 0, 0);
  const paper = tex(512, 512, (c, w, h) => {
    c.fillStyle = '#1f5548';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#2b6858';
    c.lineWidth = 5;
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const x = i * 128 + 64,
          y = j * 128 + 64;
        c.beginPath();
        c.moveTo(x, y - 50);
        c.quadraticCurveTo(x + 52, y, x, y + 50);
        c.quadraticCurveTo(x - 52, y, x, y - 50);
        c.moveTo(x, y - 22);
        c.lineTo(x, y + 22);
        c.stroke();
      }
  });
  paper.wrapS = paper.wrapT = T.RepeatWrapping;
  paper.repeat.set(9, 5);
  add(env, new T.PlaneGeometry(30, 16), pic(paper, { bumpMap: plaster, bumpScale: 1.2, envMapIntensity: 0.25 }), 0, 3, -3);
  const wood = tex(1024, 512, (c, w, h) => {
    c.fillStyle = '#5d2a1c';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 170; i++) {
      c.strokeStyle = `rgba(${i % 2 ? '30,10,5' : '150,80,50'},.16)`;
      c.lineWidth = 1 + (i % 4);
      const y = i * 3.1;
      c.beginPath();
      c.moveTo(0, y);
      c.bezierCurveTo(w * 0.3, y + ((i * 7) % 19) - 9, w * 0.6, y - ((i * 5) % 17) + 8, w, y);
      c.stroke();
    }
  });
  const woodB = wood.clone();
  woodB.colorSpace = T.NoColorSpace;
  add(env, box(16, 0.25, 4.6), pic(wood, { roughness: 0.36, bumpMap: woodB, bumpScale: 1.5, envMapIntensity: 0.8 }), 0, -0.125, 0.2);
  // Panelling behind the desk
  const pw = wood.clone();
  pw.wrapS = pw.wrapT = T.RepeatWrapping;
  pw.rotation = Math.PI / 2;
  pw.repeat.set(0.5, 0.5);
  const panel = pic(pw, { color: '#b98a72', roughness: 0.5, envMapIntensity: 0.6 });
  add(env, box(18, 2.4, 0.05), panel, 0, 0.16, -2.97);
  add(env, box(18, 0.09, 0.15), panel, 0, 1.4, -2.93);
  for (let i = 0; i < 12; i++) add(env, box(1.12, 0.78, 0.05), panel, -7.7 + i * 1.4, 0.86, -2.95);
  add(env, box(2.7, 0.02, 1.25, 0.01), mat('#1d3a31', 0.75), 0.62, 0.008, 1.3); // desk mat
  add(env, box(16, 0.5, 0.12), '#3c1a11', 0, -0.5, 2.45);

  [
    [-1.2, 1.5, 0.2],
    [-1.65, 1.05, -0.25],
    [1.75, 1.75, 0.3]
  ].forEach(([x, z, r], i) => {
    const page = tex(256, 340, (c, w, h) => {
      c.fillStyle = i === 1 ? '#e9d9a8' : '#f1f1ea';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#333';
      c.font = '26px "Special Elite","Tiro Devanagari Hindi",monospace';
      c.fillText([t('draw.statement'), t('draw.who'), t('draw.receipts')][i]!, 22, 46);
      for (let k = 0; k < 9; k++) {
        c.fillStyle = k === 4 && i === 0 ? '#111' : '#9aa';
        c.fillRect(22, 74 + k * 26, 150 + ((k * 47) % 60), k === 4 && i === 0 ? 14 : 5);
      }
    });
    add(env, new T.PlaneGeometry(0.8, 1.06), pic(page), x, 0.006 + i * 0.004, z, -Math.PI / 2, 0, r);
  });
  const mg = group(null, -0.55, 0.05, 1.85);
  add(mg, new T.TorusGeometry(0.24, 0.035, 12, 40), mat('#c9a24a', 0.3, 0.9), 0, 0, 0, Math.PI / 2);
  add(mg, cyl(0.04, 0.05, 0.5), '#1a0d08', 0.36, 0, 0.24, 0, 0.6, Math.PI / 2);
  add(mg, cyl(0.23, 0.23, 0.01), new T.MeshStandardMaterial({ color: '#cfeaf5', transparent: true, opacity: 0.25, roughness: 0.05 }));

  // Evidence board
  const bd = group('board', -1.45, 2.95, -2.86);
  bd.scale.setScalar(0.86);
  add(bd, box(4.3, 2.7, 0.12), '#3c1a11');
  const card = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, f: (c: CanvasRenderingContext2D) => void) => {
    c.save();
    c.translate(x, y);
    c.rotate(r);
    c.shadowColor = '#0008';
    c.shadowBlur = 14;
    c.shadowOffsetY = 6;
    c.fillStyle = '#f3f2ec';
    c.fillRect(-w / 2, -h / 2, w, h);
    c.shadowColor = 'transparent';
    f(c);
    c.restore();
  };
  const bt = tex(1280, 790, (c, w, h) => {
    c.fillStyle = '#b98352';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4200; i++) {
      c.fillStyle = i % 2 ? '#8f5f3855' : '#dcab7755';
      c.fillRect((i * 977) % w, (i * 613) % h, 3, 3);
    }
    card(c, 640, 390, 270, 330, -0.02, c => {
      c.fillStyle = '#1f5548';
      c.fillRect(-115, -145, 230, 220);
      c.fillStyle = '#0a1512';
      c.beginPath();
      c.arc(0, -55, 50, 0, 7);
      c.fill();
      c.beginPath();
      c.ellipse(0, 75, 92, 85, 0, Math.PI, 0);
      c.fill();
      c.fillStyle = '#f3f2ec';
      c.font = '90px "Abril Fatface","Rozha One",serif';
      c.textAlign = 'center';
      c.fillText('?', 0, -25);
      c.fillStyle = '#111';
      fit(c, content.name, 0, 128, 38, '"Abril Fatface","Rozha One",serif', 240);
    });
    rows([
      [215, 180, -0.07, t('draw.slow')],
      [205, 580, 0.06, t('draw.manual')],
      [1065, 185, 0.06, t('draw.broken')],
      [1070, 590, -0.05, t('draw.fixed')]
    ]).forEach(([x, y, r, s], k) =>
      card(c, x, y, 270, 215, r, c => {
        c.fillStyle = ['#2b5d8c', '#8c6a2b', '#8c2b38', '#2f7d62'][k];
        c.fillRect(-115, -88, 230, 120);
        c.strokeStyle = '#fff';
        c.lineWidth = 7;
        c.beginPath();
        if (k === 0) {
          c.arc(0, -28, 38, 0, 7);
          c.moveTo(0, -28);
          c.lineTo(0, -54);
          c.moveTo(0, -28);
          c.lineTo(20, -18);
        } else if (k === 1) {
          for (let i = 0; i < 4; i++) {
            c.moveTo(-70, -66 + i * 25);
            c.lineTo(70 - i * 18, -66 + i * 25);
          }
        } else if (k === 2) {
          c.moveTo(-90, -10);
          c.lineTo(-20, -14);
          c.lineTo(5, -70);
          c.lineTo(35, 10);
          c.lineTo(90, -60);
        } else {
          c.moveTo(-40, -28);
          c.lineTo(-10, 2);
          c.lineTo(48, -62);
        }
        c.stroke();
        c.fillStyle = '#111';
        c.textAlign = 'center';
        fit(c, s, 0, 80, 42, '"Abril Fatface","Rozha One",serif', 240);
      })
    );
  });
  add(bd, new T.PlaneGeometry(4.05, 2.5), pic(bt), 0, 0, 0.065);
  const red = mat('#d3142f', 0.5),
    P = (x: number, y: number) => new T.Vector3((x / 1280 - 0.5) * 4.05, (0.5 - y / 790) * 2.5, 0.13),
    hub = P(640, 235);
  [
    [215, 85],
    [205, 485],
    [1065, 90],
    [1070, 495]
  ].forEach(([x, y]) => {
    const b = P(x, y),
      m = hub.clone().lerp(b, 0.5);
    m.y -= 0.09;
    m.z += 0.06;
    add(bd, new T.TubeGeometry(new T.QuadraticBezierCurve3(hub, m, b), 20, 0.012, 6), red);
    add(bd, sph(0.05), red, b.x, b.y, b.z);
  });
  add(bd, sph(0.06), red, hub.x, hub.y, 0.13);

  // Project shelf: one box per project
  const sh = group('shelf', -5.1, 2.1, -2.55),
    oak = pic(wood, { color: '#e0a987', roughness: 0.5, envMapIntensity: 0.5 }),
    cardb = ['#a9743f', '#8f6236', '#b5854c'].map((k, n) =>
      pic(
        tex(256, 256, (c, w, h) => {
          c.fillStyle = k;
          c.fillRect(0, 0, w, h);
          for (let i = 0; i < 900; i++) {
            c.fillStyle = i % 2 ? '#3a1e0a14' : '#ffe2b014';
            c.fillRect(Math.random() * w, Math.random() * h, 8 + Math.random() * 40, 1);
          }
          const g = c.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, '#2a120455');
          g.addColorStop(0.12, '#2a120400');
          g.addColorStop(0.85, '#2a120400');
          g.addColorStop(1, '#2a120477');
          c.fillStyle = g;
          c.fillRect(0, 0, w, h);
        }),
        { bumpMap: grit, bumpScale: 0.5, envMapIntensity: 0.3 }
      )
    );
  const perRow = Math.max(3, Math.ceil(content.projects.length / 2)),
    W = 2.75,
    bw = Math.min(0.8, (W - 0.2) / perRow - 0.06);
  [0, 1.2, 2.4].forEach(y => add(sh, box(W + 0.1, 0.08, 0.85), oak, 0, y, 0));
  [-1, 1].forEach(s => add(sh, box(0.08, 2.48, 0.85), oak, s * (W / 2 + 0.05), 1.2, 0));
  add(sh, box(W, 2.4, 0.04), '#3f2012', 0, 1.2, -0.4);
  const files = content.projects.map((p, i) => {
    const g = group('p' + i, 0, 0, 0);
    S.remove(g);
    sh.add(g);
    g.position.set(((i % perRow) - (perRow - 1) / 2) * (W / perRow), i < perRow ? 1.24 : 0.04, 0.02);
    add(g, box(bw, 0.82, 0.68), cardb[i % 3], 0, 0.41, 0);
    add(g, box(bw + 0.03, 0.2, 0.72), cardb[(i + 1) % 3], 0, 0.88, 0);
    add(
      g,
      new T.PlaneGeometry(bw * 0.86, 0.56),
      pic(
        tex(300, 220, (c, w, h) => {
          c.fillStyle = '#efe3c2';
          c.fillRect(0, 0, w, h);
          c.strokeStyle = '#7a1631';
          c.lineWidth = 6;
          c.strokeRect(9, 9, w - 18, h - 18);
          c.fillStyle = '#2a2018';
          c.textAlign = 'center';
          c.font = '34px "Special Elite","Tiro Devanagari Hindi",monospace';
          c.fillText(t('shelf.no', { n: i + 1 }), w / 2, 56);
          const ws = p.name.split(' '),
            l = ws.length > 2 ? [ws.slice(0, -1).join(' '), ws.at(-1)!] : ws;
          c.font = `${Math.min(46, 420 / Math.max(...l.map(x => x.length)))}px "Special Elite","Tiro Devanagari Hindi",monospace`;
          l.forEach((word, k) => c.fillText(word, w / 2, 116 + k * 50));
        })
      ),
      0,
      0.47,
      0.345
    );
    add(g, new T.TorusGeometry(0.07, 0.016, 8, 20), mat('#c9a24a', 0.3, 0.9), 0, 0.12, 0.35);
    const seal = new T.Group();
    seal.position.set(bw * 0.27, 0.9, 0.385);
    seal.scale.setScalar(0.72);
    g.add(seal);
    add(seal, cyl(0.11, 0.125, 0.05, 14), mat('#b30f26', 0.3), 0, 0, 0, Math.PI / 2);
    add(seal, box(0.025, 0.3, 0.01), '#b30f26', -0.03, -0.14, -0.01, 0, 0, 0.2);
    add(seal, box(0.025, 0.3, 0.01), '#b30f26', 0.04, -0.14, -0.01, 0, 0, -0.2);
    return { g, seal, out: 0, z: 0.02 };
  });

  // The lower shelf: old ledgers from cases long closed
  let lx = -W / 2 + 0.12;
  [
    ['#5b2a2a', 0.86, 0.17], ['#34483f', 0.94, 0.2], ['#6b5330', 0.8, 0.15], ['#2f3a4d', 0.98, 0.22], ['#4a3140', 0.88, 0.16], ['#6b5330', 0.92, 0.2], ['#34483f', 0.84, 0.18]
  ].forEach(([colour, h, w]) => {
    const wide = w as number, high = h as number;
    lx += wide / 2;
    add(sh, box(wide, high, 0.6), mat(colour as string, 0.7), lx, 0.04 + high / 2, 0);
    [0.18, 0.82].forEach(k => add(sh, box(wide + 0.008, 0.02, 0.61, 0.003), mat('#b8923f', 0.4, 0.7), lx, 0.04 + high * k, 0));
    lx += wide / 2 + 0.012;
  });
  [0, 1, 2].forEach(i => add(sh, box(0.86 - i * 0.08, 0.13, 0.58), mat(['#4a3140', '#6b5330', '#2f3a4d'][i]!, 0.7), 0.82, 0.105 + i * 0.13, 0, 0, i * 0.12 - 0.1));

  // Things a detective would own: a clock on real time, a hat, a mug, a pen, a picture of the cat
  const ck = group(null, 1.5, 4.98, -2.9),
    hands: InstanceType<typeof T.Group>[] = [];
  ck.scale.setScalar(0.8);
  add(ck, cyl(0.55, 0.55, 0.12, 48), panel, 0, 0, 0, Math.PI / 2);
  add(
    ck,
    new T.CircleGeometry(0.47, 48),
    pic(
      tex(256, 256, c => {
        c.fillStyle = '#efe4c4';
        c.fillRect(0, 0, 256, 256);
        c.fillStyle = '#2a2018';
        c.font = '34px "Abril Fatface","Rozha One",serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        for (let i = 1; i < 13; i++) c.fillText(String(i), 128 + Math.sin((i * Math.PI) / 6) * 98, 130 - Math.cos((i * Math.PI) / 6) * 98);
      })
    ),
    0,
    0,
    0.065
  );
  rows([
    [0.045, 0.25, '#1a120c'],
    [0.03, 0.36, '#1a120c'],
    [0.012, 0.4, '#a90f24']
  ]).forEach(([w, l, c], i) => {
    const h = new T.Group();
    h.position.z = 0.075 + i * 0.008;
    ck.add(h);
    add(h, new T.PlaneGeometry(w, l), c, 0, l / 2 - 0.04, 0);
    hands.push(h);
  });
  const felt = mat('#4b3a2b', 0.95),
    ht = group(null, -5.7, 4.55, -2.5);
  ht.rotation.y = 0.4;
  const lathe = (p: [number, number][]) =>
    new T.LatheGeometry(
      p.map(a => new T.Vector2(...a)),
      40
    );
  felt.side = T.DoubleSide;
  add(
    ht,
    lathe([
      [0.3, 0.02],
      [0.5, 0.0],
      [0.62, 0.05],
      [0.61, 0.065],
      [0.5, 0.02],
      [0.33, 0.04],
      [0.31, 0.3],
      [0.26, 0.42],
      [0.12, 0.4],
      [0, 0.36]
    ]),
    felt
  ).scale.x = 1.15;
  add(ht, cyl(0.325, 0.335, 0.08), '#17100b', 0, 0.08, 0).scale.x = 1.15;
  const mu = group(null, -0.95, 0, 0.35),
    enamel = mat('#e8e2d0', 0.25);
  enamel.side = T.DoubleSide;
  add(
    mu,
    lathe([
      [0, 0.01],
      [0.15, 0.01],
      [0.16, 0.03],
      [0.165, 0.36],
      [0.15, 0.36],
      [0.145, 0.05],
      [0, 0.04]
    ]),
    enamel
  );
  add(mu, new T.TorusGeometry(0.09, 0.022, 10, 24), enamel, -0.2, 0.19, 0);
  add(mu, new T.CircleGeometry(0.148, 28), mat('#2a1309', 0.12), 0, 0.31, 0, -Math.PI / 2);
  const pn = group(null, -1.3, 0.035, 1.95);
  pn.rotation.y = 0.5;
  add(pn, cyl(0.026, 0.022, 0.5, 16), mat('#10110f', 0.15), 0, 0, 0, 0, 0, Math.PI / 2);
  add(pn, cyl(0.028, 0.028, 0.03, 16), mat('#c9a24a', 0.3, 0.9), 0, 0, 0, 0, 0, Math.PI / 2);
  add(pn, new T.ConeGeometry(0.018, 0.09, 10), mat('#c9a24a', 0.3, 0.9), 0.29, 0, 0, 0, 0, -Math.PI / 2);
  const fr = group(null, -1.45, 5.05, -2.93);
  add(fr, box(1.05, 1.25, 0.08), panel);
  add(
    fr,
    new T.PlaneGeometry(0.86, 1.06),
    pic(
      tex(260, 320, (c, w, h) => {
        c.fillStyle = '#e4d5ac';
        c.fillRect(0, 0, w, h);
        c.strokeStyle = '#8b7446';
        c.strokeRect(18, 18, w - 36, h - 36);
        c.fillStyle = '#241a12';
        c.beginPath();
        c.ellipse(130, 208, 52, 62, 0, 0, 7);
        c.fill();
        c.beginPath();
        c.arc(130, 122, 38, 0, 7);
        c.fill();
        [[-1], [1]].forEach(([s]) => {
          c.beginPath();
          c.moveTo(130 + s * 36, 116);
          c.lineTo(130 + s * 34, 64);
          c.lineTo(130 + s * 6, 90);
          c.fill();
        });
        c.fillStyle = '#e4d5ac';
        c.beginPath();
        c.arc(116, 120, 5, 0, 7);
        c.arc(144, 120, 5, 0, 7);
        c.fill();
      })
    ),
    0,
    0,
    0.045
  );

  // Writing paper, envelope and ink: the way to contact Atul
  const lt = group('letter', 4.05, 0, 1.05);
  lt.rotation.y = -0.22;
  add(
    lt,
    box(1.0, 0.012, 1.25, 0.004),
    pic(
      tex(320, 400, (c, w, h) => {
        c.fillStyle = '#f1e6c8';
        c.fillRect(0, 0, w, h);
        c.strokeStyle = '#7d93a588';
        for (let i = 0; i < 9; i++) {
          c.beginPath();
          c.moveTo(28, 118 + i * 30);
          c.lineTo(w - 28, 118 + i * 30);
          c.stroke();
        }
        c.fillStyle = '#1f2f5c';
        c.font = '700 44px Caveat,"Kalam",cursive';
        c.fillText(t('draw.dear', { name: first }), 30, 72);
      })
    ),
    0,
    0.012,
    0
  );
  add(
    lt,
    box(0.92, 0.02, 0.58, 0.006),
    pic(
      tex(368, 232, (c, w, h) => {
        c.fillStyle = '#e2cfa0';
        c.fillRect(0, 0, w, h);
        c.strokeStyle = '#a98f5c';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(w / 2, h * 0.6);
        c.lineTo(w, 0);
        c.stroke();
      })
    ),
    -0.72,
    0.03,
    0.28,
    0,
    0.3
  );
  add(lt, cyl(0.075, 0.085, 0.03, 18), mat('#b30f26', 0.3), -0.73, 0.05, 0.3);
  add(lt, cyl(0.13, 0.15, 0.17, 28), new T.MeshStandardMaterial({ color: '#16233f', roughness: 0.08 }), 0.72, 0.09, -0.38);
  add(lt, cyl(0.075, 0.075, 0.07, 24), mat('#c9a24a', 0.3, 0.9), 0.72, 0.205, -0.38);
  const lq = new T.Group();
  lq.position.set(0.12, 0.035, 0.3);
  lq.rotation.y = 0.7;
  lt.add(lq);
  add(lq, cyl(0.027, 0.02, 0.62, 16), mat('#5e1420', 0.2), 0, 0, 0, 0, 0, Math.PI / 2);
  add(lq, new T.ConeGeometry(0.02, 0.1, 10), mat('#c9a24a', 0.3, 0.9), -0.35, 0, 0, 0, 0, Math.PI / 2);

  // Career path in invisible ink
  const ink = new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    map: tex(800, 1000, (c, w) => {
      c.fillStyle = c.strokeStyle = '#d2c2ff';
      c.shadowColor = '#8a5bff';
      c.shadowBlur = 24;
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(110, 80);
      c.lineTo(110, 690);
      c.stroke();
      content.career.forEach(([y, what, where], i) => {
        const Y = 90 + i * 195;
        c.beginPath();
        c.arc(110, Y, 19, 0, 7);
        c.fill();
        c.font = '64px "Abril Fatface","Rozha One",serif';
        c.fillText(y, 165, Y + 20);
        fit(c, what, 325, Y + 4, 40, '"Special Elite","Tiro Devanagari Hindi",monospace', 450);
        fit(c, where, 165, Y + 70, 30, '"Special Elite","Tiro Devanagari Hindi",monospace', 610);
      });
      c.textAlign = 'center';
      c.font = '120px sans-serif';
      c.fillText(shapes.join('  '), w / 2, 940);
    })
  });
  const inkP = new T.Mesh(new T.PlaneGeometry(2.3, 2.87), ink);
  inkP.position.set(1.58, 3.12, -2.95);
  S.add(inkP);

  // Books
  const gilt = mat('#c9a24a', 0.35, 0.8),
    bk = group('books', -4.75, 0, -1.2);
  let bx = -0.95;
  // The four books in the puzzle stand between plain ones
  const dusty = (colour: string, h: number, w: number) => ({ colour, h, w, title: '', shape: '' }),
    used = content.books.map(b => ({ ...b, h: 1.4, w: 0.32 }));
  [dusty('#3d4a46', 1.1, 0.2), used[0]!, used[1]!, dusty('#6a5648', 1.0, 0.22), used[2]!, used[3]!, dusty('#5a3340', 1.15, 0.2)].forEach(b => {
    const { w, h, colour: col } = b;
    bx += w / 2;
    add(bk, box(w, h, 0.95), mat(col, 0.55), bx, h / 2, 0);
    if (b.title)
      add(
        bk,
        new T.PlaneGeometry(w * 0.94, h * 0.96),
        pic(
          tex(128, 560, (c, W, H) => {
            c.fillStyle = col;
            c.fillRect(0, 0, W, H);
            c.fillStyle = '#fff';
            c.textAlign = 'center';
            c.font = '78px sans-serif';
            c.fillText(b.shape, W / 2, 100);
            c.translate(W / 2 + 18, H / 2 + 60);
            c.rotate(-Math.PI / 2);
            fit(c, b.title, 0, 0, 58, '"Abril Fatface","Rozha One",serif', 370);
          })
        ),
        bx,
        h / 2,
        0.48
      );
    [0.1, 0.16, 0.84, 0.9].forEach(k => add(bk, box(w + 0.012, 0.014, 0.965, 0.003), gilt, bx, h * k, 0));
    add(bk, box(w - 0.05, 0.02, 0.88, 0.004), '#e6d8b4', bx, h, -0.02);
    bx += w / 2 + 0.012;
  });
  add(bk, box(0.08, 0.8, 0.9), '#c9a24a', -1.02, 0.4, 0);
  add(bk, box(0.08, 0.8, 0.9), '#c9a24a', bx + 0.05, 0.4, 0);

  // Lamp
  const lp = group('lamp', -2.85, 0, 0.15),
    brass = mat('#c9a24a', 0.28, 0.85);
  add(lp, cyl(0.42, 0.48, 0.1), brass, 0, 0.05, 0);
  const arm = (x1: number, y1: number, x2: number, y2: number) =>
    add(lp, cyl(0.035, 0.035, Math.hypot(x2 - x1, y2 - y1)), brass, (x1 + x2) / 2, (y1 + y2) / 2, 0, 0, 0, Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2);
  arm(0, 0.1, -0.4, 1.05);
  arm(-0.4, 1.05, 0.38, 1.72);
  add(lp, sph(0.075), brass, -0.4, 1.05, 0);
  const hd = new T.Group();
  hd.position.set(0.45, 1.66, 0);
  hd.rotation.z = 0.5;
  lp.add(hd);
  const shade = mat('#c4202f', 0.35, 0.2);
  shade.side = T.DoubleSide;
  add(hd, new T.CylinderGeometry(0.13, 0.42, 0.5, 32, 1, true), shade, 0, -0.1, 0);
  add(hd, sph(0.13), shade, 0, 0.15, 0);
  const bulbM = new T.MeshBasicMaterial({ color: '#fff0c9' }),
    bulb = add(hd, sph(0.13), bulbM, 0, -0.2, 0);
  bulb.castShadow = false;
  const spot = new T.SpotLight('#ffd9a0', 95, 14, 1.05, 0.6, 1.6);
  spot.position.set(-2.25, 1.75, 0.3);
  spot.target.position.set(0.3, 0, 0.8);
  spot.castShadow = true;
  spot.shadow.mapSize.set(2048, 2048);
  spot.shadow.bias = -0.0006;
  spot.shadow.radius = 5;
  S.add(spot, spot.target);
  const glow = new T.PointLight('#ffc98a', 15, 9, 1.7);
  glow.position.set(-2.3, 2.2, 0.9);
  S.add(glow);

  // Old computer
  const pc = group('computer', 0.6, 0, -0.2),
    beige = new T.MeshStandardMaterial({ color: '#dccba0', roughness: 0.55, bumpMap: grit, bumpScale: 0.25, envMapIntensity: 0.55 }),
    dark = mat('#57523f', 0.7);
  pc.rotation.y = -0.06;
  add(pc, box(1.95, 0.4, 1.5), beige, 0, 0.2, 0);
  [
    [-0.45, 0.26],
    [-0.45, 0.14]
  ].forEach(p => add(pc, box(0.7, 0.05, 0.02), dark, p[0], p[1], 0.76));
  add(pc, box(0.12, 0.06, 0.03), mat('#8a8265'), 0.75, 0.2, 0.76);
  const pled = new T.MeshBasicMaterial({ color: '#4dff8f' });
  add(pc, box(0.05, 0.03, 0.02), pled, 0.56, 0.2, 0.765);
  add(pc, cyl(0.42, 0.5, 0.1), dark, 0, 0.45, -0.05);
  add(pc, box(1.74, 1.42, 0.34), beige, 0, 1.22, 0.36);
  const back = add(pc, new T.CylinderGeometry(0.72, 1.13, 0.8, 4), beige, 0, 1.22, -0.2, -Math.PI / 2, Math.PI / 4, 0);
  back.rotation.set(-Math.PI / 2, 0, 0);
  back.geometry.rotateY(Math.PI / 4);
  back.scale.set(1, 1, 0.82);
  add(pc, box(1.42, 1.1, 0.04), dark, 0, 1.27, 0.53);
  const sg = new T.PlaneGeometry(1.3, 0.98, 24, 18);
  {
    const a = sg.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i) / 0.65,
        y = a.getY(i) / 0.49;
      a.setZ(i, 0.05 * (1 - (x * x + y * y) / 2));
    }
    sg.computeVertexNormals();
  }
  const scr = (on: boolean) =>
    tex(780, 588, (c, w, h) => {
      c.fillStyle = on ? '#0b7a75' : '#07100c';
      c.fillRect(0, 0, w, h);
      if (on) {
        for (let i = 0; i < 5; i++) {
          c.fillStyle = '#fff';
          c.fillRect(38, 34 + i * 96, 50, 50);
          c.fillStyle = ['#c8102e', '#e2c078', '#111', '#2f7d62', '#6d6a62'][i];
          c.fillRect(46, 42 + i * 96, 34, 34);
        }
        c.fillStyle = '#cbc8be';
        c.fillRect(230, 120, 420, 270);
        c.fillStyle = '#7a1631';
        c.fillRect(236, 126, 408, 38);
        c.fillStyle = '#fff';
        c.fillRect(248, 178, 384, 196);
        c.fillStyle = '#444';
        for (let i = 0; i < 6; i++) c.fillRect(266, 200 + i * 27, 200 + ((i * 67) % 130), 7);
        c.fillStyle = '#cbc8be';
        c.fillRect(0, 540, w, 48);
      } else {
        c.fillStyle = '#8dffb5';
        c.shadowColor = '#4dff8f';
        c.shadowBlur = 14;
        c.font = '64px VT323,"Mukta",monospace';
        c.fillText(lines('pc.boot')[0]!, 50, 100);
        c.font = '50px VT323,"Mukta",monospace';
        c.fillText(t('draw.user', { name: first.toLowerCase() }), 50, 220);
        c.fillText(t('draw.password'), 50, 280);
      }
    });
  const sOff = scr(false),
    sOn = scr(true),
    sm = new T.MeshBasicMaterial({ map: sOff });
  add(pc, sg, sm, 0, 1.27, 0.555).castShadow = false;
  add(pc, sg, new T.MeshStandardMaterial({ color: '#0a1512', transparent: true, opacity: 0.14, roughness: 0.35 }), 0, 1.27, 0.565).castShadow = false;
  for (let i = 0; i < 8; i++) add(pc, box(0.02, 0.16, 0.01, 0.003), dark, 0.1 + i * 0.045, 0.2, 0.755);
  const sl = new T.PointLight('#c8ffe2', 0.5, 3);
  sl.position.set(0.6, 1.2, 1.1);
  S.add(sl);
  add(pc, box(1.6, 0.09, 0.55), beige, -0.05, 0.05, 1.2, 0.05);
  add(
    pc,
    new T.PlaneGeometry(1.5, 0.46),
    pic(
      tex(600, 184, (c, w, h) => {
        c.fillStyle = '#b3a985';
        c.fillRect(0, 0, w, h);
        for (let r = 0; r < 4; r++)
          for (let k = 0; k < 14; k++) {
            c.fillStyle = k > 11 ? '#a69c78' : '#ebe4cb';
            c.fillRect(k * 42.8 + 4, r * 46 + 4, 36, 37);
          }
      })
    ),
    -0.05,
    0.101,
    1.2,
    -Math.PI / 2 + 0.05
  );
  add(pc, new T.CapsuleGeometry(0.1, 0.12, 6, 14), beige, 1.02, 0.06, 1.22, Math.PI / 2);

  // Phone
  const ph = group('phone', 2.55, 0, 1.0);
  ph.rotation.y = -0.35;
  const bak = mat('#151817', 0.36, 0.05);
  const pf = new T.Shape();
  pf.moveTo(-0.4, 0);
  pf.lineTo(0.46, 0);
  pf.lineTo(0.47, 0.08);
  pf.quadraticCurveTo(0.3, 0.16, 0.1, 0.38);
  pf.lineTo(-0.3, 0.4);
  pf.quadraticCurveTo(-0.4, 0.2, -0.4, 0);
  const pg = new T.ExtrudeGeometry(pf, { depth: 0.66, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 4, curveSegments: 14 });
  pg.translate(0, 0, -0.33);
  pg.rotateY(-Math.PI / 2);
  add(ph, pg, bak, 0, 0.03, 0);
  const dl = new T.Group();
  dl.position.set(0, 0.3, 0.25);
  dl.rotation.x = 0.82;
  ph.add(dl);
  add(dl, cyl(0.235, 0.25, 0.05), mat('#e9e6da', 0.35));
  add(dl, cyl(0.095, 0.095, 0.06), mat('#c9a24a', 0.3, 0.9));
  for (let i = 0; i < 10; i++) {
    const a = i * 0.55 + 0.4;
    add(dl, cyl(0.032, 0.032, 0.056, 16), bak, Math.cos(a) * 0.165, 0, Math.sin(a) * 0.165);
  }
  const handset = new T.Group();
  ph.add(handset);
  add(handset, new T.CapsuleGeometry(0.075, 0.72, 8, 18), bak, 0, 0.52, -0.2, 0, 0, Math.PI / 2);
  [-0.4, 0.4].forEach(x => add(handset, cyl(0.14, 0.16, 0.14), bak, x, 0.44, -0.2));
  const led = new T.MeshBasicMaterial({ color: '#ff2d46' });
  add(ph, sph(0.035), led, 0.3, 0.4, 0.06);
  [-0.3, 0.3].forEach(x => add(ph, box(0.07, 0.1, 0.2), bak, x, 0.44, -0.2));

  // Safe
  const sf = group('safe', 4.6, 0, -1.3);
  const iron = mat('#3a4a4f', 0.42, 0.6);
  [
    [0, 0.04, 0, 1.9, 0.08, 1.5],
    [0, 1.66, 0, 1.9, 0.08, 1.5],
    [-0.91, 0.85, 0, 0.08, 1.7, 1.5],
    [0.91, 0.85, 0, 0.08, 1.7, 1.5],
    [0, 0.85, -0.71, 1.9, 1.7, 0.08]
  ].forEach(a => add(sf, box(a[3], a[4], a[5]), iron, a[0], a[1], a[2]));
  const door = new T.Group();
  door.position.set(-0.86, 0.85, 0.75);
  sf.add(door);
  add(door, box(1.72, 1.5, 0.12), mat('#4b5f65', 0.38, 0.6), 0.86, 0, 0);
  add(door, cyl(0.27, 0.27, 0.09), brass, 0.55, 0.05, 0.1, Math.PI / 2);
  const wheel = new T.Group();
  wheel.position.set(0.55, 0.05, 0.17);
  door.add(wheel);
  for (let i = 0; i < 3; i++) add(wheel, box(0.72, 0.05, 0.05), brass, 0, 0, 0, 0, 0, (i * Math.PI) / 3);
  const pm = new T.MeshBasicMaterial({ color: '#12201c' });
  add(door, box(0.42, 0.62, 0.05), '#161d1b', 1.3, 0.05, 0.07);
  add(door, new T.PlaneGeometry(0.32, 0.13), pm, 1.3, 0.25, 0.1);
  for (let i = 0; i < 9; i++) add(door, box(0.08, 0.08, 0.03), '#dfe5dc', 1.19 + (i % 3) * 0.11, 0.1 - Math.floor(i / 3) * 0.11, 0.1);
  add(sf, box(0.9, 0.03, 0.6), '#efe3c2', 0, 0.12, 0.1, 0.0, 0.2);
  add(sf, cyl(0.09, 0.1, 0.03, 14), '#b30f26', 0, 0.15, 0.15);
  const il = new T.PointLight('#ffe19a', 0, 4);
  il.position.set(0, 1, 0.1);
  sf.add(il);

  // Cat on the safe
  const ct = group('cat', 4.65, 1.7, -1.25),
    fur = new T.MeshPhysicalMaterial({ color: '#14171a', roughness: 0.95, sheen: 1, sheenRoughness: 0.45, sheenColor: '#5d7078', bumpMap: grit, bumpScale: 1.4 }),
    eye = new T.MeshBasicMaterial({ color: '#ffd84d' });
  const bodyM = add(ct, sph(0.36), fur, 0, 0.32, 0);
  bodyM.scale.set(0.88, 1.12, 1);
  const ch = new T.Group();
  ch.position.set(0, 0.82, 0.12);
  ct.add(ch);
  add(ch, sph(0.25), fur);
  [-1, 1].forEach(s => {
    add(ch, new T.ConeGeometry(0.09, 0.2, 4), fur, s * 0.14, 0.24, 0, 0, 0, -s * 0.2);
    add(ch, sph(0.045), eye, s * 0.095, 0.03, 0.215);
    add(ct, new T.CapsuleGeometry(0.07, 0.25, 6, 12), fur, s * 0.13, 0.14, 0.27);
    add(ct, sph(0.085), fur, s * 0.13, 0.03, 0.34);
    add(ch, new T.ConeGeometry(0.05, 0.12, 4), mat('#7d4a4f', 0.9), s * 0.14, 0.225, 0.035, 0, 0, -s * 0.2);
    add(ch, box(0.012, 0.055, 0.01, 0.002), new T.MeshBasicMaterial({ color: '#0a0a08' }), s * 0.097, 0.03, 0.258);
    add(ch, sph(0.07), fur, s * 0.045, -0.075, 0.2);
    for (let i = 0; i < 3; i++) add(ch, cyl(0.002, 0.003, 0.3, 5), '#cfd6d6', s * 0.22, -0.06 + i * 0.025, 0.2, 0, 0, Math.PI / 2 + s * (i - 1) * 0.16);
  });
  add(ch, sph(0.028), mat('#8a4c52', 0.5), 0, -0.025, 0.255);
  add(ct, new T.TorusGeometry(0.2, 0.028, 8, 28), mat('#d3142f', 0.5), 0, 0.64, 0.08, Math.PI / 2 + 0.25);
  add(
    ct,
    new T.PlaneGeometry(0.26, 0.13),
    pic(
      tex(200, 100, (c, w, h) => {
        c.fillStyle = '#e2c078';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#2a2018';
        c.textAlign = 'center';
        c.font = '50px "Special Elite","Tiro Devanagari Hindi",monospace';
        c.fillText(content.cat.name, w / 2, 68);
      }),
      { side: T.DoubleSide }
    ),
    0,
    0.5,
    0.385,
    -0.12
  );
  const tail = add(
    ct,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(
        [
          [0.15, 0.1, -0.2],
          [0.5, 0.06, 0.1],
          [0.52, 0.06, 0.7],
          [0.48, -0.12, 0.86],
          [0.42, -0.45, 0.88]
        ].map(p => new T.Vector3(...p))
      ),
      24,
      0.05,
      10
    ),
    fur
  );
  add(tail, sph(0.05), fur, 0.42, -0.45, 0.88);

  const hemi = new T.HemisphereLight('#a8d4cc', '#3a1a10', 0.85);
  S.add(hemi);
  const dusk = new T.PointLight('#9cc8e6', 9, 7, 1.6);
  dusk.position.set(3.5, 2.5, 1.6);
  S.add(dusk);
  const moon = new T.DirectionalLight('#a9d2ea', 1);
  moon.position.set(5, 6, 5);
  S.add(moon);

  // Generous click areas, so thin or small things are easy to hit
  rows([
    [lp, 1.35, 2.0, 0.9, 0.05, 1.0, 0],
    [ph, 1.05, 0.75, 0.95, 0, 0.36, 0],
    [lt, 2.1, 0.3, 1.35, -0.15, 0.14, 0],
    [ct, 0.95, 1.25, 0.8, 0, 0.6, 0]
  ]).forEach(([g, w, h, d, x, y, z]) => {
    add(g, new T.BoxGeometry(w, h, d), 'white', x, y, z).visible = false;
  });

  const col = new T.Color(),
    warm = new T.Color('#ffd9a0'),
    violet = new T.Color('#6a35ff');
  let u = 0,
    dr = 0,
    lift = 0;
  /** The colour of the lamplight, which the dust shares */
  const lamplight = col;
  function animate({ now, k, count, uv, flash, at, pulled, data }: Frame) {
    u += ((uv ? 1 : 0) - u) * k;
    ink.opacity = u;
    col.copy(warm).lerp(violet, u);
    spot.color.copy(col);
    glow.color.copy(col);
    bulbM.color.set(u > 0.5 ? '#b79bff' : '#fff0c9');
    hemi.intensity = (0.85 + flash * 0.5) * (1 - u * 0.65);
    moon.intensity = (0.9 + flash * 2.6) * (1 - u * 0.65);
    dr += ((data.got.has('safe') && at !== 'letter' ? 1 : 0) - dr) * k * 0.6;
    door.rotation.y = -dr * 1.9;
    wheel.rotation.z = -dr * 5;
    il.intensity = dr * 5;
    files.forEach((f, i) => {
      f.out += ((pulled === i ? 1 : 0) - f.out) * k;
      f.g.position.z = f.z + f.out * 0.5;
      f.g.rotation.x = f.out * 0.14;
      f.seal.visible = i < 3 && !data.open.has(i);
    });
    lift += ((at === 'phone' ? 1 : 0) - lift) * k;
    handset.position.y = lift * 0.45;
    handset.rotation.z = lift * 0.3;
    const on = data.got.has('computer');
    sm.map = on ? sOn : sOff;
    pm.color.set(on ? '#4dffb0' : '#12201c');
    led.color.set(data.got.has('phone') ? '#3a1015' : now % 1200 < 600 ? '#ff2d46' : '#5a1019');
    if (!calm()) {
      ch.rotation.y = -0.35 + Math.sin(now / 1700) * 0.35;
      eye.color.set(now % 4300 < 130 ? '#15191a' : '#ffd84d');
      bodyM.scale.y = 1.12 + Math.sin(now / 800) * 0.015;
      tail.rotation.y = Math.sin(now / 900) * 0.1;
    }
    if (count % 12 === 1) {
      const t = new Date(),
        sec = calm() ? 0 : t.getSeconds(),
        min = t.getMinutes() + sec / 60;
      hands[0].rotation.z = (-((t.getHours() % 12) + min / 60) * Math.PI) / 6;
      hands[1].rotation.z = (-min * Math.PI) / 30;
      hands[2].rotation.z = (-sec * Math.PI) / 30;
      hands[2].visible = !calm();
    }
  }
  return { animate, lamplight, spot };
}
