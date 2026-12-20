import { notFound } from 'next/navigation';
import products from '../../data/products.json';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, ArrowUpRight, Check, ExternalLink } from 'lucide-react';
import Navbar from '@/app/components/Navbar';
import Footer from '@/app/components/Footer';
import CTASection from '@/app/components/CTASection';

// Pre-render all product pages at build time
export function generateStaticParams() {
  return products.map((product) => ({
    slug: product.slug,
  }));
}

// Generate dynamic metadata for SEO
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  const product = products.find((p) => p.slug === resolvedParams.slug);

  if (!product) {
    return {
      title: 'Product Not Found',
      description: 'The requested product could not be found.',
    };
  }

  const title = `${product.name} - ${product.cardTagline}`;
  return {
    title,
    description: product.heroDescription,
    openGraph: {
      type: 'website',
      siteName: 'Xbit Innovations',
      locale: 'en_US',
      title,
      description: product.heroDescription,
      images: [`https://xbitinnovations.com${product.bannerImage ?? product.image}`],
    },
  };
}

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  const product = products.find((p) => p.slug === resolvedParams.slug);

  if (!product) {
    notFound();
  }

  const ctaLink = product.externalUrl || `/contact?product=${product.slug}`;
  const mobile = !product.browserAddress;

  return (
    <>
      <Navbar />
      <main id="main-content" className="pt-[var(--header-height)]">
        <section className="site-width pt-8 pb-14 md:pt-12 md:pb-20">
          <Link href="/#products" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--muted)] hover:text-brand-primary">
            <ArrowLeft className="size-4" aria-hidden="true" /> Back to selected work
          </Link>
          <div className="mt-8 grid items-center gap-12 lg:grid-cols-[2fr_3fr] lg:gap-16">
            <div>
              <p className="eyebrow mb-5">{product.badge}</p>
              <h1 className="font-display text-[clamp(3rem,6vw,5.5rem)] leading-[1.04] font-semibold tracking-[-0.045em] text-brand-light">
                {product.name}
              </h1>
              <p className="mt-5 max-w-lg text-lg leading-relaxed text-[var(--muted)] md:text-xl">{product.tagline}</p>
              <a
                href={ctaLink}
                target={product.externalUrl ? '_blank' : undefined}
                rel={product.externalUrl ? 'noopener noreferrer' : undefined}
                className="action-primary mt-8"
              >
                {product.ctaText}
                {product.externalUrl ? <ExternalLink className="size-4" aria-hidden="true" /> : <ArrowUpRight className="size-5" aria-hidden="true" />}
              </a>
            </div>
            <figure className="min-w-0">
              {product.browserAddress && (
                <figcaption className="mb-3 text-sm text-[var(--muted)]">{product.browserAddress}</figcaption>
              )}
              <a
                href={product.image}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open full-size ${product.name} preview in a new tab`}
                className={`relative block overflow-hidden rounded-xl bg-brand-dark-surface ${mobile ? 'mx-auto h-[30rem] max-w-xs' : 'aspect-[16/10]'}`}
              >
                <Image
                  src={product.image}
                  alt={product.imageAlt ?? `${product.name} interface`}
                  fill
                  sizes={mobile ? '320px' : '(max-width: 1023px) 90vw, (max-width: 1360px) 54vw, 700px'}
                  className="object-contain"
                  preload
                />
              </a>
            </figure>
          </div>
        </section>

        <section className="border-y border-white/10 bg-brand-dark-surface">
          <div className="site-width grid gap-10 py-14 md:py-20 lg:grid-cols-2 lg:gap-20">
            <div>
              <h2 className="mb-4 font-display text-3xl font-medium tracking-tight">The challenge</h2>
              <p className="leading-relaxed text-[var(--muted)] md:text-lg">{product.problem}</p>
            </div>
            <div>
              <h2 className="mb-4 font-display text-3xl font-medium tracking-tight">How {product.name} works</h2>
              <p className="leading-relaxed text-[var(--muted)] md:text-lg">{product.solution}</p>
            </div>
          </div>
        </section>

        <section className="site-width grid items-start gap-12 py-16 md:py-24 lg:grid-cols-[2fr_3fr] lg:gap-20">
          <div>
            <h2 className="mb-6 font-display text-3xl font-medium tracking-tight">Key features</h2>
            <ul className="space-y-4">
              {product.keyFeatures.map((feature) => (
                <li key={feature} className="flex gap-3 text-[var(--muted)]">
                  <Check className="mt-0.5 size-5 shrink-0 text-brand-primary" aria-hidden="true" />
                  {feature}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="mb-6 font-display text-3xl font-medium tracking-tight">System architecture</h2>
            <p className="leading-relaxed whitespace-pre-line text-[var(--muted)]">{product.technicalArchitecture}</p>
            <ul className="mt-7 flex flex-wrap gap-2" aria-label="Technologies">
              {product.techStack.map((technology) => (
                <li key={technology} className="rounded-md border border-white/15 px-3 py-1.5 text-sm">{technology}</li>
              ))}
            </ul>
          </div>
        </section>
        <CTASection />
      </main>
      <Footer />
    </>
  );
}
