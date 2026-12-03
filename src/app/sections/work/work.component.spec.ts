import { TestBed } from '@angular/core/testing';
import { PROJECTS } from '@content/projects';
import type { Project, ProjectType } from '@content/types';
import { PAGE_SIZE, VIEW_KEY, WorkComponent, filterProjects } from './work.component';

const only = (type: ProjectType) => PROJECTS.filter((p) => p.type !== type);

async function render(projects: Project[] = PROJECTS, page = false) {
  const f = TestBed.createComponent(WorkComponent);
  f.componentRef.setInput('projects', projects);
  f.componentRef.setInput('page', page);
  await f.whenStable();
  const el = f.nativeElement as HTMLElement;
  const click = async (sel: string, text?: string) => {
    const b = [...el.querySelectorAll<HTMLButtonElement>(sel)].find(
      (x) => !text || x.textContent?.trim() === text,
    );
    b?.click();
    await f.whenStable();
  };
  return { f, el, click };
}

describe('filterProjects', () => {
  it('keeps the featured project first only when it matches', () => {
    expect(filterProjects(PROJECTS, 'all').featured?.slug).toBe('project-name');
    expect(filterProjects(PROJECTS, 'all').rest).toHaveLength(5);
    expect(filterProjects(PROJECTS, 'website').featured).toBeNull();
    expect(filterProjects(PROJECTS, 'website').rest.map((p) => p.slug)).toEqual([
      'project-2',
      'project-6',
    ]);
    expect(filterProjects(PROJECTS, 'web-app').rest.map((p) => p.slug)).toEqual(['project-3']);
  });
});

describe('WorkComponent', () => {
  afterEach(() => localStorage.clear());

  it('renders every project as a card, the featured one first', async () => {
    const { el } = await render();
    const cards = el.querySelectorAll('.card');
    expect(cards).toHaveLength(6);
    expect(cards[0]?.classList).toContain('card--featured');
    expect(el.querySelectorAll('.card.is-more')).toHaveLength(6 - PAGE_SIZE);
  });

  it('filters, announces the count and shows the empty state', async () => {
    const { el, click } = await render(only('landing-page'));
    await click('.work__chip', 'Landing pages');
    expect(el.querySelectorAll('.card')).toHaveLength(0);
    expect(el.querySelector('.work__empty p')?.textContent).toBe('No projects of this type yet.');
    expect(el.querySelector('[aria-live]')?.textContent).toBe('0 projects');
    await click('.work__empty .work__chip');
    expect(el.querySelectorAll('.card')).toHaveLength(5);
    expect(el.querySelector('[aria-live]')?.textContent).toBe('5 projects');
  });

  it('Load more reveals 3 more and disappears', async () => {
    const { el, click } = await render();
    await click('.work__more');
    expect(el.querySelectorAll('.card.is-more')).toHaveLength(0);
    expect(el.querySelector('.work__more')).toBeNull();
  });

  it('/work: h1, all cards, no Load more, no "View all"', async () => {
    const { el } = await render(PROJECTS, true);
    expect(el.querySelector('h1')?.textContent?.trim()).toBe('Projects I’ve shipped');
    expect(el.querySelectorAll('.card.is-more')).toHaveLength(0);
    expect(el.querySelector('.work__more, .work__all')).toBeNull();
    // Project names are level 2 under the page h1 (no skipped level).
    expect(el.querySelector('.card__name')?.getAttribute('aria-level')).toBe('2');
  });

  it('saves the view on <html> and in localStorage, and restores it', async () => {
    const { el, click } = await render();
    await click('.work__view', 'Grid');
    expect(document.documentElement.dataset['workView']).toBe('grid');
    expect(localStorage.getItem(VIEW_KEY)).toBe('grid');
    const again = await render();
    expect(again.el.querySelector('.work__view[aria-pressed="true"]')?.textContent?.trim()).toBe(
      'Grid',
    );
    expect(el).toBeTruthy();
  });
});
