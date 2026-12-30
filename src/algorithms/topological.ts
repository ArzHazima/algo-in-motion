import { edgeName, ltr } from '../core/graph.ts';
import type { Graph, NodeId, Step, StructureItem } from '../core/types.ts';
import { createVisit, stackItems, visit, type Hooks } from './dfsCore.ts';

export function topological(graph: Graph): Step[] {
  const v = createVisit(graph);
  const { rec } = v;
  const order: NodeId[] = [];
  const list = (): StructureItem[] => order.map((id) => ({ id: `done-${id}`, label: id, sub: `f=${v.f[id]}`, mark: 'done' }));
  const state = () => ({ structure: stackItems(v), extra: list(), now: v.stack[0] });

  rec.push(0, 'מריצים DFS. כל צומת שמסתיים נכנס לראש הרשימה.', state());

  const hooks: Hooks = {
    discover(u, p, edge, quiz) {
      rec.push(1, p === null ? `מתחילים DFS מ-${ltr(u)}.` : `מגלים את ${ltr(u)}, והוא עולה לראש המחסנית.`, {
        ...state(),
        quiz,
        travel: edge && p ? { edge, from: p } : undefined,
      });
    },
    seen(u, { to, edge }, quiz) {
      const before = rec.edgeStates[edge];
      const travel = { edge, from: u };
      const name = ltr(edgeName({ from: u, to, w: 1 }, true));
      if (quiz) {
        rec.edgeStates[edge] = 'rejected';
        rec.push(2, `${name} חוזרת לצומת שבמחסנית: יש מעגל, ולכן אין מיון טופולוגי.`, {
          ...state(),
          travel,
          quiz,
          result: { hasCycle: true },
        });
        return false;
      }
      rec.edgeStates[edge] = 'active';
      rec.push(3, `${ltr(to)} כבר ברשימה, כלומר הוא יבוא אחרי ${ltr(u)}. ממשיכים.`, { ...state(), travel });
      rec.edgeStates[edge] = before;
      return true;
    },
    finish(u, quiz) {
      order.unshift(u);
      rec.push(4, `${ltr(u)} הסתיים (${ltr(`f=${v.f[u]}`)}) ונכנס לראש הרשימה.`, { ...state(), quiz });
    },
  };

  for (const { id } of graph.nodes) {
    if (v.color[id] === 'white' && !visit(v, hooks, id, null, null)) return rec.steps;
  }

  rec.push(5, `סיימנו. הסדר: ${ltr(order.join(' → '))}. כל קשת הולכת משמאל לימין.`, {
    ...state(),
    result: { hasCycle: false, order: [...order] },
  });
  return rec.steps;
}
