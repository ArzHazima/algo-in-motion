import { describe, expect, it } from 'vitest';
import { bellmanFord } from '../src/algorithms/bellmanFord.ts';
import { trueDistances } from '../src/algorithms/bellmanDistances.ts';
import { bfs } from '../src/algorithms/bfs.ts';
import { algorithms } from '../src/algorithms/catalog.ts';
import { dfs } from '../src/algorithms/dfs.ts';
import { dijkstra } from '../src/algorithms/dijkstra.ts';
import { floydWarshall } from '../src/algorithms/floydWarshall.ts';
import { fordFulkerson } from '../src/algorithms/fordFulkerson.ts';
import { kruskal } from '../src/algorithms/kruskal.ts';
import { prim } from '../src/algorithms/prim.ts';
import { scc } from '../src/algorithms/scc.ts';
import { topological } from '../src/algorithms/topological.ts';
import { edgeId, neighbors } from '../src/core/graph.ts';
import type { Algorithm, Edge, Graph, NodeId, Result } from '../src/core/types.ts';
import { dijkstraExamples, dijkstraFails } from '../src/examples/dijkstra.ts';

/** mulberry32: אקראי עם זרע, כדי שאפשר לשחזר כשל */
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Options {
  directed?: boolean;
  min?: number;
  max?: number;
  maxNodes?: number;
  antiparallel?: boolean;
}

function randomGraph(seed: number, { directed, min = 1, max = 1, maxNodes = 7, antiparallel = true }: Options = {}): Graph {
  const random = rng(seed);
  const n = 2 + Math.floor(random() * (maxNodes - 1));
  const ids = ['S', 'A', 'B', 'C', 'D', 'E', 'T'].slice(0, n);
  const isDirected = directed ?? random() < 0.5;
  const density = 0.2 + random() * 0.6;
  const edges: Edge[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j || (!isDirected && j < i) || random() > density) continue;
      if (!antiparallel && edges.some((e) => e.from === ids[j] && e.to === ids[i])) continue;
      edges.push({ from: ids[i], to: ids[j], w: min + Math.floor(random() * (max - min + 1)) });
    }
  }
  return {
    directed: isDirected,
    weighted: true,
    source: 'S',
    sink: ids[n - 1],
    nodes: ids.map((id) => ({ id, x: 0, y: 0 })),
    edges,
  };
}

const solve = (run: Algorithm, graph: Graph): Result => run(graph).at(-1)!.result!;
const seeds = (count: number) => Array.from({ length: count }, (_, i) => i + 1);
const ids = (graph: Graph) => graph.nodes.map((n) => n.id);

/** כוח גס: עוברים על כל המסלולים הפשוטים מהמקור */
function bruteDistances(graph: Graph): Record<NodeId, number> {
  const best: Record<NodeId, number> = Object.fromEntries(ids(graph).map((id) => [id, Infinity]));
  const seen = new Set<NodeId>();
  const walk = (u: NodeId, cost: number) => {
    best[u] = Math.min(best[u], cost);
    seen.add(u);
    for (const { to, w } of neighbors(graph, u)) if (!seen.has(to)) walk(to, cost + w);
    seen.delete(u);
  };
  walk(graph.source, 0);
  return best;
}

/** כל הצמתים שאפשר להגיע אליהם מ-u בקשת אחת או יותר */
function reach(graph: Graph, u: NodeId): Set<NodeId> {
  const out = new Set<NodeId>();
  const walk = (x: NodeId) => {
    for (const { to } of neighbors(graph, x)) {
      if (out.has(to)) continue;
      out.add(to);
      walk(to);
    }
  };
  walk(u);
  return out;
}

