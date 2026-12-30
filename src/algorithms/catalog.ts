import { ltr } from '../core/graph.ts';
import type { Algorithm, Graph } from '../core/types.ts';
import { bellmanFordExamples } from '../examples/bellmanFord.ts';
import { bfsExamples } from '../examples/bfs.ts';
import { dijkstraExamples } from '../examples/dijkstra.ts';
import { flowExamples } from '../examples/flow.ts';
import { floydWarshallExamples } from '../examples/floydWarshall.ts';
import { kruskalExamples, primExamples } from '../examples/mst.ts';
import { dfsExamples, sccExamples, topologicalExamples } from '../examples/order.ts';
import type { Example } from '../examples/types.ts';
import { bellmanFord } from './bellmanFord.ts';
import { bfs } from './bfs.ts';
import { dfs } from './dfs.ts';
import { dijkstra } from './dijkstra.ts';
import { floydWarshall } from './floydWarshall.ts';
import { fordFulkerson } from './fordFulkerson.ts';
import { kruskal } from './kruskal.ts';
import { prim } from './prim.ts';
import { scc } from './scc.ts';
import { topological } from './topological.ts';

export interface StructureInfo {
  kind: 'queue' | 'priority' | 'stack' | 'list' | 'matrix';
  title: string;
  hint: string;
  /** רשימה שנייה (step.extra) */
  extraTitle?: string;
}

export interface AlgorithmDef {
  id: string;
  structure: StructureInfo;
  table: { columns: (graph: Graph) => string[]; hint: string; ltr?: boolean };
  run: Algorithm;
  /** שלבי האלגוריתם במילים. step.phase מצביע לכאן */
  phases: { title: string; text: string }[];
  examples: Example[];
  remember: { sentence: string; when: string; time: string };
}

export interface MenuItem {
  id: string;
  name: string;
  tagline: string;
  def: AlgorithmDef;
}

const ids = (graph: Graph) => graph.nodes.map((n) => n.id);
const distanceTable = (last: string) => (graph: Graph) => ['סיבוב', 'u', ...ids(graph), last];
const visitTable = (graph: Graph) => ['צעד', 'צומת', ...ids(graph), 'מחסנית'];

const stack: StructureInfo = { kind: 'stack', title: 'המחסנית', hint: 'מי שנכנס אחרון יוצא ראשון.' };

const bfsDef: AlgorithmDef = {
  id: 'bfs',
  structure: { kind: 'queue', title: 'התור', hint: 'מי שנכנס ראשון יוצא ראשון.' },
  table: { columns: distanceTable('תור'), hint: 'בכל תא: מרחק והורה' },
  run: bfs,
  phases: [
    { title: 'מתחילים', text: 'לצומת ההתחלה נותנים מרחק 0, לכל השאר אינסוף, ומכניסים אותו לתור.' },
    { title: 'מוציאים מהתור', text: 'לוקחים את הצומת שבראש התור.' },
    { title: 'שכן שכבר התגלה', text: 'עוברים על השכנים לפי א״ב. שכן שכבר יש לו מרחק, מדלגים עליו.' },
    { title: 'שכן חדש', text: 'המרחק שלו הוא המרחק של ההורה ועוד 1, והוא נכנס לסוף התור.' },
    { title: 'סיימנו עם הצומת', text: 'אם התור לא ריק חוזרים לשלב 2. אם הוא ריק, סיימנו.' },
  ],
  examples: bfsExamples,
  remember: {
    sentence: 'תור: מי שהתגלה ראשון מטופל ראשון, ולכן מתקדמים שכבה אחרי שכבה.',
    when: 'מסלול קצר ביותר במספר קשתות, בגרף בלי משקלים (או כשכל המשקלים שווים).',
    time: 'O(V+E)',
  },
};

