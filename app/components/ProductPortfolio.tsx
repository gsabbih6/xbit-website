'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import styles from './ProductPortfolio.module.css';

const FILTERS = ['All', 'Web', 'Mobile'] as const;

type Project = {
  slug: string;
  name: string;
  tagline: string;
  image: string;
  platform: 'Web' | 'Mobile';
  banner: boolean;
};

export default function ProductPortfolio({ projects }: { projects: Project[] }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');
  const visible = projects.filter((project) => filter === 'All' || project.platform === filter);

  return (
    <section id="products" aria-labelledby="products-title" className="site-width py-14 md:py-20">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-5 md:mb-10">
        <h2 id="products-title" className="section-title">Selected work<span className="text-brand-primary">.</span></h2>
        <div role="group" aria-label="Filter products by platform" className="flex gap-2">
          {FILTERS.map((platform) => (
            <button
              key={platform}
              type="button"
              aria-pressed={filter === platform}
              onClick={() => setFilter(platform)}
              className="min-h-11 cursor-pointer rounded-full border border-white/15 px-5 text-sm font-semibold text-[var(--muted)] transition-colors hover:border-white/50 hover:text-brand-light aria-pressed:border-brand-primary aria-pressed:bg-brand-primary aria-pressed:text-brand-dark"
            >
              {platform}
            </button>
          ))}
        </div>
      </div>
      <p role="status" className="sr-only">{visible.length} projects shown</p>
      <div className="grid gap-x-6 gap-y-10 md:grid-cols-2 md:gap-y-14">
        {visible.map(({ slug, name, tagline, image, banner }) => (
          <Link
            key={slug}
            href={`/products/${slug}`}
            className={`group min-w-0 rounded-xl ${banner ? 'md:col-span-2' : ''}`}
          >
            <div className={`${styles.preview} ${banner ? styles.banner : ''}`} data-product={slug}>
              <Image
                src={image}
                alt=""
                fill
                sizes={banner ? '(max-width: 1280px) 100vw, 1232px' : '(max-width: 767px) 90vw, (max-width: 1280px) 45vw, 604px'}
                className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.03]"
              />
            </div>
            <div className="mt-5 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-2xl font-medium tracking-tight text-brand-light transition-colors group-hover:text-brand-primary md:text-3xl">{name}</h3>
                <p className="mt-1 text-sm text-[var(--muted)] md:text-base">{tagline}</p>
              </div>
              <ArrowUpRight aria-hidden="true" className="size-6 shrink-0 text-brand-primary motion-safe:transition-transform motion-safe:group-hover:translate-x-1 motion-safe:group-hover:-translate-y-1" />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