/** כוח גס: עוברים על כל המעגלים הפשוטים הנגישים מהמקור */
function bruteNegativeCycle(graph: Graph): boolean {
  const reachable = reach(graph, graph.source).add(graph.source);
  let found = false;
  for (const start of reachable) {
    const seen = new Set<NodeId>();
    const walk = (u: NodeId, cost: number) => {
      seen.add(u);
      for (const { to, w } of neighbors(graph, u)) {
        if (to === start && cost + w < 0) found = true;
        else if (!seen.has(to)) walk(to, cost + w);
      }
      seen.delete(u);
    };
    walk(start, 0);
  }
  return found;
}

const hasCycle = (graph: Graph) => ids(graph).some((id) => reach(graph, id).has(id));

function expectValidTree(graph: Graph, { dist, parent }: Result) {
  for (const id of ids(graph)) {
    const p = parent![id];
    if (p === null) {
      expect(id === graph.source || dist![id] === Infinity).toBe(true);
      continue;
    }
    const edge = neighbors(graph, p).find((x) => x.to === id);
    expect(edge).toBeDefined();
    expect(dist![id]).toBe(dist![p] + edge!.w);
  }
}

describe('מסלולים קצרים מול כוח גס', () => {
  it.each([
    ['BFS', bfs, { min: 1, max: 1 }],
    ['Dijkstra', dijkstra, { min: 0, max: 9 }],
  ] as const)('%s', (_name, run, options) => {
    for (const seed of seeds(1500)) {
      const graph = randomGraph(seed, options);
      const result = solve(run, graph);
      expect(result.dist, `seed ${seed}`).toEqual(bruteDistances(graph));
      expectValidTree(graph, result);
    }
  });

  it('Bellman-Ford, כולל מעגלים שליליים', () => {
    let cycles = 0;
    for (const seed of seeds(1500)) {
      const graph = randomGraph(seed, { directed: true, min: -3, max: 9 });
      const result = solve(bellmanFord, graph);
      const expected = bruteNegativeCycle(graph);
      expect(result.hasCycle, `seed ${seed}`).toBe(expected);
      if (expected) cycles++;
      else {
        expect(result.dist, `seed ${seed}`).toEqual(bruteDistances(graph));
        expectValidTree(graph, result);
      }
    }
    expect(cycles).toBeGreaterThan(100);
  });
});

describe('Floyd-Warshall מול כוח גס', () => {
  it('כל הזוגות, כולל מעגלים שליליים', () => {
    let cycles = 0;
    for (const seed of seeds(1500)) {
      const graph = randomGraph(seed, { directed: true, min: -3, max: 9 });
      const result = solve(floydWarshall, graph);
      // מעגל שלילי בכל מקום בגרף, לא רק מהמקור
      const expected = ids(graph).some((source) => bruteNegativeCycle({ ...graph, source }));
      expect(result.hasCycle, `seed ${seed}`).toBe(expected);
      if (expected) cycles++;
      else {
        for (const source of ids(graph)) {
          expect(result.matrix![source], `seed ${seed}`).toEqual(bruteDistances({ ...graph, source }));
        }
      }
    }
    expect(cycles).toBeGreaterThan(100);
    expect(cycles).toBeLessThan(1400);
  });
});

describe('סדר ומעגלים מול כוח גס', () => {
  const graphs = seeds(1500).map((seed) => randomGraph(seed, { directed: true }));

  it('DFS מזהה מעגל', () => {
    graphs.forEach((graph, i) => expect(solve(dfs, graph).hasCycle, `seed ${i + 1}`).toBe(hasCycle(graph)));
  });

  it('מיון טופולוגי', () => {
    graphs.forEach((graph, i) => {
      const result = solve(topological, graph);
      expect(result.hasCycle, `seed ${i + 1}`).toBe(hasCycle(graph));
      if (result.hasCycle) return;
      const order = result.order!;
      expect([...order].sort()).toEqual(ids(graph).sort());
      for (const e of graph.edges) expect(order.indexOf(e.from)).toBeLessThan(order.indexOf(e.to));
    });
  });

  it('SCC: הגעה הדדית', () => {
    graphs.forEach((graph, i) => {
      const from = new Map(ids(graph).map((id) => [id, reach(graph, id).add(id)]));
      const expected = new Set(
        ids(graph).map((u) => ids(graph).filter((v) => from.get(u)!.has(v) && from.get(v)!.has(u)).sort().join()),
      );
      const actual = solve(scc, graph).components!.map((c) => [...c].sort().join());
      expect([...actual].sort(), `seed ${i + 1}`).toEqual([...expected].sort());
    });
  });
});

