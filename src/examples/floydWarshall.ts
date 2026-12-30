import { floydWarshall } from '../algorithms/floydWarshall.ts';
import type { Graph } from '../core/types.ts';
import { edges, nodes, reweightUntil } from './layouts.ts';
import type { Example } from './types.ts';

const hasNegativeCycle = (g: Graph) => floydWarshall(g).at(-1)!.result!.hasCycle === true;
const graph = (spec: [string, number, number][], ...list: string[]): Graph => ({
  directed: true,
  weighted: true,
  source: spec[0][0],
  nodes: nodes(spec),
  edges: edges(...list),
});

const easy = graph(
  [['A', 130, 80], ['B', 510, 80], ['C', 510, 340], ['D', 130, 340]],
  'A-B:4', 'A-C:11', 'B-C:-2', 'C-D:3', 'D-C:8', 'D-A:2',
);

const big = graph(
  [['A', 50, 210], ['B', 190, 65], ['C', 190, 355], ['D', 320, 210], ['E', 450, 65], ['F', 450, 355], ['G', 590, 210]],
  'A-B:3', 'A-C:6', 'B-D:4', 'C-D:-1', 'B-E:9', 'D-E:2', 'D-F:5', 'C-F:8', 'E-G:3', 'F-G:2', 'G-D:4', 'D-A:7',
);

const cycle = graph(
  [['A', 80, 210], ['B', 270, 210], ['C', 500, 80], ['D', 500, 340]],
  'A-B:2', 'B-C:3', 'C-D:-6', 'D-B:1',
);

export const floydWarshallExamples: Example[] = [
  {
    id: 'easy',
    level: 'קלה',
    title: 'ארבעה צמתים',
    note: 'קשת שלילית אחת, בלי מעגל שלילי. עקבו אחרי השורה והעמודה של k.',
    graph: easy,
    randomize: (random) => reweightUntil(easy, random, (g) => !hasNegativeCycle(g)),
  },
  {
    id: 'large',
    level: 'גדולה',
    title: 'שבעה צמתים',
    note: 'הרבה זוגות משתפרים יותר מפעם אחת, ככל שמותר לעבור דרך עוד צמתים.',
    graph: big,
    randomize: (random) => reweightUntil(big, random, (g) => !hasNegativeCycle(g)),
  },
  {
    id: 'cycle',
    level: 'מקרה מיוחד',
    title: 'מעגל שלילי',
    note: 'שימו לב לאלכסון: ערך שלילי בו אומר שיש מעגל שלילי.',
    graph: cycle,
    randomize: (random) => reweightUntil(cycle, random, hasNegativeCycle),
  },
];
