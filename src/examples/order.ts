/* דוגמאות ל-DFS, מיון טופולוגי ו-SCC */
import type { Graph } from '../core/types.ts';
import { edges, large, small } from './layouts.ts';
import type { Example } from './types.ts';

const directed = (nodes: Graph['nodes'], ...spec: string[]): Graph => ({
  directed: true,
  weighted: false,
  source: 'A',
  nodes,
  edges: edges(...spec),
});

const SIX = 'A B C D E F';
const ELEVEN = 'A B C D E F G H I J K';

export const dfsExamples: Example[] = [
  {
    id: 'easy',
    level: 'קלה',
    title: 'מעגל אחד',
    note: 'מחפשים קשת שחוזרת לצומת שעדיין במחסנית.',
    graph: directed(small(SIX), 'A-B', 'A-C', 'B-D', 'D-E', 'E-C', 'C-B', 'D-F', 'E-F'),
  },
  {
    id: 'large',
    level: 'גדולה',
    title: 'אחד־עשר צמתים',
    note: 'עקבו אחרי זמני הכניסה והסיום (d/f).',
    graph: directed(
      large(ELEVEN),
      'A-B', 'A-C', 'A-D', 'B-E', 'C-B', 'C-F', 'D-G', 'F-E', 'F-G',
      'E-H', 'H-I', 'I-F', 'G-J', 'I-J', 'H-K', 'I-K', 'J-K',
    ),
  },
  {
    id: 'dag',
    level: 'מקרה מיוחד',
    title: 'נראה כמו מעגל, ואין',
    note: 'יש כאן "לולאות" בציור, אבל אי אפשר ללכת עליהן לפי כיוון החצים.',
    graph: directed(small(SIX), 'A-B', 'A-C', 'C-B', 'B-D', 'C-E', 'E-D', 'D-F', 'E-F'),
  },
];

export const topologicalExamples: Example[] = [
  {
    id: 'easy',
    level: 'קלה',
    title: 'שש משימות',
    note: 'קשת A→B אומרת: A חייב לבוא לפני B.',
    graph: directed(small(SIX), 'A-B', 'A-C', 'B-D', 'C-E', 'D-E', 'D-F', 'E-F'),
  },
  {
    id: 'large',
    level: 'גדולה',
    title: 'אחד־עשר צמתים',
    note: 'הצומת שמסתיים אחרון הוא הראשון ברשימה.',
    graph: directed(
      large(ELEVEN),
      'A-B', 'A-C', 'A-D', 'C-B', 'C-D', 'B-E', 'C-F', 'D-G', 'F-E', 'F-G',
      'E-H', 'F-I', 'I-H', 'G-J', 'H-K', 'I-K', 'J-K',
    ),
  },
  {
    id: 'cycle',
    level: 'מקרה מיוחד',
    title: 'יש מעגל: אין סדר',
    note: 'אם משימה מחכה לעצמה (דרך אחרות), אי אפשר לסדר.',
    graph: directed(small(SIX), 'A-B', 'A-C', 'B-D', 'D-E', 'E-B', 'C-E', 'D-F'),
  },
];

export const sccExamples: Example[] = [
  {
    id: 'easy',
    level: 'קלה',
    title: 'שני רכיבים',
    note: 'רכיב קשיר היטב: מכל צומת בו אפשר להגיע לכל אחר ובחזרה.',
    graph: directed(small(SIX), 'A-B', 'B-C', 'C-A', 'B-D', 'D-F', 'F-E', 'E-D'),
  },
  {
    id: 'large',
    level: 'גדולה',
    title: 'כמה רכיבים',
    note: 'נסו לנחש את הרכיבים לפני שמתחילים.',
    graph: directed(
      large(ELEVEN),
      'A-B', 'B-C', 'C-A', 'B-E', 'C-D', 'D-G', 'G-D', 'E-H', 'H-I', 'I-F',
      'F-E', 'C-F', 'G-J', 'H-K', 'I-K', 'J-K',
    ),
  },
  {
    id: 'dag',
    level: 'מקרה מיוחד',
    title: 'בלי מעגלים',
    note: 'בגרף בלי מעגלים, כל צומת הוא רכיב בפני עצמו.',
    graph: directed(small(SIX), 'A-B', 'A-C', 'B-D', 'C-E', 'D-F', 'E-F'),
  },
];
