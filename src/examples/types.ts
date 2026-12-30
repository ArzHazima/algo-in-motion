import type { Graph } from '../core/types.ts';

export interface Example {
  id: string;
  level: 'קלה' | 'גדולה' | 'מקרה מיוחד';
  title: string;
  note: string;
  graph: Graph;
  /** מגריל משקלים חדשים על אותו מבנה. קיים רק בגרפים עם משקלים */
  randomize?: (random: () => number) => Graph;
}
