export type NodeId = string;

export interface GraphNode {
  id: NodeId;
  x: number;
  y: number;
}

export interface Edge {
  from: NodeId;
  to: NodeId;
  /** משקל, או קיבולת בזרימה */
  w: number;
}

export interface Graph {
  directed: boolean;
  weighted: boolean;
  source: NodeId;
  /** היעד ברשת זרימה */
  sink?: NodeId;
  nodes: GraphNode[];
  edges: Edge[];
}

/** idle = לא התגלה, frontier = ממתין במבנה הנתונים, current = מטפלים בו, done = סיימנו */
export type NodeState = 'idle' | 'frontier' | 'current' | 'done';
/** back = זרימה שמבטלים נגד כיוון החץ, cut = קשת בחתך המינימלי */
export type EdgeState = 'idle' | 'active' | 'tree' | 'rejected' | 'back' | 'cut';

export interface StructureItem {
  /** מזהה קבוע, כדי שהתיבה תחליק ממקום למקום */
  id: string;
  label: string;
  sub?: string;
  mark?: 'current' | 'done' | 'tree' | 'rejected' | 'far';
}

export interface Cell {
  v: string;
  state?: 'current' | 'done';
  changed?: boolean;
}

export interface MatrixCell {
  v: string;
  /** target = התא שבודקים, via = שני חצאי המסלול, axis = השורה והעמודה של k */
  mark?: 'target' | 'via' | 'axis';
  changed?: boolean;
}

export interface Quiz {
  question: string;
  target: 'node' | 'edge';
  /** מזהה צומת, או מזהה קשת (ראו edgeId) */
  correct: string;
  /** תשובות שגם הן נכונות (תיקו) */
  alsoCorrect: string[];
  explainCorrect: string;
  explainWrong: Record<string, string>;
  fallbackWrong: string;
}

export interface Travel {
  edge: string;
  from: NodeId;
}

/** תוצאת הריצה, בצעד האחרון בלבד. משמשת את הבדיקות */
export interface Result {
  dist?: Record<NodeId, number>;
  /** מרחקים בין כל הזוגות */
  matrix?: Record<NodeId, Record<NodeId, number>>;
  parent?: Record<NodeId, NodeId | null>;
  hasCycle?: boolean;
  order?: NodeId[];
  components?: NodeId[][];
  treeEdges?: string[];
  total?: number;
  flow?: Record<string, number>;
  sourceSide?: NodeId[];
}

export interface Step {
  /** אינדקס השלב ברשימת השלבים במילים */
  phase: number;
  text: string;
  /** שאלה שנשאלת לפני שמציגים את הצעד הזה */
  quiz?: Quiz;
  /** הקשת שבודקים עכשיו, ומאיזה צומת */
  travel?: Travel;
  nodeStates: Record<NodeId, NodeState>;
  edgeStates: Record<string, EdgeState>;
  /** התווית שליד כל צומת. ריק = אין תווית */
  badges: Record<NodeId, string>;
  /** מה כתוב על הקשת, במקום המשקל */
  edgeLabels: Record<string, string>;
  /** צביעה לפי רכיב (SCC) או צד בחתך */
  groups: Record<NodeId, number>;
  /** החצים מצוירים הפוך (הגרף ההופכי) */
  reversed: boolean;
  /** מי מטופל עכשיו */
  now?: string;
  structure: StructureItem[];
  /** רשימה שנייה, למשל התוצאה שנבנית */
  extra?: StructureItem[];
  table: Cell[][];
  /** מטריצת המרחקים הנוכחית, שורה ועמודה לפי סדר הצמתים */
  matrix?: MatrixCell[][];
  result?: Result;
}

export type Algorithm = (graph: Graph) => Step[];
