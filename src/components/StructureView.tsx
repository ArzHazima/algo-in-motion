import { useLayoutEffect, useRef } from 'react';
import type { StructureInfo } from '../algorithms/catalog.ts';
import { ltr } from '../core/graph.ts';
import type { MatrixCell, StructureItem } from '../core/types.ts';

interface Props {
  info: StructureInfo;
  items: StructureItem[];
  /** התוכן בצעד הקודם, כדי להסביר מה זז */
  previous?: StructureItem[];
  extra?: StructureItem[];
  now?: string;
  matrix?: MatrixCell[][];
  /** כותרות השורות והעמודות של המטריצה */
  labels?: string[];
  /** בזמן שאלה לא ממיינים ולא מסמנים את הבא, כדי לא לגלות את התשובה */
  asking: boolean;
}

/** מזיז כל תיבה מהמקום הקודם שלה לחדש, כך שרואים מי יצא, מי נכנס ומי עקף */
function useSlide() {
  const box = useRef<HTMLElement>(null);
  const positions = useRef(new Map<string, { x: number; y: number }>());
  useLayoutEffect(() => {
    const root = box.current!;
    const origin = root.getBoundingClientRect();
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const next = new Map<string, { x: number; y: number }>();
    for (const chip of root.querySelectorAll<HTMLElement>('[data-chip]')) {
      // אם אנימציה קודמת עדיין רצה, מבטלים כדי למדוד את המקום האמיתי
      chip.getAnimations().forEach((a) => a.cancel());
      const rect = chip.getBoundingClientRect();
      const at = { x: rect.x - origin.x, y: rect.y - origin.y };
      const id = chip.dataset.chip!;
      const before = positions.current.get(id);
      next.set(id, at);
      if (still) continue;
      if (!before) {
        chip.animate([{ transform: 'translateX(60px) scale(1.25)', opacity: 0 }, { transform: 'none', opacity: 1 }], {
          duration: 550,
          easing: 'ease-out',
        });
      } else if (before.x !== at.x || before.y !== at.y) {
        chip.animate([{ transform: `translate(${before.x - at.x}px, ${before.y - at.y}px)` }, { transform: 'none' }], {
          duration: 550,
          easing: 'ease-in-out',
        });
      }
    }
    positions.current = next;
  });
  return box;
}

function describe(kind: StructureInfo['kind'], previous: StructureItem[] | undefined, items: StructureItem[]) {
  const fresh = new Set<string>();
  if (!previous || kind === 'list' || kind === 'matrix') return { text: '', fresh };
  const before = new Map(previous.map((i) => [i.id, i.sub]));
  const now = new Set(items.map((i) => i.id));
  const where = kind === 'stack' ? 'נכנס לראש המחסנית' : 'נכנס לסוף התור';
  const from = kind === 'stack' ? 'מהמחסנית' : 'מהתור';
  const parts = previous.filter((i) => !now.has(i.id)).map((i) => `${ltr(i.label)} יצא ${from}`);
  for (const item of items) {
    if (!before.has(item.id)) {
      fresh.add(item.id);
      parts.push(`${ltr(item.label)} ${where}`);
    } else if (kind === 'priority' && before.get(item.id) !== item.sub) {
      fresh.add(item.id);
      parts.push(`${ltr(item.label)}: ${ltr(before.get(item.id)!)} ירד ל-${ltr(item.sub!.split('=')[1])}`);
    }
  }
  return { text: parts.join(' · '), fresh };
}

const ENDS: Record<StructureInfo['kind'], [string, string]> = {
  queue: ['← יוצאים מכאן', 'נכנסים מכאן ←'],
  stack: ['ראש המחסנית', 'תחתית'],
  priority: ['← הקטן ביותר, יוצא הבא', ''],
  list: ['', ''],
  matrix: ['', ''],
};
const EMPTY: Record<StructureInfo['kind'], string> = { queue: 'התור ריק', stack: 'המחסנית ריקה', priority: 'התור ריק', list: '—', matrix: '—' };

export function StructureView({ info, items, previous, extra, now, matrix, labels, asking }: Props) {
  const box = useSlide();
  const { kind } = info;
  const scramble = asking && kind === 'priority';
  const shown = scramble ? [...items].sort((a, b) => a.label.localeCompare(b.label)) : items;
  const { text, fresh } = describe(kind, previous, items);
  const [start, end] = scramble ? ['', ''] : ENDS[kind];

  const chip = (item: StructureItem, className: string) => (
    <span key={item.id} className={`chip ${item.mark ?? ''} ${className}`} data-chip={item.id}>
      <b>{item.label}</b>
      {item.sub !== undefined && <small>{item.sub}</small>}
    </span>
  );

  return (
    <section className={`card structure-card ${kind}`} ref={box}>
      <h2>{info.title}</h2>
      <p className="hint">{scramble ? 'בזמן שאלה הסדר הוא לפי א״ב: מצאו בעצמכם את המינימום.' : info.hint}</p>
      <div className="now">
        <span>{kind === 'matrix' ? 'צומת הביניים k:' : 'מטפלים עכשיו:'}</span>
        {now ? (
          <span key={now} className="chip current" data-chip={now}>
            <b>{now}</b>
          </span>
        ) : (
          <span>אף אחד</span>
        )}
      </div>
      {kind === 'matrix' && (
        <table className="matrix" dir="ltr">
          <thead>
            <tr>
              <th />
              {labels?.map((id) => <th key={id}>{id}</th>)}
            </tr>
          </thead>
          <tbody>
            {matrix?.map((row, r) => (
              <tr key={r}>
                <th>{labels?.[r]}</th>
                {row.map((cell, c) => (
                  <td key={c} className={`${cell.mark ?? ''} ${cell.changed ? 'changed' : ''}`}>
                    {cell.v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {kind !== 'list' && kind !== 'matrix' && (
        <div className="ends" dir="ltr">
          <span dir="rtl">{start}</span>
          <span dir="rtl">{end}</span>
        </div>
      )}
      {kind !== 'matrix' && <div className="structure" dir="ltr">
        {shown.length === 0 && (
          <span className="empty" dir="rtl">
            {EMPTY[kind]}
          </span>
        )}
        {shown.map((item, i) =>
          chip(item, `${i === 0 && !asking && kind !== 'list' ? 'head' : ''} ${fresh.has(item.id) ? 'fresh' : ''}`),
        )}
      </div>}
      {kind !== 'list' && kind !== 'matrix' && (
        <p className="event" aria-live="polite">
          {text}
        </p>
      )}
      {info.extraTitle && (
        <>
          <h3>{info.extraTitle}</h3>
          <div className="structure" dir="ltr">
            {!extra?.length && (
              <span className="empty" dir="rtl">
                עוד ריקה
              </span>
            )}
            {extra?.map((item) => chip(item, ''))}
          </div>
        </>
      )}
    </section>
  );
}
