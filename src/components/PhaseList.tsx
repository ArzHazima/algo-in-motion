export function PhaseList({ phases, active }: { phases: { title: string; text: string }[]; active: number }) {
  return (
    <section className="card phase-card">
      <h2>מה עושים, לפי הסדר</h2>
      <ol className="phases">
        {phases.map((phase, i) => (
          <li key={phase.title} className={i === active ? 'active' : ''} aria-current={i === active ? 'step' : undefined}>
            <div>
              <b>{phase.title}</b>
              <span>{phase.text}</span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
