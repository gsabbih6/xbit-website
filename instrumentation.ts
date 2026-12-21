export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || !process.env.LEAD_ALERT_TO) return;
  const { deliverAlerts } = await import('./app/lib/lead-alerts');

  // This site runs as a long-lived Node process on the homelab. A periodic
  // check recovers queued mail even if no further visitors arrive.
  void deliverAlerts();
  setInterval(deliverAlerts, 10_000).unref();
}
