import { useEffect, useMemo, useState } from 'react';
import type { AlgorithmDef } from '../algorithms/catalog.ts';
import type { Graph } from '../core/types.ts';
import { PhaseList } from './PhaseList.tsx';
import { GraphView } from './GraphView.tsx';
import { StructureView } from './StructureView.tsx';
import { TraceTable } from './TraceTable.tsx';

interface Feedback {
  ok: boolean;
  text: string;
  pick: string | null;
}

interface Props {
  def: AlgorithmDef;
  guess: boolean;
  onGuess: (on: boolean) => void;
}

export function AlgorithmPage({ def, guess, onGuess }: Props) {
  const [exampleId, setExampleId] = useState(def.examples[0].id);
  const example = def.examples.find((e) => e.id === exampleId)!;
  const [graph, setGraph] = useState(example.graph);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const steps = useMemo(() => def.run(graph), [def, graph]);
  const step = steps[index];
  const atEnd = index === steps.length - 1;
  const quiz = guess ? steps[index + 1]?.quiz : undefined;

  const go = (to: number) => {
    setFeedback(null);
    setIndex(Math.max(0, Math.min(steps.length - 1, to)));
  };

  const load = (next: Graph) => {
    setGraph(next);
    setIndex(0);
    setPlaying(false);
    setFeedback(null);
  };

  useEffect(() => {
    if (!playing) return;
    if (atEnd || quiz) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => go(index + 1), 1400);
    return () => clearTimeout(timer);
  }, [playing, index, atEnd, quiz]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof Element && event.target.closest('input, select, textarea, .table-scroll')) return;
      // מימין לשמאל: חץ שמאלה = קדימה
      if (event.key === 'ArrowLeft' && !quiz) go(index + 1);
      if (event.key === 'ArrowRight') go(index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const advanceWith = (text: string) => {
    setIndex(index + 1);
    setFeedback({ ok: true, text, pick: null });
  };

  const answer = (id: string) => {
    if (!quiz) return;
    if (id === quiz.correct || quiz.alsoCorrect.includes(id)) advanceWith(quiz.explainCorrect);
    else setFeedback({ ok: false, text: quiz.explainWrong[id] ?? quiz.fallbackWrong, pick: id });
  };

  return (
    <div className="page">
      <div className="toolbar">
        <div className="tabs" role="group" aria-label="דוגמאות">
          {def.examples.map((e) => (
            <button
              key={e.id}
              data-example={e.id}
              aria-pressed={e.id === exampleId}
              onClick={() => {
                setExampleId(e.id);
                load(e.graph);
              }}
            >
              <small>{e.level}</small>
              {e.title}
            </button>
          ))}
        </div>
        <div className="options">
          {example.randomize && <button onClick={() => load(example.randomize!(Math.random))}>🎲 מספרים חדשים</button>}
          <label className="switch">
            <input type="checkbox" role="switch" checked={guess} onChange={(e) => onGuess(e.target.checked)} />
            מצב ניחוש
          </label>
        </div>
      </div>
      <p className="note">{example.note}</p>

      <div className="columns">
        <div className="main">
          <section className="card stage">
            <div className="canvas">
              <GraphView
                graph={graph}
                step={step}
                stepKey={index}
                pick={quiz?.target ?? null}
                wrongPick={feedback?.pick ?? null}
                onPick={answer}
              />
            </div>
            <div className="progress" aria-hidden="true">
              <div style={{ width: `${(index / (steps.length - 1)) * 100}%` }} />
            </div>
            <div className="controls">
              <button data-act="next" className="primary" onClick={() => go(index + 1)} disabled={atEnd || !!quiz}>
                הבא ←
              </button>
              <button data-act="prev" onClick={() => go(index - 1)} disabled={index === 0}>
                → הקודם
              </button>
              <button data-act="play" onClick={() => setPlaying(!playing)} disabled={atEnd || !!quiz}>
                {playing ? '⏸ עצור' : '▶ נגן'}
              </button>
              <button data-act="reset" onClick={() => load(graph)} disabled={index === 0}>
                ⏮ מההתחלה
              </button>
              <span className="counter">
                צעד <bdi dir="ltr">{`${index + 1} / ${steps.length}`}</bdi>
              </span>
            </div>
            <div className="narration" aria-live="polite">
              {feedback && (
                <p className={`feedback ${feedback.ok ? 'ok' : 'bad'}`}>
                  <b>{feedback.ok ? '✓' : '✗ לא נכון.'}</b> {feedback.text}
                </p>
              )}
              {quiz && (
                <div className="quiz">
                  <strong>{quiz.question}</strong>
                  <button data-act="reveal" onClick={() => advanceWith(`זו התשובה: ${quiz.explainCorrect}`)}>
                    הראו לי
                  </button>
                </div>
              )}
              <p className="explain">{step.text}</p>
            </div>
          </section>
          <TraceTable columns={def.table.columns(graph)} rows={step.table} hint={def.table.hint} ltr={def.table.ltr} />
        </div>

        <aside className="side">
          <StructureView
            info={def.structure}
            items={step.structure}
            previous={steps[index - 1]?.structure}
            extra={step.extra}
            now={step.now}
            matrix={step.matrix}
            labels={graph.nodes.map((n) => n.id)}
            asking={!!quiz}
          />
          <PhaseList phases={def.phases} active={step.phase} />
          <section className="card remember">
            <h2>לזכור</h2>
            <p>
              <b>{def.remember.sentence}</b>
            </p>
            <p>
              <span>מתי משתמשים:</span> {def.remember.when}
            </p>
            <p>
              <span>זמן ריצה:</span> <bdi dir="ltr">{def.remember.time}</bdi>
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
