import { app } from './app.ts';
import { t } from './i18n.ts';

/** What to call an object in the room. Project boxes are p0, p1 and so on. */
export const nameOf = (k: string): string => /^p\d+$/.test(k) ? app.c.projects[+k.slice(1)]!.name : t('clue.' + k);
