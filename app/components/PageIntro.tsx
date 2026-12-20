import type { ReactNode } from 'react';

type PageIntroProps = {
  label: string;
  title: ReactNode;
  description: string;
  children?: ReactNode;
};

export default function PageIntro({ label, title, description, children }: PageIntroProps) {
  return (
    <section className="border-b border-white/10 pt-[var(--header-height)]">
      <div className="site-width py-14 md:py-20">
        <p className="eyebrow mb-6">{label}</p>
        <h1 className="max-w-5xl font-display text-[clamp(2.5rem,5.5vw,5rem)] leading-[1.04] font-semibold tracking-[-0.04em] text-balance text-brand-light wrap-break-word">
          {title}
        </h1>
        <p className="mt-6 max-w-2xl leading-relaxed text-pretty text-[var(--muted)] md:text-xl md:leading-relaxed">
          {description}
        </p>
        {children}
      </div>
    </section>
  );
}
