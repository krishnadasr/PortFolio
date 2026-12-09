import { describe, expect, it, vi } from 'vitest';
import { onRequest, type EventEnv } from './event';

const post = (body: string, headers: Record<string, string> = {}) =>
  new Request('https://x.dev/api/event', { method: 'POST', body, headers });
const env = () => {
  const writeDataPoint = vi.fn();
  return { env: { EVENTS: { writeDataPoint } } as EventEnv, writeDataPoint };
};

describe('POST /api/event', () => {
  it('records an allowed event: 204 and one data point', async () => {
    const { env: e, writeDataPoint } = env();
    const res = await onRequest({
      request: post(JSON.stringify({ name: 'copy_email', path: '/' })),
      env: e,
    });
    expect(res.status).toBe(204);
    expect(writeDataPoint).toHaveBeenCalledTimes(1);
    expect(writeDataPoint.mock.calls[0]?.[0]).toMatchObject({ blobs: ['copy_email', '/'] });
  });

  it('rejects names outside the allow-list, bad paths and bad JSON: 400, nothing written', async () => {
    const { env: e, writeDataPoint } = env();
    for (const body of [
      JSON.stringify({ name: 'evil' }),
      JSON.stringify({ name: 'evil', path: '/' }),
      JSON.stringify({ name: 'copy_email', path: 'https://other.site/' }),
      JSON.stringify({ name: 'copy_email' }),
      'not json',
      'null',
    ])
      expect((await onRequest({ request: post(body), env: e })).status).toBe(400);
    expect(writeDataPoint).not.toHaveBeenCalled();
  });

  it('without the EVENTS binding: 204, nothing written', async () => {
    const res = await onRequest({
      request: post(JSON.stringify({ name: 'cmdk_open', path: '/work' })),
      env: {},
    });
    expect(res.status).toBe(204);
  });

  it('a body over 1 KB → 413; a GET → 405', async () => {
    const { env: e, writeDataPoint } = env();
    const big = JSON.stringify({ name: 'copy_email', path: '/', pad: 'x'.repeat(1100) });
    expect((await onRequest({ request: post(big), env: e })).status).toBe(413);
    const lying = post(big, { 'Content-Length': '10' });
    expect((await onRequest({ request: lying, env: e })).status).toBe(413);
    const get = await onRequest({ request: new Request('https://x.dev/api/event'), env: e });
    expect(get.status).toBe(405);
    expect(get.headers.get('Allow')).toBe('POST');
    expect(writeDataPoint).not.toHaveBeenCalled();
  });
});
