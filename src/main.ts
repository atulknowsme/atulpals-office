import './fonts.css';
import './style.css';
import { app } from './app.ts';
import { content } from './content/index.ts';
import { $, paintTextures } from './dom.ts';
import { langFromPath, setLang, t } from './i18n.ts';
import { bindLetter, copyLetter, letterView, loadDraft } from './letter.ts';
import { hidePanel, show } from './panel.ts';

app.lang = langFromPath(location.pathname); app.c = content[app.lang];
await setLang(app.lang);
paintTextures(); loadDraft();

const nav = () => { $('#nav').innerHTML = `<button id="go-letter" data-go="letter">${t('clue.letter')}</button>`; };
function examine(k: string) { app.visit++; if (k === 'letter') { show(k, 'stationery', letterView()); bindLetter($('#body')); } }

document.addEventListener('click', e => {
  const b = (e.target as Element).closest('button'); if (!b) return;
  if (b.id === 'start') { document.body.classList.add('play'); nav(); return; }
  if (b.id === 'close') { app.visit++; return hidePanel(); }
  if (b.dataset.letter === 'copy') return void copyLetter();
  if (b.dataset.go) examine(b.dataset.go);
});
addEventListener('keydown', e => { if (e.key === 'Tab') document.body.classList.add('keys'); }, true);
document.body.classList.add('ready');
