/* Makes the picture of the magnifying glass in the visitor's hand, from the same brass and wood as the room.
   Run it by hand when its shape should change: npm run glass */
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const server = await createServer({ server: { port: 4179, host: '127.0.0.1' }, logLevel: 'error', appType: 'custom' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=d3d11'] });
try {
  const page = await browser.newPage(); page.on('pageerror', e => console.error(e)); await page.route('**/blank', r => r.fulfill({ contentType: 'text/html', body: '<!DOCTYPE html><body>' })); await page.goto('http://127.0.0.1:4179/blank');
  const url = await page.evaluate(`(async () => {
    const T = await import('/node_modules/three/build/three.module.js'), { RoomEnvironment } = await import('/node_modules/three/examples/jsm/environments/RoomEnvironment.js');
    const PX = 720, R = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); R.setSize(PX, PX, false); R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.2;
    // One unit is one pixel on the page. The middle of the lens is at 0,0, and the picture is 240 pixels wide.
    const S = new T.Scene(), cam = new T.OrthographicCamera(-84, 156, 84, -156, 1, 2000); cam.position.z = 800; S.environment = new T.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture;
    const brass = new T.MeshStandardMaterial({ color: '#c9a24a', roughness: .26, metalness: .9, envMapIntensity: .8 }), wood = new T.MeshPhysicalMaterial({ color: '#4a1d0c', roughness: .38, clearcoat: .7, clearcoatRoughness: .2, envMapIntensity: .5 });
    const lamp = new T.DirectionalLight('#ffd9a0', 3.4); lamp.position.set(-300, 420, 500); const moon = new T.DirectionalLight('#8fb8e8', 1.1); moon.position.set(500, -100, 200); S.add(lamp, moon);
    // A turned ring with a raised lip on each side
    const lip = [[66, -5], [66, 5], [68, 9], [71, 10], [73, 7], [77, 6], [79, 3], [79, -3], [77, -6], [73, -7], [71, -10], [68, -9], [66, -5]].map(([x, y]) => new T.Vector2(x, y));
    const ring = new T.Mesh(new T.LatheGeometry(lip, 160), brass); ring.rotation.x = Math.PI / 2; S.add(ring);
    const g = new T.Group(); g.rotation.z = -Math.PI / 4; S.add(g); const arm = new T.Group(); arm.position.set(77, 0, -5); arm.rotation.y = -.22; g.add(arm);
    const turned = (pts, m) => { const o = new T.Mesh(new T.LatheGeometry(pts.map(([r, x]) => new T.Vector2(r, x)), 64), m); o.rotation.z = -Math.PI / 2; arm.add(o); };
    turned([[0, 0], [6, 0], [6, 9], [9, 10], [10, 13], [9, 16], [7.500, 17], [7.500, 25], [10, 27], [10.500, 31], [0, 31]], brass);
    turned([[0, 30], [9, 30], [10.500, 40], [12, 58], [11.500, 76], [10, 90], [10.500, 100], [0, 100]], wood);
    turned([[0, 99], [11, 99], [11.500, 103], [10, 108], [6, 111], [0, 112]], brass);
    R.render(S, cam); return R.domElement.toDataURL('image/webp', .92);
  })()`.replace(/(\d)\.500/g, '$1.5')) as string;
  const file = Buffer.from(url.split(',')[1]!, 'base64'); writeFileSync('public/img/glass.webp', file); console.log('glass.webp', Math.round(file.length / 1024), 'KB');
} finally { await browser.close(); await server.close(); }
