'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, ChevronRight, Inbox, LogOut, RefreshCw, Search, X } from 'lucide-react';
import Brand from '@/app/components/Brand';
import { sources, stages, type Inbox as Results, type Lead } from '@/app/lib/leads';

const field = 'min-w-0 w-full rounded-lg border border-white/25 bg-brand-dark-surface px-3 py-3 text-base';
const muted = 'text-sm text-[var(--muted)]';
const action = 'inline-flex gap-2 items-center justify-center text-sm font-semibold py-3 hover:text-brand-primary disabled:opacity-45';
const columns = 'grid grid-cols-[1fr_auto] md:grid-cols-[1.2fr_1fr_7rem_7rem_6rem] items-center gap-x-4 gap-y-2';
const defaults = { search: '', stage: '', source: '', page: 1 };

class SignInRequired extends Error {}

async function api(path: 'session' | 'leads', data: object, method = 'POST', signal?: AbortSignal) {
  const response = await fetch('/api/admin/' + path, {
    method, signal, cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (response.status === 401 && path === 'leads') throw new SignInRequired();
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Please try again.');
  return result;
}

function LeadDetails({ lead, onClose, onSaved, onExpired }: {
  lead: Lead;
  onClose: () => void;
  onSaved: () => void;
  onExpired: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = new FormData(event.currentTarget);
    setSaving(true);
    try {
      await api('leads', {
        id: lead.id, revision: lead.revision, notes: form.get('notes'), stage: form.get('stage'),
      }, 'PATCH');
      onSaved();
    } catch (err) {
      if (err instanceof SignInRequired) return onExpired();
      setError(err instanceof Error ? err.message : 'Could not save changes.');
      setSaving(false);
    }
  }

  const campaign = [lead.utmSource, lead.utmMedium, lead.utmCampaign].filter(Boolean).join(' / ');
  return (
    <dialog
      ref={dialog} onClose={onClose} aria-labelledby="lead-title"
      className="fixed inset-y-0 ml-auto h-dvh max-h-dvh w-full max-w-xl overflow-y-auto overscroll-contain bg-brand-dark p-6 text-brand-light backdrop:bg-black/70 sm:border-l sm:border-white/15 sm:p-9 [overflow-wrap:anywhere]"
    >
      <div className="flex items-center justify-between gap-4">
        <p className="eyebrow">{sources[lead.source]} · #{lead.id}</p>
        <button type="button" aria-label="Close details" onClick={() => dialog.current?.close()} className="p-3 hover:text-brand-primary"><X size={22} /></button>
      </div>
      <h2 id="lead-title" className="mt-5 font-display text-4xl font-semibold tracking-tight">{lead.name}</h2>
      {lead.company && <p className="mt-1">{lead.company}</p>}
      <p className={muted + ' mt-2'}>{new Date(lead.createdAt).toLocaleString()}</p>
      <div className="my-6 flex flex-wrap gap-x-5 gap-y-2 text-brand-primary">
        <a className="hover:underline" href={'mailto:' + encodeURIComponent(lead.email).replace('%40', '@')}>{lead.email}</a>
        {lead.phone && <a className="hover:underline" href={'tel:' + lead.phone.replace(/[^+\d]/g, '')}>{lead.phone}</a>}
      </div>
      <section className="border-y border-white/15 py-6">
        <h3 className="font-display text-xl font-medium">{lead.service}</h3>
        {lead.budget && <p className={muted + ' mt-1'}>Budget · {lead.budget}</p>}
        <p className="mt-4 whitespace-pre-wrap leading-relaxed">{lead.message || 'No additional project details.'}</p>
        {(campaign || lead.pageUrl || lead.referrer) && (
          <details className={muted + ' mt-5 space-y-2'}>
            <summary className="cursor-pointer hover:text-brand-primary">Source details</summary>
            {lead.pageUrl && <p>Page · {lead.pageUrl}</p>}
            {lead.referrer && <p>Referrer · {lead.referrer}</p>}
            {campaign && <p>Campaign · {campaign}</p>}
          </details>
        )}
      </section>
      <form onSubmit={save} className="mt-6 space-y-5">
        <label className="block text-sm font-semibold">Status
          <select name="stage" defaultValue={lead.stage} className={field + ' mt-2 font-normal'}>
            {stages.map(stage => <option key={stage}>{stage}</option>)}
          </select>
        </label>
        <label className="block text-sm font-semibold">Private notes
          <textarea name="notes" rows={4} maxLength={4000} defaultValue={lead.notes} className={field + ' mt-2 font-normal'} placeholder="Next steps or follow-up date" />
        </label>
        {error && <p role="alert" className="text-red-300">{error}</p>}
        <button disabled={saving} className="action-primary w-full">{saving ? 'Saving…' : 'Save changes'}</button>
      </form>
    </dialog>
  );
}

export default function LeadInbox() {
  const [filters, setFilters] = useState(defaults);
  const [results, setResults] = useState<Results | null>(null);
  const [selected, setSelected] = useState<Lead | null>(null);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [refresh, setRefresh] = useState(0);

  function reload() {
    setRefresh(n => n + 1);
  }

  function lock() {
    setSelected(null);
    setResults(null);
    setFilters(defaults);
    setNotice('');
    setError('');
  }

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const data: Results = await api('leads', filters, 'POST', controller.signal);
        if (controller.signal.aborted) return;
        setResults(data);
        setError('');
        const url = new URL(window.location.href);
        const id = Number(url.searchParams.get('lead'));
        if (Number.isSafeInteger(id) && id > 0) {
          const lead = data.leads.find(item => item.id === id)
            ?? await api('leads', { id }, 'POST', controller.signal);
          if (controller.signal.aborted) return;
          url.searchParams.delete('lead');
          window.history.replaceState(null, '', url);
          setSelected(lead);
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        if (err instanceof SignInRequired) lock();
        else setError('Could not refresh the inbox. Check your connection and try again.');
      } finally {
        if (!controller.signal.aborted) setChecking(false);
      }
    }
    const timer = setTimeout(load, filters.search ? 250 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [filters, refresh]);

  useEffect(() => {
    if (!results) return;
    const interval = setInterval(reload, 60_000);
    window.addEventListener('pageshow', reload);
    return () => {
      clearInterval(interval);
      window.removeEventListener('pageshow', reload);
    };
  }, [results]);

  useEffect(() => {
    const prefix = results?.unread ? '(' + results.unread + ') ' : '';
    document.title = prefix + 'Lead inbox | Xbit Innovations';
  }, [results]);

  async function session(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setError('');
    setBusy(true);
    try {
      const key = event ? new FormData(event.currentTarget).get('key') : null;
      await api('session', { key }, event ? 'POST' : 'DELETE');
      if (!event) lock();
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }

  function filter(change: Partial<typeof defaults>) {
    setFilters({ ...filters, page: 1, ...change });
    setNotice('');
  }

  if (checking) return <p role="status" className="my-auto text-center">Opening inbox…</p>;

  if (!results) return (
    <section className="mx-auto my-auto w-full max-w-sm py-14">
      <Brand />
      <h1 className="mt-14 font-display text-5xl font-semibold tracking-tight">Lead inbox</h1>
      <p className="mt-4 text-[var(--muted)]">Sign in to review contact requests and build plans.</p>
      <form onSubmit={session} className="mt-9 space-y-5">
        <label className="block text-sm font-semibold">Access key
          <input type="password" name="key" autoComplete="current-password" required className={field + ' mt-2'} />
        </label>
        {error && <p role="alert" className="text-red-300">{error}</p>}
        <button disabled={busy} className="action-primary w-full">{busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={18} /></button>
      </form>
    </section>
  );

  return (
    <>
      <header className="flex items-center justify-between gap-3 border-b border-white/15 py-5">
        <Brand />
        <button onClick={() => session()} disabled={busy} className={action} aria-label="Sign out">
          <LogOut size={18} /><span className="hidden sm:inline">Sign out</span>
        </button>
      </header>
      <section className="pt-10 pb-16 sm:pt-16">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="section-title">Lead inbox</h1>
          <button className={action} onClick={reload}><RefreshCw size={16} />Refresh</button>
        </div>
        <p role="status" className="mt-3 text-brand-primary">{results.unread} new {results.unread === 1 ? 'lead' : 'leads'}
          {notice && <span className="ml-4 text-brand-light">{notice}</span>}
        </p>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-[1fr_10rem_10rem]">
          <label className="relative col-span-2 sm:col-span-1">
            <Search size={18} className="absolute top-1/2 left-4 -translate-y-1/2 text-[var(--muted)]" />
            <input aria-label="Search leads" type="search" maxLength={200} placeholder="Search leads or notes" value={filters.search}
              onChange={e => filter({ search: e.target.value })} className={field + ' pl-11'} />
          </label>
          <select className={field} aria-label="Filter by form" value={filters.source} onChange={e => filter({ source: e.target.value })}>
            <option value="">All forms</option>
            {Object.entries(sources).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
          <select className={field} aria-label="Filter by status" value={filters.stage} onChange={e => filter({ stage: e.target.value })}>
            <option value="">Inbox</option>
            {stages.map(stage => <option key={stage}>{stage}</option>)}
          </select>
        </div>
        {error && <p role="alert" className="mt-5 text-red-300">{error}</p>}
        <div className={columns + ' ' + muted + ' mt-8 hidden pb-3 md:grid'}>
          <span>Contact</span><span>Project</span><span>Form</span><span>Status</span><span>Received</span>
        </div>
        <ul className="mt-6 divide-y divide-white/15 border-y border-white/15 md:mt-0">
          {results.leads.map(lead => (
            <li key={lead.id}>
              <button onClick={() => { setSelected(lead); setNotice(''); }} className={columns + ' w-full py-5 text-left hover:bg-white/5'}>
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{lead.name}</span>
                  <span className={muted + ' mt-1 block truncate'}>{lead.company || lead.email}</span>
                </span>
                <span className="col-span-2 truncate text-sm md:col-auto">{lead.service}</span>
                <span className={muted}>{sources[lead.source]}</span>
                <span className={'col-start-2 row-start-1 text-right text-sm font-semibold md:col-auto md:row-auto md:text-left ' + (lead.stage === 'New' ? 'text-brand-primary' : '')}>{lead.stage}</span>
                <span className={muted + ' flex items-center justify-end gap-1 md:justify-between'}>
                  {new Date(lead.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}<ChevronRight size={16} />
                </span>
              </button>
            </li>
          ))}
        </ul>
        {!results.total && (
          <div className="py-20 text-center">
            <Inbox className="mx-auto text-brand-primary" size={32} />
            <p className="mt-4 font-display text-2xl">{filters.search || filters.stage || filters.source ? 'No matching leads' : 'Your inbox is clear'}</p>
            {(filters.search || filters.stage || filters.source) && <button className={action} onClick={() => filter(defaults)}>Clear filters</button>}
          </div>
        )}
        {results.pages > 1 && (
          <div className="mt-4 flex items-center justify-between">
            <button className={action} disabled={results.page <= 1} onClick={() => filter({ page: results.page - 1 })}>Previous</button>
            <span className={muted}>{results.page} of {results.pages}</span>
            <button className={action} disabled={results.page >= results.pages} onClick={() => filter({ page: results.page + 1 })}>Next</button>
          </div>
        )}
      </section>
      {selected && <LeadDetails lead={selected} onClose={() => setSelected(null)} onExpired={lock}
        onSaved={() => { setSelected(null); setNotice('Changes saved'); reload(); }} />}
    </>
  );
}
