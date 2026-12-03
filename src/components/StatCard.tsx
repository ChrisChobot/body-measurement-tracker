interface StatCardProps {
  label: string;
  value: string;
  unit: string;
  detail: string;
  icon: string;
  accent: 'violet' | 'blue' | 'peach';
}

export function StatCard({ label, value, unit, detail, icon, accent }: StatCardProps) {
  return (
    <article className={`stat-card stat-${accent}`}>
      <div className="stat-card-top">
        <span className="stat-label">{label}</span>
        <span className="stat-icon" aria-hidden="true">{icon}</span>
      </div>
      <div className="stat-value-line">
        <strong>{value}</strong>
        {value !== '—' && <span>{unit}</span>}
      </div>
      <p className="stat-detail">{detail}</p>
    </article>
  );
}
