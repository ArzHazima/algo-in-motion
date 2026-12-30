import type { Edge, Graph, NodeId } from './types.ts';

/** עוטף טקסט לועזי/מספרי כדי שלא יתבלגן בתוך משפט בעברית (Unicode LTR isolate) */
export const ltr = (value: string | number): string => `\u2066${value}\u2069`;

export const formatDist = (d: number): string => (d === Infinity ? '∞' : String(d));

export const edgeId = (e: Edge): string => `${e.from}-${e.to}`;

/** שם קשת לתצוגה */
export const edgeName = (e: Edge, directed: boolean): string => `${e.from}${directed ? '→' : '–'}${e.to}`;

/** 5 + (-4) עם סוגריים למספר שלילי */
export const sum = (a: number, b: number): string => (b < 0 ? `${a}+(${b})` : `${a}+${b}`);

export interface Neighbor {
  to: NodeId;
  w: number;
  edge: string;
}

/** שכנים לפי סדר א״ב, כדי שהריצה תהיה צפויה */
export function neighbors(graph: Graph, u: NodeId): Neighbor[] {
  const out: Neighbor[] = [];
  for (const e of graph.edges) {
    if (e.from === u) out.push({ to: e.to, w: e.w, edge: edgeId(e) });
    else if (!graph.directed && e.to === u) out.push({ to: e.from, w: e.w, edge: edgeId(e) });
  }
  return out.sort((a, b) => a.to.localeCompare(b.to));
}
