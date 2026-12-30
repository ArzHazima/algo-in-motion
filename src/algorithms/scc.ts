import { ltr } from '../core/graph.ts';
import { byNode } from '../core/recorder.ts';
import type { Graph, NodeId, Step, StructureItem } from '../core/types.ts';
import { createVisit, stackItems, visit, type Hooks } from './dfsCore.ts';

export function scc(graph: Graph): Step[] {
  const v = createVisit(graph);
  const { rec } = v;
  /** לפי זמן סיום, מהגדול לקטן */
  const finished: NodeId[] = [];
  const list = (): StructureItem[] =>
    finished.map((id) => ({ id: `done-${id}`, label: id, sub: `f=${v.f[id]}`, mark: rec.groups[id] === undefined ? undefined : 'done' }));
  const state = () => ({ structure: stackItems(v), extra: list(), now: v.stack[0] });

  rec.push(0, 'שלב א: DFS רגיל על הגרף, ורושמים את הצמתים לפי סדר הסיום.', state());

  const first: Hooks = {
    discover(u, p, edge, quiz) {
      rec.push(0, p === null ? `מתחילים DFS מ-${ltr(u)}.` : `מגלים את ${ltr(u)}.`, {
        ...state(),
        quiz,
        travel: edge && p ? { edge, from: p } : undefined,
      });
    },
    seen(u, { to, edge }) {
      const before = rec.edgeStates[edge];
      rec.edgeStates[edge] = 'rejected';
      rec.push(0, `${ltr(to)} כבר התגלה, מדלגים.`, { ...state(), travel: { edge, from: u } });
      rec.edgeStates[edge] = before;
      return true;
    },
    finish(u, quiz) {
      finished.unshift(u);
      rec.push(1, `${ltr(u)} הסתיים (${ltr(`f=${v.f[u]}`)}) ונכנס לראש רשימת הסיום.`, { ...state(), quiz });
    },
  };
  for (const { id } of graph.nodes) if (v.color[id] === 'white') visit(v, first, id, null, null);

  // שלב ב: הגרף ההופכי
  const reverse: Graph = { ...graph, edges: graph.edges.map((e) => ({ from: e.to, to: e.from, w: e.w })) };
  /** מזהה הקשת ההפוכה -> מזהה הקשת המקורית (זו שמצוירת) */
  const original = new Map(graph.edges.map((e) => [`${e.to}-${e.from}`, `${e.from}-${e.to}`]));
  const second = { ...v, graph: reverse, color: byNode(graph, () => 'white' as 'white' | 'gray' | 'black') };
  const times = { ...rec.badges };
  const order = [...finished];
  const components: NodeId[][] = [];

  /** בשלב ב נשארים זמני שלב א על התוויות, והצבעים מסמנים רכיבים */
  const repaint = () => {
    for (const { id } of graph.nodes) {
      rec.badges[id] = times[id];
      rec.nodeStates[id] = second.color[id] === 'white' ? 'idle' : 'done';
    }
    if (second.stack[0]) rec.nodeStates[second.stack[0]] = 'current';
  };
  const secondState = () => ({ structure: second.stack.map((id) => ({ id, label: id })), extra: list(), now: second.stack[0] });

  rec.reversed = true;
  for (const key of Object.keys(rec.edgeStates)) rec.edgeStates[key] = 'idle';
  repaint();
  rec.push(2, 'שלב ב: הופכים את כל החצים. עכשיו עוברים לפי רשימת הסיום, מהראש.', secondState());

  for (const root of order) {
    if (second.color[root] !== 'white') continue;
    const component: NodeId[] = [];
    components.push(component);
    const collect = (u: NodeId) => {
      second.color[u] = 'gray';
      second.stack.unshift(u);
      component.push(u);
      rec.groups[u] = components.length - 1;
      repaint();
    };
    const walk = (u: NodeId) => {
      for (const e of reverse.edges.filter((x) => x.from === u).sort((a, b) => a.to.localeCompare(b.to))) {
        const edge = original.get(`${e.from}-${e.to}`)!;
        const travel = { edge, from: u };
        if (second.color[e.to] === 'white') {
          collect(e.to);
          rec.edgeStates[edge] = 'tree';
          rec.push(4, `בגרף ההפוך מגיעים מ-${ltr(u)} אל ${ltr(e.to)}: הוא באותו רכיב.`, { ...secondState(), travel });
          walk(e.to);
        } else {
          const before = rec.edgeStates[edge];
          rec.edgeStates[edge] = 'rejected';
          rec.push(
            4,
            component.includes(e.to)
              ? `${ltr(e.to)} כבר ברכיב הנוכחי.`
              : `${ltr(e.to)} שייך לרכיב קודם, לכן לא מצרפים אותו.`,
            { ...secondState(), travel },
          );
          rec.edgeStates[edge] = before;
        }
      }
      second.color[u] = 'black';
      second.stack.shift();
      repaint();
    };

    const waiting = order.filter((id) => second.color[id] === 'white');
    collect(root);
    rec.row(() => [
      { v: `C${components.length}` },
      { v: root },
      ...graph.nodes.map(({ id }) => ({
        v: rec.groups[id] === undefined ? '—' : `C${rec.groups[id] + 1}`,
        state: component.includes(id) ? ('current' as const) : rec.groups[id] !== undefined ? ('done' as const) : undefined,
      })),
      { v: component.join(', ') },
    ]);
    rec.push(3, `${ltr(root)} הוא בעל זמן הסיום הגדול ביותר שעוד לא שויך: מתחילים ממנו רכיב חדש.`, {
      ...secondState(),
      quiz: {
        question: 'מאיזה צומת מתחילים את הרכיב הבא? (לחצו על צומת)',
        target: 'node',
        correct: root,
        alsoCorrect: [],
        explainCorrect: `${ltr(root)} ראשון ברשימת הסיום מבין אלה שנשארו.`,
        explainWrong: Object.fromEntries(
          graph.nodes.map(({ id }) => [
            id,
            waiting.includes(id) ? `ל-${ltr(root)} יש זמן סיום גדול יותר.` : `${ltr(id)} כבר שויך לרכיב.`,
          ]),
        ),
        fallbackWrong: 'לא זה.',
      },
    });
    walk(root);
    rec.push(4, `הרכיב נסגר: ${ltr(`{${component.join(', ')}}`)}.`, secondState());
  }

  rec.reversed = false;
  for (const key of Object.keys(rec.edgeStates)) rec.edgeStates[key] = 'idle';
  rec.push(5, `סיימנו: ${ltr(components.length)} רכיבים קשירים היטב. כל צבע הוא רכיב אחד, והחצים חזרו לכיוון המקורי.`, {
    ...secondState(),
    result: { components: components.map((c) => [...c]) },
  });
  return rec.steps;
}

