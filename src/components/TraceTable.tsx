import { useEffect, useRef } from 'react';
import type { Cell } from '../core/types.ts';

export function TraceTable({ columns, rows, hint, ltr }: { columns: string[]; rows: Cell[][]; hint: string; ltr?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // גוללים רק את הטבלה, לא את כל הדף
    const element = box.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [rows.length]);

  return (
    <section className="card trace-card">
      <h2>טבלת מעקב</h2>
      <p className="hint">
        {hint}
        {/* בטבלת מטריצות אין תאים צבועים, ולכן אין מקרא */}
        {!ltr && (
          <>
            <span className="key current">מטפלים בו עכשיו</span>
            <span className="key done">סיימנו איתו</span>
          </>
        )}
      </p>
      <div className="table-scroll" ref={box}>
        <table dir={ltr ? 'ltr' : undefined}>
          <thead>
            <tr>
              {columns.map((column, i) => (
                <th key={i}>
                  <bdi>{column}</bdi>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={columns.length}>עוד אין שורות</td>
              </tr>
            )}
            {rows.map((row, r) => (
              <tr key={r}>
                {row.map((cell, i) => (
                  <td key={i} className={`${cell.state ?? ''} ${cell.changed ? 'changed' : ''}`}>
                    {/* תא עם עברית נשאר מימין לשמאל, כל השאר משמאל לימין */}
                    <bdi dir={/[א-ת]/.test(cell.v) ? 'rtl' : 'ltr'}>{cell.v}</bdi>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
