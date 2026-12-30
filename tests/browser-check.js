/*
 * בדיקה בדפדפן: להדביק בקונסולה כשהאתר פתוח.
 * מריץ כל דוגמה של כל אלגוריתם עד הסוף (כולל מצב ניחוש) ומדווח על שגיאות,
 * תוויות שעולות זו על זו, קשתות שעוברות דרך תווית וגלילה לרוחב.
 */
(async () => {
  const errors = [];
  const onError = (e) => errors.push(e.message);
  addEventListener('error', onError);
  const originalError = console.error;
  console.error = (...args) => {
    errors.push(args.join(' '));
    originalError(...args);
  };
  const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
  const q = (s) => document.querySelector(s);
  const qa = (s) => [...document.querySelectorAll(s)];
  const click = (el) => el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  const at = () => q('.counter bdi').textContent.split('/').map(Number);

  function overlaps() {
    const out = [];
    const view = q('svg.graph').viewBox.baseVal;
    const boxes = [
      ...qa('.weight rect').map((r) => ['weight ' + r.parentNode.textContent, r.getBBox(), null]),
      ...qa('.badge rect').map((r) => ['badge ' + r.closest('.node').dataset.node, r.getBBox(), r.closest('.node').dataset.node]),
      ...qa('.node .body').map((r) => ['node ' + r.parentNode.dataset.node, r.getBBox(), r.parentNode.dataset.node]),
    ];
    const hit = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
    boxes.forEach(([name, box, node], i) => {
      if (box.x < 0 || box.y < 0 || box.x + box.width > view.width || box.y + box.height > view.height) out.push(name + ' outside');
      for (const [other, otherBox, otherNode] of boxes.slice(i + 1)) {
        if (!(node && node === otherNode) && hit(box, otherBox)) out.push(`${name} on ${other}`);
      }
    });
    for (const edge of qa('.edge')) {
      const path = edge.querySelector('.line');
      const length = path.getTotalLength();
      const middle = path.getPointAtLength(length / 2);
      for (const [name, box] of boxes) {
        if (name.startsWith('node')) continue;
        const own = name.startsWith('weight') && Math.abs(middle.x - box.x - box.width / 2) < 6 && Math.abs(middle.y - box.y - box.height / 2) < 6;
        if (own) continue;
        for (let l = 0; l <= length; l += 3) {
          const p = path.getPointAtLength(l);
          if (p.x > box.x && p.x < box.x + box.width && p.y > box.y && p.y < box.y + box.height) {
            out.push(`edge ${edge.dataset.edge} through ${name}`);
            break;
          }
        }
      }
    }
    return out;
  }

  const report = [];
  // אפשר להריץ חלק בלבד: window.__only = ['#bfs', '#dfs']
  for (const algorithm of window.__only ?? qa('.menu nav a').map((a) => a.getAttribute('href'))) {
    location.hash = algorithm;
    await tick(60);
    for (const id of qa('[data-example]').map((b) => b.dataset.example)) {
      const problems = new Set();
      let steps = 0;
      click(q(`[data-example="${id}"]`));
      await tick();
      const random = q('.options > button') ? 4 : 0;
      // ריצה רגילה, מצב ניחוש, ואז כמה הגרלות של מספרים
      for (let run = 0; run < 2 + random; run++) {
        click(q(`[data-example="${id}"]`));
        await tick();
        const guess = run === 1;
        const toggle = q('input[role=switch]');
        if (toggle.checked !== guess) {
          toggle.click();
          await tick();
        }
        if (run > 1) {
          click(q('.options > button'));
          await tick();
        }
        let guard = 0;
        while (at()[0] < at()[1] && guard++ < 600) {
          overlaps().forEach((o) => problems.add(o));
          const before = at()[0];
          if (q('.quiz')) {
            const selector = q('svg.graph').classList.contains('picking-edge') ? '.edge' : '.node';
            for (const el of qa(selector)) {
              click(el);
              await tick();
              if (at()[0] !== before) break;
              if (!q('.feedback.bad')) problems.add('no feedback at step ' + before);
            }
          } else {
            click(q('[data-act=next]'));
            await tick();
          }
          if (at()[0] === before) {
            problems.add('stuck at ' + before);
            break;
          }
        }
        overlaps().forEach((o) => problems.add(o));
        if (document.documentElement.scrollWidth > innerWidth) problems.add('horizontal scroll');
        if (run === 0) steps = at()[1];
      }
      report.push(`${algorithm} ${id} steps=${steps}${problems.size ? ' !! ' + [...problems].slice(0, 8).join(' ; ') : ''}`);
    }
  }
  const toggle = q('input[role=switch]');
  if (toggle.checked) toggle.click();
  removeEventListener('error', onError);
  console.error = originalError;
  return { report, errors };
})();