const dijkstraDef: AlgorithmDef = {
  id: 'dijkstra',
  structure: { kind: 'priority', title: 'תור עדיפויות', hint: 'תמיד יוצא מי שהמרחק שלו הכי קטן.' },
  table: { columns: distanceTable('בתור'), hint: 'בכל תא: מרחק והורה' },
  run: dijkstra,
  phases: [
    { title: 'מתחילים', text: 'לצומת ההתחלה נותנים מרחק 0, לכל השאר אינסוף. כולם מחכים בתור העדיפויות.' },
    { title: 'נועלים את הקרוב ביותר', text: 'מוציאים מהתור את הצומת עם המרחק הקטן ביותר.' },
    { title: 'בודקים את הקשתות שלו', text: 'רק אל צמתים שעוד לא ננעלו. צומת נעול לא משתנה יותר.' },
    { title: 'יש דרך קצרה יותר', text: 'מעדכנים לשכן את המרחק ואת ההורה.' },
    { title: 'אין שיפור', text: 'הדרך החדשה לא קצרה יותר, ולכן לא משנים כלום.' },
    { title: 'סיימנו עם הצומת', text: 'אם נשארו צמתים בתור חוזרים לשלב 2. אם לא, סיימנו.' },
  ],
  examples: dijkstraExamples,
  remember: {
    sentence: 'נועלים בכל פעם את הצומת הקרוב ביותר, ומה שננעל לא משתנה.',
    when: 'מסלול קצר ביותר כשכל המשקלים אפס או יותר. עם משקל שלילי התשובה עלולה להיות שגויה.',
    time: 'O((V+E) log V)',
  },
};

const bellmanFordDef: AlgorithmDef = {
  id: 'bellman-ford',
  structure: { kind: 'list', title: 'רשימת הקשתות', hint: 'עוברים עליהן לפי הסדר, שוב ושוב.' },
  table: { columns: (g) => ['סיבוב', 'השתנו', ...ids(g)], hint: 'בכל תא: מרחק והורה' },
  run: bellmanFord,
  phases: [
    { title: 'מתחילים', text: 'מרחק 0 לצומת ההתחלה, אינסוף לכל השאר.' },
    { title: 'סיבוב חדש', text: 'עושים עד V−1 סיבובים, ובכל אחד עוברים על כל הקשתות.' },
    { title: 'הקשת משפרת', text: 'אם הדרך דרכה קצרה יותר, מעדכנים מרחק והורה.' },
    { title: 'הקשת לא משפרת', text: 'לא משנים כלום.' },
    { title: 'עצירה מוקדמת', text: 'סיבוב שלם בלי שינוי: אין טעם להמשיך.' },
    { title: 'סיבוב בדיקה', text: 'עוברים על כל הקשתות פעם נוספת.' },
    { title: 'מסקנה', text: 'קשת שעדיין משפרת מעידה על מעגל שלילי. אחרת המרחקים נכונים.' },
  ],
  examples: bellmanFordExamples,
  remember: {
    sentence: 'מעדכנים את כל הקשתות V−1 פעמים, ועוד סיבוב אחד כדי לגלות מעגל שלילי.',
    when: 'מסלול קצר ביותר כשיש משקלים שליליים, או כשצריך לדעת אם יש מעגל שלילי.',
    time: 'O(V·E)',
  },
};

const floydWarshallDef: AlgorithmDef = {
  id: 'floyd-warshall',
  structure: { kind: 'matrix', title: 'מטריצת המרחקים', hint: 'שורה: מאיפה. עמודה: לאן.' },
  table: { columns: (g) => ['k', 'שורה', ...ids(g)], ltr: true, hint: 'מטריצה שלמה לכל k. קו תחתון: השתנה בסיבוב' },
  run: floydWarshall,
  phases: [
    { title: 'מתחילים', text: '0 באלכסון, משקל לקשת ישירה, אינסוף לכל השאר.' },
    { title: 'צומת ביניים חדש', text: 'לכל k לפי הסדר: מותר עכשיו לעבור גם דרכו.' },
    { title: 'יש שיפור', text: `אם ${ltr('d[i][k]+d[k][j]')} קטן מ-${ltr('d[i][j]')}, מעדכנים.` },
    { title: 'אין שיפור', text: 'הדרך דרך k לא קצרה יותר.' },
    { title: 'בודקים את האלכסון', text: 'ערך שלילי באלכסון מעיד על מעגל שלילי.' },
  ],
  examples: floydWarshallExamples,
  remember: {
    sentence: 'שלוש לולאות, ו-k בחוץ: האם כדאי לעבור דרך k?',
    when: 'מרחקים קצרים בין כל הזוגות, גם עם משקלים שליליים. מתאים לגרף קטן או צפוף.',
    time: 'O(V³)',
  },
};

