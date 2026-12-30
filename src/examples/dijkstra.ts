import { trueDistances } from '../algorithms/bellmanDistances.ts';
import { dijkstra } from '../algorithms/dijkstra.ts';
import type { Graph } from '../core/types.ts';
import { between, edges, largeNodes, nodes, reweight, reweightUntil, small } from './layouts.ts';
import type { Example } from './types.ts';

export function dijkstraFails(graph: Graph): boolean {
  const last = dijkstra(graph).at(-1)!.result!;
  const real = trueDistances(graph);
  return graph.nodes.some((n) => last.dist![n.id] !== real[n.id]);
}

const easy: Graph = {
  directed: true,
  weighted: true,
  source: 'S',
  nodes: small('S A B C D E'),
  edges: edges('S-A:4', 'S-B:1', 'B-A:2', 'A-C:1', 'B-D:7', 'C-D:2', 'C-E:5', 'D-E:1'),
};

const big: Graph = {
  directed: false,
  weighted: true,
  source: 'S',
  nodes: largeNodes,
  edges: edges(
    'S-A:7', 'S-B:2', 'S-C:5', 'A-B:3', 'A-D:2', 'B-E:8', 'C-F:1', 'D-E:1',
    'D-G:6', 'E-F:2', 'E-H:4', 'F-I:9', 'G-H:1', 'G-J:5', 'H-J:3', 'I-J:2',
  ),
};

/** בלי מעגלים, כך שאין מעגל שלילי בשום הגרלה */
const negative: Graph = {
  directed: true,
  weighted: true,
  source: 'S',
  nodes: nodes([
    ['S', 80, 210],
    ['A', 300, 80],
    ['B', 300, 340],
    ['C', 530, 80],
    ['D', 530, 340],
  ]),
  edges: edges('S-A:2', 'S-B:5', 'B-A:-4', 'A-C:1', 'B-D:2'),
};

/** לקשת השלילית טווח רחב יותר, כדי שהטעות תופיע */
const reweightNegative = (random: () => number) => {
  const next = reweight(negative, random);
  return { ...next, edges: next.edges.map((e) => (e.w < 0 ? { ...e, w: -between(random, 2, 6) } : e)) };
};

export const dijkstraExamples: Example[] = [
  {
    id: 'easy',
    level: 'קלה',
    title: 'שש נקודות',
    note: 'גרף מכוון קטן, עם כמה שיפורי מרחק בדרך.',
    graph: easy,
    randomize: (random) => reweight(easy, random),
  },
  {
    id: 'large',
    level: 'גדולה',
    title: 'אחד־עשר צמתים',
    note: 'גרף לא מכוון גדול. עקבו אחרי הסדר שבו הצמתים ננעלים.',
    graph: big,
    randomize: (random) => reweight(big, random),
  },
  {
    id: 'negative',
    level: 'מקרה מיוחד',
    title: 'קשת שלילית: Dijkstra טועה',
    note: 'יש כאן קשת שלילית אחת. שימו לב מה קורה לצומת שננעל מוקדם מדי.',
    graph: negative,
    randomize: (random) => {
      for (let attempt = 0; attempt < 300; attempt++) {
        const graph = reweightNegative(random);
        if (dijkstraFails(graph)) return graph;
      }
      return reweightUntil(negative, random, dijkstraFails);
    },
  },
];
