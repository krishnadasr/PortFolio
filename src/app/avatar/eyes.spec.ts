import { PUPIL_MAX, clampPupil, lerp, lookSide, pupilTarget } from './eyes';

describe('avatar eyes', () => {
  it('clampPupil keeps pupils inside the eye (plan table)', () => {
    expect(clampPupil(10, 3)).toBe(3);
    expect(clampPupil(-10, 3)).toBe(-3);
    expect(clampPupil(1.2, 3)).toBe(1.2);
  });

  it('pupilTarget: far right → +3, far left → −3, centre → 0', () => {
    const box = { left: 100, top: 100, width: 200, height: 200 };
    expect(pupilTarget(2000, 190, box).x).toBe(PUPIL_MAX);
    expect(pupilTarget(-2000, 190, box).x).toBe(-PUPIL_MAX);
    expect(pupilTarget(200, 190, box)).toEqual({ x: 0, y: 0 });
  });

  it('lerp eases 15 % of the way per frame', () => {
    expect(lerp(0, 10)).toBeCloseTo(1.5);
    expect(lerp(10, 10)).toBe(10);
  });

  it('lookSide turns toward the heading, straight within 40 px', () => {
    expect(lookSide(100, 900)).toBe(-1);
    expect(lookSide(900, 100)).toBe(1);
    expect(lookSide(520, 500)).toBe(0);
  });
});
