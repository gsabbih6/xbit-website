'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import Brand from './Brand';

const NAV_LINKS = [
  { href: '/#products', label: 'Products' },
  { href: '/#services', label: 'Services' },
  { href: '/solutions', label: 'Solutions' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const pathname = usePathname();
  const menu = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 64rem)');
    const closeMenu = () => menu.current?.close();
    desktop.addEventListener('change', closeMenu);
    return () => desktop.removeEventListener('change', closeMenu);
  }, []);

  const links = NAV_LINKS.map(({ href, label }) => {
    const active = href === pathname ||
      (href === '/#products' && pathname.startsWith('/products/')) ||
      (href === '/solutions' && pathname.startsWith('/solutions/'));

    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? (pathname === href ? 'page' : 'true') : undefined}
        className="flex min-h-11 items-center transition-colors hover:text-brand-primary aria-[current]:text-brand-primary"
        onClick={() => menu.current?.close()}
      >
        {label}
      </Link>
    );
  });

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-brand-dark">
      <div className="site-width flex h-[var(--header-height)] items-center justify-between">
        <Brand />
        <nav aria-label="Main" className="hidden items-center gap-9 text-sm font-medium text-slate-200 lg:flex">
          {links}
        </nav>
        <div className="flex items-center gap-3">
          <Link
            href="/contact#calendar"
            className="hidden h-11 items-center gap-3 rounded-lg border border-white/25 px-5 text-sm font-semibold transition-colors hover:border-brand-primary hover:text-brand-primary sm:inline-flex"
          >
            Book a call
            <ArrowUpRight className="size-[17px] text-brand-primary" aria-hidden="true" />
          </Link>
          <button
            type="button"
            aria-label="Open menu"
            aria-haspopup="dialog"
            aria-controls="mobile-menu"
            className="-mr-2 grid size-11 cursor-pointer place-items-center lg:hidden"
            onClick={() => menu.current?.showModal()}
          >
            <Menu aria-hidden="true" />
          </button>
        </div>
      </div>

      <dialog
        ref={menu}
        id="mobile-menu"
        aria-label="Navigation menu"
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-brand-dark text-brand-light"
      >
        <div className="site-width flex h-[var(--header-height)] items-center justify-between border-b border-white/10">
          <Link href="/" onClick={() => menu.current?.close()} className="font-display text-xl font-semibold">Home</Link>
          <button
            type="button"
            aria-label="Close menu"
            className="-mr-2 grid size-11 cursor-pointer place-items-center"
            onClick={() => menu.current?.close()}
          >
            <X aria-hidden="true" />
          </button>
        </div>
        <nav aria-label="Mobile" className="site-width flex flex-col py-8 font-display text-3xl [&>a]:border-b [&>a]:border-white/10 [&>a]:py-4">
          {links}
        </nav>
        <div className="site-width pb-10">
          <Link href="/contact#calendar" onClick={() => menu.current?.close()} className="action-primary">
            Book a call <ArrowUpRight className="size-5" aria-hidden="true" />
          </Link>
        </div>
      </dialog>
    </header>
  );
}