const dfsDef: AlgorithmDef = {
  id: 'dfs',
  structure: stack,
  table: { columns: visitTable, hint: 'בכל תא: כניסה/סיום' },
  run: dfs,
  phases: [
    { title: 'מתחילים', text: 'מכל צומת לבן (לפי א״ב) מתחילים DFS.' },
    { title: 'נכנסים לעומק', text: 'שכן לבן: רושמים זמן כניסה ושמים אותו במחסנית.' },
    { title: 'קשת אחורה', text: 'שכן שעדיין במחסנית: מצאנו מעגל.' },
    { title: 'שכן שהסתיים', text: 'לא סוגר מעגל. ממשיכים.' },
    { title: 'מסיימים צומת', text: 'אין עוד שכנים: רושמים זמן סיום ויוצאים מהמחסנית.' },
    { title: 'מסקנה', text: 'יש מעגל אם ורק אם מצאנו קשת אחורה.' },
  ],
  examples: dfsExamples,
  remember: {
    sentence: 'קשת אל צומת שעדיין במחסנית היא מעגל.',
    when: 'בדיקה אם יש מעגל, זמני כניסה וסיום, ובסיס למיון טופולוגי ול-SCC.',
    time: 'O(V+E)',
  },
};

const topologicalDef: AlgorithmDef = {
  id: 'topological',
  structure: { ...stack, extraTitle: 'הסדר שנבנה (משמאל = ראשון)' },
  table: { columns: visitTable, hint: 'בכל תא: כניסה/סיום' },
  run: topological,
  phases: [
    { title: 'מתחילים', text: 'מריצים DFS על כל הגרף.' },
    { title: 'נכנסים לעומק', text: 'שכן לבן נכנס למחסנית.' },
    { title: 'יש מעגל', text: 'קשת אל צומת במחסנית: אין מיון, עוצרים.' },
    { title: 'שכן שכבר ברשימה', text: 'הוא כבר ממוקם אחרינו, ממשיכים.' },
    { title: 'מסיימים צומת', text: 'מכניסים אותו לראש הרשימה.' },
    { title: 'התוצאה', text: 'הרשימה היא הסדר: לפי זמן סיום מהגדול לקטן.' },
  ],
  examples: topologicalExamples,
  remember: {
    sentence: 'מסדרים לפי זמן סיום של DFS, מהגדול לקטן.',
    when: 'סדר ביצוע כשיש תלויות ("מי בא לפני מי"). אפשרי רק בגרף מכוון בלי מעגלים.',
    time: 'O(V+E)',
  },
};

const sccDef: AlgorithmDef = {
  id: 'scc',
  structure: { ...stack, extraTitle: 'רשימת הסיום (משמאל = הסתיים אחרון)' },
  table: { columns: visitTable, hint: 'שלב א: כניסה/סיום. שלב ב: מספר הרכיב' },
  run: scc,
  phases: [
    { title: 'DFS ראשון', text: 'מריצים DFS על הגרף המקורי.' },
    { title: 'רושמים סיום', text: 'כל צומת שמסתיים נכנס לראש רשימת הסיום.' },
    { title: 'הופכים חצים', text: 'בונים את הגרף ההופכי.' },
    { title: 'רכיב חדש', text: 'מתחילים מהצומת הראשון ברשימה שעוד לא שויך.' },
    { title: 'אוספים את הרכיב', text: 'כל מה שמגיעים אליו בגרף ההפוך שייך לאותו רכיב.' },
    { title: 'התוצאה', text: 'כל DFS בשלב ב הוא רכיב קשיר היטב.' },
  ],
  examples: sccExamples,
  remember: {
    sentence: 'DFS, הופכים חצים, ו-DFS שוב לפי זמן סיום יורד.',
    when: 'קבוצות צמתים שבהן מכל אחד אפשר להגיע לכל אחר ובחזרה.',
    time: 'O(V+E)',
  },
};

const kruskalDef: AlgorithmDef = {
  id: 'kruskal',
  structure: { kind: 'list', title: 'הקשתות, ממוינות', hint: 'מהזולה ליקרה. ירוק נבחרה, אדום נדחתה.' },
  table: { columns: () => ['סיבוב', 'קשת', 'משקל', 'החלטה', 'סה״כ', 'רכיבים'], hint: 'שורה לכל קשת שנבדקה' },
  run: kruskal,
  phases: [
    { title: 'ממיינים', text: 'כל הקשתות לפי משקל. כל צומת לבד.' },
    { title: 'לוקחים את הזולה', text: 'הקשת הזולה ביותר שעוד לא נבדקה.' },
    { title: 'מוסיפים', text: 'הקצוות ברכיבים שונים: מוסיפים ומאחדים.' },
    { title: 'מדלגים', text: 'הקצוות כבר באותו רכיב: הקשת הייתה סוגרת מעגל.' },
    { title: 'סוף', text: 'עוצרים אחרי V−1 קשתות, או כשנגמרו.' },
  ],
  examples: kruskalExamples,
  remember: {
    sentence: 'הקשת הכי זולה בכל המפה, כל עוד היא לא סוגרת מעגל.',
    when: 'עץ פורש מינימלי, במיוחד כשהקשתות כבר ממוינות או שהגרף דליל.',
    time: 'O(E log E)',
  },
};

