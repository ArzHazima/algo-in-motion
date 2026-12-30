import { formatDist, ltr, neighbors } from '../core/graph.ts';
import { nodeQuiz } from '../core/quiz.ts';
import { byNode, createRecorder } from '../core/recorder.ts';
import type { Graph, NodeId, Step } from '../core/types.ts';
import { distanceCells, names } from './shared.ts';

export function bfs(graph: Graph): Step[] {
  const rec = createRecorder(graph);
  const { nodeStates, edgeStates, badges } = rec;
  const dist = byNode(graph, () => Infinity);
  const parent = byNode<NodeId | null>(graph, () => null);
  const s = graph.source;
  const queue: NodeId[] = [s];
  let changed = new Set<NodeId>();
  let round = 0;

  const items = () => queue.map((id) => ({ id, label: id, sub: `d=${dist[id]}` }));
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
      { v: names(queue) },
    ]);
  };

  for (const { id } of graph.nodes) badges[id] = '∞';
  newRow(null);
  setDist(s, 0);
  nodeStates[s] = 'frontier';
  rec.push(0, `מתחילים: המרחק של ${ltr(s)} הוא ${ltr(0)}, כל השאר ${ltr('∞')}, ובתור רק ${ltr(s)}.`, {
    structure: items(),
  });

  while (queue.length > 0) {
    const before = [...queue];
    const u = queue.shift()!;
    nodeStates[u] = 'current';
    newRow(u);
    rec.push(1, `מוציאים את ${ltr(u)} מראש התור ומטפלים בו.`, {
      structure: items(),
      now: u,
      quiz: nodeQuiz(graph, {
        question: 'איזה צומת יוצא עכשיו מהתור?',
        correct: u,
        explain: `${ltr(u)} נמצא בראש התור.`,
        why: (id) =>
          before.includes(id)
            ? `${ltr(id)} בתור, אבל מישהו נכנס לפניו. תור עובד לפי מי שנכנס ראשון.`
            : 'הצומת הזה לא נמצא בתור כרגע.',
      }),
    });

    const out = neighbors(graph, u);
    const near = out.map((n) => n.to);
    for (const { to: v, edge } of out) {
      const travel = { edge, from: u };
      if (dist[v] === Infinity) {
        const quiz = nodeQuiz(graph, {
          question: `מטפלים ב-${ltr(u)}. איזה צומת יתגלה עכשיו?`,
          correct: v,
          explain: `${ltr(v)} הוא השכן הבא (לפי א״ב) של ${ltr(u)} שעוד לא התגלה.`,
          why: (id) =>
            dist[id] !== Infinity
              ? `${ltr(id)} כבר התגלה קודם.`
              : near.includes(id)
                ? `${ltr(id)} באמת שכן חדש, אבל עוברים על השכנים לפי א״ב ויש אחד לפניו.`
                : `${ltr(id)} אינו שכן של ${ltr(u)}.`,
        });
        setDist(v, dist[u] + 1);
        parent[v] = u;
        nodeStates[v] = 'frontier';
        edgeStates[edge] = 'active';
        queue.push(v);
        rec.push(3, `מגלים את ${ltr(v)} דרך ${ltr(u)}: המרחק שלו ${ltr(dist[v])}, והוא נכנס לסוף התור.`, {
          structure: items(),
          now: u,
          quiz,
          travel,
        });
        edgeStates[edge] = 'tree';
      } else {
        const previous = edgeStates[edge];
        edgeStates[edge] = previous === 'tree' ? 'tree' : 'rejected';
        rec.push(2, `השכן ${ltr(v)} כבר התגלה, לכן לא עושים כלום.`, { structure: items(), now: u, travel });
        edgeStates[edge] = previous === 'tree' ? 'tree' : 'idle';
      }
    }

    nodeStates[u] = 'done';
    rec.push(4, `סיימנו לעבור על כל השכנים של ${ltr(u)}.`, { structure: items() });
  }

  const unreachable = graph.nodes.map((n) => n.id).filter((id) => dist[id] === Infinity);
  rec.push(
    4,
    unreachable.length
      ? `התור ריק וסיימנו. אל ${ltr(unreachable.join(', '))} אין שום מסלול, ולכן המרחק נשאר ${ltr('∞')}.`
      : 'התור ריק וסיימנו: מצאנו את המרחק הקצר ביותר (במספר קשתות) לכל צומת.',
    { result: { dist: { ...dist }, parent: { ...parent } } },
  );
  return rec.steps;
}
