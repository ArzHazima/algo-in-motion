import { edgeId } from './graph.ts';
import type { Graph, Quiz } from './types.ts';

interface Spec {
  question: string;
  correct: string;
  explain: string;
  /** למה תשובה אחרת שגויה */
  why: (id: string) => string;
  alsoCorrect?: string[];
}

function build(target: Quiz['target'], options: string[], spec: Spec): Quiz {
  return {
    target,
    question: spec.question,
    correct: spec.correct,
    alsoCorrect: spec.alsoCorrect ?? [],
    explainCorrect: spec.explain,
    explainWrong: Object.fromEntries(options.map((id) => [id, spec.why(id)])),
    fallbackWrong: 'לא זו התשובה.',
  };
}

export const nodeQuiz = (graph: Graph, spec: Spec): Quiz =>
  build('node', graph.nodes.map((n) => n.id), spec);

export const edgeQuiz = (graph: Graph, spec: Spec): Quiz => build('edge', graph.edges.map(edgeId), spec);
