import type { Lang } from '../i18n.ts';
import { en } from './en.ts';
import { hi } from './hi.ts';
import type { Content } from './types.ts';

export const content: Record<Lang, Content> = { en, hi };
export type * from './types.ts';