/** רכיב לכל צומת לפי קבוצת קשתות, בלי תלות בכיוון */
function connect(graph: Graph, edges: Edge[]) {
  const root = new Map(ids(graph).map((id) => [id, id]));
  const find = (x: NodeId): NodeId => (root.get(x) === x ? x : find(root.get(x)!));
  let merges = 0;
  for (const e of edges) {
    const a = find(e.from);
    const b = find(e.to);
    if (a === b) continue;
    root.set(a, b);
    merges++;
  }
  return { find, merges };
}

/** כוח גס: כל תת-קבוצות הקשתות. יער פורש מינימלי = הכי הרבה איחודים, בלי מעגל, הכי זול */
function bruteForest(graph: Graph): number {
  const want = connect(graph, graph.edges).merges;
  let best = Infinity;
  for (let mask = 0; mask < 1 << graph.edges.length; mask++) {
    const chosen = graph.edges.filter((_, i) => mask & (1 << i));
    if (chosen.length !== want || connect(graph, chosen).merges !== want) continue;
    best = Math.min(best, chosen.reduce((s, e) => s + e.w, 0));
  }
  return best;
}

describe('עץ פורש מינימלי מול כוח גס', () => {
  const graphs = seeds(500).map((seed) => randomGraph(seed, { directed: false, min: 1, max: 9, maxNodes: 6 }));
  const weight = (graph: Graph, chosen: string[]) =>
    graph.edges.filter((e) => chosen.includes(edgeId(e))).reduce((s, e) => s + e.w, 0);

  it('Kruskal', () => {
    graphs.forEach((graph, i) => {
      const result = solve(kruskal, graph);
      const chosen = graph.edges.filter((e) => result.treeEdges!.includes(edgeId(e)));
      expect(connect(graph, chosen).merges, `seed ${i + 1}`).toBe(chosen.length);
      expect(weight(graph, result.treeEdges!)).toBe(result.total);
      expect(result.total, `seed ${i + 1}`).toBe(bruteForest(graph));
    });
  });

  it('Prim: העץ של הרכיב של המקור', () => {
    graphs.forEach((graph, i) => {
      const { find } = connect(graph, graph.edges);
      const inside = (id: NodeId) => find(id) === find(graph.source);
      const component: Graph = {
        ...graph,
        nodes: graph.nodes.filter((n) => inside(n.id)),
        edges: graph.edges.filter((e) => inside(e.from)),
      };
      const result = solve(prim, graph);
      expect(result.treeEdges!.length, `seed ${i + 1}`).toBe(component.nodes.length - 1);
      expect(weight(graph, result.treeEdges!)).toBe(result.total);
      expect(result.total, `seed ${i + 1}`).toBe(bruteForest(component));
    });
  });
});

