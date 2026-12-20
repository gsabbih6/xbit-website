import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import industries from '../data/industries.json';
import Navbar from '@/app/components/Navbar';
import PageIntro from '@/app/components/PageIntro';
import Footer from '@/app/components/Footer';
import CTASection from '@/app/components/CTASection';

export const metadata = {
  title: 'Industry Solutions',
  description: 'Explore custom software, cloud infrastructure, and automation projects by industry.',
};

export default function SolutionsHub() {
  return (
    <>
      <Navbar />
      <main id="main-content">
        <PageIntro
          label="Solutions"
          title="Software by industry"
          description="Explore the problems we work on, from matching payments to orders to keeping inventory in sync across stores."
        />
        <div className="site-width grid gap-x-14 py-10 md:grid-cols-2 md:py-16">
          {industries.map((industry) => (
            <Link
              key={industry.slug}
              href={`/solutions/${industry.slug}`}
              className="group flex items-start justify-between gap-5 border-b border-white/15 py-7"
            >
              <div>
                <h2 className="font-display text-2xl font-medium tracking-tight text-brand-light transition-colors group-hover:text-brand-primary">
                  {industry.industryName}
                </h2>
                <p className="mt-2 leading-relaxed text-[var(--muted)]">{industry.heroDescription}</p>
              </div>
              <ArrowUpRight className="mt-1 size-5 shrink-0 text-brand-primary" aria-hidden="true" />
            </Link>
          ))}
        </div>
        <CTASection />
      </main>
      <Footer />
    </>
  );
}
