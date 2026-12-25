import './fonts.css';
import './style.css';
import { app, calm } from './app.ts';
import { content } from './content/index.ts';
import { $, paintTextures } from './dom.ts';
import { langFromPath, setLang, t } from './i18n.ts';
import { bindLetter, copyLetter, letterView, loadDraft } from './letter.ts';
import { hidePanel, show } from './panel.ts';
import { createGraphics } from './quality.ts';
import { bindSettings, settingsView } from './settings.ts';
import { applySound } from './sound.ts';

app.lang = langFromPath(location.pathname); app.c = content[app.lang];
await setLang(app.lang);
paintTextures(); loadDraft();

const net = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
const graphics = createGraphics(
  { memory: net.deviceMemory, cores: net.hardwareConcurrency, touch: matchMedia('(pointer:coarse)').matches, saveData: !!net.connection?.saveData },
  devicePixelRatio, (_l, name) => { document.documentElement.dataset.level = name; });
const applySettings = () => { document.body.classList.toggle('calm', calm()); graphics.choose(app.store.data.settings.graphics); };
applySettings();

const nav = () => { $('#nav').innerHTML = `<button id="go-letter" data-go="letter">${t('clue.letter')}</button>`; };
function examine(k: string) {
  app.visit++;
  if (k === 'letter') { show(k, 'stationery', letterView()); bindLetter($('#body')); }
  if (k === 'settings') { show(k, 'fuse', settingsView()); bindSettings($('#body'), () => { applySettings(); applySound(); }); }
}
function leave() { const was = app.opened; app.visit++; hidePanel(); $(was === 'settings' ? '#tools' : '#go-' + was)?.focus({ preventScroll: true }); }

document.addEventListener('click', e => {
  const b = (e.target as Element).closest('button'); if (!b) return;
  if (b.id === 'start') { document.body.classList.add('play'); applySound(); nav(); return; }
  if (b.id === 'tools') return examine('settings');
  if (b.id === 'close') return leave();
  if (b.dataset.letter === 'copy') return void copyLetter();
  if (b.dataset.go) examine(b.dataset.go);
});
addEventListener('keydown', e => { if (e.key === 'Tab') document.body.classList.add('keys'); if (e.key === 'Escape' && app.opened) leave(); }, true);
document.body.classList.add('ready');
