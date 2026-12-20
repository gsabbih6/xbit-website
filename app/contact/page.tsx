import type { Metadata } from 'next';
import PageIntro from '@/app/components/PageIntro';
import Navbar from '@/app/components/Navbar';
import Footer from '@/app/components/Footer';
import ContactForm from '@/app/components/ContactForm';
import Scheduler from '@/app/components/Scheduler';

export const metadata: Metadata = {
  title: 'Contact',
  description:
    'Get in touch with Xbit Innovations for IT consulting, custom software development, and technology solutions. Book a call or send a message.',
};

const FAQ_ITEMS = [
  {
    question: 'What services do you offer?',
    answer:
      'We offer custom software development, IT consulting & strategy, cloud solutions, blockchain & FinTech, cybersecurity, mobile development, staff augmentation, and managed IT services. Every engagement is tailored to your specific business needs.',
  },
  {
    question: 'How much does a typical project cost?',
    answer:
      'Projects range from $10K for MVPs to $500K+ for enterprise solutions. We\'ll scope your project during our free consultation and provide a transparent, fixed-price or time-and-materials estimate — whichever fits your needs best.',
  },
  {
    question: 'Do you work with businesses outside Arkansas?',
    answer:
      'Absolutely. While we\'re based in Arkansas, we serve clients nationwide and internationally. Our team is fully equipped for remote collaboration with async communication, shared project boards, and weekly video demos.',
  },
  {
    question: 'What is your development process?',
    answer:
      'We follow an agile methodology with 2-week sprints, weekly demos, and continuous deployment. You\'ll have full visibility into progress through shared dashboards, and we iterate based on your feedback at every stage.',
  },
  {
    question: 'How long does a typical project take?',
    answer:
      'MVPs: 4–8 weeks. Full products: 3–6 months. Enterprise projects: 6–12 months. Timelines depend on scope and complexity — we\'ll give you an honest estimate during our initial consultation.',
  },
];

export default function ContactPage() {
  return (
    <>
      <Navbar />
      <main id="main-content">
        <PageIntro
          label="Contact"
          title="Talk to an engineer"
          description="Tell us what you’re working on or book an intro call with a technical lead."
        >
          <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3 font-semibold text-brand-primary">
            <a href="#contact-flow" className="underline-offset-4 hover:underline">Send a project brief</a>
            <a href="#calendar" className="underline-offset-4 hover:underline">Book a call</a>
          </div>
        </PageIntro>
        <section className="site-width py-14 md:py-20">
          <div className="grid items-start gap-14 lg:grid-cols-2 lg:gap-12">
            <div className="min-w-0">
              <p className="eyebrow mb-6">Project brief</p>
              <ContactForm />
            </div>
            <div id="calendar" className="min-w-0 scroll-mt-6">
              <h2 className="eyebrow mb-6">Book an intro call</h2>
              <Scheduler />
            </div>
          </div>
          <dl className="mt-16 grid gap-6 border-t border-white/15 pt-10 text-sm text-brand-light sm:grid-cols-2 lg:grid-cols-4 [&_dt]:mb-2 [&_dt]:text-[var(--muted)]">
            <div>
              <dt>Email</dt>
              <dd><a href="mailto:info@xbitinnovations.com" className="hover:text-brand-primary">info@xbitinnovations.com</a></dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd><a href="tel:+14794129908" className="hover:text-brand-primary">(479) 412-9908</a></dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd>Arkansas, USA</dd>
            </div>
            <div>
              <dt>Office hours</dt>
              <dd>Mon–Fri, 8 am to 6 pm Central</dd>
            </div>
          </dl>
        </section>

        {/* ── FAQ ── */}
        <section className="bg-brand-light py-24 md:py-32 relative border-t border-[oklch(20%_0.01_230)]">
          <div className="max-w-3xl mx-auto px-6">
            <div className="mb-16 text-center">
              <h2
                className="font-display font-bold text-brand-dark leading-tight"
                style={{ fontSize: 'clamp(2rem, 4vw + 0.5rem, 3rem)' }}
              >
                Frequently asked questions
              </h2>
            </div>

            <div className="space-y-0">
              {FAQ_ITEMS.map((item, index) => (
                <details
                  key={index}
                  className="group border-b border-[oklch(88%_0.005_230)]"
                >
                  <summary className="flex items-center justify-between gap-4 py-6 cursor-pointer list-none text-left font-display text-base md:text-lg font-semibold text-brand-dark select-none [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 20 20"
                      fill="none"
                      className="shrink-0 text-[oklch(50%_0.01_230)] transition-transform duration-300 group-open:rotate-180"
                      aria-hidden="true"
                    >
                      <path
                        d="M5 7.5L10 12.5L15 7.5"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </summary>
                  <div className="pb-6 pr-8">
                    <p className="text-sm text-[oklch(40%_0.01_230)] leading-relaxed">
                      {item.answer}
                    </p>
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
