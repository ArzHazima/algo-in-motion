import { edgeId, formatDist, ltr, neighbors, sum, type Neighbor } from '../core/graph.ts';
import { edgeQuiz, nodeQuiz } from '../core/quiz.ts';
import { byNode, createRecorder } from '../core/recorder.ts';
import type { Graph, NodeId, Quiz, Step } from '../core/types.ts';
import { trueDistances } from './bellmanDistances.ts';
import { distanceCells, names } from './shared.ts';

const compare = (a: number, b: number) => (a === b ? 0 : a < b ? -1 : 1);

export function dijkstra(graph: Graph): Step[] {
  const rec = createRecorder(graph);
  const { nodeStates, edgeStates, badges } = rec;
  const dist = byNode(graph, () => Infinity);
  const parent = byNode<NodeId | null>(graph, () => null);
  const s = graph.source;
  const open = new Set(graph.nodes.map((n) => n.id));
  let changed = new Set<NodeId>();
  let round = 0;
  /** קשת העץ הנוכחית שנכנסת לכל צומת */
  const treeEdge: Record<NodeId, string> = {};

  const ordered = () => [...open].sort((a, b) => compare(dist[a], dist[b]) || a.localeCompare(b));
  const items = () =>
    ordered().map((id) => ({
      id,
      label: id,
      sub: `d=${formatDist(dist[id])}`,
      mark: dist[id] === Infinity ? ('far' as const) : undefined,
    }));
  const setDist = (id: NodeId, value: number) => {
    dist[id] = value;
    badges[id] = formatDist(value);
    changed.add(id);
  };
  const newRow = (u: NodeId | null) => {
    const i = round++;
    changed = new Set();
    rec.row(() => [
      { v: String(i) },
      { v: u ?? '—' },
      ...distanceCells(graph, dist, parent, nodeStates, changed),
      { v: names(ordered()) },
    ]);
  };

  for (const { id } of graph.nodes) badges[id] = '∞';
  newRow(null);
  setDist(s, 0);
  nodeStates[s] = 'frontier';
  rec.push(0, `מתחילים: ${ltr(`d[${s}]=0`)}, כל השאר ${ltr('∞')}, וכל הצמתים בתור העדיפויות.`, {
    structure: items(),
  });

  while (open.size > 0) {
    const u = ordered()[0];
    if (dist[u] === Infinity) break;
    const quiz = extractQuiz(graph, u, open, dist);
    open.delete(u);
    nodeStates[u] = 'current';
    newRow(u);
    rec.push(1, `${ltr(u)} הוא הקרוב ביותר בתור (${ltr(`d=${dist[u]}`)}), לכן נועלים אותו.`, {
      structure: items(),
      now: u,
      quiz,
    });

    const out = neighbors(graph, u);
    for (let i = 0; i < out.length; i++) {
      const { to: v, w, edge } = out[i];
      const candidate = dist[u] + w;
      const before = edgeStates[edge];
      const travel = { edge, from: u };
      if (!open.has(v)) {
        // בגרף תקין זה לא משפר כלום. כשזה כן משפר, זו בדיוק הטעות של Dijkstra
        if (candidate < dist[v]) {
          edgeStates[edge] = 'rejected';
          rec.push(
            2,
            `כאן הטעות: דרך ${ltr(u)} היה אפשר להגיע אל ${ltr(v)} במחיר ${ltr(`${sum(dist[u], w)}=${candidate}`)}, אבל ${ltr(v)} כבר ננעל ו-Dijkstra לא חוזר אליו.`,
            { structure: items(), now: u, travel },
          );
          edgeStates[edge] = before;
        }
        continue;
      }
      if (candidate < dist[v]) {
        const improveQuiz = relaxQuiz(graph, u, out.slice(i), edge, open, dist);
        const old = formatDist(dist[v]);
        if (treeEdge[v]) edgeStates[treeEdge[v]] = 'idle';
        treeEdge[v] = edge;
        setDist(v, candidate);
        parent[v] = u;
        nodeStates[v] = 'frontier';
        edgeStates[edge] = 'active';
        rec.push(3, `משפרים את ${ltr(v)}: ${ltr(`${sum(dist[u], w)}=${candidate}`)}, וזה קטן מ-${ltr(old)}.`, {
          structure: items(),
          now: u,
          quiz: improveQuiz,
          travel,
        });
        edgeStates[edge] = 'tree';
      } else {
        edgeStates[edge] = 'rejected';
        rec.push(4, `אין שיפור ל-${ltr(v)}: ${ltr(`${sum(dist[u], w)}=${candidate}`)} לא קטן מ-${ltr(formatDist(dist[v]))}.`, {
          structure: items(),
          now: u,
          travel,
        });
        edgeStates[edge] = before;
      }
    }

    nodeStates[u] = 'done';
    rec.push(5, `סיימנו עם ${ltr(u)}. המרחק שלו ${ltr(dist[u])} כבר לא ישתנה.`, { structure: items() });
  }

  rec.push(5, summary(graph, dist), { structure: items(), result: { dist: { ...dist }, parent: { ...parent } } });
  return rec.steps;
}

