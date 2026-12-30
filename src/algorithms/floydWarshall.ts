import { edgeId, formatDist, ltr, sum } from '../core/graph.ts';
import { nodeQuiz } from '../core/quiz.ts';
import { byNode, createRecorder } from '../core/recorder.ts';
import type { Cell, Graph, MatrixCell, NodeId, Step } from '../core/types.ts';

interface Focus {
  i: NodeId;
  j: NodeId;
}

/** לגרף מכוון. כל הזוגות: k הוא צומת הביניים, ולכל זוג i,j בודקים אם כדאי לעבור דרכו */
export function floydWarshall(graph: Graph): Step[] {
  const rec = createRecorder(graph);
  const { nodeStates, edgeStates, badges } = rec;
  const ids = graph.nodes.map((n) => n.id);
  const d = byNode(graph, (i) => byNode(graph, (j) => (i === j ? 0 : Infinity)));
  /** הצעד הראשון במסלול מ-i ל-j, לצביעת המסלול */
  const next = byNode(graph, () => byNode<NodeId | null>(graph, () => null));
  for (const e of graph.edges) {
    if (e.w >= d[e.from][e.to]) continue;
    d[e.from][e.to] = e.w;
    next[e.from][e.to] = e.to;
  }

  let changed = new Set<string>();
  const key = (i: NodeId, j: NodeId) => `${i}>${j}`;

  const matrix = (k?: NodeId, focus?: Focus): MatrixCell[][] =>
    ids.map((i) =>
      ids.map((j) => ({
        v: formatDist(d[i][j]),
        mark:
          focus && i === focus.i && j === focus.j
            ? 'target'
            : focus && ((i === focus.i && j === k) || (i === k && j === focus.j))
              ? 'via'
              : i === k || j === k
                ? 'axis'
                : undefined,
        changed: changed.has(key(i, j)),
      })),
    );

  /** מטריצה שלמה בטבלת המעקב, כמו שכותבים אותה במבחן */
  const newBlock = (label: string) => {
    changed = new Set();
    rec.block(() =>
      ids.map((i): Cell[] => [
        { v: label },
        { v: i },
        ...ids.map((j) => ({ v: formatDist(d[i][j]), changed: changed.has(key(i, j)) })),
      ]),
    );
  };

  const paintPath = (from: NodeId, to: NodeId, state: 'tree' | 'active') => {
    let u = from;
    for (let count = 0; count < ids.length && u !== to; count++) {
      const v = next[u][to];
      if (!v) return;
      edgeStates[`${u}-${v}`] = state;
      u = v;
    }
  };
  const clear = () => {
    for (const e of graph.edges) edgeStates[edgeId(e)] = 'idle';
    for (const id of ids) {
      nodeStates[id] = 'idle';
      badges[id] = '';
    }
  };
  const show = (k: NodeId, focus?: Focus) => {
    clear();
    if (focus) {
      paintPath(focus.i, k, 'tree');
      paintPath(k, focus.j, 'active');
      for (const id of [focus.i, focus.j]) nodeStates[id] = 'frontier';
      badges[focus.i] = focus.i === focus.j ? 'i=j' : 'i';
      if (focus.i !== focus.j) badges[focus.j] = 'j';
    }
    nodeStates[k] = 'current';
    badges[k] = 'k';
  };
  const improves = (i: NodeId, j: NodeId, k: NodeId) => d[i][k] + d[k][j] < d[i][j];

  newBlock('התחלה');
  rec.push(0, `מתחילים: ${ltr('0')} באלכסון, משקל הקשת כשיש קשת ישירה, ו-${ltr('∞')} בכל השאר.`, {
    matrix: matrix(),
  });

  for (const k of ids) {
    newBlock(k);
    show(k);
    rec.push(1, `עכשיו מותר לעבור דרך ${ltr(k)}. השורה והעמודה של ${ltr(k)} לא משתנות בסיבוב הזה.`, {
      matrix: matrix(k),
      now: k,
    });

    for (const i of ids) {
      for (const j of ids) {
        // בלי שני חצאי מסלול אין מה להשוות
        if (i === k || j === k || d[i][k] === Infinity || d[k][j] === Infinity) continue;
        const better = improves(i, j, k);
        // באלכסון מעניין רק שיפור, כי הוא מגלה מעגל שלילי
        if (i === j && !better) continue;
        const via = d[i][k] + d[k][j];
        const arithmetic = ltr(`${sum(d[i][k], d[k][j])}=${via}`);
        const old = ltr(formatDist(d[i][j]));
        const pair = `מ-${ltr(i)} ל-${ltr(j)}`;

        if (better) {
          const quiz = nodeQuiz(graph, {
            question: `דרך ${ltr(k)}: אל איזה צומת ישתפר עכשיו המרחק מ-${ltr(i)}? (לפי א״ב)`,
            correct: j,
            explain: `${arithmetic} קטן מ-${old}.`,
            why: (other) =>
              d[i][k] + d[k][other] < d[i][other]
                ? 'גם הוא ישתפר, אבל יש צומת שקודם לו בסדר.'
                : `אל ${ltr(other)} אין שיפור עכשיו.`,
          });
          d[i][j] = via;
          next[i][j] = next[i][k];
          changed.add(key(i, j));
          show(k, { i, j });
          rec.push(2, `${pair} דרך ${ltr(k)}: ${arithmetic} קטן מ-${old}, מעדכנים.`, {
            matrix: matrix(k, { i, j }),
            now: k,
            quiz,
          });
        } else {
          show(k, { i, j });
          rec.push(3, `${pair} דרך ${ltr(k)}: ${arithmetic} לא קטן מ-${old}, אין שינוי.`, {
            matrix: matrix(k, { i, j }),
            now: k,
          });
        }
      }
    }
  }

  clear();
  changed = new Set();
  const negative = ids.filter((id) => d[id][id] < 0);
  if (negative.length) {
    const quiz = nodeQuiz(graph, {
      question: 'באיזה צומת הערך באלכסון שלילי?',
      correct: negative[0],
      alsoCorrect: negative.slice(1),
      explain: 'מסלול מהצומת אל עצמו במשקל שלילי הוא מעגל שלילי.',
      why: (other) => `${ltr(`d[${other}][${other}]=0`)}, לא שלילי.`,
    });
    for (const id of negative) nodeStates[id] = 'current';
    const cells = matrix().map((row, r) =>
      row.map((cell, c) => (r === c && negative.includes(ids[r]) ? { ...cell, mark: 'target' as const } : cell)),
    );
    rec.push(4, `יש ערך שלילי באלכסון (${ltr(negative.join(', '))}): יש מעגל שלילי.`, {
      matrix: cells,
      quiz,
      result: { hasCycle: true },
    });
  } else {
    for (const id of ids) nodeStates[id] = 'done';
    rec.push(4, 'האלכסון כולו אפסים: אין מעגל שלילי, והמטריצה מחזיקה את כל המרחקים.', {
      matrix: matrix(),
      result: { hasCycle: false, matrix: structuredClone(d) },
    });
  }
  return rec.steps;
}
