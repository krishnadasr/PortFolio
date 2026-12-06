import { drainInto } from './hydration-replay';

type El = HTMLElement & { __jsaction_fns?: Map<string, ((e: Event) => void)[]> };

describe('drainInto', () => {
  it('runs only the host’s entries whose listeners are attached, exactly once, and keeps the rest', () => {
    const host = document.createElement('section');
    const [ready, notYet, outside] = [0, 1, 2].map(() => document.createElement('button') as El);
    host.append(ready as El, notYet as El);
    const calls: string[] = [];
    (ready as El).__jsaction_fns = new Map([['click', [(e: Event) => calls.push(e.type)]]]);
    (outside as El).__jsaction_fns = new Map([['click', [() => calls.push('outside')]]]);
    const ev = new MouseEvent('click');
    const queue = [
      { event: ev, currentTarget: ready as El },
      { event: ev, currentTarget: notYet as El },
      { event: ev, currentTarget: outside as El },
    ];
    expect(drainInto(queue, host)).toBe(1);
    expect(calls).toEqual(['click']);
    expect(queue.map((q) => q.currentTarget)).toEqual([notYet, outside]);
    expect(drainInto(queue, host)).toBe(0); // nothing runs twice
    expect(calls).toEqual(['click']);
  });
});
