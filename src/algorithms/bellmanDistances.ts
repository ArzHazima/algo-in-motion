import { neighbors } from '../core/graph.ts';
import type { Graph, NodeId } from '../core/types.ts';

/** מרחקי אמת (מניח שאין מעגל שלילי). משמש להראות איפה Dijkstra טועה */
export function trueDistances(graph: Graph): Record<NodeId, number> {
  const dist: Record<NodeId, number> = Object.fromEntries(graph.nodes.map((n) => [n.id, Infinity]));
  dist[graph.source] = 0;
  for (let round = 1; round < graph.nodes.length; round++) {
    for (const { id } of graph.nodes) {
      for (const { to, w } of neighbors(graph, id)) {
        if (dist[id] + w < dist[to]) dist[to] = dist[id] + w;
      }
    }
  }
  return dist;
}
