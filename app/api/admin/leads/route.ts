import type { NextRequest } from 'next/server';
import { isSignedIn, reply, sameOrigin, unavailable } from '@/app/lib/lead-auth';
import { readBody } from '@/app/lib/lead-request';
import { findLead, listLeads, updateLead } from '@/app/lib/lead-store';
import { stages, type Stage } from '@/app/lib/leads';

function isStage(value: unknown): value is Stage {
  return stages.some((stage) => stage === value);
}

async function handle(request: NextRequest) {
  if (!sameOrigin(request)) return reply({ error: 'Invalid origin.' }, 403);
  try {
    if (!isSignedIn(request)) return reply({ error: 'Sign in to view leads.' }, 401);
    const body = await readBody(request);
    if (!body) return reply({ error: 'Invalid request.' }, 400);
    const { stage, source, search, page, id, notes, revision } = body;
    // Keep search terms, which can include personal details, out of access logs.
    if (request.method === 'POST') {
      if (typeof id === 'number' && Number.isSafeInteger(id)) {
        const lead = findLead(id);
        return lead ? reply(lead) : reply({ error: 'Lead not found.' }, 404);
      }
      return reply(listLeads(
        typeof search === 'string' ? search.trim().slice(0, 200) : '',
        typeof source === 'string' ? source : '',
        isStage(stage) ? stage : '',
        typeof page === 'number' && Number.isSafeInteger(page) ? page : 1,
      ));
    }
    if (typeof id !== 'number' || !Number.isSafeInteger(id) ||
        typeof revision !== 'number' || !Number.isSafeInteger(revision) ||
        !isStage(stage) || typeof notes !== 'string' || notes.length > 4000) {
      return reply({ error: 'Invalid lead update.' }, 400);
    }
    if (!updateLead({ id, revision, stage, notes })) {
      return reply({ error: 'This lead changed. Copy your notes and reload before saving.' }, 409);
    }
    return reply({ ok: true });
  } catch {
    return unavailable();
  }
}

export { handle as POST, handle as PATCH };
