/* Everything that moves with the air: rain, distant lightning, steam and dust. */
import type * as Three from 'three';
import { sfx } from '../sound.ts';
import { rows, type Kit } from './kit.ts';

export function buildWeather({ T, S, mat, group, add, box, cyl, sph, tex }: Kit) {
  let rainDrops = 110,
    rain = 0;
  // Window with rain
  const wn = group(null, 4.55, 3.2, -2.9);
  const wc = document.createElement('canvas');
  wc.width = 384;
  wc.height = 480;
  const wx = wc.getContext('2d')!,
    wt = new T.CanvasTexture(wc);
  wt.colorSpace = T.SRGBColorSpace;
  wx.scale(0.75, 0.75);
  const beads = [...Array(70)].map(() => ({ x: Math.random() * 512, y: Math.random() * 640, r: 1.5 + Math.random() * 3.5, v: 0 }));
  const drops = [...Array(110)].map((_, i) => [(i * 197) % 512, (i * 331) % 640, 9 + (i % 9)]);
  const town = document.createElement('canvas');
  town.width = 512;
  town.height = 640;
  {
    const c = town.getContext('2d')!,
      g = c.createLinearGradient(0, 0, 0, 640);
    g.addColorStop(0, '#31597a');
    g.addColorStop(1, '#8fb0b4');
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 640);
    c.fillStyle = '#e9f3ee';
    c.beginPath();
    c.arc(360, 130, 46, 0, 7);
    c.fill();
    rows([
      ['#5d8593', 330, 70],
      ['#355d6d', 420, 96],
      ['#173743', 500, 120]
    ]).forEach(([col, y, w], k) => {
      for (let i = 0; i < 8; i++) {
        const h = (i * 53 + k * 41) % 120;
        c.fillStyle = col;
        c.fillRect(i * w * 0.86 - 20, y - h, w * 0.8, 640);
        if (k)
          for (let q = 0; q < 9; q++)
            if ((i * q + k + q) % 3 === 0) {
              c.fillStyle = '#ffe19a';
              c.fillRect(i * w * 0.86 - 6 + (q % 3) * 20, y - h + 16 + Math.floor(q / 3) * 30, 9, 13);
            }
      }
    });
  }
  const sky = () => {
    wx.drawImage(town, 0, 0);
    wx.strokeStyle = '#dcecf099';
    wx.lineWidth = 2;
    wx.beginPath();
    drops.slice(0, rainDrops).forEach(d => {
      d[1] = (d[1] + d[2]) % 660;
      wx.moveTo(d[0], d[1]);
      wx.lineTo(d[0] - 3, d[1] - d[2] * 2);
    });
    wx.stroke();
    beads.forEach(b => {
      if (Math.random() < 0.012) b.v = 3 + Math.random() * 8;
      if (Math.random() < 0.06) b.v = 0;
      b.y += b.v;
      if (b.y > 650) {
        b.y = -5;
        b.x = Math.random() * 512;
        b.v = 0;
      }
      if (b.v) {
        wx.fillStyle = '#d9ecf42e';
        wx.fillRect(b.x - 1, b.y - 44, 2, 44);
      }
      wx.fillStyle = '#0c1f2a88';
      wx.beginPath();
      wx.arc(b.x, b.y - 1, b.r, 0, 7);
      wx.fill();
      wx.fillStyle = '#eef8ffbb';
      wx.beginPath();
      wx.arc(b.x, b.y + b.r * 0.35, b.r * 0.6, 0, 7);
      wx.fill();
    });
    if (flash > 0.02) {
      wx.fillStyle = `rgba(226,238,255,${flash * 0.6})`;
      wx.fillRect(0, 0, 512, 640);
    }
    wt.needsUpdate = true;
  };
  let flash = 0,
    nextBolt = 14;
  sky();
  add(wn, new T.PlaneGeometry(2.3, 2.8), new T.MeshBasicMaterial({ map: wt }));
  [
    [0, 1.45, 2.6, 0.16],
    [0, -1.45, 2.8, 0.18],
    [0, 0.2, 2.3, 0.07]
  ].forEach(a => add(wn, box(a[2], a[3], 0.2), '#dfe5dc', a[0], a[1], 0.05));
  [-1.2, 1.2, 0].forEach((x, i) => add(wn, box(i < 2 ? 0.16 : 0.07, 2.9, 0.2), '#dfe5dc', x, 0, 0.05));

  [-1.47, 1.6].forEach((x, s) => {
    const g = new T.PlaneGeometry(s ? 0.95 : 0.62, 3.7, 40, 1),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) + 0.5) * 34) * 0.06);
    g.computeVertexNormals();
    add(wn, g, new T.MeshStandardMaterial({ color: '#5e1420', roughness: 0.92, side: T.DoubleSide, envMapIntensity: 0.3 }), x, -0.08, 0.16);
  });
  add(wn, cyl(0.035, 0.035, 4.2), mat('#c9a24a', 0.3, 0.9), 0.1, 1.78, 0.18, 0, 0, Math.PI / 2);
  [-2, 2.2].forEach(x => add(wn, sph(0.075), mat('#c9a24a', 0.3, 0.9), x, 1.78, 0.18));

  // Steam from the mug and dust in the lamplight
  const puff = tex(64, 64, c => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, '#ffffffff');
    g.addColorStop(1, '#ffffff00');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  const steam = [...Array(9)].map((_, i) => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: puff, transparent: true, opacity: 0, depthWrite: false }));
    s.userData.o = i / 9;
    S.add(s);
    return s;
  });
  const dg = new T.BufferGeometry(),
    dn = 130,
    dp = new Float32Array(dn * 3);
  for (let i = 0; i < dn; i++) {
    dp[i * 3] = -3 + Math.random() * 3.6;
    dp[i * 3 + 1] = 0.1 + Math.random() * 2;
    dp[i * 3 + 2] = -0.6 + Math.random() * 2.6;
  }
  dg.setAttribute('position', new T.BufferAttribute(dp, 3));
  const dust = new T.Points(
    dg,
    new T.PointsMaterial({ map: puff, size: 0.024, color: '#ffdca8', transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending })
  );
  S.add(dust);

  return {
    /** How bright the lightning is now, 0 to 1 */
    flash: () => flash,
    setLevel(drops: number, dustOn: boolean) {
      rainDrops = drops;
      dust.visible = dustOn;
    },
    animate(now: number, dt: number, lamp: Three.Color) {
      dust.material.color.copy(lamp);
      if ((rain += dt) > 0.05) {
        rain = 0;
        sky();
      }
      // Distant lightning: one soft swell, never a strobe
      flash *= Math.exp(-dt * 1.9);
      if ((nextBolt -= dt) < 0) {
        nextBolt = 26 + Math.random() * 24;
        flash = 0.75;
        sfx('thunder');
      }
      steam.forEach(s => {
        const a = (now / 5200 + s.userData.o) % 1;
        s.position.set(-0.95 + Math.sin(a * 5 + s.userData.o * 9) * 0.06, 0.36 + a * 0.75, 0.35);
        s.scale.setScalar(0.12 + a * 0.3);
        s.material.opacity = Math.sin(a * Math.PI) * 0.1;
      });
      for (let i = 0; i < dn; i++) {
        dp[i * 3] += Math.sin(now / 3000 + i) * dt * 0.02;
        dp[i * 3 + 1] += dt * (0.012 + (i % 5) * 0.004);
        if (dp[i * 3 + 1] > 2.1) dp[i * 3 + 1] = 0.1;
      }
      dg.attributes.position!.needsUpdate = true;
    }
  };
}
