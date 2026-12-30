import { formatDist, ltr, neighbors } from '../core/graph.ts';
import { nodeQuiz } from '../core/quiz.ts';
import { byNode, createRecorder } from '../core/recorder.ts';
import type { Graph, NodeId, Step } from '../core/types.ts';
import { distanceCells, names } from './shared.ts';

const compare = (a: number, b: number) => (a === b ? 0 : a < b ? -1 : 1);

export function prim(graph: Graph): Step[] {
  const rec = createRecorder(graph);
  const { nodeStates, edgeStates, badges } = rec;
  const key = byNode(graph, () => Infinity);
  const parent = byNode<NodeId | null>(graph, () => null);
  const treeEdge: Record<NodeId, string> = {};
  const open = new Set(graph.nodes.map((n) => n.id));
  const chosen: string[] = [];
  let total = 0;
  let changed = new Set<NodeId>();
  let round = 0;

  const ordered = () => [...open].sort((a, b) => compare(key[a], key[b]) || a.localeCompare(b));
  const items = () =>
    ordered().map((id) => ({
      id,
      label: id,
      sub: `k=${formatDist(key[id])}`,
      mark: key[id] === Infinity ? ('far' as const) : undefined,
    }));
  const setKey = (id: NodeId, value: number) => {
    key[id] = value;
    badges[id] = formatDist(value);
    changed.add(id);
  };
  const newRow = (u: NodeId | null) => {
    const i = round++;
    changed = new Set();
    rec.row(() => [
      { v: String(i) },
      { v: u ?? '—' },
      ...distanceCells(graph, key, parent, nodeStates, changed),
      { v: names(ordered()) },
    ]);
  };

  for (const { id } of graph.nodes) badges[id] = '∞';
  newRow(null);
  setKey(graph.source, 0);
  nodeStates[graph.source] = 'frontier';
  rec.push(0, `מתחילים מ-${ltr(graph.source)}. לכל צומת key: מחיר הקשת הזולה ביותר שמחברת אותו לכתם.`, {
    structure: items(),
  });

  while (open.size > 0) {
    const u = ordered()[0];
    if (key[u] === Infinity) break;
    const tied = [...open].filter((id) => id !== u && key[id] === key[u]);
    const quiz = nodeQuiz(graph, {
      question: 'איזה צומת מצטרף עכשיו לעץ?',
      correct: u,
      alsoCorrect: tied,
      explain: tied.length ? `יש תיקו על ${ltr(key[u])}. אנחנו ממשיכים עם ${ltr(u)} (לפי א״ב).` : `ל-${ltr(u)} ה-key הקטן ביותר: ${ltr(key[u])}.`,
      why: (id) => (open.has(id) ? `ל-${ltr(id)} יש key ${ltr(formatDist(key[id]))}, ויש קטן ממנו.` : `${ltr(id)} כבר בעץ.`),
    });
    open.delete(u);
    nodeStates[u] = 'current';
    if (treeEdge[u]) {
      edgeStates[treeEdge[u]] = 'tree';
      chosen.push(treeEdge[u]);
      total += key[u];
    }
    newRow(u);
    rec.push(
      1,
      treeEdge[u]
        ? `${ltr(u)} מצטרף לעץ דרך ${ltr(parent[u]!)} במחיר ${ltr(key[u])}. משקל העץ: ${ltr(total)}.`
        : `${ltr(u)} הוא הצומת הראשון בעץ.`,
      { structure: items(), now: u, quiz },
    );

    for (const { to: v, w, edge } of neighbors(graph, u)) {
      if (!open.has(v)) continue;
      const travel = { edge, from: u };
      if (w < key[v]) {
        const old = formatDist(key[v]);
        if (treeEdge[v]) edgeStates[treeEdge[v]] = 'idle';
        treeEdge[v] = edge;
        setKey(v, w);
        parent[v] = u;
        nodeStates[v] = 'frontier';
        edgeStates[edge] = 'active';
        rec.push(2, `הקשת אל ${ltr(v)} עולה ${ltr(w)}, פחות מ-${ltr(old)}: מעדכנים.`, { structure: items(), now: u, travel });
      } else {
        const before = edgeStates[edge];
        edgeStates[edge] = 'rejected';
        rec.push(3, `הקשת אל ${ltr(v)} עולה ${ltr(w)}, לא זולה מ-${ltr(key[v])}: לא משנים.`, {
          structure: items(),
          now: u,
          travel,
        });
        edgeStates[edge] = before;
      }
    }
    nodeStates[u] = 'done';
    rec.push(4, `סיימנו עם ${ltr(u)}.`, { structure: items() });
  }

  const outside = [...open];
  rec.push(
    4,
    outside.length
      ? `סיימנו. אל ${ltr(outside.sort().join(', '))} אין קשת מהכתם, לכן יש עץ רק לרכיב של ${ltr(graph.source)}, במשקל ${ltr(total)}.`
      : `כל הצמתים בעץ. העץ המינימלי במשקל ${ltr(total)}.`,
    { structure: items(), result: { treeEdges: [...chosen], total, parent: { ...parent } } },
  );
  return rec.steps;
}
