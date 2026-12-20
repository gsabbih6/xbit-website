import { ArrowUpRight } from 'lucide-react';

const CALENDAR_URL = 'https://calendly.com/godfred-sabbih-xbitinnovations/30min';

export default function Scheduler() {
  return (
    <>
      <iframe
        src={`${CALENDAR_URL}?hide_landing_page_details=1&hide_gdpr_banner=1&background_color=0e1315&text_color=e5e7eb&primary_color=25dfb8`}
        title="Schedule an intro call with Xbit Innovations"
        className="h-[650px] w-full rounded-xl border border-white/15 bg-brand-dark-surface"
      />
      <a
        href={CALENDAR_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand-primary hover:text-brand-light"
      >
        Open in Calendly <ArrowUpRight className="size-4" aria-hidden="true" />
      </a>
    </>
  );
}
