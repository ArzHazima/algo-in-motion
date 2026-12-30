import { bellmanFord } from '../algorithms/bellmanFord.ts';
import type { Graph } from '../core/types.ts';
import { edges, largeNodes, reweightUntil, small } from './layouts.ts';
import type { Example } from './types.ts';

const hasNegativeCycle = (g: Graph) => bellmanFord(g).at(-1)!.result!.hasCycle === true;

const easy: Graph = {
  directed: true,
  weighted: true,
  source: 'S',
  nodes: small('S A B C D E'),
  edges: edges('C-E:2', 'A-C:5', 'D-C:-2', 'B-D:9', 'B-A:-4', 'S-A:6', 'S-B:7', 'D-E:7'),
};

const big: Graph = {
  directed: true,
  weighted: true,
  source: 'S',
  nodes: largeNodes,
  edges: edges(
    'A-D:5', 'B-E:4', 'C-F:2', 'E-D:-3', 'D-G:4', 'E-H:-2', 'F-I:3', 'E-F:1', 'G-H:1',
    'H-I:5', 'G-J:6', 'H-J:2', 'I-J:4', 'A-B:-3', 'B-C:2', 'S-A:5', 'S-B:4', 'S-C:6',
  ),
};

const cycle: Graph = {
  directed: true,
  weighted: true,
  source: 'S',
  nodes: small('S A B C D E'),
  edges: edges('S-A:4', 'A-C:2', 'C-D:-4', 'D-B:1', 'B-A:-2', 'C-E:3'),
};

export const bellmanFordExamples: Example[] = [
  {
    id: 'easy',
    level: 'קלה',
    title: 'משקלים שליליים',
    note: 'יש קשתות שליליות, אבל אין מעגל שלילי. שימו לב שמרחק משתפר גם בסיבובים מאוחרים.',
    graph: easy,
    randomize: (random) => reweightUntil(easy, random, (g) => !hasNegativeCycle(g)),
  },
  {
    id: 'large',
    level: 'גדולה',
    title: 'אחד־עשר צמתים',
    note: 'גרף מכוון גדול. הסדר ברשימת הקשתות קובע כמה סיבובים צריך.',
    graph: big,
    randomize: (random) => reweightUntil(big, random, (g) => !hasNegativeCycle(g)),
  },
  {
    id: 'cycle',
    level: 'מקרה מיוחד',
    title: 'מעגל שלילי',
    note: 'סכום המשקלים במעגל שלילי, ולכן אפשר להסתובב בו ולהוזיל בלי סוף.',
    graph: cycle,
    randomize: (random) => reweightUntil(cycle, random, hasNegativeCycle),
  },
];
