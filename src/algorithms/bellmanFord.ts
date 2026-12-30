import { edgeId, edgeName, formatDist, ltr, sum } from '../core/graph.ts';
import { edgeQuiz } from '../core/quiz.ts';
import { byNode, createRecorder } from '../core/recorder.ts';
import type { Edge, Graph, NodeId, Step, StructureItem } from '../core/types.ts';
import { distanceCells } from './shared.ts';

/** לגרף מכוון. הקשתות נסרקות בסדר שבו הן רשומות */
export function bellmanFord(graph: Graph): Step[] {
  const rec = createRecorder(graph);
  const { nodeStates, edgeStates, badges } = rec;
  const dist = byNode(graph, () => Infinity);
  const parent = byNode<NodeId | null>(graph, () => null);
  const n = graph.nodes.length;
  const treeEdge: Record<NodeId, string> = {};
  let changed = new Set<NodeId>();

  const items = (at = -1): StructureItem[] =>
    graph.edges.map((e, i) => ({
      id: edgeId(e),
      label: edgeName(e, true),
      sub: String(e.w),
      mark: i === at ? 'current' : i < at ? 'done' : undefined,
    }));
  const setDist = (id: NodeId, value: number) => {
    dist[id] = value;
    badges[id] = formatDist(value);
    changed.add(id);
  };
  const newRow = (label: string) => {
    changed = new Set();
    rec.row(() => [
      { v: label },
      { v: changed.size ? [...changed].join(', ') : '—' },
      ...distanceCells(graph, dist, parent, nodeStates, changed),
    ]);
  };
  const resetStates = () => {
    for (const { id } of graph.nodes) nodeStates[id] = dist[id] === Infinity ? 'idle' : 'frontier';
  };
  const check = (e: Edge) => dist[e.from] !== Infinity && dist[e.from] + e.w < dist[e.to];
  const arithmetic = (e: Edge) => ltr(`${sum(dist[e.from], e.w)}=${dist[e.from] + e.w}`);

  for (const { id } of graph.nodes) badges[id] = '∞';
  newRow('0');
  setDist(graph.source, 0);
  nodeStates[graph.source] = 'frontier';
  rec.push(0, `מתחילים: ${ltr(`d[${graph.source}]=0`)}, כל השאר ${ltr('∞')}.`, { structure: items() });

  for (let round = 1; round <= n - 1; round++) {
    newRow(String(round));
    rec.push(1, `סיבוב ${ltr(round)} מתוך ${ltr(n - 1)}: עוברים על כל הקשתות לפי הסדר.`, { structure: items() });
    let any = false;

    for (let i = 0; i < graph.edges.length; i++) {
      const e = graph.edges[i];
      const id = edgeId(e);
      const before = edgeStates[id];
      const travel = { edge: id, from: e.from };
      const name = ltr(edgeName(e, true));
      resetStates();
      nodeStates[e.from] = 'current';

      if (check(e)) {
        const rest = graph.edges.slice(i);
        const quiz = edgeQuiz(graph, {
          question: 'איזו קשת תשפר עכשיו מרחק? (לפי סדר הרשימה)',
          correct: id,
          explain: `${arithmetic(e)} קטן מ-${ltr(formatDist(dist[e.to]))}.`,
          why: (other) => {
            const found = rest.find((x) => edgeId(x) === other);
            if (!found) return 'את הקשת הזאת כבר בדקנו בסיבוב הנוכחי.';
            return check(found) ? 'גם היא תשפר, אבל יש קשת משפרת לפניה ברשימה.' : 'הקשת הזאת לא משפרת כרגע.';
          },
        });
        const old = formatDist(dist[e.to]);
        const sumText = arithmetic(e);
        if (treeEdge[e.to]) edgeStates[treeEdge[e.to]] = 'idle';
        treeEdge[e.to] = id;
        setDist(e.to, dist[e.from] + e.w);
        parent[e.to] = e.from;
        any = true;
        edgeStates[id] = 'active';
        rec.push(2, `${name} משפרת את ${ltr(e.to)}: ${sumText} קטן מ-${ltr(old)}.`, {
          structure: items(i),
          now: e.from,
          travel,
          quiz,
        });
        edgeStates[id] = 'tree';
      } else {
        edgeStates[id] = 'rejected';
        rec.push(
          3,
          dist[e.from] === Infinity
            ? `${name}: ${ltr(e.from)} עדיין ${ltr('∞')}, אין מה לעדכן.`
            : `${name}: אין שיפור, ${arithmetic(e)} לא קטן מ-${ltr(formatDist(dist[e.to]))}.`,
          { structure: items(i), now: e.from, travel },
        );
        edgeStates[id] = before;
      }
    }

    resetStates();
    if (!any) {
      rec.push(4, `בסיבוב ${ltr(round)} שום מרחק לא השתנה, ולכן אפשר לעצור.`, { structure: items(graph.edges.length) });
      break;
    }
  }

  newRow('בדיקה');
  rec.push(5, 'סיבוב בדיקה: אם קשת כלשהי עדיין משפרת, יש מעגל שלילי.', { structure: items() });
  const bad = graph.edges.find(check);

  if (bad) {
    const cycle = findCycle(parent, bad, n);
    for (const id of Object.keys(edgeStates)) edgeStates[id] = 'idle';
    for (let i = 0; i < cycle.length; i++) {
      const edge = `${cycle[i]}-${cycle[(i + 1) % cycle.length]}`;
      if (edge in edgeStates) edgeStates[edge] = 'rejected';
    }
    for (const id of cycle) nodeStates[id] = 'current';
    rec.push(
      6,
      `${ltr(edgeName(bad, true))} עדיין משפרת, ולכן יש מעגל שלילי: ${ltr([...cycle, cycle[0]].join('→'))}. אין מרחקים קצרים ביותר.`,
      {
        structure: items(graph.edges.indexOf(bad)),
        travel: { edge: edgeId(bad), from: bad.from },
        result: { hasCycle: true },
      },
    );
  } else {
    for (const { id } of graph.nodes) if (dist[id] !== Infinity) nodeStates[id] = 'done';
    rec.push(6, 'אף קשת לא משפרת: אין מעגל שלילי, והמרחקים סופיים.', {
      structure: items(graph.edges.length),
      result: { hasCycle: false, dist: { ...dist }, parent: { ...parent } },
    });
  }
  return rec.steps;
}

/** הולכים אחורה על ההורים עד שצומת חוזר, ומחזירים את המעגל בכיוון הקשתות */
function findCycle(parent: Record<NodeId, NodeId | null>, bad: Edge, n: number): NodeId[] {
  const p = { ...parent, [bad.to]: bad.from };
  let x: NodeId = bad.to;
  for (let i = 0; i < n; i++) x = p[x] ?? x;
  const cycle = [x];
  for (let y = p[x]; y && y !== x && cycle.length <= n; y = p[y]) cycle.push(y);
  return cycle.reverse();
}
