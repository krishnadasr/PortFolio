// POST /api/event — first-party conversion counter (CONV-2, CONV-3; docs/ANALYTICS.md).
// Accepts `{ name, path }`, checks `name` against the allow-list and writes one data point to
// Workers Analytics Engine (binding `EVENTS`). Stores no IP, user agent, ID or cookie.
// Without the binding it answers 204 and does nothing, so the site works before it is set up.
import { isEventName, isEventPath } from '../../src/content/events';

export interface AnalyticsEngineDataset {
  writeDataPoint(point: { blobs?: string[]; doubles?: number[]; indexes?: string[] }): void;
}

export interface EventEnv {
  EVENTS?: AnalyticsEngineDataset;
}

export const MAX_BODY_BYTES = 1024;

export async function onRequest({
  request,
  env,
}: {
  request: Request;
  env: EventEnv;
}): Promise<Response> {
  if (request.method !== 'POST')
    return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  if (Number(request.headers.get('Content-Length') ?? 0) > MAX_BODY_BYTES)
    return new Response(null, { status: 413 });
  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_BODY_BYTES)
    return new Response(null, { status: 413 });
  let body: { name?: unknown; path?: unknown };
  try {
    body = JSON.parse(text) as typeof body;
  } catch {
    return new Response(null, { status: 400 });
  }
  if (!body || !isEventName(body.name) || !isEventPath(body.path))
    return new Response(null, { status: 400 });
  env.EVENTS?.writeDataPoint({ blobs: [body.name, body.path], indexes: [body.name] });
  return new Response(null, { status: 204 });
}
