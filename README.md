<div dir="rtl">

# אלגוריתמים בתנועה

אתר לימוד אינטראקטיבי בעברית שמריץ אלגוריתמים על גרפים, צעד אחרי צעד. נבנה כדי להתכונן למבחן.

### 👈 [פתיחת האתר](https://arzhazima.github.io/algo-in-motion/)

[![Deploy](https://github.com/ArzHazima/algo-in-motion/actions/workflows/pages.yml/badge.svg)](https://github.com/ArzHazima/algo-in-motion/actions/workflows/pages.yml)

## האלגוריתמים

התפריט מחולק לפי השאלה שהבעיה שואלת:

| השאלה | אלגוריתם | מתי |
|---|---|---|
| מה המסלול הקצר ביותר? | [BFS](https://arzhazima.github.io/algo-in-motion/#bfs) | אין משקלים |
| | [Dijkstra](https://arzhazima.github.io/algo-in-motion/#dijkstra) | משקלים לא שליליים |
| | [Bellman-Ford](https://arzhazima.github.io/algo-in-motion/#bellman-ford) | יש משקלים שליליים, ומגלה מעגל שלילי |
| | [Floyd-Warshall](https://arzhazima.github.io/algo-in-motion/#floyd-warshall) | מרחקים בין כל הזוגות |
| מה הסדר, ויש מעגלים? | [DFS](https://arzhazima.github.io/algo-in-motion/#dfs) | האם יש מעגל, זמני כניסה וסיום |
| | [Topological Sort](https://arzhazima.github.io/algo-in-motion/#topological) | מי בא לפני מי |
| | [SCC (Kosaraju)](https://arzhazima.github.io/algo-in-motion/#scc) | מי מגיע למי ובחזרה |
| איך מחברים את כולם הכי בזול? | [Kruskal](https://arzhazima.github.io/algo-in-motion/#kruskal) | הקשת הזולה בכל המפה, בלי לסגור מעגל |
| | [Prim](https://arzhazima.github.io/algo-in-motion/#prim) | כתם שגדל מצומת אחד |
| כמה אפשר להעביר מ־s ל־t? | [Ford-Fulkerson](https://arzhazima.github.io/algo-in-motion/#ford-fulkerson) | כולל ביטול זרימה וחתך מינימלי |

## מה יש בכל אלגוריתם

- **שלוש דוגמאות:** קלה, גדולה ומקרה מיוחד.
- **שליטה בקצב:** הבא, הקודם, נגן ומההתחלה.
- **הסבר לכל צעד** במשפט אחד, עם סימון השלב הנוכחי.
- **מבנה הנתונים בזמן אמת:** תור, מחסנית, רשימת קשתות או מטריצה.
- **טבלת מעקב** כמו שכותבים במבחן.
- **כרטיס "לזכור":** מתי משתמשים וזמן ריצה.
- **מצב ניחוש:** לפני צעדים חשובים לוחצים על הצומת או הקשת הבאים, ומקבלים משוב.
- **מספרים חדשים** באלגוריתמים עם משקלים.

עובד בטלפון ובמחשב, במצב בהיר וכהה. במקלדת: חץ שמאלה קדימה, חץ ימינה אחורה.

## מוסכמות

כדאי להשוות לקורס שלכם, כי יש מרצים שעושים אחרת:

- שכנים וצמתי התחלה נסרקים לפי א״ב, וכך נשבר גם תיקו.
- Dijkstra לא מעדכן צומת שכבר ננעל.
- Bellman-Ford סורק את הקשתות בסדר שבו הן מוצגות, ועוצר אחרי סיבוב בלי שינוי.
- Floyd-Warshall עובר על k, i, j לפי א״ב, ומדלג על זוגות שבהם אין מסלול דרך k.
- Topological Sort ו־SCC מבוססים על זמני הסיום של DFS.
- Ford-Fulkerson מחפש מסלול משפר ב־DFS (לא Edmonds-Karp).

## הרצה מקומית

דרוש Node.js בגרסה 22.12 ומעלה.

<div dir="ltr">

```bash
npm install
npm run dev      # development server
npm test         # tests
npm run build    # static files in dist/
```

</div>

## מבנה הקוד

נכתב ב־React, TypeScript ו־Vite, בלי שרת.

<div dir="ltr">

```text
src/
  algorithms/   each algorithm: graph -> list of steps
  examples/     ready-made graphs and random weights
  components/   display only
  core/         shared types and helpers
tests/
```

</div>

## בדיקות

- `npm test` משווה את התוצאה של כל אלגוריתם לפתרון בכוח גס על גרפים אקראיים.
- `tests/browser-check.js` הוא בדיקת תצוגה ידנית: מדביקים אותו בקונסולת הדפדפן כשהאתר פתוח, והוא מריץ את כל הדוגמאות ומדווח על שגיאות ותוויות חופפות.

כל דחיפה ל־`main` מריצה את הבדיקות ומעלה את האתר ל־GitHub Pages.

</div>
