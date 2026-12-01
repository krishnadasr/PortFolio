import type { Rect } from './png';

export interface SectionBox extends Rect {
  name: string;
}

/**
 * Runs in the page: names and measures (document coordinates) every top-level header, section and
 * footer. Name = id, else "hero" for the section holding the h1, else the slug of its label
 * ("02 — SELECTED WORK" → "selected-work"), else of its first heading.
 */
export const SECTION_SCRIPT = `(() => {
  const slug = (s) => s.toLowerCase().replace(/^\\s*\\d+\\s*\\u2014\\s*/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const els = [...document.querySelectorAll('header, section, footer')].filter(
    (el) => !el.parentElement.closest('header, section, footer'));
  const seen = {};
  return els.map((el) => {
    let name = el.id || (el.tagName === 'HEADER' ? 'header' : el.tagName === 'FOOTER' ? 'footer' : '');
    if (!name && el.querySelector('h1')) name = 'hero';
    if (!name) {
      const label = [...el.querySelectorAll('span')].find((s) => /^[0-9A-Z][0-9A-Z —&']+$/.test(s.textContent.trim()) && s.textContent.trim().length > 3);
      const h = el.querySelector('h2, h3');
      name = slug((label || h || el).textContent.trim()).slice(0, 40) || 'section';
    }
    seen[name] = (seen[name] || 0) + 1;
    if (seen[name] > 1) name += '-' + seen[name];
    const r = el.getBoundingClientRect();
    return { name, x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height };
  });
})()`;
