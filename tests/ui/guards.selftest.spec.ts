import { expect, test } from '@playwright/test';
import { layoutViolations } from '../helpers/layout-guards';

// Self-tests: every guard must fail on a broken page and pass a clean one. Run once, in Chromium at 360 px.
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== 'mobile-360', 'self-test runs once (Chromium, 360 px, touch)');
});

const page = (body: string, css = '') =>
  `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;font:16px/1.4 sans-serif}${css}</style></head><body><main>${body}</main></body></html>`;

test('overlap: fails and names both elements', async ({ page: p }) => {
  await p.setContent(
    page(
      '<p id="a" style="position:absolute;top:0;left:0;margin:0">First paragraph</p><p id="b" style="position:absolute;top:10px;left:10px;margin:0">Second paragraph</p>',
    ),
  );
  const v = await layoutViolations(p, { touch: true });
  const hit = v.find((x) => x.startsWith('overlapping text'));
  expect(hit).toContain('#a');
  expect(hit).toContain('#b');
});

test('overlap allowed under data-overlap-ok', async ({ page: p }) => {
  await p.setContent(
    page(
      '<div data-overlap-ok><p style="position:absolute;top:0;left:0;margin:0">First paragraph</p><p style="position:absolute;top:10px;left:10px;margin:0">Second paragraph</p></div>',
    ),
  );
  expect(await layoutViolations(p, { touch: true })).toEqual([]);
});

test('clipping: fails', async ({ page: p }) => {
  await p.setContent(
    page(
      `<div style="overflow:hidden;width:100px;white-space:nowrap">${'clipped words '.repeat(6)}</div>`,
    ),
  );
  expect(
    (await layoutViolations(p, { touch: true })).some((x) => x.startsWith('clipped text')),
  ).toBe(true);
});

test('WCAG 2.5.8: crowded small links fail, well-spaced small links pass', async ({ page: p }) => {
  await p.setContent(
    page('<p style="font-size:12px"><a href="#a">One</a><a href="#b">Two</a></p>'),
  );
  expect((await layoutViolations(p, { touch: false })).some((x) => x.includes('WCAG 2.5.8'))).toBe(
    true,
  );
  await p.setContent(
    page(
      '<p style="font-size:14px"><a href="#a">Privacy</a><span style="margin-left:24px"></span><a href="#b">GitHub</a></p>',
    ),
  );
  expect(await layoutViolations(p, { touch: false })).toEqual([]);
});

test('overflow: fails at 360 px', async ({ page: p }) => {
  await p.setContent(page('<div style="width:500px;height:20px"></div>'));
  expect(
    (await layoutViolations(p, { touch: true })).some((x) => x.startsWith('horizontal overflow')),
  ).toBe(true);
});

test('touch target: 30×30 button fails on touch', async ({ page: p }) => {
  await p.setContent(
    page('<button style="width:30px;height:30px;padding:0" aria-label="x"></button>'),
  );
  expect(
    (await layoutViolations(p, { touch: true })).some((x) => x.startsWith('small target')),
  ).toBe(true);
});

test('image without dimensions fails', async ({ page: p }) => {
  await p.setContent(page('<img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">'));
  expect(
    (await layoutViolations(p, { touch: true })).some((x) => x.startsWith('media without')),
  ).toBe(true);
});

test('clean page passes', async ({ page: p }) => {
  await p.setContent(
    page(
      '<section><h1>Title</h1><p>Body copy that wraps nicely inside the viewport.</p><button style="min-width:44px;height:44px">Go</button> <a href="#x" style="display:inline-block;padding:6px 0">Link</a><img alt="" width="10" height="10" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></section>',
    ),
  );
  expect(await layoutViolations(p, { touch: true })).toEqual([]);
});

test('open modal: page behind is ignored, text inside is still checked', async ({ page: p }) => {
  const overlapping = (id: string) =>
    `<p id="${id}1" style="position:absolute;top:0;left:0;margin:0">First paragraph</p><p id="${id}2" style="position:absolute;top:10px;left:10px;margin:0">Second paragraph</p>`;
  await p.setContent(
    page(`${overlapping('bg')}<dialog id="d" style="position:fixed">${'<p>Menu</p>'}</dialog>`),
  );
  await p.evaluate(() => (document.getElementById('d') as HTMLDialogElement).showModal());
  expect(await layoutViolations(p, { touch: true })).toEqual([]);
  await p.evaluate(() => {
    const d = document.getElementById('d') as HTMLDialogElement;
    d.innerHTML = `<div style="position:relative;height:60px"><p id="m1" style="position:absolute;top:0;margin:0">Menu item one</p><p id="m2" style="position:absolute;top:8px;left:8px;margin:0">Menu item two</p></div>`;
  });
  const v = await layoutViolations(p, { touch: true });
  expect(v.some((x) => x.includes('#m1') && x.includes('#m2'))).toBe(true);
});

test('text outside the viewport: fails, unless a data-clip-ok region inside the viewport hides it', async ({
  page: p,
}) => {
  const strip = (w: string) =>
    `<div data-clip-ok style="overflow:hidden;width:${w}"><div style="width:max-content;white-space:nowrap">${'MARQUEE WORD '.repeat(20)}</div></div>`;
  await p.setContent(page(`<div style="white-space:nowrap">${'loose words '.repeat(20)}</div>`));
  expect(
    (await layoutViolations(p, { touch: true })).some((x) => x.startsWith('text outside viewport')),
  ).toBe(true);
  await p.setContent(page(strip('100%')));
  expect(await layoutViolations(p, { touch: true })).toEqual([]);
  await p.setContent(page(strip('2000px')));
  expect(
    (await layoutViolations(p, { touch: true })).some((x) => x.startsWith('text outside viewport')),
  ).toBe(true);
});

test('overlap: leading inside one heading passes, an inline box pulled onto another line fails', async ({
  page: p,
}) => {
  const h = (extra: string) =>
    `<h2 style="width:220px;font-size:40px;line-height:0.9;margin:0;padding:20px">One heading <span>with spans</span> that wraps <span${extra}>over lines</span></h2>`;
  await p.setContent(page(h('')));
  expect(await layoutViolations(p, { touch: true })).toEqual([]);
  await p.setContent(page(h(' style="position:relative;top:-40px"')));
  expect(
    (await layoutViolations(p, { touch: true })).some((x) => x.startsWith('overlapping text')),
  ).toBe(true);
});
