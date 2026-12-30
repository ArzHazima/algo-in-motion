import type { Graph, GraphNode } from '../core/types.ts';

const R = 23;
const HALF_HEIGHT = 11.5;

interface Point {
  x: number;
  y: number;
}

/** נקודות לאורך כל הקשתות, כולל העיקול של קשתות בכיוונים הפוכים (כמו בציור) */
function edgePoints(graph: Graph): Point[] {
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  return graph.edges.flatMap((e) => {
    const a = byId.get(e.from)!;
    const b = byId.get(e.to)!;
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const bend = graph.directed && graph.edges.some((o) => o.from === e.to && o.to === e.from) ? 34 : 0;
    const cx = (a.x + b.x) / 2 - ((b.y - a.y) / length) * bend;
    const cy = (a.y + b.y) / 2 + ((b.x - a.x) / length) * bend;
    return Array.from({ length: 81 }, (_, i) => {
      const t = i / 80;
      const u = 1 - t;
      return { x: u * u * a.x + 2 * u * t * cx + t * t * b.x, y: u * u * a.y + 2 * u * t * cy + t * t * b.y };
    });
  });
}

/** ממקם את כל התוויות אחת אחרי השנייה, כך שגם לא יעלו זו על זו */
export function badgeOffsets(
  graph: Graph,
  widths: Record<string, number>,
  view: { width: number; height: number },
): Record<string, { dx: number; dy: number }> {
  const points = edgePoints(graph);
  const placed: (Point & { half: number })[] = [];
  return Object.fromEntries(
    graph.nodes.map((node) => {
      const width = widths[node.id];
      const offset = place(node, width, view, points, placed);
      placed.push({ x: node.x + offset.dx, y: node.y + offset.dy, half: width / 2 });
      return [node.id, offset];
    }),
  );
}

/** בוחר לתווית מקום ליד הצומת שלא עוברת בו קשת ושלא יוצא מהציור */
function place(
  node: GraphNode,
  width: number,
  view: { width: number; height: number },
  points: Point[],
  placed: (Point & { half: number })[],
): { dx: number; dy: number } {
  const half = width / 2;
  const side = R + half + 3;
  // לפי סדר עדיפות: מעל, מתחת, אלכסונים, צדדים
  const spots: [number, number][] = [
    [0, -38],
    [0, 38],
    [half + 8, -31],
    [-half - 8, -31],
    [half + 8, 31],
    [-half - 8, 31],
    [side, 0],
    [-side, 0],
    [side - 6, -18],
    [-side + 6, -18],
    [side - 6, 18],
    // לצמתים בקצה הציור: מעט הצידה או רחוק יותר
    [-14, -40],
    [14, -40],
    [-14, 40],
    [14, 40],
    [-20, -46],
    [20, -46],
    [-20, 46],
    [20, 46],
    [-side + 6, 18],
  ];
  const cost = ([dx, dy]: [number, number]) => {
    const x = node.x + dx;
    const y = node.y + dy;
    const outside = x - half < 1 || x + half > view.width - 1 || y - HALF_HEIGHT < 1 || y + HALF_HEIGHT > view.height - 1;
    const hits = points.filter((p) => Math.abs(p.x - x) < half + 3 && Math.abs(p.y - y) < HALF_HEIGHT + 3).length;
    const overlaps = placed.filter((o) => Math.abs(o.x - x) < half + o.half + 2 && Math.abs(o.y - y) < 2 * HALF_HEIGHT + 2).length;
    return (outside ? 1000 : 0) + overlaps * 100 + hits;
  };
  const best = spots.find((spot) => cost(spot) === 0) ?? spots.reduce((a, b) => (cost(b) < cost(a) ? b : a));
  return { dx: best[0], dy: best[1] };
}
