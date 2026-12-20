import Image from 'next/image';
import { ArrowDown, ArrowRight } from 'lucide-react';
import stack from '@/public/xbit-stack.webp';
import styles from './HeroSection.module.css';

export default function HeroSection() {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={`site-width ${styles.layout}`}>
        <div className="relative z-10">
          <p className="eyebrow">Software engineering &amp; IT consulting</p>
          <h1 id="hero-title" className={`font-display text-brand-light ${styles.title}`}>
            Consultants<br />
            who <span className="text-brand-primary">ship.</span>
          </h1>
          <p className={styles.description}>
            Our senior engineers build new products, modernize legacy software, and get stalled projects back on track.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-2 sm:gap-x-5 sm:mt-10 lg:gap-x-9">
            <a href="#project-fit" className="action-primary">
              Get a free build plan <ArrowRight className="size-[18px]" aria-hidden="true" />
            </a>
            <a href="#products" className="group inline-flex min-h-11 items-center gap-1.5 text-sm sm:gap-2.5 font-semibold text-brand-light transition-colors hover:text-brand-primary lg:text-base">
              View our work
              <ArrowDown className="size-[17px] transition-transform motion-safe:group-hover:translate-y-1" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className={styles.art} aria-hidden="true">
          <Image
            src={stack}
            alt=""
            loading="eager"
            fetchPriority="high"
            unoptimized
          />
        </div>
      </div>
    </section>
  );
}
