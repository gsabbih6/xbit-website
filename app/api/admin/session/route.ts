import type { NextRequest } from 'next/server';
import { reply, sameOrigin, signIn, signOut, unavailable } from '@/app/lib/lead-auth';
import { readBody, tooManyRequests } from '@/app/lib/lead-request';

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return reply({ error: 'Invalid origin.' }, 403);
  if (tooManyRequests(request, 'login', 8)) {
    return reply({ error: 'Wait a minute before trying again.' }, 429);
  }
  const body = await readBody(request);
  if (typeof body?.key !== 'string') return reply({ error: 'Enter an access key.' }, 400);
  try {
    return signIn(body.key);
  } catch {
    return unavailable();
  }
}

export async function DELETE(request: NextRequest) {
  if (!sameOrigin(request)) return reply({ error: 'Invalid origin.' }, 403);
  try {
    return signOut(request);
  } catch {
    return unavailable();
  }
}
