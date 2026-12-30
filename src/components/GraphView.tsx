import { useEffect, useRef, type KeyboardEvent } from 'react';
import { edgeId } from '../core/graph.ts';
import type { Edge, Graph, GraphNode, Step } from '../core/types.ts';
import { badgeOffsets } from './badge.ts';
import { useNarrow } from './useNarrow.ts';

const R = 23;
const HEAD = 13;

interface Props {
  graph: Graph;
  step: Step;
  /** משתנה בכל צעד, כדי להפעיל את התנועה מחדש */
  stepKey: number;
  /** מה אפשר ללחוץ עכשיו (מצב ניחוש) */
  pick: 'node' | 'edge' | null;
  wrongPick: string | null;
  onPick: (id: string) => void;
}

/** עקומת הקשת: ישרה, או מעוקלת כשיש קשת בכיוון ההפוך */
function geometry(edge: Edge, from: GraphNode, to: GraphNode, curved: boolean) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  const bend = curved ? 34 : 0;
  const cx = (from.x + to.x) / 2 - (dy / length) * bend;
  const cy = (from.y + to.y) / 2 + (dx / length) * bend;
  const toward = (ax: number, ay: number, distance: number) => {
    const l = Math.hypot(cx - ax, cy - ay);
    return { x: ax + ((cx - ax) / l) * distance, y: ay + ((cy - ay) / l) * distance };
  };
  const start = toward(from.x, from.y, R);
  const end = toward(to.x, to.y, R + 1);
  const label = { x: 0.25 * start.x + 0.5 * cx + 0.25 * end.x, y: 0.25 * start.y + 0.5 * cy + 0.25 * end.y };
  const angle = Math.atan2(end.y - cy, end.x - cx);
  return { id: edgeId(edge), start, end, cx, cy, label, angle };
}

/** נקודה שנעה לאורך הקשת שבודקים, מהצומת המטופל אל השכן */
function Traveller({ path, reverse, rejected }: { path: string; reverse: boolean; rejected: boolean }) {
  const motion = useRef<SVGAnimateMotionElement>(null);
  useEffect(() => motion.current?.beginElement(), []);
  return (
    <circle className={`traveller ${rejected ? 'rejected' : ''}`} r={11}>
      <animateMotion
        ref={motion}
        path={path}
        begin="indefinite"
        dur="0.9s"
        repeatCount="2"
        fill="freeze"
        calcMode="linear"
        keyTimes="0;1"
        keyPoints={reverse ? '1;0' : '0;1'}
      />
    </circle>
  );
}

export function GraphView({ graph: source, step, stepKey, pick, wrongPick, onPick }: Props) {
  const narrow = useNarrow();
  const graph = narrow ? { ...source, nodes: source.nodes.map((n) => ({ id: n.id, x: n.y, y: n.x * 0.85 + 30 })) } : source;
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  const hasReverse = (e: Edge) => graph.directed && graph.edges.some((o) => o.from === e.to && o.to === e.from);
  // בגרף ההופכי החץ מצויר בכיוון ההפוך, אבל מזהה הקשת נשאר
  const shapes = graph.edges.map((original) => {
    const edge = step.reversed ? { from: original.to, to: original.from, w: original.w } : original;
    return { edge, ...geometry(edge, byId.get(edge.from)!, byId.get(edge.to)!, hasReverse(original)), id: edgeId(original) };
  });

  const widths = Object.fromEntries(graph.nodes.map((n) => [n.id, Math.max(34, step.badges[n.id].length * 11 + 14)]));
  const offsets = badgeOffsets(graph, widths, narrow ? { width: 420, height: 590 } : { width: 640, height: 420 });

  const clickable = (kind: 'node' | 'edge', id: string, name: string) =>
    pick === kind
      ? {
          role: 'button' as const,
          tabIndex: 0,
          'aria-label': name,
          onClick: () => onPick(id),
          onKeyDown: (event: KeyboardEvent) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              onPick(id);
            }
          },
        }
      : {};

  return (
    <svg
      className={`graph ${pick ? `picking-${pick}` : ''}`}
      viewBox={narrow ? '0 0 420 590' : '0 0 640 420'}
      direction="ltr"
      role="group"
      aria-label={graph.directed ? 'גרף מכוון' : 'גרף לא מכוון'}
    >
      {shapes.map(({ edge, id, start, end, cx, cy, angle }) => {
        const d = `M ${start.x} ${start.y} Q ${cx} ${cy} ${end.x} ${end.y}`;
        const wing = (side: number) =>
          `${end.x - HEAD * Math.cos(angle + side * 0.45)},${end.y - HEAD * Math.sin(angle + side * 0.45)}`;
        return (
          <g
            key={id}
            className={`edge ${step.edgeStates[id]} ${wrongPick === id ? 'wrong' : ''}`}
            data-edge={id}
            {...clickable('edge', id, `קשת מ־${edge.from} אל ${edge.to}`)}
          >
            <path className="line" d={d} />
            {graph.directed && <polygon className="head" points={`${end.x},${end.y} ${wing(1)} ${wing(-1)}`} />}
            <path className="hit" d={d} />
          </g>
        );
      })}

      {/* המשקלים מצוירים אחרי כל הקשתות כדי שקו לא יחצה אותם */}
      {graph.weighted &&
        shapes.map(({ edge, id, label }) => {
          const text = step.edgeLabels[id] ?? String(edge.w);
          const width = text.length * 11 + 12;
          return (
            <g key={id} className={`weight ${step.edgeStates[id]}`} onClick={pick === 'edge' ? () => onPick(id) : undefined}>
              <rect x={label.x - width / 2} y={label.y - 13} width={width} height={26} rx={7} />
              <text x={label.x} y={label.y}>
                {text}
              </text>
            </g>
          );
        })}

      {shapes
        .filter((s) => s.id === step.travel?.edge)
        .map(({ edge, id, start, end, cx, cy }) => (
          <Traveller
            key={`${stepKey}-${id}-${narrow}`}
            path={`M ${start.x} ${start.y} Q ${cx} ${cy} ${end.x} ${end.y}`}
            reverse={edge.from !== step.travel!.from}
            rejected={step.edgeStates[id] === 'rejected'}
          />
        ))}

      {graph.nodes.map((node) => {
        const badge = step.badges[node.id];
        const group = step.groups[node.id];
        const width = widths[node.id];
        const { dx, dy } = offsets[node.id];
        const x = node.x + dx;
        const y = node.y + dy;
        return (
          <g
            key={node.id}
            className={`node ${step.nodeStates[node.id]} ${group === undefined ? '' : `group group-${group % 6}`} ${wrongPick === node.id ? 'wrong' : ''}`}
            data-node={node.id}
            {...clickable('node', node.id, `צומת ${node.id}`)}
          >
            {step.nodeStates[node.id] === 'current' && <circle className="pulse" cx={node.x} cy={node.y} r={R} />}
            <circle className="body" cx={node.x} cy={node.y} r={R} />
            <text className="name" x={node.x} y={node.y}>
              {node.id}
            </text>
            {/* מפתח לפי הערך: כשהוא משתנה התווית "קופצת" */}
            {badge && (
              <g className="badge" key={badge}>
                <rect x={x - width / 2} y={y - 11.5} width={width} height={23} rx={11} />
                <text x={x} y={y}>
                  {badge}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}
