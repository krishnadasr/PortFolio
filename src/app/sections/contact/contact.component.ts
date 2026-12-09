import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {
  FIELD_ORDER,
  LOOKING_FOR,
  MIN_FILL_MS,
  SAMPLE_EMAIL,
  normalise,
  validateContact,
  type ContactErrors,
  type ContactField,
  type ContactInput,
} from '@content/contact-form';
import { PROFILE } from '@content/profile';
import { SITE } from '@content/site.config';
import { ClipboardService } from '@core/clipboard.service';
import { replayStrandedEvents } from '@core/hydration-replay';
import { formatLocalTime, msToNextMinute } from '@core/local-time';
import { RevealDirective } from '@shared/directives/reveal.directive';
import { TrackDirective } from '@shared/directives/track.directive';
import { AnalyticsService } from '@core/analytics.service';
import { pauseOffscreen } from '@shared/offscreen/offscreen';
import { COPIED_MS } from '../recruiters/recruiters.component';

/** Turnstile's explicit-render script (CSP: script-src + frame-src allow challenges.cloudflare.com). */
export const TURNSTILE_SRC =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
/** How long a submit waits for the Turnstile token before showing the error banner. */
export const TOKEN_WAIT_MS = 15_000;

interface Turnstile {
  render(el: HTMLElement, opts: Record<string, unknown>): string;
  reset(id: string): void;
}
type FormState = 'idle' | 'sending' | 'sent' | 'error';

/** The message for a field's error code (copy in PROFILE.contact.errors). */
export function errorText(field: ContactField, errors: ContactErrors): string {
  const e = PROFILE.contact.errors;
  const code = errors[field];
  if (!code) return '';
  if (field === 'message') return code === 'long' ? e.messageLong : e.messageShort;
  if (field === 'email') return `${e.email} ${SAMPLE_EMAIL.hint}`;
  return e[field];
}

/**
 * 06 Contact (FR-16–20, FR-38). A real `<form method="post">` that also works without JS; with JS
 * it validates on blur and submit, waits for Turnstile (loaded only near the form) and posts by fetch.
 */
