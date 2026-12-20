import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import Brand from './Brand';
import products from '@/app/data/products.json';

const LINKS = [
  { href: '/#services', label: 'Services' },
  { href: '/solutions', label: 'Industry solutions' },
  { href: '/about', label: 'About us' },
  { href: '/locations', label: 'Locations' },
  { href: '/contact', label: 'Contact' },
];

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-brand-dark-surface text-sm text-[var(--muted)]">
      <div className="site-width pt-14 pb-7 md:pt-20">
        <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-[2fr_1fr_1fr_1.4fr]">
          <div className="col-span-2 lg:col-span-1">
            <Brand />
            <p className="mt-4 max-w-[19rem] leading-relaxed">
              Software engineering and IT consulting from Arkansas, USA.
            </p>
          </div>
          <nav aria-label="Company" className="flex flex-col items-start gap-3 [&>a:hover]:text-brand-primary">
            <h2 className="mb-1 font-semibold text-brand-light">Company</h2>
            {LINKS.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}
          </nav>
          <nav aria-label="Products" className="flex flex-col items-start gap-3 [&>a:hover]:text-brand-primary">
            <h2 className="mb-1 font-semibold text-brand-light">Products</h2>
            {products.map(({ slug, name }) => <Link key={slug} href={`/products/${slug}`}>{name}</Link>)}
          </nav>
          <div className="col-span-2 flex flex-col items-start gap-3 lg:col-span-1 [&>a:hover]:text-brand-primary">
            <h2 className="mb-1 font-semibold text-brand-light">Get in touch</h2>
            <a href="mailto:info@xbitinnovations.com">info@xbitinnovations.com</a>
            <a href="tel:+14794129908">(479) 412-9908</a>
            <a href="https://www.linkedin.com/company/xbit-innovations/" className="inline-flex items-center gap-1.5">
              LinkedIn <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
          </div>
        </div>
        <div className="mt-12 flex flex-wrap justify-between gap-4 border-t border-white/10 pt-6 text-xs">
          <p>&copy; {new Date().getFullYear()} Xbit Innovations LLC. All rights reserved.</p>
          <Link href="/privacy" className="hover:text-brand-primary">Privacy policy</Link>
        </div>
      </div>
    </footer>
  );
}
