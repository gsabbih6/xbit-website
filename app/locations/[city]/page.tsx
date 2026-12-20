import PageIntro from '@/app/components/PageIntro';
import cities from '../../data/cities.json';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import Navbar from '@/app/components/Navbar';
import Footer from '@/app/components/Footer';
import CTASection from '@/app/components/CTASection';

// Pre-render pages for known cities
export function generateStaticParams() {
  return cities.map((city) => ({
    city: city.slug,
  }));
}

// Helper to capitalize dynamic slugs
function formatSlug(slug: string) {
  return slug.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

export async function generateMetadata({ params }: { params: Promise<{ city: string }> }) {
  const resolvedParams = await params;
  const cityData = cities.find((c) => c.slug === resolvedParams.city);
  const cityName = cityData ? cityData.cityName : formatSlug(resolvedParams.city);
  const state = cityData ? cityData.state : "the US";

  return {
    title: `Software Development & IT Consulting in ${cityName}, ${state}`,
    description: `Expert custom software development, cloud migration, and AI solutions for businesses in ${cityName}. Build scalable technology with Xbit Innovations.`,
  };
}

export default async function CityLocationPage({ params }: { params: Promise<{ city: string }> }) {
  const resolvedParams = await params;
  const cityData = cities.find((c) => c.slug === resolvedParams.city);
  const cityName = cityData ? cityData.cityName : formatSlug(resolvedParams.city);
  const state = cityData ? cityData.state : "";

  return (
    <>
      <Navbar />
      <main id="main-content">
        <PageIntro
          label="Service locations"
          title={<>Software engineering in <span className="text-brand-primary">{cityName}{state && `, ${state}`}</span></>}
          description={`We help teams in ${cityName} plan new products, modernize software, and move applications to the cloud.`}
        >
          <Link href="/contact" className="action-primary mt-8">
            Start a project <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </PageIntro>
        <section className="site-width py-16 md:py-20">
          <h2 className="section-title">Services in {cityName}</h2>
          <div className="mt-10 grid gap-8 md:grid-cols-3 md:gap-12">
            {[
              {
                title: 'Custom software',
                desc: 'We build web and mobile applications that connect to your existing systems and fit the way your team works.',
              },
              {
                title: 'AI & machine learning',
                desc: 'We integrate predictive models, computer vision, and language models into your existing software.',
              },
              {
                title: 'Cloud infrastructure',
                desc: 'We plan migrations, automate deployments, and manage workloads on AWS, Azure, and Google Cloud.',
              },
            ].map(({ title, desc }) => (
              <div key={title} className="border-t border-white/15 pt-6">
                <h3 className="mb-3 font-display text-2xl font-medium tracking-tight">{title}</h3>
                <p className="leading-relaxed text-[var(--muted)]">{desc}</p>
              </div>
            ))}
          </div>
        </section>
        <CTASection />
      </main>
      <Footer />
    </>
  );
}
