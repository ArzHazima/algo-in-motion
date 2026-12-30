import { fordFulkerson } from '../algorithms/fordFulkerson.ts';
import type { Graph } from '../core/types.ts';
import { edges, large, nodes, reweight, reweightUntil, small } from './layouts.ts';
import type { Example } from './types.ts';

const network = (graphNodes: Graph['nodes'], ...spec: string[]): Graph => ({
  directed: true,
  weighted: true,
  source: 'S',
  sink: 'T',
  nodes: graphNodes,
  edges: edges(...spec),
});

const easy = network(
  small('S A B C D T'),
  'S-A:10', 'S-B:8', 'A-B:3', 'A-C:7', 'B-D:9', 'D-C:4', 'C-T:8', 'D-T:10',
);

const big = network(
  large('S A B C D E F G H I T'),
  'S-A:10', 'S-B:9', 'S-C:8', 'A-D:7', 'A-B:3', 'B-E:8', 'C-F:9', 'E-D:4', 'E-F:3',
  'D-G:9', 'E-H:6', 'F-I:8', 'H-G:3', 'H-I:4', 'G-T:10', 'H-T:7', 'I-T:9',
);

const diamond = network(
  nodes([
    ['S', 70, 210],
    ['A', 320, 80],
    ['B', 320, 340],
    ['T', 570, 210],
  ]),
  'S-A:5', 'S-B:5', 'A-B:5', 'A-T:5', 'B-T:5',
);

const cancels = (g: Graph) => fordFulkerson(g).some((step) => step.phase === 4);

export const flowExamples: Example[] = [
  {
    id: 'easy',
    level: 'קלה',
    title: 'רשת קטנה',
    note: 'מעבירים כמה שיותר מ-S אל T בלי לעבור את הקיבולות.',
    graph: easy,
    randomize: (random) => reweight(easy, random, 12),
  },
  {
    id: 'large',
    level: 'גדולה',
    title: 'אחד־עשר צמתים',
    note: 'כמה מסלולים משפרים, ובסוף חתך מינימלי.',
    graph: big,
    randomize: (random) => reweight(big, random, 12),
  },
  {
    id: 'cancel',
    level: 'מקרה מיוחד',
    title: 'ביטול זרימה אחורה',
    note: 'המסלול הראשון עובר ב-A→B, ואחר כך מתברר שצריך להתחרט.',
    graph: diamond,
    randomize: (random) => reweightUntil(diamond, random, cancels, 9),
  },
];
