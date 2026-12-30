import type { Edge, Graph, GraphNode } from '../core/types.ts';

export const nodes = (spec: [string, number, number][]): GraphNode[] => spec.map(([id, x, y]) => ({ id, x, y }));

/** "A-B" או "A-B:4" */
export const edges = (...spec: string[]): Edge[] =>
  spec.map((text) => {
    const [pair, w] = text.split(':');
    const [from, to] = pair.split('-');
    return { from, to, w: w === undefined ? 1 : Number(w) };
  });

const SMALL: [number, number][] = [
  [60, 210],
  [220, 80],
  [220, 340],
  [410, 80],
  [410, 340],
  [570, 210],
];

const LARGE: [number, number][] = [
  [45, 210],
  [180, 60],
  [180, 210],
  [180, 360],
  [320, 60],
  [320, 210],
  [320, 360],
  [460, 60],
  [460, 210],
  [460, 360],
  [595, 210],
];

const place = (spots: [number, number][], ids: string) =>
  ids.split(' ').map((id, i) => ({ id, x: spots[i][0], y: spots[i][1] }));

/** שישה צמתים: שמאל, שניים, שניים, ימין */
export const small = (ids: string) => place(SMALL, ids);
/** אחד-עשר צמתים: שמאל, שלוש עמודות של שלושה, ימין */
export const large = (ids: string) => place(LARGE, ids);

export const largeNodes = large('S A B C D E F G H I J');

export const between = (random: () => number, min: number, max: number) => min + Math.floor(random() * (max - min + 1));

/** מגריל משקלים חדשים. קשת שלילית נשארת שלילית */
export const reweight = (graph: Graph, random: () => number, max = 9): Graph => ({
  ...graph,
  edges: graph.edges.map((e) => ({ ...e, w: e.w < 0 ? -between(random, 1, 4) : between(random, 1, max) })),
});

/** מגריל עד שהתכונה המיוחדת של הדוגמה נשמרת */
export function reweightUntil(graph: Graph, random: () => number, keep: (g: Graph) => boolean, max = 9): Graph {
  for (let attempt = 0; attempt < 300; attempt++) {
    const next = reweight(graph, random, max);
    if (keep(next)) return next;
  }
  return graph;
}
