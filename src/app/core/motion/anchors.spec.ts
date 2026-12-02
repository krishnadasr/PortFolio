import {
  ANCHOR_GAP,
  anchorTarget,
  focusTarget,
  layoutTop,
  samePageHash,
  scrollOffset,
} from './anchors';

const shown = (el: Element) =>
  vi.spyOn(el, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList);

describe('samePageHash', () => {
  const here = 'http://x.test/';
  it.each([
    ['#about', 'about'],
    ['/#about', 'about'],
    ['http://x.test/#services', 'services'],
    ['/#caf%C3%A9', 'café'],
  ])('%s → %s', (href, id) => expect(samePageHash(href, here)).toBe(id));

  it.each(['/privacy#x', 'http://y.test/#about', '/', '#', 'http://[bad'])('%s → null', (href) =>
    expect(samePageHash(href, here)).toBeNull(),
  );
});

describe('anchor targets', () => {
  afterEach(() => (document.body.innerHTML = ''));

  it('prefers the visible element: the id, else a data-anchor copy', () => {
    document.body.innerHTML = `<section id="recruiters"></section><div data-anchor="recruiters"></div>`;
    const [section, copy] = [...document.body.children];
    expect(anchorTarget(document, 'recruiters')).toBeNull();
    shown(copy as Element);
    expect(anchorTarget(document, 'recruiters')).toBe(copy);
    shown(section as Element);
    expect(anchorTarget(document, 'recruiters')).toBe(section);
  });

  it('focuses the visible heading, else the section, and makes it focusable', () => {
    document.body.innerHTML = `<section><span>LABEL</span><h2 class="m"></h2><h2 class="d"></h2></section>`;
    const section = document.querySelector('section') as HTMLElement;
    expect(focusTarget(section)).toBe(section);
    expect(section.getAttribute('tabindex')).toBe('-1');
    const d = document.querySelector('.d') as HTMLElement;
    shown(d);
    d.setAttribute('tabindex', '0');
    expect(focusTarget(section)).toBe(d);
    expect(d.getAttribute('tabindex')).toBe('0');
  });

  it('offsets by the header bottom plus the gap', () => {
    expect(scrollOffset(document)).toBe(ANCHOR_GAP);
    const h = document.createElement('header');
    vi.spyOn(h, 'getBoundingClientRect').mockReturnValue({ bottom: 88 } as DOMRect);
    document.body.appendChild(h);
    expect(scrollOffset(document)).toBe(88 + ANCHOR_GAP);
    // sticky: measured where it sticks, not where it rests at the top of the page
    h.style.position = 'sticky';
    h.style.top = '16px';
    vi.spyOn(h, 'getBoundingClientRect').mockReturnValue({ bottom: 60, height: 60 } as DOMRect);
    expect(scrollOffset(document)).toBe(76 + ANCHOR_GAP);
  });
});

describe('layoutTop', () => {
  it('sums offsetTop up the offsetParent chain', () => {
    const outer = { offsetTop: 100, offsetParent: null };
    const inner = { offsetTop: 20, offsetParent: outer };
    expect(layoutTop(inner as unknown as HTMLElement)).toBe(120);
  });
});