describe('Ford-Fulkerson מול כוח גס', () => {
  it('זרימה מקסימלית = החתך הזול ביותר', () => {
    for (const seed of seeds(1500)) {
      const graph = randomGraph(seed, { directed: true, min: 1, max: 9, antiparallel: false });
      const result = solve(fordFulkerson, graph);
      const s = graph.source;
      const t = graph.sink!;
      const middle = ids(graph).filter((id) => id !== s && id !== t);
      const capacity = (side: Set<NodeId>) =>
        graph.edges.filter((e) => side.has(e.from) && !side.has(e.to)).reduce((sum, e) => sum + e.w, 0);
      let best = Infinity;
      for (let mask = 0; mask < 1 << middle.length; mask++) {
        best = Math.min(best, capacity(new Set([s, ...middle.filter((_, i) => mask & (1 << i))])));
      }
      expect(result.total, `seed ${seed}`).toBe(best);
      expect(capacity(new Set(result.sourceSide))).toBe(best);

      // חוקיות הזרימה: בתוך הקיבולת, ומה שנכנס לצומת יוצא ממנו
      for (const e of graph.edges) {
        expect(result.flow![edgeId(e)]).toBeGreaterThanOrEqual(0);
        expect(result.flow![edgeId(e)]).toBeLessThanOrEqual(e.w);
      }
      for (const id of middle) {
        const through = (side: 'from' | 'to') =>
          graph.edges.filter((e) => e[side] === id).reduce((sum, e) => sum + result.flow![edgeId(e)], 0);
        expect(through('to')).toBe(through('from'));
      }
    }
  });
});

describe('צעדים, שאלות ודוגמאות', () => {
  const cases = algorithms.flatMap((def) => def.examples.map((e) => [def.id, e.id, def, e] as const));

  it('לכל אלגוריתם לפחות שלוש דוגמאות', () => {
    expect(algorithms).toHaveLength(10);
    for (const def of algorithms) expect(def.examples.length).toBeGreaterThanOrEqual(3);
  });

  it.each(cases)('%s / %s', (_a, _e, def, example) => {
    const graphs = [example.graph];
    const random = rng(7);
    if (example.randomize) for (let i = 0; i < 60; i++) graphs.push(example.randomize(random));

    for (const graph of graphs) {
      const nodeIds = ids(graph);
      const edgeIds = graph.edges.map(edgeId);
      const columns = def.table.columns(graph).length;
      const steps = def.run(graph);
      expect(steps.at(-1)!.result).toBeDefined();
      for (const step of steps) {
        expect(def.phases[step.phase]).toBeDefined();
        expect(step.text.length).toBeGreaterThan(0);
        if (step.travel) expect(edgeIds).toContain(step.travel.edge);
        for (const row of step.table) expect(row).toHaveLength(columns);
        const keys = step.structure.map((i) => i.id);
        expect(new Set(keys).size).toBe(keys.length);
        if (step.quiz) {
          const options = step.quiz.target === 'node' ? nodeIds : edgeIds;
          expect(options).toContain(step.quiz.correct);
          for (const also of step.quiz.alsoCorrect) expect(options).toContain(also);
        }
      }
    }
  }, 30_000);

  it('המקרים המיוחדים נשארים מיוחדים גם אחרי מספרים חדשים', () => {
    const random = rng(99);
    const special = (algorithm: string, example: string) =>
      algorithms.find((a) => a.id === algorithm)!.examples.find((e) => e.id === example)!;

    const negative = dijkstraExamples.find((e) => e.id === 'negative')!;
    const cycle = special('bellman-ford', 'cycle');
    const cancel = special('ford-fulkerson', 'cancel');
    for (let i = 0; i < 200; i++) {
      const a = negative.randomize!(random);
      expect(dijkstraFails(a)).toBe(true);
      expect(trueDistances(a)).toEqual(bruteDistances(a));
      expect(solve(bellmanFord, cycle.randomize!(random)).hasCycle).toBe(true);
      expect(fordFulkerson(cancel.randomize!(random)).some((s) => s.phase === 4)).toBe(true);
    }
    const negativeLoop = special('floyd-warshall', 'cycle');
    for (let i = 0; i < 50; i++) expect(solve(floydWarshall, negativeLoop.randomize!(random)).hasCycle).toBe(true);
    expect(solve(topological, special('topological', 'cycle').graph).hasCycle).toBe(true);
    expect(solve(dfs, special('dfs', 'dag').graph).hasCycle).toBe(false);
  });
});
