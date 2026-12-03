import { DOCUMENT, Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import type { gsap as Gsap } from 'gsap';
import type { ScrollTrigger as ST } from 'gsap/ScrollTrigger';
import type Lenis from 'lenis';
import { anchorTarget, focusTarget, layoutTop, scrollOffset, samePageHash } from './anchors';

/** Section reveal (ANIM-3): 700 ms, rise 24 px, `--ease`, once at 20 % in view. */
export const REVEAL = { duration: 0.7, y: 24, stagger: 0.08, start: '20% bottom' } as const;
/** Idle fallback when requestIdleCallback is missing (Safari). */
export const IDLE_FALLBACK_MS = 1200;

/**
 * Motion layer (ANIM-2, ANIM-3). Browser only. After `load` + idle it imports GSAP + ScrollTrigger,
 * and Lenis only on a fine pointer. Nothing loads during SSR or under reduced motion; turning reduced
 * motion on mid-session reverts every tween and destroys Lenis (everything at its end state).
 * Same-page anchor links always go through `scrollTo` (header offset + focus on the heading).
 */
@Injectable({ providedIn: 'root' })
export class MotionService {
  private readonly doc = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  /** True once GSAP is loaded and motion is allowed. */
  readonly ready = signal(false);
  private gsap?: typeof Gsap;
  private st?: typeof ST;
  private ctx?: ReturnType<typeof Gsap.context>;
  private lenis?: Lenis;
  private tick?: (time: number) => void;
  private lockObserver?: MutationObserver;
  /** Elements reveal() hid; stop() puts them back at their end state. */
  private readonly hidden = new Set<HTMLElement>();
  private started = false;
  private loading = false;

  /** Call once from the root component after the first render. */
  start(): void {
    const win = this.doc.defaultView;
    if (!this.browser || !win || this.started) return;
    this.started = true;
    this.doc.addEventListener('click', (e) => this.onClick(e));
    const reduce = win.matchMedia('(prefers-reduced-motion: reduce)');
    reduce.addEventListener('change', (e) => (e.matches ? this.stop() : void this.load()));
    if (reduce.matches) return;
    const idle = () =>
      win.requestIdleCallback
        ? win.requestIdleCallback(() => void this.load(), { timeout: 2000 })
        : win.setTimeout(() => void this.load(), IDLE_FALLBACK_MS);
    if (this.doc.readyState === 'complete') idle();
    else win.addEventListener('load', idle, { once: true });
  }

  /** Imports the motion chunks (idempotent). */
  async load(): Promise<void> {
    const win = this.doc.defaultView;
    if (!win || this.loading || this.ready()) return;
    this.loading = true;
    try {
      const [{ gsap }, { ScrollTrigger }, { CustomEase }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
        import('gsap/CustomEase'),
      ]);
      gsap.registerPlugin(ScrollTrigger, CustomEase);
      CustomEase.create('pf', '.22,1,.36,1'); // --ease
      let lenis: Lenis | undefined;
      if (win.matchMedia('(pointer: fine)').matches) {
        const { default: LenisCtor } = await import('lenis');
        lenis = new LenisCtor({ lerp: 0.1, autoRaf: false, anchors: false });
      }
      if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        lenis?.destroy();
        return;
      }
      this.gsap = gsap;
      this.st = ScrollTrigger;
      this.ctx = gsap.context(() => undefined);
      if (lenis) this.useLenis(lenis, gsap, ScrollTrigger);
      this.ready.set(true);
      this.doc.documentElement.dataset['motion'] = 'ready'; // observable by tests and CSS
    } finally {
      this.loading = false;
    }
  }

  private useLenis(lenis: Lenis, gsap: typeof Gsap, scrollTrigger: typeof ST): void {
    this.lenis = lenis;
    lenis.on('scroll', () => scrollTrigger.update());
    this.tick = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(this.tick);
    gsap.ticker.lagSmoothing(0);
    // Modals and menus lock the page with `html.is-locked`; Lenis must stop with it.
    const root = this.doc.documentElement;
    const sync = () => {
      const locked = root.classList.contains('is-locked');
      if (locked && !lenis.isStopped) lenis.stop();
      else if (!locked && lenis.isStopped) lenis.start();
    };
    this.lockObserver = new MutationObserver(sync);
    this.lockObserver.observe(root, { attributes: true, attributeFilter: ['class'] });
    sync();
  }

  /** Reduced motion turned on: every tween reverted (inline styles removed), Lenis destroyed. */
  stop(): void {
    this.ctx?.revert();
    const els = [...this.hidden];
    this.hidden.clear();
    if (els.length && this.gsap) {
      this.gsap.killTweensOf(els);
      this.gsap.set(els, { clearProps: 'opacity,transform' });
    }
    this.st?.getAll().forEach((t) => t.kill());
    if (this.tick) this.gsap?.ticker.remove(this.tick);
    this.lockObserver?.disconnect();
    this.lenis?.destroy();
    this.lenis = undefined;
    this.ctx = undefined;
    this.ready.set(false);
    delete this.doc.documentElement.dataset['motion'];
  }

  /** Lenis is driving the scroll (fine pointer, motion allowed). */
  get smooth(): boolean {
    return !!this.lenis;
  }

  /**
   * Fade + rise `targets` once `trigger` is 20 % in view. Only targets still below the viewport
   * are hidden first: content already on screen is never hidden.
   */
  reveal(trigger: HTMLElement, targets: HTMLElement[], stagger = 0): void {
    const win = this.doc.defaultView;
    const { gsap, ctx } = this;
    if (!win || !gsap || !ctx) return;
    const below = targets.filter((t) => t.getBoundingClientRect().top > win.innerHeight);
    if (!below.length) return;
    below.forEach((el) => this.hidden.add(el));
    ctx.add(() => {
      gsap.set(below, { opacity: 0, y: REVEAL.y });
      gsap.to(below, {
        opacity: 1,
        y: 0,
        duration: REVEAL.duration,
        ease: 'pf',
        stagger,
        clearProps: 'opacity,transform',
        onComplete: () => below.forEach((el) => this.hidden.delete(el)),
        scrollTrigger: { trigger, start: REVEAL.start, once: true },
      });
    });
  }

  /** `gsap.quickTo` inside the motion context, or null before GSAP is ready. */
  quickTo(
    target: object,
    prop: string,
    vars: Record<string, unknown>,
  ): ((v: number) => void) | null {
    const { gsap, ctx } = this;
    if (!gsap || !ctx) return null;
    let fn: ((v: number) => void) | null = null;
    ctx.add(() => (fn = gsap.quickTo(target, prop, vars)));
    return fn;
  }

  /** Run `fn` every frame on the GSAP ticker (same clock as Lenis); false before GSAP is ready. */
  onTick(fn: () => void): boolean {
    if (!this.gsap) return false;
    this.gsap.ticker.add(fn);
    return true;
  }

  offTick(fn: () => void): void {
    this.gsap?.ticker.remove(fn);
  }

  /** Scroll to a y position or an element (lands just below the header pill). */
  scrollTo(target: number | HTMLElement): void {
    const win = this.doc.defaultView;
    if (!win) return;
    const y = typeof target === 'number' ? target : layoutTop(target) - scrollOffset(this.doc);
    if (this.lenis) {
      this.lenis.scrollTo(y);
      return;
    }
    const reduce = win.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;
    const behavior = reduce ? 'auto' : 'smooth';
    win.scrollTo({ top: y, behavior });
    if (behavior === 'smooth') this.finishScroll(win, y);
  }

  /**
   * WebKit can stop a programmatic smooth scroll part-way. Watch it frame by frame; if it comes to
   * rest short of the target and the user has not scrolled themselves, ask again (at most twice).
   */
  private finishScroll(win: Window, y: number, retries = 2): void {
    const target = Math.min(y, win.document.documentElement.scrollHeight - win.innerHeight);
    let user = false;
    const mark = () => (user = true);
    const events = ['wheel', 'touchstart', 'keydown'] as const;
    events.forEach((e) => win.addEventListener(e, mark, { passive: true, once: true }));
    let last = -1;
    let still = 0;
    const done = () => events.forEach((e) => win.removeEventListener(e, mark));
    const check = () => {
      if (user) return done();
      still = win.scrollY === last ? still + 1 : 0;
      last = win.scrollY;
      if (still < 5) return void win.requestAnimationFrame(check);
      done();
      if (Math.abs(win.scrollY - target) > 2 && retries > 0) {
        win.scrollTo({ top: y, behavior: 'smooth' });
        this.finishScroll(win, y, retries - 1);
      }
    };
    win.requestAnimationFrame(check);
  }

  /** Same-page `#id` links: offset scroll, URL hash, focus on the section heading. */
  private onClick(e: MouseEvent): void {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
      return;
    const link = (e.target as Element | null)?.closest?.('a[href*="#"]');
    const win = this.doc.defaultView;
    if (!(link instanceof HTMLAnchorElement) || !win) return;
    const id = samePageHash(link.href, win.location.href);
    const section = id && id !== 'main' ? anchorTarget(this.doc, id) : null;
    if (!section) return;
    e.preventDefault();
    const focus = focusTarget(section);
    this.scrollTo(focus);
    win.history.pushState(null, '', `#${id}`);
    focus.focus({ preventScroll: true });
  }
}
