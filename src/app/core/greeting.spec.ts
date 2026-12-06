import { PROFILE } from '@content/profile';
import { SITE } from '@content/site.config';
import { greet, greetingArgs } from './greeting';

describe('greeting (FR-44)', () => {
  it('is one styled message: amber hello, stack, repo and a #contact link', () => {
    const [msg, hello, body] = greetingArgs('https://example.test');
    expect(msg?.startsWith(`%c${PROFILE.greeting.hello}\n%c`)).toBe(true);
    expect(msg).toContain(PROFILE.greeting.stack);
    expect(msg).toContain(SITE.githubUrl);
    expect(msg).toContain('https://example.test/#contact');
    expect(hello).toContain('#F5B544');
    expect(body).toContain('color:');
  });

  it('logs once through the given sink', () => {
    const log = vi.fn();
    greet(log);
    expect(log).toHaveBeenCalledTimes(1);
    expect(String(log.mock.calls[0]?.[0])).toContain('/#contact');
  });
});
