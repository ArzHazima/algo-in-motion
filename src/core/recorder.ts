import { edgeId } from './graph.ts';
import type { Cell, EdgeState, Graph, NodeId, NodeState, Step } from './types.ts';

type Extras = Partial<Pick<Step, 'quiz' | 'travel' | 'now' | 'structure' | 'extra' | 'matrix' | 'result'>>;

export const byNode = <T>(graph: Graph, value: (id: NodeId) => T): Record<NodeId, T> =>
  Object.fromEntries(graph.nodes.map((n) => [n.id, value(n.id)]));

/** מחזיק את מצב הריצה של אלגוריתם ומצלם אותו לצעדים */
export function createRecorder(graph: Graph) {
  const nodeStates = byNode<NodeState>(graph, () => 'idle');
  const badges = byNode(graph, () => '');
  const groups: Record<NodeId, number> = {};
  const edgeStates: Record<string, EdgeState> = Object.fromEntries(graph.edges.map((e) => [edgeId(e), 'idle']));
  const edgeLabels: Record<string, string> = {};
  const steps: Step[] = [];
  const rows: Cell[][] = [];
  /** בונה מחדש את השורות הנוכחיות בכל צילום. שורות קודמות קפואות */
  let render: (() => Cell[][]) | null = null;
  let start = 0;

  const rec = {
    nodeStates,
    edgeStates,
    edgeLabels,
    badges,
    groups,
    steps,
    reversed: false,
    row(build: () => Cell[]) {
      rec.block(() => [build()]);
    },
    /** כמה שורות שמתעדכנות יחד, למשל מטריצה */
    block(build: () => Cell[][]) {
      render = build;
      start = rows.length;
      rows.push(...build());
    },
    push(phase: number, text: string, extras: Extras = {}) {
      if (render) rows.splice(start, rows.length - start, ...render());
      steps.push({
        structure: [],
        ...extras,
        phase,
        text,
        reversed: rec.reversed,
        nodeStates: { ...nodeStates },
        edgeStates: { ...edgeStates },
        edgeLabels: { ...edgeLabels },
        badges: { ...badges },
        groups: { ...groups },
        table: [...rows],
      });
    },
  };
  return rec;
}
