/* דוגמאות ל-Kruskal ו-Prim */
import type { Graph } from '../core/types.ts';
import { edges, large, reweight, small } from './layouts.ts';
import type { Example } from './types.ts';

const undirected = (source: string, nodes: Graph['nodes'], ...spec: string[]): Graph => ({
  directed: false,
  weighted: true,
  source,
  nodes,
  edges: edges(...spec),
});

const withRandom = (example: Omit<Example, 'randomize'>): Example => ({
  ...example,
  randomize: (random) => reweight(example.graph, random),
});

const easy = undirected(
  'A', small('A B C D E F'),
  'A-B:4', 'A-C:2', 'B-C:1', 'B-D:5', 'C-E:8', 'D-E:3', 'D-F:6', 'E-F:7',
);

const big = undirected(
  'A', large('A B C D E F G H I J K'),
  'A-B:4', 'A-C:8', 'A-D:11', 'B-C:9', 'C-D:7', 'B-E:8', 'C-F:2', 'D-G:4', 'E-F:6',
  'F-G:14', 'E-H:7', 'F-I:10', 'G-J:2', 'H-I:1', 'I-J:5', 'H-K:9', 'I-K:3', 'J-K:12',
);

export const kruskalExamples: Example[] = [
  withRandom({ id: 'easy', level: 'קלה', title: 'שש נקודות', note: 'עוברים על הקשתות מהזולה ליקרה.', graph: easy }),
  withRandom({ id: 'large', level: 'גדולה', title: 'אחד־עשר צמתים', note: 'שימו לב איך כמה עצים קטנים מתחברים.', graph: big }),
  withRandom({
    id: 'forest',
    level: 'מקרה מיוחד',
    title: 'גרף לא קשיר',
    note: 'אין שום קשת בין שתי הקבוצות, ולכן אין עץ פורש אחד.',
    graph: undirected('A', small('A B C D E F'), 'A-B:3', 'A-C:1', 'B-C:2', 'D-E:4', 'D-F:6', 'E-F:5'),
  }),
];

export const primExamples: Example[] = [
  withRandom({ id: 'easy', level: 'קלה', title: 'שש נקודות', note: 'העץ גדל מ-A, קשת אחת בכל פעם.', graph: easy }),
  withRandom({ id: 'large', level: 'גדולה', title: 'אחד־עשר צמתים', note: 'עקבו אחרי ה-key של הצמתים שמחוץ לעץ.', graph: big }),
  {
    id: 'trap',
    level: 'מקרה מיוחד',
    title: 'עץ פורש אינו מסלול קצר',
    note: 'יש קשת ישירה S–A במחיר 4, אבל העץ מגיע אל A דרך B ובסך הכול 5.',
    graph: undirected('S', small('S A B C D E'), 'S-A:4', 'S-B:3', 'A-B:2', 'A-C:6', 'B-D:5', 'C-D:4', 'C-E:2', 'D-E:3'),
  },
];
