/* The thing in the visitor's hands. A skin turns the panel into a particular object. */
import { app, calm } from './app.ts';
import { $ } from './dom.ts';
import { hush } from './speech.ts';

export function show(key: string, skin: string, html: string): void {
  hush(); const p = $('#panel'), swap = p.classList.contains('on');
  app.opened = key; p.dataset.skin = skin; $('#body').innerHTML = html; $('#body h2').id = 'ptitle';
  if (swap && !calm()) $('#prop').animate([{ transform: 'translateY(26px) rotate(1.4deg)', opacity: .2 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
  p.classList.add('on'); p.scrollTop = 0; p.focus({ preventScroll: true });
}
export function hidePanel(): void { hush(); $('#panel').classList.remove('on'); app.opened = null; }

let timer = 0;
export function say(text: string): void { const e = $('#say'); e.textContent = text; e.classList.add('on'); clearTimeout(timer); timer = window.setTimeout(() => e.classList.remove('on'), 4200); }
