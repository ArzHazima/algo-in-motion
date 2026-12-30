import { edgeId, ltr } from '../core/graph.ts';
import { edgeQuiz } from '../core/quiz.ts';
import { createRecorder } from '../core/recorder.ts';
import type { Edge, Graph, NodeId, Step, StructureItem } from '../core/types.ts';

interface Hop {
  from: NodeId;
  to: NodeId;
  edge: Edge;
  /** נגד כיוון החץ: מבטלים זרימה */
  back: boolean;
  residual: number;
}

/** מסלול משפר נמצא ב-DFS על הגרף השיורי, לפי א״ב */
export function fordFulkerson(graph: Graph): Step[] {
  const rec = createRecorder(graph);
  const { nodeStates, edgeStates, edgeLabels } = rec;
  const s = graph.source;
  const t = graph.sink!;
  const flow: Record<string, number> = Object.fromEntries(graph.edges.map((e) => [edgeId(e), 0]));
  let total = 0;

  const options = (u: NodeId): Hop[] => {
    const hops: Hop[] = [];
    for (const edge of graph.edges) {
      const f = flow[edgeId(edge)];
      if (edge.from === u && edge.w - f > 0) hops.push({ from: u, to: edge.to, edge, back: false, residual: edge.w - f });
      if (edge.to === u && f > 0) hops.push({ from: u, to: edge.from, edge, back: true, residual: f });
    }
    return hops.sort((a, b) => a.to.localeCompare(b.to));
  };
  const findPath = (): { path: Hop[] | null; seen: Set<NodeId> } => {
    const seen = new Set<NodeId>();
    const walk = (u: NodeId): Hop[] | null => {
      seen.add(u);
      if (u === t) return [];
      for (const hop of options(u)) {
        if (seen.has(hop.to)) continue;
        const rest = walk(hop.to);
        if (rest) return [hop, ...rest];
      }
      return null;
    };
    return { path: walk(s), seen };
  };

  const label = () => {
    for (const e of graph.edges) edgeLabels[edgeId(e)] = `${flow[edgeId(e)]}/${e.w}`;
  };
  const clear = () => {
    for (const e of graph.edges) edgeStates[edgeId(e)] = 'idle';
    for (const { id } of graph.nodes) nodeStates[id] = id === s || id === t ? 'frontier' : 'idle';
  };
  const hopName = (hop: Hop) => `${hop.from}→${hop.to}`;
  const items = (path: Hop[], at = -1): StructureItem[] =>
    path.map((hop, i) => ({
      id: hopName(hop),
      label: hopName(hop),
      sub: `${hop.back ? 'ביטול ' : ''}${hop.residual}`,
      mark: i === at ? 'current' : i < at ? 'done' : hop.back ? 'rejected' : undefined,
    }));

  label();
  clear();
  rec.push(0, `מתחילים מזרימה ${ltr(0)}. על כל קשת כתוב זרימה/קיבולת.`);

  for (let round = 1; ; round++) {
    const { path, seen } = findPath();
    clear();
    if (!path) {
      finish(seen);
      return rec.steps;
    }

    const delta = Math.min(...path.map((h) => h.residual));
    let added = '?';
    const route = [s, ...path.map((h) => h.to)].join('→');
    const i = round;
    rec.row(() => [{ v: String(i) }, { v: route }, { v: added }, { v: String(total) }]);
    for (const hop of path) {
      edgeStates[edgeId(hop.edge)] = hop.back ? 'back' : 'active';
      if (hop.to !== t) nodeStates[hop.to] = 'current';
    }
    const hasBack = path.some((h) => h.back);
    rec.push(
      1,
      `מצאנו מסלול משפר: ${ltr(route)}.${hasBack ? ' הוא הולך גם נגד כיוון חץ, כדי לבטל זרימה ששלחנו קודם.' : ''}`,
      { structure: items(path) },
    );

    const necks = path.filter((h) => h.residual === delta);
    added = `+${delta}`;
    rec.push(2, `צוואר הבקבוק הוא ${ltr(delta)}: זה הכי הרבה שאפשר להעביר במסלול הזה.`, {
      structure: items(path),
      quiz: edgeQuiz(graph, {
        question: 'איזו קשת במסלול היא צוואר הבקבוק? (לחצו על קשת)',
        correct: edgeId(necks[0].edge),
        alsoCorrect: necks.slice(1).map((h) => edgeId(h.edge)),
        explain: `שם נשאר הכי פחות מקום: ${ltr(delta)}.`,
        why: (id) => {
          const hop = path.find((h) => edgeId(h.edge) === id);
          return hop ? `שם אפשר להעביר ${ltr(hop.residual)}, ויש קשת צרה יותר.` : 'הקשת הזאת לא במסלול.';
        },
      }),
    });

    for (let k = 0; k < path.length; k++) {
      const hop = path[k];
      const id = edgeId(hop.edge);
      const before = flow[id];
      flow[id] += hop.back ? -delta : delta;
      label();
      const name = ltr(`${hop.edge.from}→${hop.edge.to}`);
      rec.push(
        hop.back ? 4 : 3,
        hop.back
          ? `מבטלים ${ltr(delta)} בקשת ${name}: הזרימה יורדת מ-${ltr(before)} ל-${ltr(flow[id])}.`
          : `מוסיפים ${ltr(delta)} בקשת ${name}: הזרימה עולה מ-${ltr(before)} ל-${ltr(flow[id])}.`,
        { structure: items(path, k), now: hopName(hop), travel: { edge: id, from: hop.from } },
      );
    }
    total += delta;
  }

  function finish(seen: Set<NodeId>) {
    const side = graph.nodes.map((n) => n.id).filter((id) => seen.has(id));
    const cut = graph.edges.filter((e) => seen.has(e.from) && !seen.has(e.to));
    for (const id of side) nodeStates[id] = 'done';
    rec.push(5, `אין יותר מסלול משפר, ולכן הזרימה ${ltr(total)} היא מקסימלית.`, {});
    for (const { id } of graph.nodes) {
      rec.groups[id] = seen.has(id) ? 0 : 1;
      nodeStates[id] = 'done';
    }
    rec.push(6, `החתך: אלה שעוד אפשר להגיע אליהם מ-${ltr(s)} בגרף השיורי: ${ltr(`{${side.join(', ')}}`)}. כל השאר בצד השני.`);
    for (const e of cut) edgeStates[edgeId(e)] = 'cut';
    rec.push(
      6,
      `קשתות החתך (${ltr(cut.map((e) => `${e.from}→${e.to}`).join(', ') || '∅')}) מלאות, וסכום הקיבולות שלהן ${ltr(total)}: שווה לזרימה המקסימלית.`,
      {
        result: { total, flow: { ...flow }, sourceSide: side },
        quiz: cut.length
          ? edgeQuiz(graph, {
              question: 'איזו קשת שייכת לחתך המינימלי? (לחצו על קשת)',
              correct: edgeId(cut[0]),
              alsoCorrect: cut.slice(1).map(edgeId),
              explain: 'היא יוצאת מהצד של המקור אל הצד השני, והיא מלאה.',
              why: (id) => {
                const e = graph.edges.find((x) => edgeId(x) === id)!;
                if (!seen.has(e.from) && seen.has(e.to)) return 'היא נכנסת לצד של המקור, ולכן לא נספרת בחתך.';
                return 'שני הקצוות שלה באותו צד.';
              },
            })
          : undefined,
      },
    );
  }
}
