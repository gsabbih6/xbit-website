import type { Metadata } from 'next';
import LeadInbox from './LeadInbox';

export const metadata: Metadata = {
  title: 'Lead inbox',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default function InboxPage() {
  return (
    <main className="site-width flex flex-1 flex-col scheme-dark" id="main-content">
      <LeadInbox />
    </main>
  );
}
