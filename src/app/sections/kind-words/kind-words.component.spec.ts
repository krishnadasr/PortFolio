import { TestBed } from '@angular/core/testing';
import { PROFILE } from '@content/profile';
import { HomeComponent } from '../../pages/home/home.component';
import { KindWordsComponent } from './kind-words.component';
import { LOGOS, TESTIMONIALS } from '../../../../tests/fixtures/content/testimonials';

describe('Kind words (FR-48)', () => {
  it('is absent from the home page while there are no testimonials', async () => {
    expect(PROFILE.testimonials).toEqual([]);
    const f = TestBed.createComponent(HomeComponent);
    await f.whenStable();
    expect(f.nativeElement.querySelector('pf-kind-words')).toBeNull();
    expect(f.nativeElement.textContent).not.toContain('KIND WORDS');
  });

  it('renders figure / blockquote / figcaption per testimonial; logos only when present', async () => {
    const f = TestBed.createComponent(KindWordsComponent);
    f.componentRef.setInput('testimonials', TESTIMONIALS);
    f.componentRef.setInput('logos', []);
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelectorAll('figure blockquote')).toHaveLength(2);
    expect(el.querySelectorAll('figure figcaption')).toHaveLength(2);
    expect(el.querySelectorAll('figure.only-d')).toHaveLength(1); // mobile shows the first
    expect(el.querySelector('.kw__logos')).toBeNull();
    f.componentRef.setInput('logos', LOGOS);
    await f.whenStable();
    expect(el.querySelectorAll('.kw__logos li')).toHaveLength(4);
  });
});
