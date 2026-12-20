'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';

const PROJECT_TYPES = [
  'Build a new product',
  'Fix or modernize a system',
  'Add AI or automation',
  'Need an engineering team',
  'Not sure yet',
];

type FormState = {
  name: string;
  email: string;
  service: string;
  message: string;
  website: string;
};

const INITIAL_FORM: FormState = {
  name: '',
  email: '',
  service: '',
  message: '',
  website: '',
};

export default function LeadCaptureForm() {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [error, setError] = useState('');

  function update(field: keyof FormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    if (status === 'error') {
      setStatus('idle');
      setError('');
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (status === 'submitting') return;
    setStatus('submitting');
    setError('');

    const params = new URLSearchParams(window.location.search);

    try {
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          source: 'homepage-build-plan',
          pageUrl: window.location.href,
          referrer: document.referrer,
          utmSource: params.get('utm_source') ?? '',
          utmMedium: params.get('utm_medium') ?? '',
          utmCampaign: params.get('utm_campaign') ?? '',
        }),
      });

      const result = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(result.error || 'We could not send your request.');
      }

      setStatus('success');
      setForm(INITIAL_FORM);
    } catch (submissionError) {
      setStatus('error');
      setError(
        submissionError instanceof Error
          ? submissionError.message
          : 'We could not send your request. Please try again.',
      );
    }
  }

  if (status === 'success') {
    return (
      <div className="min-h-72 flex flex-col justify-center" role="status" aria-live="polite">
        <span className="size-12 rounded-full border border-brand-primary flex items-center justify-center text-brand-primary mb-7">
          <Check className="w-6 h-6" aria-hidden="true" />
        </span>

        <h3 className="font-display text-3xl md:text-4xl font-bold text-white leading-tight mb-4">
          We received your request.
        </h3>
        <p className="text-[oklch(68%_0.01_230)] leading-relaxed max-w-md">
          A technical lead will email your build plan within one business day.
        </p>
      </div>
    );
  }

  const fieldClass =
    'block w-full rounded-lg bg-brand-dark-surface border border-white/30 px-4 text-base text-brand-light placeholder:text-slate-400 transition-colors hover:border-white/50 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary scheme-dark';

  return (
    <form onSubmit={handleSubmit} className="relative min-w-0 space-y-5" aria-label="Request a build plan">
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="lead-name" className="block text-sm font-medium text-brand-light mb-2">
            Your name
          </label>
          <input
            id="lead-name"
            name="name"
            autoComplete="name"
            maxLength={120}
            pattern=".*\S.*"
            required
            value={form.name}
            onChange={(event) => update('name', event.target.value)}
            className={`${fieldClass} h-12`}
            placeholder="Jane Doe"
          />
        </div>
        <div>
          <label htmlFor="lead-email" className="block text-sm font-medium text-brand-light mb-2">
            Work email
          </label>
          <input
            id="lead-email"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={200}
            pattern="[^\s@]+@[^\s@]+\.[^\s@]+"
            required
            value={form.email}
            onChange={(event) => update('email', event.target.value)}
            className={`${fieldClass} h-12`}
            placeholder="jane@company.com"
          />
        </div>
      </div>

      <div>
        <label htmlFor="lead-service" className="block text-sm font-medium text-brand-light mb-2">
          What do you need?
        </label>
        <select
          id="lead-service"
          name="service"
          required
          value={form.service}
          onChange={(event) => update('service', event.target.value)}
          className={`${fieldClass} h-12 cursor-pointer`}
        >
          <option value="">Choose the closest match</option>
          {PROJECT_TYPES.map((projectType) => (
            <option key={projectType} value={projectType}>
              {projectType}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="lead-message" className="block text-sm font-medium text-brand-light mb-2">
          Project details <span className="font-normal text-[var(--muted)]">(optional)</span>
        </label>
        <textarea
          id="lead-message"
          name="message"
          rows={3}
          maxLength={4000}
          value={form.message}
          onChange={(event) => update('message', event.target.value)}
          className={`${fieldClass} min-h-28 resize-y py-3`}
          placeholder="We need to replace a spreadsheet that tracks orders."
        />
      </div>

      <div className="absolute -left-[10000px] top-auto w-px h-px overflow-hidden" aria-hidden="true">
        <label htmlFor="lead-website">Website</label>
        <input
          id="lead-website"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={form.website}
          onChange={(event) => update('website', event.target.value)}
        />
      </div>

      {status === 'error' && (
        <p className="text-sm text-red-300" role="alert">
          {error}{' '}
          <a className="underline hover:text-white" href="mailto:info@xbitinnovations.com">
            Email us directly.
          </a>
        </p>
      )}

      <button
        type="submit"
        disabled={status === 'submitting'}
        className="action-primary w-full disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {status === 'submitting' ? 'Sending request…' : 'Get my free build plan'}
        {status !== 'submitting' && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
      </button>

      <p className="text-xs leading-relaxed text-[var(--muted)]">
        No obligation. We won’t add you to a mailing list.{' '}
        <Link href="/privacy" className="underline underline-offset-4 hover:text-brand-primary">
          Privacy policy
        </Link>
      </p>
    </form>
  );
}
