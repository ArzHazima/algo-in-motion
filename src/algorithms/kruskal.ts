import { edgeId, edgeName, ltr } from '../core/graph.ts';
import { edgeQuiz } from '../core/quiz.ts';
import { byNode, createRecorder } from '../core/recorder.ts';
import type { Edge, Graph, NodeId, Step, StructureItem } from '../core/types.ts';

export function kruskal(graph: Graph): Step[] {
  const rec = createRecorder(graph);
  const { nodeStates, edgeStates, badges } = rec;
  const sorted = [...graph.edges].sort((a, b) => a.w - b.w || edgeId(a).localeCompare(edgeId(b)));
  /** לכל צומת שם הרכיב שלו (הצומת הראשון בא״ב) */
  const root = byNode(graph, (id) => id);
  const chosen: string[] = [];
  let total = 0;

  const decided: Record<string, 'tree' | 'rejected'> = {};
  const items = (current?: Edge): StructureItem[] =>
    sorted.map((e) => ({
      id: edgeId(e),
      label: edgeName(e, false),
      sub: String(e.w),
      mark: e === current ? 'current' : decided[edgeId(e)],
    }));
  const sets = () => {
    const groups = new Map<NodeId, NodeId[]>();
    for (const { id } of graph.nodes) groups.set(root[id], [...(groups.get(root[id]) ?? []), id]);
    return [...groups.values()].map((g) => `{${g.join(',')}}`).join(' ');
  };
  const label = () => {
    for (const { id } of graph.nodes) badges[id] = root[id];
  };

  label();
  rec.push(0, 'ממיינים את הקשתות מהזולה ליקרה. בהתחלה כל צומת הוא רכיב בפני עצמו.', { structure: items() });

  let round = 0;
  for (const edge of sorted) {
    if (chosen.length === graph.nodes.length - 1) break;
    const id = edgeId(edge);
    const name = ltr(edgeName(edge, false));
    const pending = sorted.slice(sorted.indexOf(edge));
    const i = ++round;
    let decision = 'בודקים';
    rec.row(() => [
      { v: String(i) },
      { v: edgeName(edge, false), state: decision === 'בודקים' ? 'current' : 'done' },
      { v: String(edge.w) },
      { v: decision },
      { v: String(total) },
      { v: sets() },
    ]);

    edgeStates[id] = 'active';
    nodeStates[edge.from] = 'current';
    nodeStates[edge.to] = 'current';
    rec.push(1, `הקשת הזולה הבאה היא ${name} במשקל ${ltr(edge.w)}.`, {
      structure: items(edge),
      now: edgeName(edge, false),
      travel: { edge: id, from: edge.from },
      quiz: edgeQuiz(graph, {
        question: 'איזו קשת בודקים עכשיו? (לחצו על קשת)',
        correct: id,
        alsoCorrect: pending.filter((e) => e !== edge && e.w === edge.w).map(edgeId),
        explain: `${name} היא הזולה ביותר שעוד לא נבדקה.`,
        why: (other) =>
          pending.some((e) => edgeId(e) === other) ? 'יש קשת זולה ממנה שעוד לא נבדקה.' : 'את הקשת הזאת כבר בדקנו.',
      }),
    });

    const a = root[edge.from];
    const b = root[edge.to];
    let text: string;
    let phase: number;
    if (a !== b) {
      const keep = a.localeCompare(b) < 0 ? a : b;
      for (const { id: node } of graph.nodes) if (root[node] === a || root[node] === b) root[node] = keep;
      chosen.push(id);
      total += edge.w;
      decided[id] = 'tree';
      decision = 'נוספה';
      edgeStates[id] = 'tree';
      phase = 2;
      text = `${name} מחברת שני רכיבים שונים, לכן מוסיפים אותה. המשקל עד כה: ${ltr(total)}.`;
    } else {
      decided[id] = 'rejected';
      decision = 'סוגרת מעגל';
      edgeStates[id] = 'rejected';
      phase = 3;
      text = `שני הקצוות של ${name} כבר באותו רכיב. היא הייתה סוגרת מעגל, לכן מדלגים.`;
    }
    label();
    for (const { id: node } of graph.nodes) {
      nodeStates[node] = chosen.some((c) => c.split('-').includes(node)) ? 'done' : 'idle';
    }
    rec.push(phase, text, { structure: items() });
    if (phase === 3) edgeStates[id] = 'idle';
  }

  const forest = chosen.length < graph.nodes.length - 1;
  rec.push(
    4,
    forest
      ? `נגמרו הקשתות. הגרף לא קשיר, לכן קיבלנו יער (כמה עצים) במשקל ${ltr(total)}.`
      : `יש ${ltr(chosen.length)} קשתות, אחת פחות ממספר הצמתים. העץ המינימלי במשקל ${ltr(total)}.`,
    { structure: items(), result: { treeEdges: [...chosen], total } },
  );
  return rec.steps;
}
