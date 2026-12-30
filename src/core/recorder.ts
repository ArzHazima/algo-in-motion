import { edgeId } from './graph.ts';
import type { Cell, EdgeState, Graph, NodeId, NodeState, Step } from './types.ts';

type Extras = Partial<Pick<Step, 'quiz' | 'travel' | 'now' | 'structure' | 'extra' | 'result'>>;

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
  /** בונה מחדש את השורה הנוכחית בכל צילום. שורות קודמות קפואות */
  let render: (() => Cell[]) | null = null;

  const rec = {
    nodeStates,
    edgeStates,
    edgeLabels,
    badges,
    groups,
    steps,
    reversed: false,
    row(build: () => Cell[]) {
      render = build;
      rows.push([]);
    },
    push(phase: number, text: string, extras: Extras = {}) {
      if (render) rows[rows.length - 1] = render();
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
