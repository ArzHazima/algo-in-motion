import { useEffect, useState } from 'react';
import { algorithms, menu } from './algorithms/catalog.ts';
import { AlgorithmPage } from './components/AlgorithmPage.tsx';

const fromHash = () => algorithms.find((a) => a.id === location.hash.slice(1)) ?? algorithms[0];
const systemTheme = () => (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

function Logo() {
  return (
    <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
      <path d="M7 22 15 7l8 15z" fill="none" stroke="var(--strong)" strokeWidth="2" />
      <circle cx="15" cy="7" r="5" fill="var(--current)" />
      <circle cx="7" cy="22" r="5" fill="var(--done)" />
      <circle cx="23" cy="22" r="5" fill="var(--tree)" />
    </svg>
  );
}

export function App() {
  const [def, setDef] = useState(fromHash);
  const [guess, setGuess] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') ?? systemTheme());
  const item = menu.flatMap((c) => c.items).find((i) => i.id === def.id)!;

  useEffect(() => {
    const onHash = () => {
      setDef(fromHash());
      setMenuOpen(false);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('theme', next);
    setTheme(next);
  };

  return (
    <div className="shell">
      <header className="menu">
        <div className="brand">
          <Logo />
          <h1>אלגוריתמים בתנועה</h1>
          <button data-act="theme" onClick={toggleTheme} aria-label={theme === 'dark' ? 'מצב בהיר' : 'מצב כהה'}>
            {theme === 'dark' ? '☀' : '☾'}
          </button>
          <button className="menu-toggle" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
            ☰ תפריט
          </button>
        </div>
        <nav aria-label="אלגוריתמים" className={menuOpen ? 'open' : ''}>
          {menu.map((category) => (
            <section key={category.title}>
              <h2>{category.title}</h2>
              <ul>
                {category.items.map((entry) => (
                  <li key={entry.id}>
                    <a href={`#${entry.id}`} aria-current={def.id === entry.id ? 'page' : undefined}>
                      <bdi>{entry.name}</bdi>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>
      </header>
      <main>
        <div className="page-head">
          <h2>
            <bdi>{item.name}</bdi>
          </h2>
          <p>{item.tagline}</p>
        </div>
        <AlgorithmPage key={def.id} def={def} guess={guess} onGuess={setGuess} />
      </main>
    </div>
  );
}