const primDef: AlgorithmDef = {
  id: 'prim',
  structure: { kind: 'priority', title: 'תור עדיפויות', hint: 'יוצא הצומת שהכי זול לחבר לעץ.' },
  table: { columns: distanceTable('בתור'), hint: 'בכל תא: key והורה' },
  run: prim,
  phases: [
    { title: 'מתחילים', text: 'key 0 לצומת ההתחלה, אינסוף לכל השאר.' },
    { title: 'מצרפים לעץ', text: 'הצומת עם ה-key הקטן ביותר, יחד עם הקשת שלו.' },
    { title: 'עדכון שכן', text: 'אם הקשת אליו זולה מה-key שלו, מעדכנים key והורה.' },
    { title: 'אין עדכון', text: 'יש לו כבר חיבור זול יותר.' },
    { title: 'סיימנו עם הצומת', text: 'אם נשארו צמתים חוזרים לשלב 2.' },
  ],
  examples: primExamples,
  remember: {
    sentence: 'כתם אחד שגדל: בכל פעם הקשת הזולה ביותר שיוצאת ממנו.',
    when: 'עץ פורש מינימלי, במיוחד בגרף צפוף. ה-key הוא מחיר קשת אחת, לא מרחק מההתחלה.',
    time: 'O(E log V)',
  },
};

const flowDef: AlgorithmDef = {
  id: 'ford-fulkerson',
  structure: { kind: 'list', title: 'המסלול המשפר', hint: 'מתחת לכל צעד: כמה אפשר להעביר בו.' },
  table: { columns: () => ['סיבוב', 'מסלול משפר', 'תוספת', 'זרימה כוללת'], hint: 'שורה לכל מסלול' },
  run: fordFulkerson,
  phases: [
    { title: 'מתחילים', text: 'זרימה 0 בכל הקשתות.' },
    { title: 'מחפשים מסלול', text: 'DFS מ-S אל T בגרף השיורי: קדימה אם יש מקום, אחורה אם יש זרימה.' },
    { title: 'צוואר בקבוק', text: 'הערך הקטן ביותר לאורך המסלול.' },
    { title: 'מוסיפים זרימה', text: 'בקשת שהולכים בה עם החץ.' },
    { title: 'מבטלים זרימה', text: 'בקשת שהולכים בה נגד החץ.' },
    { title: 'אין מסלול', text: 'הזרימה מקסימלית.' },
    { title: 'חתך מינימלי', text: 'מי שנגיש מ-S מול כל השאר. קיבולת החתך שווה לזרימה.' },
  ],
  examples: flowExamples,
  remember: {
    sentence: 'זרימה מקסימלית = חתך מינימלי.',
    when: 'כמה אפשר להעביר מ-s ל-t. גם לשידוך בגרף דו-צדדי.',
    time: 'O(E·|f*|)  (Edmonds-Karp: O(V·E²))',
  },
};

const item = (name: string, tagline: string, def: AlgorithmDef): MenuItem => ({ id: def.id, name, tagline, def });

export const menu: { title: string; items: MenuItem[] }[] = [
  {
    title: 'מסלול קצר ביותר',
    items: [
      item('BFS', 'אין משקלים', bfsDef),
      item('Dijkstra', 'משקלים לא שליליים', dijkstraDef),
      item('Bellman-Ford', 'יש משקלים שליליים, מגלה גם מעגל שלילי', bellmanFordDef),
      item('Floyd-Warshall', 'מכל צומת לכל צומת', floydWarshallDef),
    ],
  },
  {
    title: 'סדר ומעגלים',
    items: [
      item('DFS', 'האם יש מעגל, זמני כניסה וסיום', dfsDef),
      item('Topological Sort', 'מי בא לפני מי', topologicalDef),
      item('SCC (Kosaraju)', 'מי מגיע למי ובחזרה', sccDef),
    ],
  },
  {
    title: 'לחבר את כולם הכי בזול',
    items: [
      item('Kruskal', 'הקשת הכי זולה בכל המפה, בלי לסגור מעגל', kruskalDef),
      item('Prim', 'כתם שגדל מצומת אחד', primDef),
    ],
  },
  {
    title: 'להעביר כמה שיותר מ־s ל־t',
    items: [item('Ford-Fulkerson', 'כולל ביטול זרימה אחורה וחתך מינימלי', flowDef)],
  },
];

export const algorithms: AlgorithmDef[] = menu.flatMap((c) => c.items.map((i) => i.def));
