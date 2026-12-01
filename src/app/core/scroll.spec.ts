import { activeSection, isScrolled } from './scroll';

describe('isScrolled', () => {
  it.each([
    [0, false],
    [79, false],
    [79.5, false],
    [80, true],
    [400, true],
  ])('%s → %s', (y, expected) => expect(isScrolled(y)).toBe(expected));
});

describe('activeSection', () => {
  const vh = 1000;
  it('is null while no section crosses the line', () => {
    expect(activeSection([{ id: 'about', top: 600, bottom: 1200 }], vh)).toBeNull();
    expect(activeSection([], vh)).toBeNull();
  });
  it('picks the section crossing 35 % of the viewport', () => {
    const s = [
      { id: 'about', top: 300, bottom: 900 },
      { id: 'work', top: 900, bottom: 1500 },
    ];
    expect(activeSection(s, vh)).toBe('about');
    expect(
      activeSection(
        [
          { id: 'about', top: -500, bottom: 100 },
          { id: 'work', top: 100, bottom: 700 },
        ],
        vh,
      ),
    ).toBe('work');
  });
  it('drops a section once its bottom passes the line', () => {
    expect(activeSection([{ id: 'about', top: -900, bottom: 200 }], vh)).toBeNull();
  });
});
