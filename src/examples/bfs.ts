import type { Example } from './types.ts';
import { edges, largeNodes, nodes } from './layouts.ts';

export const bfsExamples: Example[] = [
  {
    id: 'easy',
    level: 'קלה',
    title: 'שש נקודות',
    note: 'גרף לא מכוון קטן. שימו לב איך הגל מתקדם שכבה אחרי שכבה.',
    graph: {
      directed: false,
      weighted: false,
      source: 'S',
      nodes: nodes([
        ['S', 60, 210],
        ['A', 220, 80],
        ['B', 220, 340],
        ['C', 410, 80],
        ['D', 410, 340],
        ['E', 570, 210],
      ]),
      edges: edges('S-A', 'S-B', 'A-B', 'A-C', 'B-D', 'C-D', 'C-E', 'D-E'),
    },
  },
  {
    id: 'large',
    level: 'גדולה',
    title: 'אחד־עשר צמתים',
    note: 'כמה שכבות. כדאי לנסות למלא את הטבלה בעצמכם לפני כל צעד.',
    graph: {
      directed: false,
      weighted: false,
      source: 'S',
      nodes: largeNodes,
      edges: edges(
        'S-A', 'S-B', 'S-C', 'A-B', 'A-D', 'B-E', 'C-F', 'D-E',
        'D-G', 'E-F', 'E-H', 'F-I', 'G-H', 'G-J', 'H-J', 'I-J',
      ),
    },
  },
  {
    id: 'unreachable',
    level: 'מקרה מיוחד',
    title: 'צמתים שאי אפשר להגיע אליהם',
    note: 'גרף מכוון: אין אף חץ שנכנס אל D, E, F מהצד של S, ולכן המרחק שלהם נשאר אינסוף.',
    graph: {
      directed: true,
      weighted: false,
      source: 'S',
      nodes: nodes([
        ['S', 60, 210],
        ['A', 220, 80],
        ['B', 220, 340],
        ['C', 400, 80],
        ['D', 400, 340],
        ['E', 565, 80],
        ['F', 565, 340],
      ]),
      edges: edges('S-A', 'S-B', 'B-A', 'A-C', 'C-S', 'D-B', 'D-C', 'E-C', 'E-F', 'F-D'),
    },
  },
];
