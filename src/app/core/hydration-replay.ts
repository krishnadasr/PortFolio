import {
  ApplicationRef,
  Injector,
  afterNextRender,
  inject,
  ɵEVENT_REPLAY_QUEUE as EVENT_REPLAY_QUEUE,
} from '@angular/core';

interface Queued {
  event: Event;
  currentTarget: Element & { __jsaction_fns?: Map<string, ((e: Event) => void)[]> };
}

/**
 * Runs `host`'s queued events through the listeners hydration stashed on each element (what Angular's
 * own replay does) and takes them out of the queue, so Angular can never run them a second time.
 * Entries whose listeners are not attached yet stay queued for a later drain.
 */
export function drainInto(queue: Queued[], host: Element): number {
  const ready = queue.filter(
    (q) => host.contains(q.currentTarget) && q.currentTarget.__jsaction_fns?.has(q.event.type),
  );
  if (!ready.length) return 0;
  queue.splice(0, queue.length, ...queue.filter((q) => !ready.includes(q)));
  for (const { event, currentTarget } of ready)
    for (const handler of currentTarget.__jsaction_fns?.get(event.type) ?? []) handler(event);
  return ready.length;
}

/**
 * Angular 22.3 workaround (week-4 DECISIONS): an event on a dehydrated @defer block is queued and
 * hydrates the block with a replay callback, but if the block's own trigger (idle / viewport) is
 * already hydrating it, `triggerHydrationFromBlockName` returns early and drops that callback, so
 * the click is never invoked. After this block hydrates, replay whatever is left for it.
 * Call in the injection context of the deferred component; browser only.
 */
export function replayStrandedEvents(host: Element): void {
  const injector = inject(Injector);
  const appRef = inject(ApplicationRef);
  const drain = () => {
    const queue = injector.get(EVENT_REPLAY_QUEUE, null, { optional: true }) as Queued[] | null;
    if (queue) drainInto(queue, host);
  };
  afterNextRender(() => {
    drain();
    // Early-contract events are handed over at app stability, which can come after this render.
    void appRef.whenStable().then(drain);
  });
}
