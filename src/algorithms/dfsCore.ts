import { edgeName, ltr, neighbors, type Neighbor } from '../core/graph.ts';
import { edgeQuiz, nodeQuiz } from '../core/quiz.ts';
import { byNode, createRecorder } from '../core/recorder.ts';
import type { Cell, Graph, NodeId, Quiz } from '../core/types.ts';
import { names } from './shared.ts';

export type Recorder = ReturnType<typeof createRecorder>;

export interface Visit {
  graph: Graph;
  rec: Recorder;
  /** מהראש (האחרון שנכנס) לתחתית */
  stack: NodeId[];
  color: Record<NodeId, 'white' | 'gray' | 'black'>;
  d: Record<NodeId, number>;
  f: Record<NodeId, number>;
  time: number;
  step: number;
  changed: NodeId | null;
}

export function createVisit(graph: Graph): Visit {
  return {
    graph,
    rec: createRecorder(graph),
    stack: [],
    color: byNode(graph, () => 'white' as const),
    d: byNode(graph, () => 0),
    f: byNode(graph, () => 0),
    time: 0,
    step: 0,
    changed: null,
  };
}

export const stackItems = (v: Visit) => v.stack.map((id) => ({ id, label: id, sub: `d=${v.d[id]}` }));

const times = (v: Visit, id: NodeId) => (v.d[id] ? `${v.d[id]}/${v.f[id] || '–'}` : '');

/** שורה בטבלה לכל גילוי או סיום */
export function visitRow(v: Visit, node: NodeId) {
  const i = ++v.step;
  v.changed = node;
  v.rec.row(() => [
    { v: String(i) },
    { v: node },
    ...v.graph.nodes.map(({ id }): Cell => {
      const state = v.rec.nodeStates[id];
      return {
        v: times(v, id) || '—',
        state: state === 'current' || state === 'done' ? state : undefined,
        changed: id === v.changed,
      };
    }),
    { v: names(v.stack) },
  ]);
}

export function paint(v: Visit) {
  for (const { id } of v.graph.nodes) {
    v.rec.nodeStates[id] = v.color[id] === 'white' ? 'idle' : v.color[id] === 'black' ? 'done' : 'frontier';
    v.rec.badges[id] = times(v, id);
  }
  if (v.stack[0]) v.rec.nodeStates[v.stack[0]] = 'current';
}

export interface Hooks {
  discover(u: NodeId, parent: NodeId | null, edge: string | null, quiz: Quiz): void;
  /** קשת לצומת שכבר התגלה. מחזירים false כדי לעצור את כל הריצה */
  seen(u: NodeId, neighbor: Neighbor, quiz: Quiz | undefined): boolean;
  finish(u: NodeId, quiz: Quiz): void;
}

/** DFS רקורסיבי מצומת לבן אחד. מחזיר false אם אחד ה-hooks ביקש לעצור */
export function visit(v: Visit, hooks: Hooks, u: NodeId, parent: NodeId | null, edge: string | null): boolean {
  const out = neighbors(v.graph, u);
  const quiz = parent === null ? rootQuiz(v, u) : discoverQuiz(v, parent, u);
  v.color[u] = 'gray';
  v.d[u] = ++v.time;
  v.stack.unshift(u);
  if (edge) v.rec.edgeStates[edge] = 'tree';
  paint(v);
  visitRow(v, u);
  hooks.discover(u, parent, edge, quiz);

  for (const next of out) {
    if (v.color[next.to] === 'white') {
      if (!visit(v, hooks, next.to, u, next.edge)) return false;
      paint(v);
    } else if (!hooks.seen(u, next, v.color[next.to] === 'gray' ? backQuiz(v, next) : undefined)) {
      return false;
    }
  }

  const finishing = nodeQuiz(v.graph, {
    question: 'איזה צומת מסתיים עכשיו?',
    correct: u,
    explain: `לכל השכנים של ${ltr(u)} כבר התגלו, והוא בראש המחסנית.`,
    why: (id) =>
      v.color[id] === 'black'
        ? `${ltr(id)} כבר הסתיים.`
        : v.stack.includes(id)
          ? `${ltr(id)} במחסנית, אבל מעליו יש צומת שצריך להסתיים קודם.`
          : `${ltr(id)} עוד לא התגלה.`,
  });
  v.color[u] = 'black';
  v.f[u] = ++v.time;
  v.stack.shift();
  paint(v);
  v.rec.nodeStates[u] = 'done';
  visitRow(v, u);
  hooks.finish(u, finishing);
  return true;
}

function rootQuiz(v: Visit, u: NodeId): Quiz {
  return nodeQuiz(v.graph, {
    question: 'מאיזה צומת מתחילים עכשיו DFS חדש?',
    correct: u,
    explain: `המחסנית ריקה, ו-${ltr(u)} הוא הבא בתור להתחלה.`,
    why: (id) => (v.color[id] === 'white' ? `${ltr(id)} לבן, אבל יש צומת שקודם לו בסדר.` : `${ltr(id)} כבר התגלה.`),
  });
}

function discoverQuiz(v: Visit, u: NodeId, next: NodeId): Quiz {
  const near = neighbors(v.graph, u).map((n) => n.to);
  return nodeQuiz(v.graph, {
    question: `עומדים על ${ltr(u)}. איזה צומת יתגלה עכשיו?`,
    correct: next,
    explain: `${ltr(next)} הוא השכן הלבן הבא (לפי א״ב) של ${ltr(u)}.`,
    why: (id) =>
      v.color[id] !== 'white'
        ? `${ltr(id)} כבר התגלה.`
        : near.includes(id)
          ? `${ltr(id)} שכן לבן, אבל יש אחד לפניו בסדר א״ב.`
          : `אין קשת מ-${ltr(u)} אל ${ltr(id)}.`,
  });
}

function backQuiz(v: Visit, next: Neighbor): Quiz {
  const edge = v.graph.edges.find((e) => `${e.from}-${e.to}` === next.edge)!;
  return edgeQuiz(v.graph, {
    question: 'איזו קשת סוגרת מעגל? (לחצו על קשת)',
    correct: next.edge,
    explain: `${ltr(edgeName(edge, true))} חוזרת לצומת שעדיין במחסנית, ולכן יש מעגל.`,
    why: () => 'קשת סוגרת מעגל רק אם היא מהצומת הנוכחי אל צומת שעדיין במחסנית.',
  });
}
