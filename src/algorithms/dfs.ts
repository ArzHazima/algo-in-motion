import { edgeName, ltr } from '../core/graph.ts';
import type { Graph, NodeId, Step } from '../core/types.ts';
import { createVisit, stackItems, visit, type Hooks } from './dfsCore.ts';

export function dfs(graph: Graph): Step[] {
  const v = createVisit(graph);
  const { rec } = v;
  const parent: Record<NodeId, NodeId | null> = {};
  const cycles: string[] = [];
  const state = () => ({ structure: stackItems(v), now: v.stack[0] });

  rec.push(0, 'כל הצמתים לבנים. עוברים עליהם לפי א״ב, ומכל צומת לבן מתחילים DFS.', state());

  const hooks: Hooks = {
    discover(u, p, edge, quiz) {
      parent[u] = p;
      rec.push(
        p === null ? 0 : 1,
        p === null
          ? `מתחילים DFS מ-${ltr(u)}: זמן כניסה ${ltr(v.d[u])}.`
          : `מגלים את ${ltr(u)}: זמן כניסה ${ltr(v.d[u])}, והוא עולה לראש המחסנית.`,
        { ...state(), quiz, travel: edge && p ? { edge, from: p } : undefined },
      );
    },
    seen(u, { to, edge }, quiz) {
      const before = rec.edgeStates[edge];
      const travel = { edge, from: u };
      const name = ltr(edgeName({ from: u, to, w: 1 }, true));
      if (quiz) {
        cycles.push(edge);
        rec.edgeStates[edge] = 'rejected';
        rec.push(2, `${name} היא קשת אחורה: ${ltr(to)} עדיין במחסנית, ולכן יש מעגל.`, { ...state(), travel, quiz });
      } else {
        rec.edgeStates[edge] = 'active';
        rec.push(3, `${ltr(to)} כבר הסתיים, לכן ${name} לא סוגרת מעגל.`, { ...state(), travel });
        rec.edgeStates[edge] = before;
      }
      return true;
    },
    finish(u, quiz) {
      rec.push(4, `${ltr(u)} מסתיים: זמן סיום ${ltr(v.f[u])}, והוא יוצא מהמחסנית.`, { ...state(), quiz });
    },
  };

  for (const { id } of graph.nodes) if (v.color[id] === 'white') visit(v, hooks, id, null, null);

  rec.push(
    5,
    cycles.length
      ? `סיימנו. יש מעגל: מצאנו ${ltr(cycles.length)} קשתות אחורה (באדום).`
      : 'סיימנו. לא מצאנו אף קשת אחורה, ולכן אין בגרף מעגל.',
    { ...state(), result: { hasCycle: cycles.length > 0, parent } },
  );
  return rec.steps;
}
