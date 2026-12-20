import Link from 'next/link';
import { ArrowUpRight, Check } from 'lucide-react';
import LeadCaptureForm from './LeadCaptureForm';

const DELIVERABLES = [
  'What to build first',
  'How much time and budget to set aside',
  'Which technical risks to address early',
];

export default function CTASection() {
  return (
    <section id="project-fit" aria-labelledby="plan-title" className="border-t border-white/10 bg-brand-dark">
      <div className="site-width grid gap-10 py-16 md:py-24 lg:grid-cols-2 lg:gap-20">
        <div className="lg:pt-4">
          <p className="eyebrow mb-5">Start a project</p>
          <h2 id="plan-title" className="section-title max-w-[14ch]">Get a free build plan</h2>
          <p className="mt-5 max-w-md leading-relaxed text-[var(--muted)] md:text-lg">
            Share your idea or the problem you’re facing. A technical lead will send you a plan within one business day.
          </p>
          <ul className="mt-6 space-y-3">
            {DELIVERABLES.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <Check className="mt-0.5 size-5 shrink-0 text-brand-primary" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
          <Link href="/contact#calendar" className="mt-7 inline-flex min-h-11 items-center gap-2 font-semibold text-brand-primary hover:text-brand-light">
            Book an intro call <ArrowUpRight className="size-5" aria-hidden="true" />
          </Link>
        </div>
        <LeadCaptureForm />
      </div>
    </section>
  );
}
