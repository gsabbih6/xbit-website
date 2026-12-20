import Link from 'next/link';
import { ArrowRight, Plus } from 'lucide-react';

const SERVICES = [
  {
    title: 'Custom software development',
    description:
      'We scope a first release, design the architecture, and build the web app, APIs, and internal tools your team needs. We can also take over a stalled codebase.',
  },
  {
    title: 'IT consulting & strategy',
    description:
      'We review your existing systems, identify the biggest risks, and help you decide what to keep, replace, or build next.',
  },
  {
    title: 'Cloud infrastructure',
    description:
      'We move applications to AWS, Azure, or Google Cloud, automate deployments, and track reliability and costs after launch.',
  },
  {
    title: 'Blockchain & fintech',
    description:
      'We connect payment systems, wallets, and bank integrations, from the customer checkout to the tools your finance team uses to reconcile payments.',
  },
  {
    title: 'Cybersecurity',
    description:
      'We assess your application and infrastructure, prioritize security fixes, and work with your engineers to close the gaps.',
  },
  {
    title: 'Mobile development',
    description:
      'We design and ship iOS and Android apps, connect them to your existing services, and help your team manage store releases.',
  },
];

export default function ServicesGrid() {
  return (
    <section id="services" aria-labelledby="services-title" className="border-y border-white/10 bg-brand-dark-surface">
      <div className="site-width grid gap-10 py-16 md:py-24 lg:grid-cols-[2fr_3fr] lg:gap-20">
        <div>
          <p className="eyebrow mb-5">Services</p>
          <h2 id="services-title" className="section-title">How we can help</h2>
          <Link href="/solutions" className="mt-6 inline-flex min-h-11 items-center gap-3 font-semibold text-brand-primary hover:text-brand-light">
            Explore industry solutions <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="border-t border-white/15">
          {SERVICES.map(({ title, description }) => (
            <details key={title} className="group border-b border-white/15">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-display text-xl font-medium tracking-tight text-brand-light transition-colors hover:text-brand-primary sm:text-2xl [&::-webkit-details-marker]:hidden">
                {title}
                <Plus className="size-5 shrink-0 text-brand-primary group-open:rotate-45 motion-safe:transition-transform" aria-hidden="true" />
              </summary>
              <p className="max-w-prose pb-6 pr-6 leading-relaxed text-[var(--muted)]">{description}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
