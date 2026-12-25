/* The fuse box: graphics, sound, motion and language. */
import { app } from './app.ts';
import { $ } from './dom.ts';
import { pathInLang, t, type Lang } from './i18n.ts';
import type { Graphics, Settings } from './state.ts';

const NAMES: Record<Lang, string> = { en: 'English', hi: 'हिन्दी' };

export function settingsView(): string {
  const s = app.store.data.settings, note = { auto: 'autoText', low: 'lowText', high: 'highText' };
  const dial = (g: Graphics) => `<label><input type="radio" name="graphics" value="${g}" ${s.graphics === g ? 'checked' : ''}><span>${t('settings.' + g)}</span></label>`;
  const flip = (k: 'sound' | 'lessMotion', name: string) => `<label class="fuse flip"><input type="checkbox" role="switch" name="${k}" aria-label="${t('settings.' + name)}" ${s[k] ? 'checked' : ''}><span><b>${t('settings.' + name)}</b><small>${t(`settings.${name}Text`)}</small></span><i></i></label>`;
  const languages = __LANGS__.length > 1 ? `<div class="fuse"><b>${t('settings.language')}</b><div class="plates">${__LANGS__.map(l => `<a href="${pathInLang(location.pathname, l)}" lang="${l}" hreflang="${l}" ${l === app.lang ? 'aria-current="true"' : ''}>${NAMES[l]}</a>`).join('')}</div></div>` : '';
  return `<h2>${t('settings.title')}</h2><div class="fuses"><fieldset class="fuse"><legend>${t('settings.graphics')}</legend><div class="dial">${(['auto', 'low', 'high'] as const).map(dial).join('')}</div><small id="gnote" role="status">${t('settings.' + note[s.graphics])}</small></fieldset>${flip('sound', 'sound')}${flip('lessMotion', 'motion')}${languages}</div>`;
}

export function bindSettings(root: HTMLElement, onChange: (s: Settings) => void): void {
  $('.fuses', root).addEventListener('change', e => {
    const i = e.target as HTMLInputElement, s = app.store.data.settings;
    if (i.name === 'graphics') { s.graphics = i.value as Graphics; $('#gnote', root).textContent = t(`settings.${i.value}Text`); }
    else if (i.name === 'sound' || i.name === 'lessMotion') s[i.name] = i.checked;
    app.store.save(); onChange(s);
  });
}
