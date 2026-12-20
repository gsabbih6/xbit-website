import PageIntro from '@/app/components/PageIntro';
import products from '../../data/products.json';
import industries from '../../data/industries.json';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import Navbar from '@/app/components/Navbar';
import Footer from '@/app/components/Footer';
import CTASection from '@/app/components/CTASection';

// Pre-render all industry pages at build time
export function generateStaticParams() {
  return industries.map((industry) => ({
    slug: industry.slug,
  }));
}

// Helper to capitalize slugs
function formatSlug(slug: string) {
  return slug.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

// Generate dynamic metadata for SEO
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  const industry = industries.find((i) => i.slug === resolvedParams.slug);
  const industryName = industry ? industry.industryName : formatSlug(resolvedParams.slug);

  return {
    title: `AI & Automation Solutions for ${industryName}`,
    description: industry ? industry.heroDescription : `Custom AI, process automation, and technology consulting for the ${industryName} industry.`,
  };
}

export default async function IndustrySolutionPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  const foundIndustry = industries.find((i) => i.slug === resolvedParams.slug);
  const formattedName = formatSlug(resolvedParams.slug);
  
  // Dynamic fallback for programmatic SEO
  const industry = foundIndustry || {
    slug: resolvedParams.slug,
    industryName: formattedName,
    heroTitle: `Scale ${formattedName} with AI & Automation`,
    heroDescription: `We build secure, compliant AI systems and automation workflows specifically tailored for the ${formattedName} sector. Focus on growth while our technology handles the complexity.`,
    challenges: [
      `Scaling operations in ${formattedName}`,
      "Outdated legacy infrastructure",
      "Inefficient manual workflows"
    ],
    xbitSolution: `Our custom solutions integrate directly into your existing infrastructure to automate processes, streamline data flow, and reduce overhead in the ${formattedName} industry.`,
    relevantProduct: "Custom AI & Automation Services"
  };

  const product = products.find(({ name }) => name === industry.relevantProduct);

  return (
    <>
      <Navbar />
      <main id="main-content">
        <PageIntro label={industry.industryName} title={industry.heroTitle} description={industry.heroDescription}>
          <Link href="/contact" className="action-primary mt-8">
            Start a project <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </PageIntro>
        <section className="site-width grid gap-12 py-16 md:py-20 lg:grid-cols-2 lg:gap-20">
          <div>
            <h2 className="mb-6 font-display text-3xl font-semibold tracking-tight">Common challenges</h2>
            <ul className="list-disc space-y-4 pl-5 text-lg leading-relaxed text-[var(--muted)] marker:text-brand-primary">
              {industry.challenges.map((challenge) => <li key={challenge}>{challenge}</li>)}
            </ul>
          </div>
          <div>
            <h2 className="mb-6 font-display text-3xl font-semibold tracking-tight">How we can help</h2>
            <p className="text-lg leading-relaxed text-[var(--muted)]">{industry.xbitSolution}</p>
            <Link href={product ? `/products/${product.slug}` : '/#services'} className="mt-6 inline-flex min-h-11 items-center gap-3 font-semibold text-brand-primary hover:text-brand-light">
              {product ? `Explore ${product.name}` : 'Explore our services'}
              <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </section>
        <CTASection />
      </main>
      <Footer />
    </>
  );
}
