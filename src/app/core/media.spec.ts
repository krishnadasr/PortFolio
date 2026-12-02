import { clock, frameFactor, lerp, proofBadges, srcset, stackLine } from './media';

describe('media helpers', () => {
  it('formats video times like the boards', () => {
    expect(clock(8)).toBe('0:08');
    expect(clock(45)).toBe('0:45');
    expect(clock(61.9)).toBe('1:01');
    expect(clock(-3)).toBe('0:00');
  });

  it('lerps 0 → 100 at 0.15 per frame: 15, 27.75, 38.5875', () => {
    let x = 0;
    const frames = [1, 2, 3].map(() => (x = lerp(x, 100, 0.15)));
    expect(frames[0]).toBeCloseTo(15, 10);
    expect(frames[1]).toBeCloseTo(27.75, 10);
    expect(frames[2]).toBeCloseTo(38.5875, 10);
  });

  it('keeps the 60 fps follow speed at other frame rates', () => {
    expect(frameFactor(0.15, 1000 / 60)).toBeCloseTo(0.15, 10);
    // Two 120 Hz frames = one 60 Hz frame; a long stall is capped at 100 ms.
    const half = frameFactor(0.15, 1000 / 120);
    expect(lerp(lerp(0, 100, half), 100, half)).toBeCloseTo(15, 10);
    expect(frameFactor(0.15, 5000)).toBe(frameFactor(0.15, 100));
  });

  it('builds AVIF/WebP srcsets at 800 and 1600 px', () => {
    const shot = { src: '/media/p/poster', alt: '', width: 1600, height: 1000 };
    expect(srcset(shot, 'avif')).toBe(
      '/media/p/poster-800.avif 800w, /media/p/poster-1600.avif 1600w',
    );
  });

  it('uses the short stack, else the first three', () => {
    expect(stackLine({ stack: ['A', 'B', 'C', 'D'] })).toBe('A · B · C');
    expect(stackLine({ stack: ['A'], stackShort: 'X · Y' })).toBe('X · Y');
  });

  it('renders only measured proof badges', () => {
    expect(proofBadges({}, 'card')).toEqual([]);
    expect(
      proofBadges({ lighthouse: 99, cls: '0.02', a11y: 98 }, 'page').map((b) => b.text),
    ).toEqual(['LIGHTHOUSE 99', 'CLS 0.02', 'A11Y 98']);
    expect(
      proofBadges({ lighthouse: 100, lcp: '0.9s', cls: '0.01', proof: '+32% LEADS' }, 'card'),
    ).toEqual([
      { text: 'LIGHTHOUSE 100', acc: true },
      { text: 'LCP 0.9s', acc: false },
      { text: '+32% LEADS', acc: false },
    ]);
  });
});
