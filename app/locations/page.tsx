import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import cities from '../data/cities.json';
import Navbar from '@/app/components/Navbar';
import PageIntro from '@/app/components/PageIntro';
import Footer from '@/app/components/Footer';
import CTASection from '@/app/components/CTASection';

export const metadata = {
  title: 'Service Locations',
  description: 'Explore the cities where Xbit Innovations provides custom software development, cloud infrastructure, and AI engineering services.',
};

export default function LocationsHub() {
  return (
    <>
      <Navbar />
      <main id="main-content">
        <PageIntro
          label="Locations"
          title="Where we work"
          description="Our engineering team is based in Arkansas. We work with businesses across the United States and collaborate remotely with teams worldwide."
        />
        <div className="site-width grid gap-x-14 py-10 md:grid-cols-2 md:py-16">
          {cities.map((city) => (
            <Link
              key={city.slug}
              href={`/locations/${city.slug}`}
              className="group flex items-center justify-between gap-5 border-b border-white/15 py-6"
            >
              <h2 className="font-display text-2xl font-medium tracking-tight text-brand-light transition-colors group-hover:text-brand-primary">
                {city.cityName}<span className="text-[var(--muted)]">, {city.state}</span>
              </h2>
              <ArrowUpRight className="size-5 shrink-0 text-brand-primary" aria-hidden="true" />
            </Link>
          ))}
        </div>
        <CTASection />
      </main>
      <Footer />
    </>
  );
}
