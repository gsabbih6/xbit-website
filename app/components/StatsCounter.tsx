const STATS = [
  { value: '50+', label: 'Projects delivered' },
  { value: '15+', label: 'Technologies used' },
  { value: '99%', label: 'Client satisfaction' },
  { value: '24/7', label: 'Support' },
];

export default function StatsCounter() {
  return (
    <dl className="site-width grid grid-cols-2 gap-8 border-t border-white/10 py-12 sm:grid-cols-4 md:py-16">
      {STATS.map(({ value, label }) => (
        <div key={label} className="flex flex-col-reverse gap-1 sm:items-center">
          <dt className="text-sm text-[var(--muted)] sm:text-center md:text-base">{label}</dt>
          <dd className="font-display text-4xl font-medium tracking-tight text-brand-primary md:text-5xl">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