@Component({
  selector: 'pf-contact',
  imports: [RevealDirective, TrackDirective],
  templateUrl: './contact.component.html',
  styleUrl: './contact.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactComponent {
  protected readonly copy = PROFILE.contact;
  protected readonly site = SITE;
  protected readonly types = LOOKING_FOR;
  protected readonly sample = SAMPLE_EMAIL;
  protected readonly links = [
    { label: 'LinkedIn', href: SITE.linkedinUrl },
    { label: 'GitHub', href: SITE.githubUrl },
    ...(SITE.whatsappUrl ? [{ label: 'WhatsApp', href: SITE.whatsappUrl }] : []),
  ];

  /** Empty on the server (no wrong build-time clock); filled on the first browser frame. */
  protected readonly time = signal('');
  protected readonly values = signal<ContactInput>({
    name: '',
    email: '',
    type: '',
    budget: '',
    message: '',
  });
  protected readonly touched = signal<Partial<Record<ContactField, boolean>>>({});
  protected readonly submitted = signal(false);
  protected readonly state = signal<FormState>('idle');
  protected readonly copied = signal<'idle' | 'copied' | 'failed'>('idle');
  /** Server-side field errors (400) shown like client ones. */
  private readonly serverErrors = signal<ContactErrors>({});
  protected readonly errors = computed<ContactErrors>(() => ({
    ...this.serverErrors(),
    ...validateContact(this.values()),
  }));
  /** Errors on screen: a field's once it was left, all of them after a submit. */
  protected readonly shown = computed<ContactErrors>(() => {
    const all = this.errors();
    const t = this.touched();
    return Object.fromEntries(
      Object.entries(all).filter(([f]) => this.submitted() || t[f as ContactField]),
    ) as ContactErrors;
  });
  protected readonly summary = computed(() => {
    if (!this.submitted()) return '';
    const label: Record<ContactField, string> = {
      name: this.copy.name,
      email: this.copy.email,
      type: this.copy.lookingFor,
      budget: this.copy.budget,
      message: this.copy.message,
    };
    const bad = FIELD_ORDER.filter((f) => this.errors()[f]).map((f) => label[f]);
    return bad.length ? this.copy.errors.summary.replace('{fields}', bad.join(', ')) : '';
  });
  protected readonly startedAt = signal(0);
  protected readonly errorText = errorText;

  private readonly form = viewChild<ElementRef<HTMLFormElement>>('form');
  private readonly okPanel = viewChild<ElementRef<HTMLElement>>('ok');
  private readonly widget = viewChild<ElementRef<HTMLElement>>('turnstile');
  private readonly doc = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly clipboard = inject(ClipboardService);
  private readonly analytics = inject(AnalyticsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private token = '';
  private tokenWaiters: ((t: string) => void)[] = [];
  private widgetId: string | undefined;
  private turnstileRequested = false;
  private copyTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    replayStrandedEvents(this.host);
    pauseOffscreen(this.host);
    afterNextRender(() => {
      this.startedAt.set(Date.now());
      this.startClock();
      // The no-JS POST redirects back with ?sent=1 / ?error=1.
      const q = new URLSearchParams(this.doc.defaultView?.location.search ?? '');
      if (q.get('sent') === '1') this.state.set('sent');
      else if (q.get('error') === '1') this.state.set('error');
      this.watchForm();
    });
    this.destroyRef.onDestroy(() => clearTimeout(this.copyTimer));
  }

  protected update(field: keyof ContactInput, value: string): void {
    this.values.update((v) => ({ ...v, [field]: value }));
    if (this.serverErrors()[field]) this.serverErrors.update((e) => ({ ...e, [field]: undefined }));
  }

  protected blur(field: ContactField): void {
    this.touched.update((t) => ({ ...t, [field]: true }));
  }

  protected async copyEmail(): Promise<void> {
    this.analytics.track('copy_email');
    const ok = await this.clipboard.copy(SITE.email);
    clearTimeout(this.copyTimer);
    this.copied.set(ok ? 'copied' : 'failed');
    if (ok) this.copyTimer = setTimeout(() => this.copied.set('idle'), COPIED_MS);
  }

  protected async submit(e: Event): Promise<void> {
    e.preventDefault();
    if (this.state() === 'sending') return;
    this.submitted.set(true);
    if (Object.keys(this.errors()).length) {
      this.focusFirstInvalid();
      return;
    }
    this.state.set('sending');
    this.loadTurnstile();
    const wait = this.startedAt() + MIN_FILL_MS - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    const token = await this.waitForToken();
    const win = this.doc.defaultView;
    let status = 0;
    let body: { errors?: ContactErrors } = {};
    if (token && win) {
      try {
        const res = await win.fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            ...normalise(this.values()),
            company: this.honeypot(),
            t: String(this.startedAt()),
            token,
          }),
        });
        status = res.status;
        body = (await res.json().catch(() => ({}))) as typeof body;
      } catch {
        status = 0;
      }
    }
    this.resetTurnstile();
    if (status === 200) {
      this.analytics.track('contact_submit_success');
      this.state.set('sent');
      afterNextRender(() => this.okPanel()?.nativeElement.focus(), { injector: this.injector });
      return;
    }
    if (status === 400 && body.errors && Object.keys(body.errors).length) {
      this.serverErrors.set(body.errors);
      this.state.set('idle');
      this.focusFirstInvalid();
      return;
    }
    this.analytics.track('contact_submit_error');
    this.state.set('error');
  }

  private honeypot(): string {
    return (
      this.form()?.nativeElement.querySelector<HTMLInputElement>('[name="company"]')?.value ?? ''
    );
  }

  /** Focus the first invalid field that is on screen (desktop chips vs mobile select). */
  private focusFirstInvalid(): void {
    afterNextRender(
      () => {
        const form = this.form()?.nativeElement;
        const first = FIELD_ORDER.find((f) => this.errors()[f]);
        if (!form || !first) return;
        const el = [...form.querySelectorAll<HTMLElement>(`[data-field="${first}"]`)].find(
          (x) => x.getClientRects().length > 0,
        );
        el?.focus();
      },
      { injector: this.injector },
    );
  }

  /** Ticks on the minute boundary, then every 60 s; stops while the tab is hidden. */
  private startClock(): void {
    const win = this.doc.defaultView;
    if (!win) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = () => {
      this.time.set(formatLocalTime(new Date(), SITE.timezone));
      timer = setTimeout(tick, msToNextMinute(Date.now()));
    };
    const onVisibility = () => {
      clearTimeout(timer);
      if (this.doc.visibilityState !== 'hidden') tick();
    };
    tick();
    this.doc.addEventListener('visibilitychange', onVisibility);
    this.destroyRef.onDestroy(() => {
      clearTimeout(timer);
      this.doc.removeEventListener('visibilitychange', onVisibility);
    });
  }

  /** Turnstile loads when the form comes near the viewport or gains focus, never at page load. */
  private watchForm(): void {
    const form = this.form()?.nativeElement;
    const IO = this.doc.defaultView?.IntersectionObserver;
    if (!form) return;
    const load = () => this.loadTurnstile();
    form.addEventListener('focusin', load, { once: true });
    if (!IO) return;
    const io = new IO(
      ([entry]) => {
        if (entry?.isIntersecting) {
          io.disconnect();
          load();
        }
      },
      { rootMargin: '400px 0px' },
    );
    io.observe(form);
    this.destroyRef.onDestroy(() => io.disconnect());
  }

  private loadTurnstile(): void {
    if (this.turnstileRequested) return;
    this.turnstileRequested = true;
    const s = this.doc.createElement('script');
    s.src = TURNSTILE_SRC;
    s.async = true;
    s.onload = () => this.renderWidget();
    this.doc.head.appendChild(s);
  }

  private renderWidget(): void {
    const ts = (this.doc.defaultView as (Window & { turnstile?: Turnstile }) | null)?.turnstile;
    const el = this.widget()?.nativeElement;
    if (!ts || !el) return;
    this.widgetId = ts.render(el, {
      sitekey: SITE.turnstileSiteKey,
      theme: this.doc.documentElement.dataset['theme'] === 'light' ? 'light' : 'dark',
      // Shown only if Cloudflare needs an interaction: the board's form stays as drawn.
      appearance: 'interaction-only',
      callback: (t: string) => {
        this.token = t;
        for (const w of this.tokenWaiters.splice(0)) w(t);
      },
      'expired-callback': () => (this.token = ''),
      'error-callback': () => (this.token = ''),
    });
  }

  private waitForToken(): Promise<string> {
    if (this.token) return Promise.resolve(this.token);
    return new Promise((resolve) => {
      const timer = setTimeout(() => resolve(''), TOKEN_WAIT_MS);
      this.tokenWaiters.push((t) => {
        clearTimeout(timer);
        resolve(t);
      });
    });
  }

  /** Tokens are single use: a fresh one for the next attempt. */
  private resetTurnstile(): void {
    this.token = '';
    const ts = (this.doc.defaultView as (Window & { turnstile?: Turnstile }) | null)?.turnstile;
    if (ts && this.widgetId !== undefined) ts.reset(this.widgetId);
  }
}
