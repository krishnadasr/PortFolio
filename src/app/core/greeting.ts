import { PROFILE } from '@content/profile';
import { SITE } from '@content/site.config';

/** Console %c styles cannot read CSS variables; these mirror --amber and --muted (dark theme). */
const AMBER = 'color:#F5B544;font:600 16px/1.4 Geist,system-ui,sans-serif';
const BODY = 'color:#A3A1A8;font:13px/1.5 Geist,system-ui,sans-serif';

/** FR-44: the console greeting, one message (production only; the caller decides when). */
export function greetingArgs(origin: string): string[] {
  const g = PROFILE.greeting;
  const text = [g.stack, `${g.repo} ${SITE.githubUrl}`, `${g.available} ${origin}/#contact`].join(
    '\n',
  );
  return [`%c${g.hello}\n%c${text}`, AMBER, BODY];
}

// FR-44 is the one allowed console call (CLAUDE.md §10).
// eslint-disable-next-line no-console
export function greet(log: (...args: string[]) => void = console.log): void {
  log(...greetingArgs(globalThis.location?.origin ?? `https://${SITE.domain}`));
}