function summary(graph: Graph, dist: Record<NodeId, number>): string {
  if (graph.edges.some((e) => e.w < 0)) {
    const real = trueDistances(graph);
    const wrong = graph.nodes.map((n) => n.id).filter((id) => real[id] !== dist[id]);
    if (wrong.length) {
      const details = wrong.map((id) => `${ltr(id)}: קיבלנו ${ltr(formatDist(dist[id]))} במקום ${ltr(formatDist(real[id]))}`);
      return `Dijkstra טעה בגלל הקשת השלילית (${details.join(' | ')}). כאן צריך Bellman-Ford.`;
    }
  }
  const unreachable = graph.nodes.map((n) => n.id).filter((id) => dist[id] === Infinity);
  if (unreachable.length) {
    return `סיימנו. לצמתים ${ltr(unreachable.join(', '))} אין מסלול, והמרחק שלהם נשאר ${ltr('∞')}.`;
  }
  return 'התור ריק וסיימנו: כל המרחקים הקצרים ביותר נמצאו.';
}

function extractQuiz(graph: Graph, u: NodeId, open: Set<NodeId>, dist: Record<NodeId, number>): Quiz {
  const tied = [...open].filter((id) => id !== u && dist[id] === dist[u]);
  return nodeQuiz(graph, {
    question: 'איזה צומת ננעל עכשיו?',
    correct: u,
    alsoCorrect: tied,
    explain: tied.length
      ? `יש תיקו על ${ltr(`d=${dist[u]}`)}, וכל אחד מהם חוקי. אנחנו ממשיכים עם ${ltr(u)} (לפי א״ב).`
      : `ל-${ltr(u)} המרחק הקטן ביותר בתור: ${ltr(dist[u])}.`,
    why: (id) =>
      open.has(id)
        ? `ל-${ltr(id)} יש ${ltr(`d=${formatDist(dist[id])}`)}, ויש בתור צומת עם מרחק קטן יותר.`
        : `${ltr(id)} כבר ננעל קודם.`,
  });
}

function relaxQuiz(
  graph: Graph,
  u: NodeId,
  remaining: Neighbor[],
  correct: string,
  open: Set<NodeId>,
  dist: Record<NodeId, number>,
): Quiz {
  const target = remaining.find((n) => n.edge === correct)!;
  const all = new Map(graph.edges.map((e) => [edgeId(e), e]));
  return edgeQuiz(graph, {
    question: `ננעל ${ltr(u)}. איזו קשת תשפר עכשיו מרחק? (לחצו על קשת)`,
    correct,
    explain: `${ltr(`${sum(dist[u], target.w)}=${dist[u] + target.w}`)} קטן מ-${ltr(formatDist(dist[target.to]))}.`,
    why: (id) => {
      const next = remaining.find((n) => n.edge === id);
      if (!next || !all.has(id)) return `הקשת הזאת לא יוצאת מ-${ltr(u)}, או שכבר בדקנו אותה.`;
      if (!open.has(next.to)) return `${ltr(next.to)} כבר ננעל.`;
      if (dist[u] + next.w < dist[next.to]) return 'גם היא תשפר, אבל עוברים על השכנים לפי א״ב ויש קשת לפניה.';
      return `אין שיפור: ${ltr(`${sum(dist[u], next.w)}=${dist[u] + next.w}`)} לא קטן מ-${ltr(formatDist(dist[next.to]))}.`;
    },
  });
}
