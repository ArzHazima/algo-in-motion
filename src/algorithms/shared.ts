import { formatDist } from '../core/graph.ts';
import type { Cell, Graph, NodeId, NodeState } from '../core/types.ts';

/** תאי "מרחק / הורה" לכל הצמתים */
export function distanceCells(
  graph: Graph,
  dist: Record<NodeId, number>,
  parent: Record<NodeId, NodeId | null>,
  states: Record<NodeId, NodeState>,
  changed: Set<NodeId>,
): Cell[] {
  return graph.nodes.map(({ id }) => ({
    v: `${formatDist(dist[id])} / ${parent[id] ?? '—'}`,
    state: states[id] === 'current' || states[id] === 'done' ? (states[id] as 'current' | 'done') : undefined,
    changed: changed.has(id),
  }));
}

export const names = (ids: NodeId[]) => (ids.length ? ids.join(', ') : '∅');
